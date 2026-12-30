# E232-T1 — midori — r1 (blood-anything evaluation)

**Recommendation: adopt narrowly as an optional per-slice differential harness for pure Blood functions, not as a replacement for the BloodBound gates.** The full loop (bridge → record → build → diff → canary → shadow → fuzz → gate → report) passed end-to-end on one real slice (`color_from_hex` from `main.blood`) with Blood 0.0.23 on Windows; two Windows/0.0.23 quirks need workarounds and `mutate` is currently inconclusive.

Snapshot: `HEAD` = `6d31704` (E220h r13; status board/prompt said 9a97e00), `main.blood` HEAD copy 119 297 lines, SHA256 of the HEAD extract as used in `/tmp/midori/blood-anything/main-head.blood`. Evaluation ran 2026-12-30 on DESKTOP-9UPQJRM; no repo files were modified except this report.

## Read
- Original C++: `source/core/StarColor.cpp:749-774` (`hexToVec4B`), `:311-313` (`fromHex`), `source/core/StarEncode.cpp:17-36` (`hexDecode`), `:46-65` (`nibbleDecode`).
- Blood: `main.blood:255-320` (`StarColor`, `color_rgba_bytes`, `color_hex_pair`, `color_hex_nib`, `color_from_hex_bytes`, `color_from_hex`), `main.blood:7326-7331` (`star_hex_nibble`), `main.blood:111-113` (`byte_to_float`), `main.blood:267-271` (`color_chan_byte`, `color_red/green/blue/alpha`).
- Docs: `AGENTS.md`, `docs/WORKFLOW.md` §3/§7/§10; `.agents/skills/verify-bloodbound/SKILL.md`; `features/test-matrix.md`.
- Tool docs: blood-anything README (Commands, What `gate` verifies, MCP server, Security and privacy), `SECURITY.md` (fetched read-only to `/tmp/midori/blood-anything/`).
- Scratch: `/tmp/midori/blood-anything/` (`README.md`, `SECURITY.md`, `analyze.json`, `bb-copy/`, `trial/`).

## What the tool is
`blood-anything` 0.5.0 (agnogad/blood-anything, MIT, zero-dependency Rust): records the behaviour of an original program (stdin/stdout, byte-exact; or `json-function` `{"fn","args"}` → canonical `{ok,value|error,stdout,stderr}`), scaffolds a standalone Blood package (`blood/<unit>/package.blood`, `src/port.blood`, `cases/`), compiles it with the real `blood` compiler, replays the recorded inputs, and compares. It adds `diff`, `canary` (calibration), `mutate`, `challenge`, `shrink`, `drift`, `shadow`, `fuzz`, `bench`, `confidence`, `obligations`, `gate` (definition-of-done receipt) and `report` (REPORT.md/card.svg/JUnit). It also serves `mcp` over stdio, and has `setup --write --skill` for client config and an agent skill.

## Install and verification
| Item | Result |
|---|---|
| Install | Prebuilt GitHub release binary, no cargo build: `https://github.com/agnogad/blood-anything/releases/download/v0.5.0/blood-anything-x86_64-pc-windows-msvc.exe` → `D:\Projects\BloodStarBound\.tools\blood-anything\blood-anything.exe` (1 935 872 bytes) |
| Checksum | `sha256sum` = `7db0abcad52dd1436660f3476fe13269d81a5fdea4486cacda2a3b41af031a2c`, equal to the release `SHA256SUMS` entry for `blood-anything-x86_64-pc-windows-msvc.exe` |
| Version | `blood-anything --version` → `blood-anything 0.5.0` |
| `selftest` | `blood-anything selftest: 15/15 passed` (unsafe-block, unbalanced-delimiters, clean-safe-port, hardcoded-output-table, diff-groups-and-locates, altered-answer-rejected, mutation-planner, shrink-minimizes, verifier-fingerprint, drift-catches-change, recording-integrity-ok, recording-tamper-caught, recording-stale-caught, cases-minimize-dedupes, obligations-blocks-incomplete) |
| Compiler discovery | `doctor`: blood compiler `FOUND (blood 0.0.23 (#5451f8f8, store vintage #ce5d0f30))` from `D:\Projects\RobloxExternal App\blood-runtime\bin\blood.exe`; clang `D:\Apps\LLVM\bin\clang.exe`; node v22.22.2 |
| Compiler/cache routing | `BLOOD_BIN` and `BLOOD_CACHE_DIR` are inherited by the spawned compiler. A build with `BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.tools\blood-anything\cache-test'` through `blood-run.sh` compiled OK and populated that directory (`objs/o*.o`); no `.blood*` cache appeared on `C:`. All compiler-invoking commands were run through `scripts/blood-run.sh` with `BLOOD_BIN` set to the D: 0.0.23 compiler |
| Nothing on C: | Tool binary, cache test, release zip/checksums and trial all under `D:\Projects\BloodStarBound\.tools\blood-anything\` or `/tmp/midori/blood-anything/` |

## Command list and what each needs
- **Input modes**: `stdio` (legacy: stdin → stdout compared byte-for-byte, `--cmd` oracle) or `json-function` (`{"fn":"name","args":[...]}`; `--file/--function` enables it; built-in native drivers exist for Python/JS/TS/Ruby/PHP/Perl/Lua/Shell, other languages via `--cmd` wrapper).
- **Files written**: all under `--cwd` (default `.`): `blood/<unit>/{package.blood,blood-anything.json,src/port.blood,cases/cases.jsonl,recorded-from.json,.blood-anything/{last-diff,last-gate,last-mutate}.json,target/,shadow-report.{json,md},REPORT.md,card.svg}` and `blood/audit.jsonl`. `analyze` writes nothing.
- **Compiler**: resolved via `BLOOD_BIN`, then `blood`, then `bloodc` on PATH; cache via `BLOOD_CACHE_DIR` (respects the lock wrapper's pre-set slot cache). Required for `build`, `diff`, `canary`, `mutate`, `gate`, `report`, `bench`, `package`, `demo`.
- **Per command**: `languages` (registry); `analyze <path>` (scan + rank non-target files, effects/risks, prints plan, read-only); `worth-it/profile` (Node/Python workloads only); `bridge <unit> [--language --file --function --arity]` (scaffold); `record <unit> [--cases --cmd --runs --no-edge-cases]` (oracle → cases.jsonl + recorded-from.json); `cases` (stats/dedupe); `build` (real `blood build`, target/build.json); `diff` (replay, last-diff.json); `canary` (alter-expected calibration); `mutate` (operator mutants compiled and replayed); `challenge`; `shrink`; `drift` (re-run oracle, provenance integrity); `shadow` (side-by-side report); `fuzz` (semantic differential); `bench`; `confidence`; `obligations [--check]`; `gate` (see below); `report [--junit]`; `package`; `enable/disable` (Python/JS/TS callers only — not BloodBound); `next`; `map`; `log`; `doctor`; `verifier`; `rules`; `setup`; `clean`; `mcp`; `selftest`.
- **`gate` checks** (verified output, all PASS on the slice): manifest, no_unsafe (lexical `unsafe` scan + balanced delimiters), cases, recording (provenance digest + source-tree fingerprint, rejects stale/tampered), literals (no copied answer tables), compiler (hard-fails if missing), blood_check, blood_build, replay (recorded stdout/exit), blood_tests (skipped if none), differential (held-out generated inputs vs the oracle, seed printed in receipt). Writes `.blood-anything/last-gate.json` with source/case digests and verifier SHA256; `confidence`/`obligations` treat stale/failed receipts as blockers.
- **MCP**: `blood-anything mcp` is JSON-RPC 2.0 over stdio; initialize + `tools/list` returned **26** tools (README says 30): `blood_languages, blood_doctor, blood_analyze, blood_bridge, blood_record, blood_build, blood_diff, blood_gate, blood_report, blood_map, blood_shadow, blood_fuzz, blood_bench, blood_worth_it, blood_cases, blood_drift, blood_confidence, blood_obligations, blood_log, blood_profile, blood_canary, blood_mutate, blood_challenge, blood_shrink, blood_verifier, blood_selftest`. `blood_next`, `blood_enable`, `blood_disable`, `blood_rules` are CLI-only.

## Trial on BloodBound

### analyze
Ran on a clean HEAD copy `/tmp/midori/blood-anything/bb-copy` (created with `git -C BloodBound archive HEAD`):
```
blood-anything analyze bb-copy
Files: 23  Lines: 129768
Languages: Blood 128145, JavaScript 1470, PowerShell 43, Shell 110
Internal dependency edges: 4  Risk flags: 12
plan: 12 entries, leaves-first (P1 scripts/log.sh, P2 scripts/install-hooks.sh, ...)
```
No files were created or modified in the copy. Blood is treated as the target language, so `main.blood` gets no plan entry (12 entries are the shell/PS/JS helper scripts); analyze does not decompose the 119k-line monolith and gives no function-level candidates. Useful only as a survey of the non-Blood helper scripts.

### Slice: `color_from_hex` end-to-end
Workspace `/tmp/midori/blood-anything/trial`, unit `blood/color-from-hex` (json-function, arity 1). Oracle: `oracle/color.mjs` = faithful Node port of C++ `Color::hexToVec4B` (`StarColor.cpp:749-774`, `StarEncode.cpp:17-65`), wrapped by `oracle/harness.mjs`. Port: `src/port.blood` = the `main.blood:255-320` slice (`StarColor` + `color_from_hex` family) copied verbatim plus a JSON adapter; the slice itself compiled under 0.0.23 unchanged.

Commands and results:
| Command | Result |
|---|---|
| `bridge color-from-hex --language javascript --file oracle/color.mjs --function fromHex` | scaffolded package/blood-anything.json/src/port.blood |
| `record color-from-hex --cases oracle/strings-cases.jsonl --cmd "node oracle/harness.mjs" --no-edge-cases` | 16 cases recorded (3/4/6/8-digit, mixed case, non-hex chars, invalid lengths 0/1/2/5/7, multibyte UTF-8), stable over 2 runs |
| `blood-run.sh ... blood-anything build color-from-hex` (BLOOD_BIN=D: 0.0.23) | `Built 'color-from-hex' with blood 0.0.23 ... target/color_from_hex.exe (5414 bytes)`; build.json carries compiler version + source SHA256 |
| `diff color-from-hex` | `16/16 cases matched` |
| `canary color-from-hex` | `16/16 real answers accepted; 16/16 altered outputs and 16/16 altered exit codes rejected` |
| `drift color-from-hex` | `OK (16/16 recorded cases unchanged)` |
| `shadow color-from-hex` | `16/16 cases matched (PASS)`, wrote shadow-report.{md,json} |
| `fuzz color-from-hex --iterations 50 --seed 7` | `50/50 fresh inputs matched` |
| `gate color-from-hex` (through blood-run.sh) | **PASS** — manifest/no_unsafe/cases/recording/literals/compiler/blood_check/blood_build/replay/differential all PASS, blood_tests SKIP (none declared) |
| `confidence color-from-hex` | 69/100 medium (recording ok, gate receipt current, literals clean) |
| `report color-from-hex` | `Wrote report ... (PASS)`; `obligations --check` → `1 unit(s), 0 blocker(s) [ready]` |

### Mismatches and failures found
| # | Finding | Evidence |
|---|---|---|
| 1 | **Record staleness fingerprint includes workspace logs.** `gate` failed `recording: stale (recorded 3 files ... now 5)` after `build.log`/`gate.log` were written at the workspace root. Re-recording with logs outside the workspace made gate PASS. | 3 → 5 files, sha256 changed; fixed by redirecting logs to `/tmp/midori/blood-anything/logs-*.txt` |
| 2 | **Built-in JS harness fails on Windows when the node path has spaces.** | `error: original oracle for case 'fn-00-zero' did not return a valid json-function response: ... '`\`"C:\Program Files\nodejs\node.exe"\`' is not recognized ...`; worked with `--cmd "node oracle/harness.mjs"` |
| 3 | **Generic differential generator emits non-string args; JS coercion is oracle-specific.** With the first oracle (`String(arg)` coercion), `gate differential` matched only 3/16 (`$num: Infinity` etc.). Making the harness typed (non-string → `TypeError`, `fromHex expects a string argument`) and the port matching made differential 16/16. The tool correctly catches this class of mismatch. | `differential: FAIL 3/16 ... group ed1abd28 [error-message]`; after typed harness: `PASS 16/16` |
| 4 | **`mutate` always inconclusive on this toolchain/OS.** 4/4 mutants: `blood build produced no binary`. An identical mutated copy (`fmin32` `<` → `<=`) builds directly: `blood build --release -o target/mut3.exe` → `ok: built color_from_hex.main`. `blood build src/port.blood -o ...` is rejected by 0.0.23 (`expected exactly one build entry: src/port.blood`), which is the likely entry-arg mismatch in the mutant build path. | `mutate ... 4 mutant(s) (0 killed, 0 survived, 4 inconclusive)`; manual mutant build rc=0 |
| 5 | **MCP `tools/list` = 26 tools, README claims 30.** | JSON-RPC initialize + `tools/list` response |
| 6 | **analyze does not plan Blood units** (target-language files are excluded from the plan). | analyze output and `analyze.json` plan: 12 non-Blood entries; no main.blood entry |

No functional divergence between the Blood slice and the C++-derived oracle was found: all 16 recorded, 16 held-out differential and 50 fuzz inputs matched.

## Comparison

| Item | Original C++ | BloodBound today | blood-anything |
|---|---|---|---|
| pure function parity | recompute vectors manually / `contract-oracle.sh` | 500+ tests, independent verifier recomputations | recorded-input replay + held-out differential + fuzz against an oracle, gate receipt |
| slice extraction | — | main.blood monolith (single module) | expects standalone `package.blood` units and a per-unit oracle; no monolith/function extraction |
| gates | — | `blood check/test/lint/build` + preview `OK 102 sources` | complements, cannot replace: gate builds only the unit package |
| BloodBound surfaces | — | preview binary, Workshop 102 sources, Lua FFI, protocol models | cannot wrap: needs stdin/stdout or `json-function` oracle; bloodbound.exe has no such harness, no exported function CLI |
| mutation | ad hoc verifier probes | `scripts/mutation-test.sh` (4 mutants) | `mutate` exists but is inconclusive on 0.0.23/Windows |
| privacy | — | — | README + SECURITY.md: strictly local, no telemetry/account; binary strings contain no http/telemetry endpoints; `--cmd` runs via `cmd /C` so the manifest/workspace is trusted input (never point it at untrusted manifests) |

## Independent recomputations
| Input (`args[0]`) | Expected (C++ hexToVec4B) | Blood port actual | Method |
|---|---|---|---|
| `abc` | `[170,187,204,255]` | `[170,187,204,255]` | oracle from `StarColor.cpp:749-762` + `StarEncode.cpp:46-65`; diff/differential matched |
| `AbCd` | `[170,187,204,221]` | `[170,187,204,221]` | same |
| `ff00aaff` | `[255,0,170,255]` | `[255,0,170,255]` | same |
| `zzzzzz` | `[0,0,0,255]` | `[0,0,0,255]` | non-hex nibbles decode as 0 (`StarEncode.cpp:17-36`) |
| `#ffffff` | error "Improper size 7 for hex string '#ffffff' in Color::hexToVec4B" | same | oracle + port error path matched |
| 16 recorded + 16 differential + 50 fuzz | — | all matched | `diff`, `gate`, `fuzz --seed 7` |

## Commands
| Command | Result |
|---|---|
| `curl -sSLo blood-anything.exe .../v0.5.0/blood-anything-x86_64-pc-windows-msvc.exe` + `sha256sum` | 2.9 s; SHA256 matches `SHA256SUMS` |
| `blood-anything.exe --version` / `--help` / `selftest` | 0.5.0; full command list; 15/15 passed |
| `blood-anything.exe doctor` / `verifier` | blood 0.0.23 D: path, clang, node; verifier hash `7db0abcad52d...` |
| `BLOOD_BIN=... bash blood-run.sh blood-anything.exe build/diff/canary/shadow/fuzz/gate/report` | PASS as listed above |
| `bash blood-run.sh blood-anything.exe mutate color-from-hex --limit 4 --strict` | rc=1, 4/4 inconclusive |
| `printf initialize+tools/list | blood-anything.exe mcp` | 26 tools, serverInfo blood-anything 0.5.0 |
| `strings blood-anything.exe | grep -iE 'https?://|telemetry|analytics|posthog|sentry'` | no matches |

Reproduce (scratch only, no repo writes):
```bash
cd /tmp/midori/blood-anything/trial
BA=/d/Projects/BloodStarBound/.tools/blood-anything/blood-anything.exe
export BLOOD_BIN='D:\Projects\RobloxExternal App\blood-runtime\bin\blood.exe'
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh $BA gate color-from-hex
```

## Deferred / risks
- `mutate` unusable with 0.0.23 on Windows (finding 4); retry on Blood 0.0.28 or file upstream with the `blood build src/port.blood` evidence.
- Mutation replay and `challenge --shrink` not validated beyond the 4 inconclusive mutants.
- Slice extraction is manual: any function pulled from `main.blood` drags helpers/types; a reusable extractor or a small C++ oracle harness (compiled from `OpenStarbound/source`, as `contract-oracle.sh` does for `StarMathCommon.hpp`) would be needed per module.
- Units write under `blood/<unit>/` in the `--cwd`; keep the workspace outside the repo (e.g. `D:\Projects\BloodStarBound\.tools\blood-anything\units\`) or ORC must decide whether `blood/` is tracked.
- Recording fingerprint counts arbitrary workspace files (logs inclusive); keep logs outside the unit workspace.
- The tool executes `--cmd` through `cmd /C`; treat unit manifests as trusted input.
- README claims 30 MCP tools; actual 26.

## Next step
If the crew wants recorded-input verification for pure value functions, pilot one slice with `color_from_hex` (or another C++-oracle-backed converter) in a workspace outside the repo: `bridge` → `record --cmd` with a compiled C++ oracle (not a JS reimplementation) → `build` → `diff` → `gate` → `fuzz` → `shadow`. Usage note for `.agents/skills/verify-bloodbound/features/blood-anything.md` is intentionally left here (that directory is owned by BLOO-21; this thread did not edit it). Summary of the usable note: install path, `BLOOD_BIN`/`BLOOD_CACHE_DIR`, run through `blood-run.sh`, `--cmd` wrapper on Windows, keep logs out of the unit workspace, unit workspace outside the repo, skip `mutate` until fixed.
