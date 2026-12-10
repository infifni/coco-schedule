#!/usr/bin/env bash
# Deploys branding/coco-schedule on the Coco Schedule server: pull, build,
# update the database schema, restart, check. See ai-docs/deploy.md.
#
#   sudo cocosched-deploy              deploy
#   sudo cocosched-deploy --backfill   deploy, then run storage:backfill once
#
# It stops at the first failing step. Everything before the restart leaves the
# running app untouched, so a failed build or database step changes nothing
# users see.
set -euo pipefail

ENV_FILE=/etc/cocosched/cocosched.env
APP=/opt/cocosched/app
APP_USER=cocosched
BRANCH=branding/coco-schedule
SERVICES=(cocosched-backend cocosched-orchestrator cocosched-frontend)
SCHEMA=./libraries/nestjs-libraries/src/database/prisma/schema.prisma
REPO_COPY="$APP/tools/deploy/cocosched-deploy.sh"

step() { echo; echo "=== $(date '+%H:%M:%S') $*"; }
as_app() { sudo -E -u "$APP_USER" -H bash -c "cd $APP && $1"; }
load_env() { set -a; . "$ENV_FILE"; set +a; }

# Everything runs from inside main, which bash reads whole before starting, so
# the git checkout below can update this file without breaking the run
main() {
  local backfill=false
  [ "${1:-}" = "--backfill" ] && backfill=true

  [ "$(id -u)" = 0 ] || { echo "Run it with sudo"; exit 1; }

  step "1/6 Environment"
  # the backend only takes requests through Apache on this server
  if ! grep -q '^BACKEND_HOST=' "$ENV_FILE"; then
    echo 'BACKEND_HOST=127.0.0.1' >> "$ENV_FILE"
    echo "Added BACKEND_HOST=127.0.0.1 to $ENV_FILE"
  fi
  # the apps listen on IPv4 only, and localhost can resolve to ::1
  if grep -q '^BACKEND_INTERNAL_URL=["'\'']\?http://localhost' "$ENV_FILE"; then
    sed -i.bak 's#^\(BACKEND_INTERNAL_URL=["'\'']\?\)http://localhost#\1http://127.0.0.1#' "$ENV_FILE"
    echo "BACKEND_INTERNAL_URL now uses 127.0.0.1 (previous file kept as $ENV_FILE.bak)"
  fi
  load_env
  grep -E '^(BACKEND_HOST|BACKEND_INTERNAL_URL)=' "$ENV_FILE" || true

  step "2/6 Code"
  as_app "git fetch -q origin && git checkout -q -B $BRANCH origin/$BRANCH && git log --oneline -3"

  step "3/6 Build"
  as_app "pnpm install && pnpm run build"

  step "4/6 Database schema"
  # only adds what the new code needs; refuses (and stops here) instead of
  # dropping data
  as_app "./node_modules/.bin/prisma db push --schema $SCHEMA --skip-generate"

  step "5/6 Restart"
  systemctl restart "${SERVICES[@]}"
  sleep 20
  systemctl is-active "${SERVICES[@]}"
  local port="${PORT:-3100}"
  if ss -ltn "sport = :$port" | grep -q "127.0.0.1:$port"; then
    echo "Backend listens on 127.0.0.1:$port only"
  else
    echo "WARNING: backend is not on 127.0.0.1:$port:"
    ss -ltn "sport = :$port"
  fi

  if $backfill; then
    step "6/6 Storage backfill"
    # the build reports an old, unrelated error in the run:agent command but
    # still writes the files, so the output is checked instead of the exit code
    as_app "pnpm --filter ./apps/commands run build" || true
    [ -f "$APP/apps/commands/dist/apps/commands/src/tasks/storage.backfill.js" ] ||
      { echo "Commands build produced no storage backfill"; exit 1; }
    as_app "node apps/commands/dist/apps/commands/src/main.js storage:backfill"
  else
    step "6/6 Storage backfill skipped (run with --backfill when needed)"
  fi

  # the installed copy is the one that runs as root; say when the repo has a
  # newer one so it can be reviewed and installed
  if ! cmp -s "$0" "$REPO_COPY"; then
    echo
    echo "NOTE: $REPO_COPY differs from the installed script ($0)."
    echo "Review it, then install it: sudo install -o root -g root -m 750 $REPO_COPY $0"
  fi

  step "DEPLOY_OK"
}

main "$@"; exit
