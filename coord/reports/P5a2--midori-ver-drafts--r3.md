# P5a-2 — midori-ver-drafts — r3 (perf fix: no deep `LiveIndex` clones per host op) — draft check

**Verdict: ACCEPT (draft).** Parts `/tmp/midori/p5a2/parts/impl1.blood` (873 lines) + `tests1.blood` (150 lines) replace the integrated P5a-2 block (`9f40c05`) cleanly: `check` ok, `bloodbound.P5a2` 2/2, `P5a1` 3/3, my counterexample `bloodbound.P5a2verify` 1/1, full suite **799/799** (113.1 s). The visible behaviour is unchanged from r2; the change is pass-by-value of `LiveAssets` instead of `assets.clone()` per call plus direct base reads.

## State verified

- Repo HEAD `ac43d55` (173,362 lines, P5a-2 r2 integrated at `9f40c05`; the P5a-2 block is `main.blood:172400-173362`).
- Probe `probe_p5a2r3` = HEAD `main.blood` without that block (`:1-172399`) + r3 `impl1.blood` + `tests1.blood` = 173,424 lines; `blood check` ok.
- Counterexample probe `probe_p5a2r3_i` = the same + my `bloodbound.P5a2verify` test.

## What changed r2 → r3 (`diff` of the two part sets, 352 lines)

- `p5a2_base_exists` (`impl:84-101`) and `p5a2_base_read` (`impl:103-139`) replace the `live_asset`/`live_exists` calls: they read `assets.sources[ix]` in `assets.order` order, check `live_safe(query)`, and for a pak source look the entry up in `assets.sources[ix].entries` and read the span with `read_exact_at` on `fd_raw` instead of building a `pakh_view`.
- Every helper takes `gone: Vec<str>` / `layers: Vec<P5a2Layer>` / `current: Vec<PordFile>` (or the `LiveAssets` by value) instead of a `P5a2Mem`/`LiveAssets` clone; `p5a2_mem_add_current` is inlined at the three `add`/`patch` sites; `p5a2_all_paths` uses a `seen` map instead of `out.contains`.
- `assets.bytes` for a base asset now returns `lua53x_err("No such asset '<path>'")` itself (same text the delegated `lua53x_host` arm gave, `main.blood:137126-137129`) instead of returning `.None`.

## Parity notes

| Case | Old path (`live_asset` → `live_local` / `e218c_live_local_pak`) | r3 (`p5a2_base_read`) | Result |
|---|---|---|---|
| Missing in every source | `""` → error `Asset not found $query` | same text after the loop | Match |
| Unsafe path | `Invalid asset path` | same | Match |
| Dir source, file exists but not a regular file or > 256 MiB | returns `Invalid asset $file` and stops at that source | skips to the next source (falls through the loop) | Minor divergence only for an invalid highest-priority entry; no test exercises it |
| Pak source, entry present, `fd_raw < 0` | `Asset not found` → next source | falls through to the next source | Same outcome |
| Pak read failure | `pakh_read` error text | `Cannot read SBAsset6 asset` | Text approximation |
| Size guard | none in `pakh_read` | `> 268435456` → `Asset exceeds 256 MiB` | Guard added by r3; fine |

`p5a2_base_exists` mirrors `live_local` for dir (`is File`) and pak (entry present) and returns false for unsafe paths.

## Commands (`SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, compiler 0.0.30)

| Command | Result |
|---|---|
| `blood check probe.blood` (r3 probe and r3 counterexample probe) | `ok: check`, exit 0 |
| `test --engine native probe_p5a2r3_i -k 'bloodbound.P5a2verify' -k 'bloodbound.P5a2 ' -k 'bloodbound.P5a1'` | `ok listed=0 picked=6 executed=6 passed=6 failed=0 skipped=0 refused=0` |
| full suite `test --engine native probe_p5a2r3` (solo) | `ok listed=0 picked=799 executed=799 passed=799 failed=0 skipped=0 refused=0`, 113.1 s |

My counterexample still passes on r3: `byExtension('object')`, `byExtension('.object')`, `byExtension('.OBJECT')`, `setConfiguration`/`setConfigurationPath('configurationVersion'…)`, `getConfigurationPath('title')`, `getConfiguration('titlex')`.

## Not done / notes

- The author's `--mods-plan` timing claim (6 min 30 s → 3.07 s on real sources) was not reproduced by me; the repo exe does not carry r3 yet.
- Non-blocking notes from r1/r2 stand.
- After ORC replaces the block on main I will re-run the probe on the committed blob and report on main.
