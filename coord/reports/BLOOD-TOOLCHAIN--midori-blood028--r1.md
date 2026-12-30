# BLOOD-TOOLCHAIN — Midori — blood 0.0.28 trial — r1

**Verdict: ACCEPT — migrate straight from 0.0.23 to 0.0.28.** The 0.0.28 Windows compiler passes `check`, full `test --engine native` and `lint` on the committed `main.blood` with **zero source edits** (check exit 0; 516/516 passed; 0 `: error lint` lines). The only remaining gate is the release build + `--workshop` run, which ORC owns.

## Read
- Original C++: not needed for a toolchain trial (no behavior change tested).
- Blood: committed `HEAD:main.blood` from `D:\Projects\BloodStarBound\BloodBound` at HEAD `6d31704cec4c8af7bf12f6e4c282810a8136b7f3` (2026-12-30 22:13 +0300, "E220h r13", 119,297 lines, SHA-256 `ec2f16d8…49a`), staged at `D:\Projects\BloodStarBound\.blood-0.0.28\trial\` alongside `package.blood`, `workspace.blood`, `pkg/`, `vendor/`, `tests/` (all unchanged vs HEAD; only `main.blood` differs in the working tree, and the WIP was not read).
- Prior trial: `~/.capy/artifacts/captain-midori/reports/blood-0.0.26-trial.md`.
- Release notes: GitHub releases API v0.0.27 / v0.0.28 bodies and the bundled `share/blood/migrations/UPGRADE.md`.
- `BloodBound/AGENTS.md`, `docs/WORKFLOW.md` §3, §7, §10, `coord/status-board.md`.

> Snapshot note: the brief expected HEAD `9a97e00` / 116,537 lines / 498 tests. At trial time HEAD had advanced to `6d31704` (E220h r13, 119,297 lines, 516 tests per the status board). The trial ran on the committed `6d31704` copy, which is the stricter test.

## 1. Version and artifact hashes

| Item | Value |
|---|---|
| Download URL | `https://github.com/anomalyco/blood/releases/download/v0.0.28/blood-0.0.28-windows-x86_64.zip` |
| Zip size | 129,425,723 bytes |
| Zip SHA-256 (actual) | `096ab95093b94792736121437f43f5eed7a240d14030196c126db79dd1f6aa0b` |
| `SHA256SUMS.txt` entry for zip | `096ab950…f6aa0b` — **match** |
| Release-notes asset hash | `096ab950…f6aa0b` — **match** |
| `SHA256SUMS.txt` SHA-256 | `4aeba791cf32f29ca111e3b9774d04d0cbb91a7f79244fd4e271384c8a890150` (matches release notes) |
| `bin/blood.exe --version` | `blood 0.0.28 (#905363dd, store vintage #b6a0044a)` |
| Bundled migrations | `to-0.0.24.blood`, `to-0.0.26.blood`, `to-0.0.27.blood`, `to-0.0.28.blood`, `UPGRADE.md`, `api-diff.txt` |

## 2. Comparison table (same snapshot, same device, fresh caches)

`run_ms` is the compiler wall time measured inside the slot wrapper; every run went through `/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh` with `BLOOD_CACHE_DIR` pre-set to a cache inside `.blood-0.0.28` (`cache` for 0.0.28, `cache-0023` for the 0.0.23 baseline).

| Run | 0.0.28 exit | 0.0.28 result | 0.0.28 run_ms | 0.0.23 exit | 0.0.23 result | 0.0.23 run_ms |
|---|---|---|---|---|---|---|
| `check main.blood` (cold) | 0 | `ok: check` | 322,458 | 0 | `ok: check` | 15,266 |
| `check main.blood` (warm) | 0 | `ok: check` | 1,535 | 0 | `ok: check` | 3,792 |
| `test --engine native main.blood` | 0 | 516/516 passed | 183,281 | 0 | 516/516 passed | 99,508 |
| `lint main.blood` | 1 (warnings) | 0 errors | 15,339 | 1 (warnings) | 0 errors | 28,259 |

- 0.0.28 test line: `ok listed=0 picked=516 executed=516 passed=516 failed=0 skipped=0 refused=0`.
- 0.0.28 lint: **0** `: error lint` lines, 32,741 `warning lint` lines, 31,172 `advice lint` lines. 0.0.23 lint: 0 errors, 32,745 warnings, 31,780 advice.
- The 0.0.28 cold check (322 s) is not comparable to the 0.0.26 cold check (23 s): the 0.0.28 cache was empty and the 0.0.27 bump (`CACHE_FORMAT` 43→47) forces a full rebuild of the store; the 0.0.23 cold check ran at 15 s on the same folder right after. The 0.0.28 test run (183 s) was the first native compile/link on that cache; the same binary ran warm check in 1.5 s (faster than 0.0.23's 3.8 s).
- 0.0.26 reference (previous trial, 116,537-line snapshot): cold check 23.6 s, warm 0.8 s, test 46–76 s, lint 31.6 s.

## 3. Commands and results

```bash
cd /d/Projects/BloodStarBound/.blood-0.0.28/trial
C=/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe
bash ../run-timed.sh check-cold 'D:\Projects\BloodStarBound\.blood-0.0.28\cache' "$C" check main.blood
#   exit 0  ok: check  run_ms=322458  (fresh cache)
bash ../run-timed.sh check-warm 'D:\Projects\BloodStarBound\.blood-0.0.28\cache' "$C" check main.blood
#   exit 0  ok: check  run_ms=1535
bash ../run-timed.sh test 'D:\Projects\BloodStarBound\.blood-0.0.28\cache' "$C" test --engine native main.blood
#   exit 0  ok listed=0 picked=516 executed=516 passed=516 failed=0 skipped=0 refused=0  run_ms=183281
bash ../run-timed.sh lint 'D:\Projects\BloodStarBound\.blood-0.0.28\cache' "$C" lint main.blood
#   exit 1  0 ': error lint'  (32741 warning lint, 31172 advice lint)  run_ms=15339
```
Baseline on the same snapshot: `base23-check` 15,266 ms, `base23-check-warm` 3,792 ms, `base23-test` 99,508 ms (516/516), `base23-lint` 28,259 ms (0 errors).

Cache isolation: workspace hash `0ffe279421cd61602f00ed232424bd57` is present in `.blood-0.0.28/cache/v1/ws` and absent from the shared `.blood-cache/v1/ws` (48 entries). The 0.0.26 dir, the installed 0.0.23 toolchain and the repo working tree were not touched.

## 4. Error summary

None. `check`: 0 errors, exit 0. `test`: 0 failures / 516. `lint`: 0 errors. No source edits were made to `main.blood` or any package file.

## 5. Breaking-change notes for BloodBound's surface (v0.0.27 + v0.0.28)

- **`std.json` / `std.text` / `std.fs` / `std.compress.zstd`:** no signature removed or changed in either release (`api-diff.txt` 0.0.28: 4 removed, 3 changed, 46 added, all outside these modules; 0.0.27's 41 removed / 297 changed are TLS, HTTP, gRPC, MCP, otel, bsqlite, sqlite, ui and ownership rules). BloodBound's `std.json` (5,555 refs), `std.compress.zstd` (32), `std.text` (92), `std.os.*` (26) compile and pass 516/516 unchanged.
- **Ownership/type rules in 0.0.27 (silent, no rule):** repeat-fill constructors (`std.Vec.filled`, `std.buf.filled`, `std.slice.new`, …) now require `T: std.Clone` (32 `.filled(` call sites in `main.blood` remain valid); mutated literal/constant owning locals settle as owned; implicit acquire/copy of owned interior-mutable values is rejected; `std.Box` linear relaxations; `fork` rejects stateful/cleanup-bearing `provide` layers. BloodBound has 0 `fork`, 16 `provide`, 0 `Grant`, 0 `std.Box`; the checker accepts everything.
- **`std.ffi` (0.0.28 #12333):** typed C pointers (`Ptr`/`MutPtr`/`CFn`) require the real `std.ffi` origin. BloodBound's 13 `std.ffi` refs and its Lua 5.3 C FFI (`vendor/lua53`, `lua53_*`) type-check unchanged; `std.Unsafe` in the same `provide` block is now allowed beside siblings (#12323).
- **Manifests/capabilities:** v0.0.27 adds `source:` to root `Grant`s and tightens capability ceilings. BloodBound's `package.blood` has no `Grant` entries (only `deps` + `Ffi` C sources), so nothing to migrate.
- **Removed in 0.0.28 (#12067):** `crypto.openssl.*` / `tls.openssl.*` → `crypto.awslc.*` / `tls.awslc.*`. BloodBound references neither (`crypto.openssl` 0, `tls.openssl` 0, `crypto.awslc` 0, `tls.awslc` 0). The new `Ffi.archives` downloads only apply to packages that use `allow_ffi` static archives; BloodBound links its own C sources, so no new downloads.
- **`ui.Input.Wheel` / `ui.engine.Ephemera` / `ui.engine.ScrollAt` (0.0.28 #12326):** defaulted fields added; exhaustive patterns without `..` need updating. BloodBound has 0 `ui.Input` references.
- **Silent behavior changes:** `std.cli.report` exit code (0 refs), otel default `User-Agent` (0 refs), `http` dotfile policy/redirect header (22 `http.` refs, none using static-file or TLS client helpers), `wasm32` trap retirement (not a target), `terminal` LF decoding (no terminal pkg), `yaml` (unused), `bsqlite` (unused), `grpc`/`mcp` (4 `mcp` text hits, not the MCP package).
- **Windows:** still labelled experimental in 0.x. `blood rewrite` is still Linux/macOS-only on Windows (see §6).

## 6. Migration tool and rule scan

```bash
cd /d/Projects/BloodStarBound/.blood-0.0.28/rewrite-probe   # disposable copy
../bin/blood.exe rewrite --list      # exit 0
#   namespace-semicolon explicit-visibility bare-match-variant leading-dot callable-type attribute-syntax drop-batches
../bin/blood.exe rewrite --to 0.0.28 --from 0.0.27   # exit 2
#   rewrite: `blood rewrite` requires Linux or macOS on a live filesystem
../bin/blood.exe rewrite --pass leading-dot          # exit 2, same message
```

So `rewrite --to` is still unavailable on Windows (same as 0.0.26); only `--list` works, and it lists the same 7 passes.

Static rule scan (`scan-rules.mjs`, output `logs/migration-scan.json`), matching each rule symbol as a whole token across all 9 `.blood` files of the trial (128,105 lines: `main.blood` + `pkg/lua/*` + `package.blood`):

| Rule set | Rename rules | Rename hits | Note rules (parsed / raw) | Note hits |
|---|---|---|---|---|
| `to-0.0.27.blood` | 0 | 0 | 153 / 157 | **0** |
| `to-0.0.28.blood` | 0 | 0 | 7 / 8 | **0** |
| (`to-0.0.26.blood`, re-checked) | 146 | 0 | 440 / 442 | 0 |

The four unparsed `.Note` entries per set are multi-line messages containing `}`; the scan is lexical and cannot see language-level rules, but `check` + 516 tests + `lint` pass empirically, so no migration rule applies to this project.

## 7. Risks

1. Windows x86_64 is experimental in 0.x; the fast gates are green but the release link/runtime was not run here (as instructed, ORC runs it as the migration gate).
2. The release build must be rerun under 0.0.28; growing from 0.0.26's `CACHE_FORMAT` 43 to 0.0.27/0.0.28's 47 invalidates an existing cache, so the first build will be cold (~hours on this device; the 0.0.23 baseline exceeded 46 min). Schedule it in a dedicated lock window.
3. `blood rewrite` cannot run on Windows; any rename-style migration stays manual or Linux/macOS.
4. Near-daily breaking releases continue; 0.0.28 is the newest as of 2026-12-30 09:29Z.

## 8. Next step / gate command for ORC

Migrate straight to 0.0.28 at the wave boundary after E220h closes. ORC's gate command (from the repo root, with a fresh `BLOOD_CACHE_DIR` for 0.0.28 and the 0.0.28 compiler):

```bash
BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-cache' \
  "D:\Projects\BloodStarBound\.blood-0.0.28\bin\blood.exe" check main.blood && \
BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-cache' \
  "D:\Projects\BloodStarBound\.blood-0.0.28\bin\blood.exe" test --engine native main.blood && \
BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-cache' \
  "D:\Projects\BloodStarBound\.blood-0.0.28\bin\blood.exe" lint main.blood | grep -c ': error lint' ; \
BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-cache' \
  "D:\Projects\BloodStarBound\.blood-0.0.28\bin\blood.exe" build --release --opt 2 -o bloodbound-0028.exe main.blood && \
./bloodbound-0028.exe --workshop D:/Steam/steamapps/workshop/content/211820
```
Expect `ok: check`, `picked=516 … passed=516 failed=0`, `0` error-lint lines, release build ok, `OK 102 sources` exit 0.

## Artifacts left in the sandbox

`D:\Projects\BloodStarBound\.blood-0.0.28\`: extracted 0.0.28 toolchain, the zip and `SHA256SUMS.txt`; `trial/` (committed `6d31704` copy, 8.1 MB); `rewrite-probe/`; `cache/` (0.0.28, 251 MB); `cache-0023/` (0.0.23 baseline, 604 MB); `logs/` (check-cold/warm, test, lint, base23-*, migration-scan.json); `run-timed.sh`, `scan-rules.mjs`.
