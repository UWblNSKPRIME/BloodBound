# E232-T1 — midori-verify-skill (BLOO-21) — r1

**Verdict: PASS (skill-only; no product code changed).** The verification skill (`.agents/skills/verify-bloodbound/`) now maps the full testing matrix, ships runnable fuzz/property/mutation/oracle/smoke/benchmark scripts, and every one of them was executed once with its real output recorded below.

## Read

- `BloodBound/AGENTS.md` (agent contract, gates, stop rules)
- `BloodBound/docs/WORKFLOW.md` §3 roles/write rights, §7 report template, §10 constraints
- `~/.capy/drive/user-hoshino-takanashi/skills/create-verification-skill/SKILL.md`
- existing skill: `.agents/skills/verify-bloodbound/SKILL.md`, `features/*.md`, `scripts/doctor.sh`, `scripts/dash-check.mjs`
- `coord/status-board.md`, `coord/reports/E232-T1--freecode-rcn-04--r1.md`, `coord/reports/E216-T1--ver-lua53--r1.md`
- `main.blood` parser/model functions cited in the tests: `star_json_parse*` (`7968-8150`), `sj_decode`/`sj_trim_ws` (`7960-7995`), `png_read`/`png_write`/`live_png` (`10742-11160`, `64912`), `zstd_decompress`/`zstd_compress` (`14795-15095`), `ds_parse_frames` (`14530`), `shp_tokenize` (`38599-38620`), `fmt_format` (`12069`), `asrc_pak_new`/`asrc_pak_read` (`43181-43196`), `live_safe`/`live_allowed`/`live_scan` (`63824-63853`), `live_lua53_patch` (`64678`), Lua53 externs (`64211-64223`)
- `vendor/lua53/lua53_shim.c` (`29 luaL_openlibs`, `50-58 lua53_dofile`), `package.blood:6-12` (FFI symbols, lua53 c_sources)
- `.blood/pak.md`, `.blood/png.md`, `.blood/runtime.txt`, `.blood/lua*` probe notes
- sibling skills (read-only): `.agents/skills/statechart-e220h/` (TLA+ model), `.agents/skills/formal-verify-movement-tick/` (C++ oracle + cases)

Snapshot during the runs: HEAD `6d31704`, `main.blood` 119 337 lines, SHA256 `7a1c298b1f9ab37504439cecd4d3c210850fea658be03d5c008ad51af9ea795e`, 516 `test "` blocks (`doctor.sh` output; `main.blood` moved to `dabb316` / 123 591 lines / 532 tests later while ORC integrated other parts — the scripts read `main.blood` fresh on every run, so re-run them on the final snapshot).

## Comparison — full testing matrix

Status vocabulary: `exists` (how to run, where), `partial`, `missing`, `N/A` (why), `deferred` (reason).

### Pre-production

| Test type | Status | Where / how to run | Gap | Next step |
|---|---|---|---|---|
| unit | exists | 516 `test "…"` blocks in `main.blood`; `blood.exe test --engine native main.blood` (`-k 'bloodbound.E220'`), wrapped by `blood-run.sh` | one 7 MB file, full compile per run | keep per-wave prefixes, targeted for drafts |
| functional | partial | module-level functional tests + `scripts/smoke.sh` preview; no game loop yet (E231) | no end-to-end playable path | functional script when E231 lands |
| component | partial | per-module value-model tests with injected seams (E220*, E215, E218, Lua `provide { Lua53 }`) | no standalone component surface | keep seam tests |
| fuzz | exists | **new** `scripts/fuzz-parsers.sh 50` (`blood test --engine vm --fuzz` over JSON/PNG/zstd/DataStream/shell/format) | parser set only, not a gate | add each found seed as a regression to `tests1.blood` |
| property-based | exists | **new** `scripts/prop-tests.sh 16` (seeded `(seed: u64)` tests + `--seeds 0:16`) | small property set | extend to collision/entity models |
| formal verification | partial | `.agents/skills/statechart-e220h` TLA+/TLC + reports, `.agents/skills/formal-verify-movement-tick` oracle, `coord/reports/E220-T1--midori-statechart--r1.md` | not in gates; sibling skill file state in flux | run TLA checks at wave close |
| static analysis | exists | `blood check main.blood` (typecheck + ownership) | `blood lint` ~32k warnings untriaged | classify lint warnings |
| mutation | partial → **exists (new, small set)** | verifier ad hoc probes; **new** `scripts/mutation-test.sh` (4 mutants) | 4 mutants only, no score | add one mutant per closed wave |
| coverage | missing | no coverage instrumentation; counts via `blood test --list` + wiki line maps | no line/branch metric | evaluate tooling; add to matrix |
| benchmark | exists | `D:\Projects\BloodStarBound\bench-lighting` (C++ vs Blood scene, `wiki/m09-lighting.md`); **new** `scripts/bench-parsers.sh 10` (`blood bench`) | no threshold gate | record medians per wave |
| contract | exists | verifier C++ oracles (E212/E213/E215/E219); **new** `scripts/contract-oracle.sh` (original `StarMathCommon.hpp` compiled by g++, 24 vectors) | per-wave ad hoc | run before each ACCEPT |
| lint | exists | `blood lint main.blood` gate: 0 `: error lint` lines | warnings tolerated | see static analysis |
| acceptance | exists | independent verifier `ACCEPT` per wave (WORKFLOW §8–§9) | manual | keep verifier report per wave |
| regression | exists | per-wave tests + `r2 blocker regressions` blocks, `coord/reports/*ver*` | no bisect automation | regression block per blocker |
| smoke | exists | **new** `scripts/smoke.sh` (preview + workflow check), `scripts/doctor.sh` | preview is the only runtime smoke target | add `--check` at closeout |
| usability | N/A | no interactive product UI/CLI yet | — | re-evaluate at E231/E228 |
| UI/UX | deferred | E225 headless render/UI, E226 GPU/window, E228 screens | surfaces absent | drive E225/E228 when they land |
| penetration | missing | no live network/server surface yet | Lua FFI/mod boundary only threat-modeled | pen-test after E229 |
| threat modeling | exists | **new** `features/threat-model-lua-ffi.md` (Lua FFI + mod loading boundaries, controls, gaps) | one boundary | extend to network/world (E229/E230) |
| performance | partial | bench-lighting, E218 PNG timings (`.blood/png.md`), `scripts/bench-parsers.sh` | no perf gate | adopt `benchmark-checklist` before claims |

### Deploy

| Test type | Status | Where / how to run | Gap | Next step |
|---|---|---|---|---|
| integration | partial | ORC appends parts into `main.blood`, full suite + preview; single-file integration is real | no deploy pipeline/target | E232 integration run |
| tap compare | partial | C++ oracle recomputation per wave + `scripts/contract-oracle.sh` | no record/replay traffic tap | golden-vector compare per module |
| load | N/A | no network service (E229/E230 deferred) | — | load test the server when it exists |
| shadowing | N/A | no production deployment | — | — |
| config | partial | preview resolves `title.config`; mod/config patches tested (E216/E218) | no env/config matrix | config matrix for Workshop mods |
| soak | deferred | preview exits immediately; no long-running entry | no runtime loop | soak E231/E230 when available |

### Release

| Test type | Status | Where / how to run | Gap | Next step |
|---|---|---|---|---|
| canarying | N/A | no release channel; local binary only | — | add when a release process exists |
| monitoring | missing | no telemetry; preview prints a few lines | no runtime metrics | structured logs in E231 |
| traffic shaping | N/A | no network service | — | with E229 |
| feature flagging | missing | none | not needed yet | re-evaluate at release |
| exception tracking | partial | errors as values + exact error-string tests; no crash reporter/minidump | no crash capture | minidump/panic log in E231 |

### Post-release

| Test type | Status | Where / how to run | Gap | Next step |
|---|---|---|---|---|
| teeing | N/A | no live traffic | — | — |
| profiling | partial | `blood profile` available (`blood guide perf`); no recorded profile | no saved profile evidence | profile PNG/JSON hot paths |
| logs/events | partial | preview log lines; `std.Log`/fmt models tested (E49) | no structured event log | event log in E231 |
| chaos | missing | fault injection only inside seam tests | no chaos run | inject I/O errors in E218 adapter tests |
| monitoring (post-release) | missing | same as release monitoring | no deployed runtime | with release process |
| A/B | N/A | no variants/users | — | — |
| tracing | partial | `blood test --trace` on VM cases; no distributed tracing | no runtime tracing | with network E229/E230 |
| dynamic exploration | partial | VM fuzz lane + ad hoc verifier exploration | not systematic | seed corpus from fuzz findings |
| real user monitoring | N/A | no users/release | — | — |
| auditing | partial | `coord/action-log.jsonl`, `docs/decisions.tsv`, `scripts/check-workflow.mjs`, verifier reports, new threat model | no security audit | audit at release gate |
| oncall experience | N/A | no production deployment/on-call | — | runbook with E231 |

The same table lives in `.agents/skills/verify-bloodbound/features/test-matrix.md` for cold agents.

## Independent recomputations

- **Property tests** (native, 16 seeds × 4 tests, 64 cases): JSON parse→encode→parse stability on random value trees + byte mutations; PNG write→read round-trip (w×h×pf 0/1 random pixels) + 6 bit-flips per case; zstd raw-frame round-trip + limit rejection (`n>1`) + byte flip; DataStream frames / shell tokenizer / format templates on random inputs + pak model bounds. Result: `ok listed=0 picked=4 executed=4 passed=4 failed=0 skipped=0 refused=0`.
- **Fuzz** (VM tape, 50 candidates each): `json parser` corpus=6 edges=521, `png decoder` corpus=17 edges=1476, `shell format datastream` corpus=4 edges=274, `zstd raw frame` corpus=2 edges=156 — all pass, no traps, round-trip assertions hold.
- **Contract oracle**: original `OpenStarbound/source/core/StarMathCommon.hpp` compiled with g++ 15.2 (`-std=c++17`), 24 vectors for `pmod`, `pfmod`, `wrapDiff`, `wrapDiffF`, `clampMagnitude`, `constrainAngle`, `approach`; generated Blood assertions (`v232_oracle_near` tolerance 1e-9) → `ok listed=0 picked=1 executed=1 passed=1 failed=0`.
- **Mutation probes** (probe copy, no repo edit): pmod negative (`if r < 0 { r }`), pfmod offset (`+ 1.0`), `live_safe` dot-dot check removed, zstd checksum comparison disabled → all 4 fail their targeted tests (`KILLED`), summary `killed=4 survived=0 invalid=0`.
- **Benchmarks** (blood bench, -O3, 10 samples): json parse 2024.2 ns/iter (p95 2715.6), png roundtrip 32 779 600 ns/iter (p95 89 730 900), shell tokenize 148 130 ns/iter (p95 328 463), zstd raw frame 1584.9 ns/iter (p95 3126.6); peak RSS 3.6–4.4 MiB. Local device numbers, not a gate.
- **Threat model**: `vendor/lua53/lua53_shim.c:29` opens all Lua stdlibs (`luaL_openlibs`) while the original StarLua safe mode prunes `io`/`os`/`package`/`debug` (E216 verifier report `E216-T1--ver-lua53--r1.md:65`); `lua53_dofile` exists in the shim (`:50-58`) but is not in the Blood extern surface (`main.blood:64211-64223`); path filter `live_safe` (`63827`) rejects `..`, control chars, `\`, `:` and is covered by the mutation probe.

## Commands

| Command | Result |
|---|---|
| `bash .agents/skills/verify-bloodbound/scripts/doctor.sh` | exit 0; `ok: check`; prints repo, HEAD `6d31704`, 119 337 lines sha `7a1c298b…`, blood 0.0.23, bun/node/python/g++, lock wrapper, original C++, workshop, preview sha `7393ec9e…`, script list |
| `bash .agents/skills/verify-bloodbound/scripts/build-probe.sh /tmp/midori/verify-skill/direct-probe .agents/skills/verify-bloodbound/templates/prop-tests.txt` | exit 0; prints probe dir; `package.blood pkg probe.blood vendor workspace.blood` present |
| `bash .agents/skills/verify-bloodbound/scripts/prop-tests.sh 16` | exit 0; `ok listed=0 picked=4 executed=4 passed=4 failed=0 skipped=0 refused=0`; `VERDICT: PASS` (evidence `~/.capy/work/verify-bloodbound/20261230T191519Z-prop-tests/`) |
| `bash .agents/skills/verify-bloodbound/scripts/fuzz-parsers.sh 50` | exit 0; 4 tests × `pass cases=50`, `ok listed=0 picked=4 executed=4 passed=4 failed=0 …`; `VERDICT: PASS` (evidence `…/20261230T191519Z-fuzz-parsers/`) |
| `bash .agents/skills/verify-bloodbound/scripts/contract-oracle.sh` | exit 0; `oracle: …/oracle.exe (24 vectors)`, `generated 24 assertions`, `ok listed=0 picked=1 executed=1 passed=1 failed=0`; `VERDICT: PASS` (evidence `…/20261230T194139Z-contract-oracle/`) |
| `bash .agents/skills/verify-bloodbound/scripts/mutation-test.sh` | exit 0; `KILLED` ×4, `summary: killed=4 survived=0 invalid=0` (evidence `…/20261230T201138Z-mutation/mutation.tsv`) |
| `bash .agents/skills/verify-bloodbound/scripts/bench-parsers.sh 10` | exit 0; 4 benchmark rows + `bench: 4 benchmarks (-O3)`; `VERDICT: PASS` (evidence `…/20261230T191938Z-bench-parsers/`) |
| `bash .agents/skills/verify-bloodbound/scripts/smoke.sh` | preview part PASS (`exit=0`, `sources=102`, `OK 102 sources, resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`); workflow check exits 1 on **sibling-owned** errors (see risks); `VERDICT: FAIL` at that moment (evidence `…/20261230T201144Z-smoke/`) |
| `bun scripts/check-workflow.mjs` (from `BloodBound`) | exit 1 at report time; errors: `dashboard: snapshot counters.reports=135 != actual 139` / `wiki=284 != 285` / `log=190 != 191` (DASH rebuild) and `skills: .agents\skills\statechart-e220h\SKILL.md is missing` (BLOO-23). No error references `verify-bloodbound`; its frontmatter and feature links resolve |

Fix iteration notes: the first prop run caught a test-side edge (`limit = n - 1 = 0` means unlimited in `zstd_decompress`) — fixed in the template (`if n > 1u64`); the first mutation run misclassified killed mutants (failed output has no `ok ` prefix) and `m4` used the wrong filter (`E215` did not match the `M25c` corrupt-checksum test) — fixed in `mutation-test.sh` and `templates/mutants.tsv`; `contract-oracle.sh` and the mutation helper now pass Windows paths via `cygpath -m` to g++/Python.

## Files changed (all inside `.agents/skills/verify-bloodbound/` unless noted)

- rewritten `SKILL.md` (Launch / Doctor / Drive / Evidence / Cleanup / Helpers sections; cold-agent recipe for every script and surface)
- new `features/verification-scripts.md`, `features/test-matrix.md`, `features/threat-model-lua-ffi.md`
- updated `features/README.md` (3 new links) and `features/gates-and-tests.md` (lock wrapper, actual test counts, scripts pointer)
- new scripts: `lib.sh`, `build-probe.sh`, `prop-tests.sh`, `fuzz-parsers.sh`, `mutation-test.sh`, `contract-oracle.sh`, `smoke.sh`, `bench-parsers.sh`
- updated `scripts/doctor.sh` (tools, wrapper, original, workshop, preview sha, script list; check via wrapper; still ends `ok: check`)
- new templates: `templates/prop-tests.txt`, `templates/fuzz-tests.txt`, `templates/bench-parsers.txt`, `templates/mutants.tsv`, `templates/oracle.cpp`
- handoff parts for ORC: `/tmp/midori/verify-skill/parts/impl1.blood` (`bench_v232_*`), `tests1.blood` (`bloodbound.E232v property …`, native), `fuzz1.blood` (`bloodbound.E232v fuzz …`, VM only); probe `/tmp/midori/verify-skill/probe` (one `probe.blood` + `package.blood`, `workspace.blood`, `pkg/`, `vendor/`)
- this report

No changes to `main.blood`, `coord/*` (except this report), `wiki/*`, `docs/*`, `OpenStarbound/source`, `pkg/`, `vendor/`; no git operations; no installs on `C:`.

## Deferred / risks

- `bun scripts/check-workflow.mjs` is red for two reasons outside this task's write scope: dashboard snapshot counters drift (DASH/ORC rebuild with `bun coord/dashboard/build.mjs`) and `statechart-e220h/SKILL.md` missing (BLOO-23). My files produce no `skills`/link errors. `smoke.sh` will pass its workflow step once those land.
- The probe runs used `main.blood` at HEAD `6d31704`; ORC has since moved `main.blood` to 123 591 lines / 532 tests. Re-run the scripts (or the probe check) after integration; the scripts build fresh probes from the current `main.blood`.
- Coverage instrumentation and mutation score are still missing; the mutation script has 4 mutants (all killed), no tooling/scoring.
- The Lua FFI threat model documents an open parity gap (all Lua stdlibs opened by `luaL_openlibs`, original safe-mode pruning absent); this is for ORC/E216 to decide, not fixed here.
- `fuzz1.blood` is VM-only (`(seed, mut t: std.Tape)`); ORC must not append it to a native-only suite without the VM lane.
- Formal verification exists only as sibling skills (`statechart-e220h`, `formal-verify-movement-tick`) and is not wired into the gates.
- The `smoke.sh` workflow step depends on DASH-owned dashboard state; treat a counter drift failure as external and report it, not as a preview failure.

## Next step

ORC: review and commit `.agents/skills/verify-bloodbound/` (skill + scripts + templates), then append `/tmp/midori/verify-skill/parts/impl1.blood` and `tests1.blood` to `main.blood` (and `fuzz1.blood` only if a VM test lane is acceptable), run `blood test --engine native main.blood -k 'bloodbound.E232v'`, and rebuild the dashboard so `bun scripts/check-workflow.mjs` exits 0. Re-run `scripts/prop-tests.sh`, `fuzz-parsers.sh`, `mutation-test.sh`, `contract-oracle.sh`, `smoke.sh`, `bench-parsers.sh` on the closed snapshot before the E232 release gate.
