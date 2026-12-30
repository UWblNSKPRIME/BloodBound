#!/bin/sh
# Rerun every TLC check and chart for the E220h model.
# Usage: sh run-all.sh [OUT_PARENT]   (OUT_PARENT must not exist yet)
set -eu
OUT="${1:-/tmp/midori/statechart/run}"
case "$OUT" in /*) OUT="$(cygpath -m "$OUT" 2>/dev/null || echo "$OUT")" ;; esac
SC="${STATECHART_TS:-C:/Users/freska/.capy/drive/user-hoshino-takanashi/skills/statechart/scripts/statechart.ts}"
: "${TLA2TOOLS:=D:\\Projects\\BloodStarBound\\.tools\\tla\\tla2tools.jar}"
: "${JAVA:=C:\\Program Files\\Eclipse Adoptium\\jdk-17.0.20.101-hotspot\\bin\\java.exe}"
export TLA2TOOLS JAVA
cd "$(dirname "$0")"
run() { node --disable-warning=ExperimentalWarning "$SC" "$@"; }
mkdir -p "$OUT"
run E220h.tla --config E220hOrdered.cfg          --out "$OUT/ordered"
run E220h.tla --config E220hOrderedStrong.cfg    --out "$OUT/ordered-strong"
run E220h.tla --config OrderedReplication.cfg --view view-replication.mjs --out "$OUT/replication"
run E220h.tla --config OrderedRoles.cfg       --view view-roles.mjs       --out "$OUT/roles"
run E220h.tla --config E220hReorder.cfg        --view view-fault.mjs       --out "$OUT/reorder" || [ $? -eq 1 ]
run E220h.tla --config E220hStaleReconnect.cfg --view view-fault.mjs       --out "$OUT/stale-reconnect" || [ $? -eq 1 ]
