# E218-T1 — midori-ver-drafts — r1

**Verdict: ACCEPT.** The E218 deferred-parts draft reproduces its hashes, passes `check` and its 18 targeted tests here, and my own 13 interlaced PNG vectors (independent Adam7 encoder + PIL 12.3 decode) all match `apng_decode` byte-for-byte. The pak descriptor-lifetime, directory-index, root-order, addSource and load-script logic agrees with the cited original lines on review.

Verified draft: `/tmp/midori/e218/parts/impl1.blood` (911 lines, SHA-256 `f1bcae22…6894`) + `tests1.blood` (600 lines, SHA-256 `d46ecb01…4711`); probe `f5b7e7c5…8816` (118,048 lines) = `main.blood` snapshot `85b66d6c…3c9e` (116,537 lines) + parts. Hashes and probe prefix confirmed.

## Read
- Original: `core/StarImage.cpp:25-119`; `base/StarPackedAssetSource.cpp:60-170`; `base/StarDirectoryAssetSource.cpp:1-94`; `base/StarAssets.cpp:140-160,325-430,1114-1160,1187-1222`; `game/StarRoot.cpp:600-745,386-397`; `client/StarClientApplication.cpp:864-890`.
- Blood (probe): `impl1.blood` `:19-911` — `apng_*` `:19-203`, `pakh_*` `:205-266`, `wsd_*` `:268-494`, `pord_*` `:496-911`; worker probe `probe.blood:116538-118048`.
- Wiki/reports: `coord/reports/E218-T1--midori-imp-e218--r1.md`, `E218-T1--codex-rcn-13--r1.md`, `E218-T2--codex-ver-03--r1.md`.

## Comparison
| Item | Original | Blood draft | Result |
|---|---|---|---|
| PNG decode incl. Adam7, palette/gray/tRNS/16-bit, bottom-up rows | `StarImage.cpp:25-119` | `apng_decode` `:41-203`, pass tables `:31-40` | Match on the 6 worker vectors and my 13 new vectors (below). |
| PNG errors/limits | `StarImage.cpp:29-30,51-54` | `apng_fail` messages `:48-130` | Match: `File <name> is not a png image!`, `Internal error reading png.`; limit outcomes are port additions (`APNG_LIMIT`) as documented. |
| Pak descriptor lifetime / read via handle | `StarPackedAssetSource.cpp:71-167` | `PakhIndex` with `std.os.Fd`, `pakh_open`/`pakh_read`/`pakh_close` `:205-266` | Match on review + worker tests (old handle reads old bytes after `Fs.write` replacement). |
| Pak errors / case-insensitive lookup | `StarPackedAssetSource.cpp:69-86,155-167` | `pakh_open` `:227-245`, `pakh_find`/`pakh_read` `:249-266` | Match on the two original strings checked (`Packed assets file format unrecognized!`, `Requested file '<q>' does not exist in the packed assets file`); see N2. |
| Directory index metadata ignore + CI lookup | `StarDirectoryAssetSource.cpp:24-31,74-94` | `wsd_dir_ignored`/`wsd_dir_index_build`/`wsd_dir_index_lookup` `:443-494` | Match: root `/_metadata` `/.metadata` blocked case-insensitively (regex CI), nested `sub/_metadata` kept, lookups CI return stored spelling. |
| Root scan hidden/`.pak` rules and dirList order | `StarRoot.cpp:610-625,666-686` | `wsd_sort_entries`/`wsd_scan_entries`/`wsd_scan_dir` `:315-420` | Match: skips `.`/`_` names, dirs + case-sensitive `.pak`, entries sorted before processing. |
| addSource patch registration (`patch`, `patch.lua`, `patchlist`, `patchN`) | `StarAssets.cpp:146-149,327-394` | `pord_add_source` `:593-666`, `pord_parse_patchlist` `:554-591` | Match: suffix checks same order, target must exist before current descriptor, patchlist synthetic name `filename:[pair].patches[i]`, CI suffix matching. |
| runLoadScripts phases + memory source | `StarAssets.cpp:395-424` | `pord_scripts_for`/`pord_plan_loads`/`pord_exec_call`/`pord_run` `:750-882` | Match on order (onLoad per source during loop, postLoad after all), `sourcePath::group` memory path and quoted metadata name; Lua bodies injected via `run` seam. |
| applyJsonPatches / checkPatchArray | `StarAssets.cpp:1114-1160,1187-1222`; `StarJsonPatch.cpp:1-140` | `pord_check_patch_array`/`pord_apply_json` `:668-740` | Match: nested array failures skipped, object/string/wrong type abort array, `.lua` via `live_lua53_patch`, JSON merge nulling, missing real patch skipped. |

## Independent recomputations

`/tmp/midori/ver-drafts/e218/genpng.py` writes 13 PNGs with my own Adam7 encoder (zlib + 7-pass packing, size 70–411 bytes) and derives the expected output with PIL 12.3 (RGBA/RGB, rows reversed to match `StarImage.cpp:112-117`; 16-bit RGB expectations taken as high bytes per `png_set_strip_16`). The generated test `bloodbound.E218 independent interlaced png vectors` was appended to a copy of the worker probe and run as part of `-k 'bloodbound.E218'`:

| Input | Expected (PIL / spec) | Blood actual | Method |
|---|---|---|---|
| i_rgba_9x9, i_rgb_5x4, i_gray8_6x6, i_ga8_4x4, i_pal2_trns_5x5, i_pal8_notrns_3x3, i_gray1_11x7, i_pal1_4x4 | RGBA/RGB bytes equal | equal (status OK, `pf` 1/0) | pass |
| i_rgb16_3x3 (interlaced 16-bit RGB) | high byte of each channel | equal | pass |
| n_rgba_4x3 (non-interlaced), i_rgba_1x1, i_rgba_8x8, i_rgba_17x3 | RGBA bytes equal | equal | pass |

Static recomputation from the original cells: suffix lengths (6/7/10/10) from `StarAssets.cpp:146-148,361-368`; metadata ignore regexes from `StarDirectoryAssetSource.cpp:24-31`; root order (configured dirs → UGC dirs → manual) from `StarRoot.cpp:669-686,389-395` and `StarClientApplication.cpp:873-886`; pak error strings from `StarPackedAssetSource.cpp:72-73,159-160`.

## Commands

All via the lock wrapper; probe `/tmp/midori/ver-drafts/e218/probe` (worker probe + my PNG test).

| Command | Result |
|---|---|
| `check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E218'` | `listed=0 picked=19 executed=19 passed=19 failed=0 skipped=0 refused=0`, exit 0 (18 worker + 1 independent test with 13 vectors) |
| symbol scan of the 90 draft top-level names vs current `main.blood` | 0 collisions; 0 duplicate test titles |

## Deferred / risks
- **N1 (non-blocking, scope):** `wsd_collect` models scan order (configured → workshop → manual) but not the later priority/name sort, duplicate-named-source override and `includes`/`requires` dependency sort in `StarRoot.cpp:688-741`. The report does not claim them; they belong with the asset-root wiring (E223b/ORC).
- **N2 (non-blocking, text):** `pakh_open` maps a missing `INDEX` header to `Malformed SBAsset6 index` / `Invalid SBAsset6 index offset or size`, whereas the original raises `No index header found!` (`StarPackedAssetSource.cpp:82-84`); `pord_check_patch_array`'s wrong-type text omits the original `: <type>` suffix (`StarAssets.cpp:1157`). Both are port-only messages not crossed by any test.
- Worker-deferred items unchanged: full `postLoad.lua` bodies with real `assets.*` bindings (injected `run` seam), WorldStorage/threads/ModStorage, real Steam UGC list, CLI wiring of `live_args`/`live_local`, PNG limit constants as port additions.

## Next step
ORC may append `parts/impl1.blood` + `parts/tests1.blood` (expect 18 E218 tests, 10 new) to `main.blood`, run `check`, `-k 'bloodbound.E218'` and the full suite, then wire `apng_decode`/`pakh_*`/`wsd_*`/`pord_*` where E218's runtime still uses `live_png`/`live_json`.
