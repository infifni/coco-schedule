#!/usr/bin/env python3
"""Replace the user-visible "Postiz" brand with "Coco Schedule".

Run from the repository root:  python3 tools/rebrand/rebrand.py
It is idempotent and can be re-run after merging a new upstream Postiz release.

What it keeps on purpose (these name the real upstream Postiz product, not ours):
  * "Postiz CLI", "Postiz skill"         -> the npm CLI and agent skill published by Postiz
  * "self-hosted Postiz", "Postiz Cloud" -> wording about the upstream hosted service / relay
  * "add Postiz with one click"          -> the official Claude/ChatGPT directory connector
  * anything about the HubSpot app       -> the HubSpot app published by Postiz
  * lowercase "postiz" (package names, URLs, code identifiers)
The AGPL notices and the LICENSE file are not touched.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
NEW = "Coco Schedule"

WORD = re.compile(r"(?<![\w-])Postiz(?![\w-])")
KEEP_PATTERNS = [
    re.compile(r"Postiz (CLI|skill)\b"),
    re.compile(r"self-hosted Postiz"),
    re.compile(r"Postiz Cloud"),
    re.compile(r"add Postiz with one click"),
]
KEEP_LINE = re.compile(r"hubspot|HubSpot|McpRelay|relay", re.I)
KEEP_JSON_KEYS = re.compile(r"^(hubspot_|connector_onboarding_description$|connector_self_hosted_description$)")


def replace_text(text: str) -> str:
    protected = {}

    def protect(m):
        token = f"\u0000{len(protected)}\u0000"
        protected[token] = m.group(0)
        return token

    for pat in KEEP_PATTERNS:
        text = pat.sub(protect, text)
    text = WORD.sub(NEW, text)
    for token, original in protected.items():
        text = text.replace(token, original)
    return text


def rebrand_source(path: Path) -> bool:
    old = path.read_text(encoding="utf-8")
    lines = old.split("\n")
    new_lines = [l if KEEP_LINE.search(l) else replace_text(l) for l in lines]
    new = "\n".join(new_lines)
    if new != old:
        path.write_text(new, encoding="utf-8")
        return True
    return False


JSON_LINE = re.compile(r'^(\s*"([^"]+)"\s*:\s*)(.*)$')


def rebrand_locale(path: Path) -> bool:
    # line based, so the file keeps its exact formatting (and its duplicate keys)
    old = path.read_text(encoding="utf-8")
    out = []
    for line in old.split("\n"):
        m = JSON_LINE.match(line)
        if m and not KEEP_JSON_KEYS.match(m.group(2)):
            line = m.group(1) + replace_text(m.group(3))
        out.append(line)
    new = "\n".join(out)
    if new != old:
        path.write_text(new, encoding="utf-8")
        return True
    return False


# User-visible backend strings (emails, error messages, MCP server name)
BACKEND_FILES = [
    "apps/orchestrator/src/workflows/digest.email.workflow.ts",
    "apps/backend/src/api/routes/no.auth.integrations.controller.ts",
    "libraries/nestjs-libraries/src/database/prisma/users/users.service.ts",
    "libraries/nestjs-libraries/src/database/prisma/organizations/organization.service.ts",
    "libraries/nestjs-libraries/src/integrations/social/facebook.provider.ts",
    "libraries/nestjs-libraries/src/integrations/social/threads.provider.ts",
    "libraries/nestjs-libraries/src/integrations/social/tiktok.business.provider.ts",
    "libraries/nestjs-libraries/src/integrations/social/mastodon.custom.provider.ts",
    "libraries/nestjs-libraries/src/chat/start.mcp.ts",
]


def main() -> None:
    changed = []
    for path in sorted((ROOT / "apps/frontend/src").rglob("*")):
        if path.suffix in {".ts", ".tsx"} and rebrand_source(path):
            changed.append(path)
    for path in sorted((ROOT / "libraries/react-shared-libraries/src/translation/locales").glob("*/translation.json")):
        if rebrand_locale(path):
            changed.append(path)
    for rel in BACKEND_FILES:
        path = ROOT / rel
        if path.exists() and rebrand_source(path):
            changed.append(path)
    for p in changed:
        print("rebranded", p.relative_to(ROOT))
    print(f"{len(changed)} files changed")


if __name__ == "__main__":
    main()
