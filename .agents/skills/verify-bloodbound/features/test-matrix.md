# Test matrix

BloodBound mapped against the standard testing matrix (pre-production, deploy, release, post-release). Status is for the HEAD `db25684` snapshot (581 tests); run commands from the repo root and through the lock wrapper (`scripts/lib.sh` does this automatically).

## Sub-features

| Test type | Status | Where / how to run | Gap | Next step |
|---|---|---|---|---|
| unit | exists | 581 `test "..."` blocks in `main.blood`; `blood.exe test --engine native main.blood` (`-k 'bloodbound.E220'` etc.) | one 7 MB file; full compile per run | keep per-wave prefixes, run targeted for drafts |
| functional | partial | module-level functional tests + `scripts/smoke.sh` preview; full game-loop functional absent (E231 not done) | no end-to-end playable path | run E232 functional script when the entry exists |
| component | partial | value-model tests per module with injected seams (`E220*`, `E215`, `E218`, Lua `provide { Lua53 }`) | no standalone component launch surface | keep seam tests; add component recipe per wave |
| fuzz | exists | `scripts/fuzz-parsers.sh 50` (`blood test --engine vm --fuzz` over JSON/PNG/zstd/DataStream/shell/format) | not in gates; parser set only | add found seed regressions to `tests1.blood` |
| property-based | exists | `scripts/prop-tests.sh 16` (seeded `(seed: u64)` tests + `--seeds 0:16`) | small property set | extend to collision/entity models |
| formal verification | partial | `.agents/skills/statechart-e220h/` (TLA+/TLC model + reports + SKILL.md), `.agents/skills/formal-verify-movement-tick/` (C++ oracle + cases + SKILL.md), `coord/reports/E220-T1--midori-statechart--r1.md`, `coord/reports/E232-T1--midori-formal-verify--r1.md` | not tied to gates | run the TLA checks at wave close |
| static analysis | exists | `blood check main.blood` (typecheck + ownership) | `blood lint` has ~32k warnings untriaged | classify warnings by rule |
| mutation | partial | ad hoc probes in verifier reports; `scripts/mutation-test.sh` (4 mutants: pmod, wrapDiff boundary, PNG CRC, zstd magic) | small mutant set, no score | add one mutant per closed wave |
| coverage | missing | no coverage instrumentation; test counts per prefix via `blood test --list`; wiki line maps | no line/branch metric | check `blood profile`/tooling for coverage; add to matrix |
| benchmark | exists | `D:\Projects\BloodStarBound\bench-lighting` (C++ vs Blood parity scene, `wiki/m09-lighting.md`); `scripts/bench-parsers.sh 10` (`blood bench`) | no threshold gate | record medians per wave, compare with `--compare` |
| contract | exists | C++ oracle probes in verifier reports (E212/E213/E215/E219); `scripts/contract-oracle.sh` (compiles original `StarMathCommon.hpp`) | per-wave ad hoc | run before each ACCEPT |
| lint | exists | `blood lint main.blood` — 0 `: error lint` lines | warnings tolerated | see static analysis |
| acceptance | exists | independent verifier `ACCEPT` per wave (`docs/WORKFLOW.md` §8-§9) | manual | keep verifier report in `coord/reports/` |
| regression | exists | per-wave tests + `r2 blocker regressions` blocks; `coord/reports/*ver*` | no bisect automation | add a regression block per blocker |
| smoke | exists | `scripts/smoke.sh` (preview + workflow check), `scripts/doctor.sh` | smoke takes the preview only | add `--check` in closeout |
| usability | N/A | no interactive product UI/CLI yet | — | re-evaluate at E231/E228 |
| UI/UX | deferred | E225 headless render/UI, E226 GPU/window, E228 screens | surfaces absent | drive E225/E228 when they land |
| penetration | missing | no live server/network surface yet | Lua FFI/mod boundary only threat-modeled | pen-test after E229 transport |
| threat modeling | exists | `features/threat-model-lua-ffi.md` (Lua FFI + mod loading boundaries) | one boundary only | add network/world when E229/E230 land |
| performance | partial | bench-lighting, E218 PNG timings (`.blood/png.md`), `scripts/bench-parsers.sh` | no perf gate | adopt `benchmark-checklist` before claims |
| integration | partial | ORC appends parts into `main.blood`, full native suite, preview; single-file integration is real | no deploy pipeline/target | add E232 integration run |
| tap compare | partial | C++ oracle recomputations + `contract-oracle.sh` parity | no record/replay traffic tap | use golden-vector compares per module |
| load | N/A | no network service (E229/E230 deferred) | — | load test the server when it exists |
| shadowing | N/A | no production deployment | — | — |
| config | partial | preview resolves `title.config`; mod/config patches tested (E216/E218) | no env/config matrix | add config matrix for Workshop mods |
| soak | deferred | preview exits immediately; no long-running entry | no runtime loop | soak E231/E230 when available |
| canarying | N/A | no release channel; local binary only | — | add when a release process exists |
| monitoring | missing | no telemetry; preview prints a few lines | no runtime metrics | structured logs in E231 |
| traffic shaping | N/A | no network service | — | with E229 |
| feature flagging | missing | none | no flags needed yet | re-evaluate at release |
| exception tracking | partial | errors as values + exact error-string tests; no crash reporter/minidump | no crash capture | add minidump/panic log in E231 |
| teeing | N/A | no live traffic | — | — |
| profiling | partial | `blood profile` available (`blood guide perf`); no recorded profile in reports | no saved profile evidence | save a profile for PNG/JSON hot paths |
| logs/events | partial | preview log lines; `std.Log`/fmt models tested (E49) | no structured event log | add event log in E231 |
| chaos | missing | fault injection exists only inside seam tests | no chaos run | inject I/O errors in E218 adapter tests |
| monitoring (post-release) | missing | same as release monitoring | no deployed runtime | with release process |
| A/B | N/A | no variants/users | — | — |
| tracing | partial | `blood test --trace` on VM cases; no distributed tracing | no runtime tracing | with network E229/E230 |
| dynamic exploration | partial | VM fuzz lane + ad hoc exploratory verifier runs | not systematic | seed corpus grows from fuzz findings |
| real user monitoring | N/A | no users/release | — | — |
| auditing | partial | `coord/action-log.jsonl`, `docs/decisions.tsv`, `scripts/check-workflow.mjs`, verifier reports, new threat model | no security audit | audit at release gate |
| oncall experience | N/A | no production deployment/on-call | — | write a runbook with E231 |

## How to get to it (user POV)

- Read the table above; each "exists" row names the command or path that proves it.
- Detailed recipes live in [gates-and-tests](./gates-and-tests.md), [verification-scripts](./verification-scripts.md), [threat-model-lua-ffi](./threat-model-lua-ffi.md), [preview-workshop](./preview-workshop.md), [dashboard](./dashboard.md), [coord-pipeline](./coord-pipeline.md).
- The JSON line/region map of `main.blood` is in `wiki/00-plan-modules.md`; per-wave reports are in `coord/reports/`.

## Driving it with shell

Preconditions:

- `bash .agents/skills/verify-bloodbound/scripts/doctor.sh` ended with `ok: check`.

- **Unit / regression.** `blood.exe test --engine native main.blood -k 'bloodbound.E220f'` (record picked/passed/failed).
- **Fuzz.** `bash .agents/skills/verify-bloodbound/scripts/fuzz-parsers.sh 50`.
- **Property.** `bash .agents/skills/verify-bloodbound/scripts/prop-tests.sh 16`.
- **Mutation.** `bash .agents/skills/verify-bloodbound/scripts/mutation-test.sh`.
- **Contract.** `bash .agents/skills/verify-bloodbound/scripts/contract-oracle.sh`.
- **Smoke.** `bash .agents/skills/verify-bloodbound/scripts/smoke.sh`.
- **Benchmark.** `bash .agents/skills/verify-bloodbound/scripts/bench-parsers.sh 10`.
- **Static / lint.** `blood.exe check main.blood`; `blood.exe lint main.blood > lint.log 2>&1; grep -c ': error lint' lint.log` (must be 0).
- **Acceptance.** Read the latest `coord/reports/<task>--ver-*--r*.md` verdict.

## Gotchas

- Statuses describe the current repo snapshot; update this file in the same change that adds or removes a test path.
- N/A means the surface does not exist yet, not that the test is optional once the surface lands; deferred rows name the task that creates the surface.
- A green full suite is not full coverage: check the matrix gaps before claiming a test type is covered.
- Do not count a test type as exists because a one-off verifier ran it; the row must name a repeatable command.
