# Verification scripts

The skill ships runnable drivers for the test types the BloodBound repo had no scripted path for: seeded property tests, a VM fuzz lane over the ported parsers, a mutation probe, a C++ contract oracle, a smoke pass, and parser benchmarks. Each one builds a scratch probe (never inside the repo), runs through the machine lock wrapper, writes a log, and ends with `VERDICT: PASS|FAIL`.

## Sub-features

- `prop-parsers` seeded property tests over JSON parse/encode stability, PNG write/read round-trip, zstd raw-frame round-trip, DataStream frames, shell tokenizer, format templates and the pak read model (`templates/prop-tests.txt`).
- `fuzz-parsers` VM tape fuzz (`blood test --engine vm --fuzz`) of the same parsers (`templates/fuzz-tests.txt`).
- `mutation-probe` applies one known-bad edit at a time to a probe copy and checks the targeted tests fail (`templates/mutants.tsv`).
- `contract-oracle` compiles the read-only original `core/StarMathCommon.hpp` with g++ into an oracle, turns its vectors into a Blood test, and runs it on the port.
- `smoke` launches the release preview on Workshop assets and runs `bun scripts/check-workflow.mjs`; `--check` also runs `blood check`.
- `bench-parsers` runs `blood bench` over `bench_v232_*` JSON/PNG/zstd/shell benchmarks.
- `probe-builder` `build-probe.sh <dir> [part ...]` builds the standard probe layout.

## How to get to it (user POV)

- Run any script from the repository root: `bash .agents/skills/verify-bloodbound/scripts/<script>.sh [args]`.
- Evidence lands under `~/.capy/work/verify-bloodbound/<UTC-timestamp>-<name>/` (override with `VERIFY_EVIDENCE_DIR`).
- The part files in `templates/` are the same tests offered to ORC as `impl1.blood` / `tests1.blood` / `fuzz1.blood` parts; test names use the unique `bloodbound.E232v` prefix and the `v232_` helper prefix.

## Driving it with shell

Preconditions:

- `bash .agents/skills/verify-bloodbound/scripts/doctor.sh` ended with `ok: check`.
- No heavy `blood.exe` run of your own is in flight; all script runs take the lock wrapper.
- `~/.capy/work` is writable.

- **Property tests.** `bash .agents/skills/verify-bloodbound/scripts/prop-tests.sh 16`. It prints the `blood test --engine native probe.blood -k 'bloodbound.E232v property' --seeds 0:16` output; the last lines are `ok listed=... picked=4 executed=4 passed=4 failed=0 ...` and `VERDICT: PASS (evidence: ...)`.
- **Fuzz.** `bash .agents/skills/verify-bloodbound/scripts/fuzz-parsers.sh 50`. It prints per-test `pass cases=... corpus=... edges=...` lines, `ok listed=... failed=0`, and `VERDICT: PASS (evidence: ...)`.
- **Mutation.** `bash .agents/skills/verify-bloodbound/scripts/mutation-test.sh`. It prints one line per mutant (`KILLED`/`SURVIVED`/`INVALID`) and `summary: killed=... survived=0 invalid=0`; `mutation.tsv` in the evidence dir holds the table.
- **Contract oracle.** `bash .agents/skills/verify-bloodbound/scripts/contract-oracle.sh`. It prints the compiled oracle line, the first vectors, `generated N assertions`, the `blood test ... -k 'bloodbound.E232v oracle'` result and `VERDICT: PASS`.
- **Smoke.** `bash .agents/skills/verify-bloodbound/scripts/smoke.sh`. It prints `preview: exit=0 sources=102`, the `OK ... sources` line, title config/image lines, `workflow check: exit=0 ...` and `VERDICT: PASS`. Add `--check` to also run `blood check main.blood`.
- **Benchmarks.** `bash .agents/skills/verify-bloodbound/scripts/bench-parsers.sh 10`. It prints the `blood bench` table with `bench_v232_json_parse`, `bench_v232_png_roundtrip`, `bench_v232_zstd_raw_frame`, `bench_v232_shell_tokenize` rows (median/p95 ns per iteration) and `VERDICT: PASS`.
- **Probe only.** `bash .agents/skills/verify-bloodbound/scripts/build-probe.sh /tmp/vb-probe .agents/skills/verify-bloodbound/templates/prop-tests.txt` prints the probe dir; then `cd /tmp/vb-probe && bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" check probe.blood`.

## Gotchas

- A probe copy needs `vendor/` (Lua 5.3 C sources from `package.blood` FFI); without it the native test link fails with `native link input is missing`. `build-probe.sh` copies it.
- Native tests cannot run tape (`(seed: u64, mut t: std.Tape)`); those run only with `--engine vm`, and `--fuzz` only works on tape tests. Seeded `(seed: u64)` tests run on native and accept `--seeds START:COUNT` (`--fuzz` refuses them: "seed only; use --seeds START:COUNT").
- Compiling a 7 MB `probe.blood` on the native lane takes ~30-70 s with a warm slot cache and much longer cold; queue behind the lock wrapper instead of bypassing it.
- `mutation-test.sh` exits 1 when a mutant SURVIVES: that is a real coverage gap, not a script failure. Record the log and report it.
- `contract-oracle.sh` needs g++ on PATH and MSYS-style `cygpath -m` paths for the original include directory; include the original header only, never edit it.
- The scripts never touch `main.blood`; if a script fails halfway, its evidence dir keeps the failed log.
