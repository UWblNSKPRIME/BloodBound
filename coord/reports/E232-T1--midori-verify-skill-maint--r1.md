# E232-T1 — midori-verify-skill (BLOO-21) — maintenance r1

**Outcome: CHANGED** (feature-map corrections in `.agents/skills/verify-bloodbound/` only; no product code, no git; ORC commits).

Maintenance pass per `maintain-verification-skill`: index hygiene, source coverage per feature file against HEAD `db25684` (main.blood 134 585 lines, 581 tests), then a live pass through doctor, smoke, prop, fuzz, contract-oracle, mutation, bench, gates (check/full tests/lint/preview), dashboard and coord. No product regression found. One first smoke attempt failed its workflow step on sibling dashboard drift (`counters.wiki=288 != 289`); after the DASH rebuild the retry passed, so it is recorded as transient external drift, not a product or map bug.

## Read / snapshot

- HEAD `db25684`; `main.blood` 134 585 lines, SHA256 `0e7bdedbf79b8d4edaeffc9337c23c86e47bbe301e11a334dd9ef7c79d827ef7`, 581 `test "` blocks; 289 wiki pages; 150 reports; tasks 39 (34 done, 4 in_progress at 07:54Z); coord head `d569305` (one coord commit behind git HEAD).
- New since the 2026-12-30 pass: E217a (Lua converters + LuaEntityContext, 119339–121871, 8 tests), E220h (world roles/net deltas, 116435–119339, 18 tests), E221a (PlayerInventory, 121871–123593, 7), E222a (Projectile, 123593–126445, 15), E223a (WorldLayout, 126445–129206, 17), E224a (Quest, 129206–131054, 5), E225a (render command model, 131054–132235, 5), E226 (window/context host, 132235–132645, 2 tests named `test "E226 ..."`), E227a (headless audio, 132645–134585, 5). E232v parts from r1 are not integrated into `main.blood` (0 occurrences).
- Sibling skills now have `SKILL.md`: `.agents/skills/statechart-e220h/`, `.agents/skills/formal-verify-movement-tick/`.

## Index hygiene

- `features/README.md` links → 10 sibling feature files, all present, no dead/duplicate entries (`bun scripts/check-workflow.mjs` validates feature links and passed `ok: workflow check (0 errors, 3 warnings)` at 07:54Z).
- README descriptions updated for E220h, E223a and the 2026-12-31 waves.

## Per feature: source coverage and live result

| Feature file | Source | Live | Evidence / notes |
|---|---|---|---|
| `gates-and-tests.md` | drift fixed: test count 516→581, full-run line, lint note, preview-binary sha/size (7393ec9e…, 851 456 B; historical rows kept) | verified | doctor `ok: check`; full suite `picked=581 passed=581 failed=0`; lint `0` `: error lint`; targeted `-k E220h -k E223a` 35/35; preview via smoke. Release build not re-run (binary unchanged, DCE). Logs: `/tmp/midori/verify-skill/evidence/maint-live-{a,b}.log`, `maint-targeted.log` |
| `preview-workshop.md` | ok (102 sources, title config + image lines unchanged) | verified | `smoke.sh` at 07:54Z: exit 0, sources=102, `OK 102 sources, resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`; evidence `~/.capy/work/verify-bloodbound/20261231T075427Z-smoke/` |
| `dashboard.md` | drift fixed: build-summary and snapshot counters refreshed (tasks 34/39, stages 31/36, wiki 289, reports 150, ready 1, waiting 0); live-server note | verified | `dash-check.mjs`: `snapshot: tasks 39 done 34 reports 150 nextSteps 4 leaseTtlMin 30 ready 1 waiting 0`, `inline client scripts parsed ok: 1 of 2`; live server HTTP 200; build not re-run (DASH-owned file); evidence `~/.capy/work/verify-bloodbound/20261231T075354Z-maint-static/` |
| `coord-pipeline.md` | drift fixed: task counts 27/10 at 07:44Z (34/4 at 07:54Z), E220-T1 current wave line, action-log example (`implement E227-T1 in_progress`), head lag `d569305` vs `db25684` | verified | python queries recorded in `maint-static.log` |
| `value-modules.md` | drift fixed: 581 tests, 581 full-run line, 289 wiki pages, recent-wave line map + wiki pages (E217a, E221a, E222a, E223a, E224a, E225a, E226, E227a) | verified | full suite 581/581 covers all waves; targeted E220h+E223a 35/35 |
| `world-generation.md` | drift fixed: section line numbers on `db25684`; added `world-layout` E223a and `wiki/m13u-world-layout.md` | verified | targeted `-k 'bloodbound.E223a'` 17/17 inside the 35/35 run; full suite |
| `entities-ai.md` | drift fixed: E220g closed, E220h added (18 tests, `wsv_*`/`wcl_*`), updated line map (`73300`–`119339`), per-wave test counts, reports list, wiki pages, snapshot note | verified | targeted `-k 'bloodbound.E220h'` 18/18 inside the 35/35 run; full suite |
| `verification-scripts.md` | ok (no change needed; scripts/templates unchanged) | verified | `prop-tests.sh` 4/4 × 16 seeds; `fuzz-parsers.sh` 4/4 × 50 (edges 521/1479/273/156); `contract-oracle.sh` 24 vectors, 1/1; `mutation-test.sh` killed=4 survived=0; `bench-parsers.sh` 4 rows (json 1773 ns, png 20.17 ms, shell 121 µs, zstd 1.42 µs); evidence dirs `~/.capy/work/verify-bloodbound/20261231T07441{1,5}Z-*`, `…074520Z-contract-oracle/`, `…074547Z-mutation/`, `…074708Z-bench-parsers/` |
| `test-matrix.md` | drift fixed: snapshot HEAD `db25684`, 581 tests, formal-verification row updated with the two sibling `SKILL.md` files and the E232 formal report | verified | full suite + script runs + `maint-static.log`; no status change in other rows (coverage, penetration, soak, monitoring still missing/deferred; not papered over) |
| `threat-model-lua-ffi.md` | ok: cited lines still correct (`live_safe` 63827, `live_lua_decode` 63975, `live_lua53_patch` 64678, `lua53_shim.c:29 luaL_openlibs`) | verified (source check + existing tests) | grep evidence in this pass; E216/E218 blocks pass in the 581-test run; the documented `luaL_openlibs` sandbox gap remains a product-parity note for ORC/E216, unchanged |

## Commands and results

| Command | Result |
|---|---|
| `bash .agents/skills/verify-bloodbound/scripts/doctor.sh` | exit 0; `ok: check`; HEAD `db25684`, 134 585 lines, sha `0e7bdedb…`, preview sha `7393ec9e…`, wrapper + tools + assets present |
| `bash .agents/skills/verify-bloodbound/scripts/smoke.sh` | first run: preview PASS, workflow FAIL (sibling dashboard drift); retry after DASH rebuild: `VERDICT: PASS`, workflow `ok: workflow check (0 errors, 3 warnings)` |
| `bash .agents/skills/verify-bloodbound/scripts/prop-tests.sh 16` | `ok listed=0 picked=4 executed=4 passed=4 failed=0`, `VERDICT: PASS` |
| `bash .agents/skills/verify-bloodbound/scripts/fuzz-parsers.sh 50` | 4 tests `pass cases=50`, `failed=0`, `VERDICT: PASS` |
| `bash .agents/skills/verify-bloodbound/scripts/contract-oracle.sh` | 24 vectors, `picked=1 passed=1 failed=0`, `VERDICT: PASS` |
| `bash .agents/skills/verify-bloodbound/scripts/mutation-test.sh` | `KILLED` ×4, `summary: killed=4 survived=0 invalid=0` |
| `bash .agents/skills/verify-bloodbound/scripts/bench-parsers.sh 10` | 4 benchmark rows, `VERDICT: PASS` |
| `blood-run.sh blood.exe test --engine native main.blood` | `ok listed=0 picked=581 executed=581 passed=581 failed=0 skipped=0 refused=0`, exit 0 |
| `blood-run.sh blood.exe test --engine native main.blood -k 'bloodbound.E220h' -k 'bloodbound.E223a'` | `picked=35 executed=35 passed=35 failed=0`, exit 0 |
| `blood-run.sh blood.exe lint main.blood` | exit 1 (warnings), `grep -c ': error lint'` = `0` |
| `bun .agents/skills/verify-bloodbound/scripts/dash-check.mjs coord/dashboard/index.html` | snapshot tasks 39 done 34 reports 150, inline scripts 1 of 2 |
| `bun scripts/check-workflow.mjs` | `ok: workflow check (0 errors, 3 warnings)` (dashboard matched after DASH rebuild) |
| coord queries (`tasks.json`, `action-log.jsonl`, `git rev-parse`, `curl 127.0.0.1:7317`) | tasks 39/34/4, last action `implement E227-T1 in_progress`, coord head `d569305` vs HEAD `db25684`, dashboard HTTP 200 |

## Files changed (skill dir only + this report)

- `features/coord-pipeline.md`, `features/dashboard.md`, `features/value-modules.md`, `features/world-generation.md`, `features/entities-ai.md`, `features/gates-and-tests.md`, `features/test-matrix.md`, `features/README.md`
- no script/template changes were needed; `scripts/*`, `templates/*`, `SKILL.md` unchanged this pass
- this report

## Deferred / risks

- Coord/dashboard numbers move while release waves close; the feature files now record the snapshot they were checked on and tell the reader to record actual counters.
- Adding this report itself increments `coord/reports` (150→151), so `bun scripts/check-workflow.mjs` reports `dashboard: snapshot counters.reports=150 != actual 151` until DASH rebuilds `coord/dashboard/index.html`; that is an expected coordination step, not a verification failure.
- `bloodbound.exe` was not rebuilt in this pass (sha unchanged `7393ec9e…`, DCE); the release-build gate was verified on the previous snapshot only.
- The Lua FFI sandbox parity gap (`luaL_openlibs` opens `io`/`os`/`package`/`debug`) remains open for ORC/E216; the threat model documents it and was not changed.
- E232v probe parts (`bloodbound.E232v` / `v232_` / `bench_v232`) are still not integrated in `main.blood`; the verification scripts build them into scratch probes, so the map stays honest about that.

## Next step

ORC: commit the corrected feature files with the next coord commit; re-run `scripts/smoke.sh` + `bun scripts/check-workflow.mjs` after the dashboard rebuild at release close; decide on the `luaL_openlibs` sandbox parity item and on integrating the E232v parts.
