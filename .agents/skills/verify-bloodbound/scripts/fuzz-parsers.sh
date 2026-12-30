#!/usr/bin/env bash
# Coverage-guided fuzz of the ported parsers on the VM tape lane:
# JSON, PNG, zstd raw frames, DataStream frames, shell tokenizer, format templates.
# Usage: fuzz-parsers.sh [budget=50|60s]
set -euo pipefail
source "$(dirname "$0")/lib.sh"
budget="${1:-50}"
ev="$(evidence_dir fuzz-parsers)"
probe="$ev/probe"
build_probe "$probe" "$SKILL_DIR/templates/fuzz-tests.txt"
log="$ev/fuzz-parsers.log"
{
  echo "== fuzz parsers $(date -u +%FT%TZ)"
  echo "probe: $probe/probe.blood (main.blood + templates/fuzz-tests.txt)"
  echo "command: blood test --engine vm --fuzz $budget probe.blood -k 'bloodbound.E232v fuzz'"
  ( cd "$probe" && run_blood test --engine vm --fuzz "$budget" probe.blood -k 'bloodbound.E232v fuzz' )
} 2>&1 | tee "$log"
if grep -q '^ok listed=.*failed=0' "$log"; then
  echo "VERDICT: PASS (evidence: $log)"
else
  echo "VERDICT: FAIL (evidence: $log)"; exit 1
fi
