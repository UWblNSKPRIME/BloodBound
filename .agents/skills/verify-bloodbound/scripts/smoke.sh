#!/usr/bin/env bash
# Smoke test: launch the release preview on Workshop assets, validate its output,
# and run the read-only workflow state checker. Add --check to also run blood check.
set -euo pipefail
source "$(dirname "$0")/lib.sh"
ev="$(evidence_dir smoke)"
with_check="${1:-}"
cd "$REPO"

if [ ! -f bloodbound.exe ]; then echo "bloodbound.exe missing: build it first" >&2; exit 1; fi
preview="$ev/preview.log"
set +e
./bloodbound.exe --workshop "$WORKSHOP" > "$preview" 2>&1
code=$?
set -e
sources=$(grep -c '^\[' "$preview" || true)
okline=$(grep 'OK .* sources' "$preview" | head -1 || true)
titlecfg=$(grep 'resolved /interface/windowconfig/title.config' "$preview" | head -1 || true)
titleimg=$(grep 'Loaded /interface/title/starbound.png' "$preview" | head -1 || true)
echo "preview: exit=$code sources=$sources"
echo "preview ok line: ${okline:-MISSING}"
echo "preview title config: ${titlecfg:-MISSING}"
echo "preview title image: ${titleimg:-MISSING}"
smoke_ok=1
[ "$code" -eq 0 ] || smoke_ok=0
[ -n "$okline" ] || smoke_ok=0
[ -n "$titlecfg" ] || smoke_ok=0
[ -n "$titleimg" ] || smoke_ok=0

wf="$ev/workflow-check.log"
set +e
bun scripts/check-workflow.mjs > "$wf" 2>&1
wfcode=$?
set -e
echo "workflow check: exit=$wfcode last=$(tail -1 "$wf")"
[ "$wfcode" -eq 0 ] || smoke_ok=0

if [ "$with_check" = "--check" ]; then
  ck="$ev/check.log"
  set +e
  run_blood check main.blood > "$ck" 2>&1
  ckcode=$?
  set -e
  echo "blood check: exit=$ckcode last=$(tail -1 "$ck")"
  [ "$ckcode" -eq 0 ] || smoke_ok=0
fi

if [ "$smoke_ok" -eq 1 ]; then
  echo "VERDICT: PASS (evidence: $ev)"
else
  echo "VERDICT: FAIL (evidence: $ev)"; exit 1
fi
