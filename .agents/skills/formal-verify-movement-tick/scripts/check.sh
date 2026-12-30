#!/usr/bin/env bash
# Check the movement-tick world-geometry property on the real Blood code.
#
# Usage (from the BloodBound repo root):
#   bash .agents/skills/formal-verify-movement-tick/scripts/check.sh
# Flags:
#   --break-b1     reintroduce the E219d B1 bug (float nextafter-down bound in
#                  mv_limit_f32) in a scratch copy of main.blood before building the
#                  probe (failing-variant demonstration; product code is never touched)
# Scratch: /tmp/midori/formal (override with FVMT_WORK).
set -u

SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
REPO_DIR="$(cd "$SKILL_DIR/../../.." && pwd)"
ORIG_SRC="${ORIG_SRC:-/d/Projects/BloodStarBound/OpenStarbound/source}"
BLOOD_EXE="${BLOOD_EXE:-/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe}"
RUNNER="${BLOOD_RUNNER:-/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh}"
WORK="${FVMT_WORK:-/tmp/midori/formal}"
PROBE="$WORK/probe"
CLANG="${CLANG:-/d/Apps/LLVM/bin/clang++}"
LIMIT_FIX=0
[ "${1:-}" = "--break-b1" ] && LIMIT_FIX=1

w() { cygpath -m "$1"; }
mkdir -p "$WORK"

MAIN_BLOOD="$WORK/main_input.blood"
cp "$REPO_DIR/main.blood" "$MAIN_BLOOD"
if [ "$LIMIT_FIX" = 1 ]; then
  node -e '
    const fs = require("fs");
    const p = process.argv[1];
    let s = fs.readFileSync(p, "utf8");
    const from = "std.f64.from_bits(height.to_f64().to_bits() - 1u64).to_f32()";
    const to = "std.f32.from_bits(height.to_bits() - 1u32)";
    if (!s.includes(from)) { console.error("break-b1: fixed mv_limit_f32 bound not found"); process.exit(3); }
    s = s.replace(from, to);
    fs.writeFileSync(p, s);
  ' "$(w "$MAIN_BLOOD")" || exit 3
  echo "check: --break-b1 applied to scratch copy (mv_limit_f32 bound = float nextafter-down)"
fi

if [ ! -x "$WORK/oracle.exe" ] || [ "$SKILL_DIR/oracle/tick_oracle.cpp" -nt "$WORK/oracle.exe" ]; then
  PATH=/d/Apps/LLVM/bin:$PATH "$CLANG" -std=c++17 -DNDEBUG -ffp-contract=off \
    -I"$(w "$ORIG_SRC")" -I"$(w "$ORIG_SRC/core")" -I"$(w "$ORIG_SRC/extern")" -O1 \
    "$(w "$SKILL_DIR/oracle/tick_oracle.cpp")" -o "$(w "$WORK/oracle.exe")" 2>"$WORK/oracle_build.log" || {
      echo "check: oracle compile failed"; cat "$WORK/oracle_build.log"; exit 2; }
fi

node "$(w "$SKILL_DIR/scripts/gen_cases.mjs")" "$(w "$WORK")" || exit 2
"$WORK/oracle.exe" < "$WORK/cases.txt" > "$WORK/expected.txt" || exit 2

rm -rf "$PROBE"; mkdir -p "$PROBE"
cp "$REPO_DIR/package.blood" "$REPO_DIR/workspace.blood" "$PROBE/"
cp -r "$REPO_DIR/pkg" "$REPO_DIR/vendor" "$PROBE/"
node "$(w "$SKILL_DIR/scripts/make_probe.mjs")" "$(w "$WORK")" "$(w "$MAIN_BLOOD")" "$(w "$PROBE/probe.blood")" || exit 2

( cd "$PROBE" && bash "$RUNNER" "$BLOOD_EXE" test --engine native probe.blood -k 'bloodbound.FVMT' ) 2>&1 | tee "$WORK/check.log"
status=${PIPESTATUS[0]}

if grep -q "failed=0" "$WORK/check.log" && grep -q "passed=" "$WORK/check.log" && [ "$status" = 0 ]; then
  echo "check: PASS (property holds on all generated cases)"
  exit 0
fi

echo "check: FAIL (property violated; see failing cases below)"
node "$(w "$SKILL_DIR/scripts/report_failures.mjs")" "$(w "$WORK")"
exit 1
