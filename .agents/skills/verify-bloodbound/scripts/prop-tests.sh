#!/usr/bin/env bash
# Property-based parser tests: copy main.blood to a scratch probe, append the
# seeded property tests (templates/prop-tests.txt), run a seed sweep on native.
# Usage: prop-tests.sh [seeds=16]
set -euo pipefail
source "$(dirname "$0")/lib.sh"
seeds="${1:-16}"
ev="$(evidence_dir prop-tests)"
probe="$ev/probe"
build_probe "$probe" "$SKILL_DIR/templates/prop-tests.txt"
log="$ev/prop-tests.log"
{
  echo "== property tests $(date -u +%FT%TZ)"
  echo "probe: $probe/probe.blood (main.blood + templates/prop-tests.txt)"
  echo "command: blood test --engine native probe.blood -k 'bloodbound.E232v property' --seeds 0:$seeds"
  ( cd "$probe" && run_blood test --engine native probe.blood -k 'bloodbound.E232v property' --seeds "0:$seeds" )
} 2>&1 | tee "$log"
if grep -q '^ok listed=.*failed=0' "$log"; then
  echo "VERDICT: PASS (evidence: $log)"
else
  echo "VERDICT: FAIL (evidence: $log)"; exit 1
fi
