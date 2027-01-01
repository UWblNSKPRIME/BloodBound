#!/usr/bin/env bash
# Doctor for the verify-bloodbound skill: read-only checks of repo, toolchain,
# assets and helper tools, then `blood check main.blood` (must end with `ok: check`).
set -euo pipefail

REPO="${BLOODBOUND_REPO:-/d/Projects/BloodStarBound/BloodBound}"
BLOOD="${BLOOD_EXE:-/d/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe}"
BLOOD_RUN="${BLOOD_RUN:-/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh}"
ORIGINAL="${ORIGINAL_CPP:-/d/Projects/BloodStarBound/OpenStarbound/source}"
export BLOOD_CACHE_DIR="${BLOOD_CACHE_DIR:-D:\Projects\BloodStarBound\.blood-0.0.30\cache}"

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
for t in bun node python g++; do
  printf 'tool %-6s: %s\n' "$t" "$(command -v "$t" 2>/dev/null || echo missing)"
done
if [ -x "$BLOOD_RUN" ]; then echo "lock wrapper: $BLOOD_RUN"; else echo "lock wrapper: missing (direct blood.exe calls)"; fi
if [ -d "$ORIGINAL" ]; then echo "original C++: present"; else echo "original C++: missing $ORIGINAL"; fi
if [ -d "/d/Steam/steamapps/workshop/content/211820" ]; then echo "workshop: present"; else echo "workshop: missing /d/Steam/steamapps/workshop/content/211820"; fi
if [ -f bloodbound.exe ]; then echo "preview binary: bloodbound.exe sha256 $(sha256sum bloodbound.exe | cut -c1-16)"; else echo "preview binary: missing (build with blood build --release --opt 2 -o bloodbound.exe)"; fi
echo "verify scripts: $(ls .agents/skills/verify-bloodbound/scripts | tr '\n' ' ')"
if [ -x "$BLOOD_RUN" ] && [ -z "${VERIFY_DIRECT:-}" ]; then
  bash "$BLOOD_RUN" "$BLOOD" check main.blood 2>&1 | tail -1
else
  "$BLOOD" check main.blood 2>&1 | tail -1
fi
