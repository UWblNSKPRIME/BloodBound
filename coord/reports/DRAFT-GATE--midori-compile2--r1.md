# DRAFT-GATE — midori-compile2 — r1

**Verdict: PASS.** HEAD `707eced40c73b85b69345f9613fe304674e00f93` checks clean and its full native suite is 547/547 green on blood 0.0.23.

## Read
- Repo: `D:\Projects\BloodStarBound\BloodBound`, branch `main`, HEAD `707eced40c73b85b69345f9613fe304674e00f93`.
- HEAD history: `707eced` E222a r1 (Projectile value core, 15 tests); `4d46a3f` E221a r1 (PlayerInventory value core, 7 tests); `dabb316` E217a r1 (Lua converters + LuaEntityContext, 8 tests); `81cb45a` E219d r2 fix (yclamp B1); `6d31704` E220h r13 (World roles and net deltas, wsv_*/wcl_*, 18 tests).
- Probe: `/tmp/midori/compile-2/probe/` with `probe.blood` (126,443 lines, md5 `6c6e7e704a7aa7a8692a892ddec171bc`) taken from `git show HEAD:main.blood` (md5 identical), plus `package.blood`, `workspace.blood`, `pkg/`, `vendor/`, `tests/` copied from HEAD.
- Compiler: `/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe` — `blood 0.0.23 (#5451f8f8, store vintage #ce5d0f30)`.
- Wrapper: `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "<compiler>" <args...>` (2 slots, per-slot cache under `D:\Projects\BloodStarBound\.blood-cache-slots\slotN`).
- Template: `docs/WORKFLOW.md` §7.

## Commands
| Command (all via the lock wrapper, cwd `/tmp/midori/compile-2/probe`) | Exit | Result | Time |
|---|---|---|---|
| `check probe.blood` | 0 | `ok: check` | 16 s |
| `test --engine native probe.blood -k 'bloodbound.E217' -k 'bloodbound.E221' -k 'bloodbound.E224'` | 0 | picked=15 executed=15 passed=15 failed=0 skipped=0 refused=0 | 24 s |
| `test --engine native probe.blood -k 'bloodbound.E217'` | 0 | picked=8 executed=8 passed=8 failed=0 skipped=0 refused=0 | 18 s |
| `test --engine native probe.blood -k 'bloodbound.E221'` | 0 | picked=7 executed=7 passed=7 failed=0 skipped=0 refused=0 | 17 s |
| `test --engine native probe.blood -k 'bloodbound.E222'` | 0 | picked=15 executed=15 passed=15 failed=0 skipped=0 refused=0 | 17 s |
| `test --engine native probe.blood -k 'bloodbound.E224'` | 2 | `refused bloodbound.E224: no matching tests` — picked=0 refused=1 | 1 s |
| `test --engine native probe.blood` (full suite) | 0 | picked=547 executed=547 passed=547 failed=0 skipped=0 refused=0 | 99 s |

## Comparison
| Item | Expected | Actual | Result |
|---|---|---|---|
| `check probe.blood` | ok | `ok: check` | PASS |
| E217 targeted | all pass | 8/8 pass | PASS |
| E221 targeted | all pass | 7/7 pass | PASS |
| E224 targeted | (draft, not in main.blood) | 0 picked, refused=1 | expected absent |
| Full suite | failed=0, 664+ picked | failed=0, 547 picked, 547 passed | PASS on failed=0; count is 547, not 664+ |
| `grep -cE '^\s*test "|^\s*test\b' probe.blood` | = picked | 547 | corroborates picked=547 |

Notes on the 547 count: the count is exactly the number of `test "..."` declarations in `probe.blood` at HEAD (grep count 547, matching the runner's `picked=547`). The brief's "664+" figure does not match HEAD `707eced`; the earlier 0.0.28 trial (516 tests) and the E224a sandbox full run (503) were recorded before the E221a/E222a merges, so 547 is the current integrated total. Nothing was skipped or filtered out (`picked == executed == passed`).

## Independent recomputations
| Input | Expected | Actual | Method |
|---|---|---|---|
| `git show HEAD:main.blood` | md5 match probe copy | `6c6e7e704a7aa7a8692a892ddec171bc` both | `md5sum` |
| Test declarations at HEAD | 547 | 547 | `grep -cE '^\s*test\b' /tmp/midori/compile-2/probe/probe.blood` |
| E224 in main.blood | absent (draft waiting) | `refused bloodbound.E224: no matching tests` | targeted run |

## Deferred / risks
- E224a is not integrated at HEAD; its targeted `-k bloodbound.E224` run returns exit 2 / refused=1 by design. No failure is recorded against the wave; re-run once ORC integrates it.
- The full-suite count at HEAD is 547, not 664+; the brief's expected figure should be updated to 547 (or the later integrated count once E224a lands).
- Shared checkout touched only by this report (`coord/reports/DRAFT-GATE--midori-compile2--r1.md`); no edits to `main.blood`, `coord/*.json`, `wiki/`, `docs/`, `git`.

## Next step
- ORC can quote 547/547 green at `707eced` as the PRE-E224a baseline. Ping COMPILE-2 (BLOO-28) after E224a integration to repeat `check` + targeted + full gates through `blood-run.sh`.

## Reproduce
```bash
P=/tmp/midori/compile-2/probe
R=/d/Projects/BloodStarBound/BloodBound
W=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
B="/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe"
mkdir -p "$P" && cd "$R" && git show HEAD:main.blood > "$P/probe.blood" && cp package.blood workspace.blood "$P/" && cp -r pkg vendor tests "$P/"
cd "$P"
bash "$W" "$B" check probe.blood
bash "$W" "$B" test --engine native probe.blood -k 'bloodbound.E217' -k 'bloodbound.E221' -k 'bloodbound.E224'
bash "$W" "$B" test --engine native probe.blood -k 'bloodbound.E219'
bash "$W" "$B" test --engine native probe.blood
```
