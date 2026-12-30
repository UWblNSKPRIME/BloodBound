#!/usr/bin/env bash
# Parser benchmarks: append the bench_v232_* functions to a scratch probe and
# run the Blood benchmark harness. Usage: bench-parsers.sh [samples=10]
set -euo pipefail
source "$(dirname "$0")/lib.sh"
samples="${1:-10}"
ev="$(evidence_dir bench-parsers)"
probe="$ev/probe"
build_probe "$probe" "$SKILL_DIR/templates/bench-parsers.txt"
log="$ev/bench-parsers.log"
{
  echo "== parser benchmarks $(date -u +%FT%TZ)"
  echo "probe: $probe/probe.blood (main.blood + templates/bench-parsers.txt)"
  echo "command: blood bench probe.blood -k v232 --samples $samples"
  ( cd "$probe" && run_blood bench probe.blood -k v232 --samples "$samples" )
} 2>&1 | tee "$log"
if grep -q 'bench_v232_' "$log"; then
  echo "VERDICT: PASS (evidence: $log)"
else
  echo "VERDICT: FAIL (evidence: $log)"; exit 1
fi
