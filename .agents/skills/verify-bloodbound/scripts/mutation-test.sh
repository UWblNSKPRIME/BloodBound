#!/usr/bin/env bash
# Mutation testing: for each row in templates/mutants.tsv, apply one known-bad
# edit to a scratch probe copy of main.blood and run the targeted tests.
# KILLED = tests fail; SURVIVED = tests pass (coverage gap); INVALID = no compile.
set -euo pipefail
source "$(dirname "$0")/lib.sh"
ev="$(evidence_dir mutation)"
tsv="$ev/mutation.tsv"
printf 'mutant\tfilter\tresult\tlog\n' > "$tsv"

mutate() {
  python - "$1" "$2" "$3" <<'PY'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p, encoding="utf-8", newline="").read()
n = s.count(old)
if n != 1:
    print(f"target not unique ({n} matches)")
    sys.exit(3)
open(p, "w", encoding="utf-8", newline="").write(s.replace(old, new, 1))
PY
}

killed=0; survived=0; invalid=0
while IFS=$'\t' read -r id filter old new; do
  [ -n "$id" ] || continue
  probe="$ev/probe-$id"
  build_probe "$probe"
  log="$ev/mutation-$id.log"
  if ! mutate "$(cygpath -m "$probe/probe.blood")" "$old" "$new" > "$ev/mutation-$id.patch" 2>&1; then
    echo "INVALID $id: $(cat "$ev/mutation-$id.patch")"
    printf '%s\t%s\t%s\t%s\n' "$id" "$filter" "invalid" "$log" >> "$tsv"
    invalid=$((invalid+1)); continue
  fi
  set +e
  ( cd "$probe" && run_blood test --engine native probe.blood -k "$filter" ) > "$log" 2>&1
  code=$?
  set -e
  if grep -q '^ok listed=.*failed=0' "$log"; then
    result="SURVIVED"; survived=$((survived+1))
  elif grep -qE '^listed=.*failed=[1-9]' "$log"; then
    result="KILLED"; killed=$((killed+1))
  else
    result="INVALID"; invalid=$((invalid+1))
  fi
  echo "$result $id (filter=$filter, exit=$code)"
  grep -E '^(ok|failed|refused|error|\[check\])' "$log" | tail -3 || true
  printf '%s\t%s\t%s\t%s\n' "$id" "$filter" "$result" "$log" >> "$tsv"
done < "$SKILL_DIR/templates/mutants.tsv"
echo "summary: killed=$killed survived=$survived invalid=$invalid (evidence: $tsv)"
[ "$survived" -eq 0 ] || exit 1
