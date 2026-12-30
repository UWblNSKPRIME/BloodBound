#!/usr/bin/env bash
# Build a scratch probe: main.blood + optional part files, plus package.blood,
# workspace.blood, pkg/ and vendor/ so `blood check` / `blood test` work.
# Usage: build-probe.sh <dir> [part-file ...]
set -euo pipefail
source "$(dirname "$0")/lib.sh"
[ $# -ge 1 ] || { echo "usage: build-probe.sh <dir> [part-file ...]" >&2; exit 2; }
dir="$1"; shift
build_probe "$dir" "$@"
echo "$dir"
