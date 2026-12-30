#!/usr/bin/env bash
# Shared helpers for the verify-bloodbound scripts. Source it, do not execute it.
set -euo pipefail

REPO="${BLOODBOUND_REPO:-/d/Projects/BloodStarBound/BloodBound}"
BLOOD="${BLOOD_EXE:-/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe}"
BLOOD_RUN="${BLOOD_RUN:-/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh}"
ORIGINAL="${ORIGINAL_CPP:-/d/Projects/BloodStarBound/OpenStarbound/source}"
WORKSHOP="${BLOODBOUND_WORKSHOP:-D:/Steam/steamapps/workshop/content/211820}"
SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Every heavy blood.exe run goes through the machine-wide lock wrapper when it exists.
run_blood() {
  if [ -x "$BLOOD_RUN" ]; then bash "$BLOOD_RUN" "$BLOOD" "$@"; else "$BLOOD" "$@"; fi
}

evidence_dir() {
  local name="$1"
  local d="${VERIFY_EVIDENCE_DIR:-$HOME/.capy/work/verify-bloodbound/$(date -u +%Y%m%dT%H%M%SZ)-$name}"
  mkdir -p "$d"
  echo "$d"
}

# Copy main.blood to a scratch probe and append part files (never inside the repo).
# Result: <dir>/probe.blood plus package.blood, workspace.blood, pkg/ and vendor/.
build_probe() {
  local dir="$1"; shift
  rm -rf "$dir"
  mkdir -p "$dir"
  cp "$REPO/main.blood" "$dir/probe.blood"
  local p
  for p in "$@"; do
    [ -f "$p" ] || { echo "missing part: $p" >&2; return 2; }
    printf '\n' >> "$dir/probe.blood"
    cat "$p" >> "$dir/probe.blood"
  done
  cp "$REPO/package.blood" "$REPO/workspace.blood" "$dir/"
  cp -r "$REPO/pkg" "$dir/pkg"
  cp -r "$REPO/vendor" "$dir/vendor"
}
