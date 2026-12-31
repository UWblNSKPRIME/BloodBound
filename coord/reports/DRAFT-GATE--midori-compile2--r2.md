# DRAFT-GATE — midori-compile2 — r2

**Verdict: PASS.** HEAD `05ffc40904adb64f9bff8dd17415c29e85056c8d` checks clean and its full native suite is 656/656 green under both blood 0.0.28 (current toolchain) and blood 0.0.23 (previous toolchain).

## Read
- Repo: `D:\Projects\BloodStarBound\BloodBound`, branch `main`, HEAD `05ffc40904adb64f9bff8dd17415c29e85056c8d` (`docs: file wave 4-5 independent verification reports and the BLOO-44 plan`), worktree clean at gate time.
- Recent integration trail: `e6ec37e` E227a r1 (headless audio core, 5 tests); `88e229f` E218 r2 (18 tests); `96234ae` toolchain switch to blood 0.0.28; `6e794c8` E216f (Lua 5.3 parity, 597/597); `c78596a` wave 2 (E217b/E227b/E221b/E222b, 625/625); `1766a66` E225b/E221b fix/E218 wiring (632/632); `5472d27` wave 4 (E221c/E227c, 645/645); `896f0bd` wave 5 (E217c/E222c, 656/656).
- Probe: `/tmp/midori/compile-2/probe/` — `probe.blood` 148,340 lines, md5 `b62784eff4b14518a3e5b23306bf326a`, identical to `git show HEAD:main.blood`; `package.blood`, `workspace.blood`, `pkg/`, `vendor/`, `tests/` copied from HEAD. r1 probe kept at `/tmp/midori/compile-2/probe-r1/`.
- Test declarations in probe: `grep -cE '^\s*test\b' probe.blood` = 656, matching picked=656.
- Compilers: current `/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe` — `blood 0.0.28 (#905363dd, store vintage #b6a0044a)`; previous `/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe` — `blood 0.0.23 (#5451f8f8, store vintage #ce5d0f30)`.
- Wrapper: `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "<compiler>" <args...>`; 0.0.28 runs used dedicated cache `D:\Projects\BloodStarBound\.blood-cache-slots\c2-r2`, 0.0.23 cross-check used the default slot cache.
- Template: `docs/WORKFLOW.md` §7.

## Commands
| Command (cwd `/tmp/midori/compile-2/probe`, via `blood-run.sh`) | Exit | Result | Time |
|---|---|---|---|
| 0.0.28 `check probe.blood` | 0 | `ok: check` | 16 s |
| 0.0.28 `test --engine native probe.blood -k 'bloodbound.E227'` | 0 | picked=15 executed=15 passed=15 failed=0 skipped=0 refused=0 (E227a 5 + E227b 5 + E227c 5) | 8 s |
| 0.0.28 `test --engine native probe.blood` | 0 | picked=656 executed=656 passed=656 failed=0 skipped=0 refused=0 | 82 s |
| 0.0.23 `check probe.blood` | 0 | `ok: check` | 18 s |
| 0.0.23 `test --engine native probe.blood` | 0 | picked=656 executed=656 passed=656 failed=0 skipped=0 refused=0 | 108 s |

## Comparison
| Item | Expected | Actual | Result |
|---|---|---|---|
| check (0.0.28) | ok | `ok: check` | PASS |
| targeted E227 (0.0.28) | 15 pass | 15/15 pass | PASS |
| full suite (0.0.28) | failed=0, 656 picked | 656/656, failed=0 | PASS |
| full suite (0.0.23) | failed=0, 656 picked | 656/656, failed=0 | PASS |
| `grep -cE '^\s*test\b' probe.blood` | = picked | 656 | corroborates picked=656 |

## Independent recomputations
| Input | Expected | Actual | Method |
|---|---|---|---|
| `git show HEAD:main.blood` | md5 match probe copy | `b62784eff4b14518a3e5b23306bf326a` both | `md5sum` |
| Test declarations at HEAD | 656 | 656 | `grep -cE '^\s*test\b' /tmp/midori/compile-2/probe/probe.blood` |
| E227 wave tests at HEAD | 15 | 15 picked, 15 passed | targeted run |

## Deferred / risks
- Gate ran on HEAD `05ffc40`, which is four commits past the E227a integration (`e6ec37e`); recent integration commits already recorded 625/645/656 in their messages and this run confirms 656/656 independently.
- Only `coord/reports/DRAFT-GATE--midori-compile2--r2.md` was written in the shared checkout; no edits to `main.blood`, `coord/*.json`, `wiki/`, `docs/`, `git`.
- 0.0.28 was exercised with `check` + tests only; lint and release build were not part of this job.

## Next step
- ORC can quote 656/656 on both compilers at `05ffc40`. Ping COMPILE-2 (BLOO-28) after the next wave commits for the repeat gate.

## Reproduce
```bash
P=/tmp/midori/compile-2/probe
R=/d/Projects/BloodStarBound/BloodBound
W=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
B28="/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe"
B23="/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe"
mkdir -p "$P" && cd "$R" && git show HEAD:main.blood > "$P/probe.blood" && cp package.blood workspace.blood "$P/" && cp -r pkg vendor tests "$P/"
cd "$P"
export BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-cache-slots\c2-r2'
bash "$W" "$B28" check probe.blood
bash "$W" "$B28" test --engine native probe.blood -k 'bloodbound.E227'
bash "$W" "$B28" test --engine native probe.blood
unset BLOOD_CACHE_DIR
bash "$W" "$B23" check probe.blood
bash "$W" "$B23" test --engine native probe.blood
```
