#!/usr/bin/env bash
# Doctor for the verify-bloodbound skill: checks the repo, the Blood toolchain and the cache.
set -euo pipefail

REPO="${BLOODBOUND_REPO:-/d/Projects/BloodStarBound/BloodBound}"
BLOOD="${BLOOD_EXE:-/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe}"
export BLOOD_CACHE_DIR="${BLOOD_CACHE_DIR:-D:\\Projects\\BloodStarBound\\.blood-cache}"

cd "$REPO"
echo "repo: $REPO"
echo "head: $(git rev-parse --short HEAD)"
echo "tree: $(git status --porcelain | wc -l) changed paths"
echo "main.blood: $(wc -l < main.blood) lines, sha256 $(sha256sum main.blood | cut -d' ' -f1)"
if [ ! -x "$BLOOD" ]; then
  echo "blood.exe missing at $BLOOD" >&2
  exit 1
fi
echo "blood: $("$BLOOD" --version 2>/dev/null | head -1 || true)"
echo "cache: $BLOOD_CACHE_DIR"
"$BLOOD" check main.blood 2>&1 | tail -1
