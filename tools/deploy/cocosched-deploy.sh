#!/usr/bin/env bash
# Deploys branding/coco-schedule on the Coco Schedule server: pull, build,
# update the database schema, restart, check. See ai-docs/deploy.md.
#
#   sudo cocosched-deploy                        deploy
#   sudo cocosched-deploy --backfill             deploy, then run storage:backfill
#   sudo cocosched-deploy --set KEY=VALUE ...    set env vars, then deploy
#   sudo cocosched-deploy --unset KEY ...        remove env vars, then deploy
#
# --set and --unset can be repeated and combined with --backfill. The env file
# is backed up to cocosched.env.bak before it is changed.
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
usage() { sed -n '2,15p' "$0" | sed 's/^# \{0,1\}//'; }

# Replaces every KEY= line with one KEY=VALUE (appended when missing). Written
# in place so the file keeps its owner and permissions
set_env() {
  KEY="$1" VALUE="$2" awk '
    BEGIN { k = ENVIRON["KEY"]; v = ENVIRON["VALUE"]; done = 0 }
    index($0, k "=") == 1 { if (!done) { print k "=" v; done = 1 } next }
    { print }
    END { if (!done) print k "=" v }
  ' "$ENV_FILE" > "$ENV_FILE.tmp"
  cat "$ENV_FILE.tmp" > "$ENV_FILE"
  rm -f "$ENV_FILE.tmp"
}

unset_env() {
  KEY="$1" awk 'index($0, ENVIRON["KEY"] "=") != 1' "$ENV_FILE" > "$ENV_FILE.tmp"
  cat "$ENV_FILE.tmp" > "$ENV_FILE"
  rm -f "$ENV_FILE.tmp"
}

# Everything runs from inside main, which bash reads whole before starting, so
# the git checkout below can update this file without breaking the run
main() {
  local backfill=false
  local sets=() unsets=()
  while [ $# -gt 0 ]; do
    case "$1" in
      --backfill) backfill=true ;;
      --set)
        [[ "${2:-}" =~ ^[A-Z_][A-Z0-9_]*=.*$ ]] ||
          { echo "--set needs KEY=VALUE, got: ${2:-nothing}"; exit 1; }
        [[ "${2#*=}" != *"'"* ]] ||
          { echo "${2%%=*}: values with a single quote are not supported"; exit 1; }
        sets+=("$2"); shift ;;
      --unset)
        [[ "${2:-}" =~ ^[A-Z_][A-Z0-9_]*$ ]] ||
          { echo "--unset needs a KEY, got: ${2:-nothing}"; exit 1; }
        unsets+=("$2"); shift ;;
      -h|--help) usage; exit 0 ;;
      *) echo "Unknown option: $1"; echo; usage; exit 1 ;;
    esac
    shift
  done

  [ "$(id -u)" = 0 ] || { echo "Run it with sudo"; exit 1; }

  step "1/6 Environment"
  cp -a "$ENV_FILE" "$ENV_FILE.bak"
  # the backend only takes requests through Apache on this server
  set_env BACKEND_HOST 127.0.0.1
  # the apps listen on IPv4 only, and localhost can resolve to ::1
  if grep -q '^BACKEND_INTERNAL_URL=["'\'']\?http://localhost' "$ENV_FILE"; then
    sed -i 's#^\(BACKEND_INTERNAL_URL=["'\'']\?\)http://localhost#\1http://127.0.0.1#' "$ENV_FILE"
    echo "BACKEND_INTERNAL_URL switched from localhost to 127.0.0.1"
  fi
  local entry
  local value
  for entry in "${sets[@]+"${sets[@]}"}"; do
    value="${entry#*=}"
    # systemd and the bash that loads this file both read single quotes
    # literally; plain values stay unquoted like the rest of the file
    if [[ ! "$value" =~ ^[A-Za-z0-9_./:@,+-]*$ ]]; then
      value="'$value'"
    fi
    set_env "${entry%%=*}" "$value"
    echo "Set ${entry%%=*}"
  done
  for entry in "${unsets[@]+"${unsets[@]}"}"; do
    unset_env "$entry"
    echo "Removed $entry"
  done
  if cmp -s "$ENV_FILE" "$ENV_FILE.bak"; then
    echo "No changes to $ENV_FILE"
  else
    echo "Changed $ENV_FILE (previous version: $ENV_FILE.bak)"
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
  # the backend takes a while to boot: wait for its port rather than a fixed time
  local port="${PORT:-3100}" waited=0
  until ss -ltn "sport = :$port" | grep -q ":$port" || [ "$waited" -ge 120 ]; do
    sleep 5
    waited=$((waited + 5))
  done
  systemctl is-active "${SERVICES[@]}"
  if ss -ltn "sport = :$port" | grep -q "127.0.0.1:$port"; then
    echo "Backend listens on 127.0.0.1:$port only (up after ${waited}s)"
  else
    echo "WARNING: backend is not on 127.0.0.1:$port after ${waited}s:"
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
