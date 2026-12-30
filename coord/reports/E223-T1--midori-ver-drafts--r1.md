# E223-T1 — midori-ver-drafts — r1

**Verdict: ACCEPT (E223a slice).** The WorldLayout value core reproduces its hashes, passes `check` and its 17 targeted tests here, and my own XXH64/XXH32 implementation (written from `StarStaticRandom.hpp`, self-tested) reproduces the reported static-random vectors and the f32 `staticRandomFloatRange` value.

Verified draft: `/tmp/midori/e223a/parts/impl1.blood` (1,677 lines, SHA-256 `2ea081ef…6506`) + `tests1.blood` (1,082 lines, SHA-256 `7bb1a0a8…9f9f`); probe `347a94a3…7312` (119,152 lines) = `parts/base.blood` (`c6232bee…aa28`, 116,393 lines = `git show HEAD:main.blood`) + parts. Hashes confirmed.

## Read
- Original: `game/StarWorldLayout.cpp:12-104,106-376,390-488,490-531,533-645,649-792,794-864,866-955,957-985`; `core/StarStaticRandom.hpp:1-95`; `core/StarXXHash.hpp:55-130`.
- Blood (probe): `impl1.blood` `:1-1677` (`wly_cell_weighting` `:815-825`, `wly_add_layer_weighting` `:826-846`, `wly_get_weighting` `:867-930`, `wly_sr_u64_str` `:325-329`, `wly_sr_hash32_3` `:331-336`, `wly_sr_float_range` `:338-342`, `wly_sr_layer_offset` `:344-352`).
- Wiki/reports: `coord/reports/E223-T1--midori-imp-e223--r1.md`, `E223-T1--freecode-rcn-01--r1.md`.

## Comparison
| Item | Original | Blood draft | Result |
|---|---|---|---|
| `staticRandomU64` / `staticRandomI32Range` / `staticRandomFloatRange` | `StarStaticRandom.hpp:29-46,59-62,74-82`; `StarXXHash.hpp:55-130` | `wly_sr_u64_str` `:319-323`, `wly_sr_u64_u64_str` `:324-330`, `wly_sr_hash32_3` `:331-336`, `wly_sr_float_range` `:338-342`, `wly_sr_layer_offset` `:344-352` | Match: my independent Python XXH64/XXH32 reproduces all checked vectors (below). |
| `getWeighting` / `addLayerWeighting` / `cellWeighting` | `StarWorldLayout.cpp:390-488` | `wly_cell_weighting` `:815-825`, `wly_add_layer_weighting` `:826-846`, `wly_get_weighting` `:867-930` | Match on review: f32 division of int diffs, midpoint `x > (xMin+xMax)/2.0f`, `clamp(0.5 - d/blend, 0, 1)`, `total <= 0` skip, inner/left/right append with `> 0` guard, vertical blend inside `regionBlending/2`, desc sort. |
| `findContainingCell`/`leftCell`/`rightCell`, `expandRegionInLayer`, `preview*`, `setLayerEnvironmentBiome` | `.cpp:490-531,620-628,649-792,967-985` | `wly_find_containing_cell` `:794-800`, `wly_left_cell`/`wly_right_cell` `:801-813`; `wly_expand_region_in_layer` `:960-1092`; preview/expand/set-env `:1094-1160` | Match on the worker's 17 vectors; `expand` step formulas (`ceil(0.5*diff)` right / `floor` left) and wrap-split logic read against `.cpp:649-792`. |
| `buildRegion`, `addLayer`, `finalize`, `build*Layout`, `addBiomeRegion` | `.cpp:106-316,533-618,812-955,957-965` | `wly_build_region` `:1230-1304`, `wly_add_layer_single` `:1305-1330`, `wly_add_region` `:1331-1382`, `wly_add_layer_terrestrial` `:1383-1478`, `wly_finalize` `:1479-1502`; `wly_build_terrestrial_layout` `:1503-1554`, `wly_build_asteroids_layout` `:1555-1599`, `wly_build_floating_dungeon_layout` `:1600-1618`; `wly_add_biome_region` `:1619-1677` | Match on the worker vectors (selector seeds, cells, boundaries, env/block biome indexes, asteroid terrain pick, floating dungeon lookup). |

## Independent recomputations

`/tmp/midori/ver-drafts/xxh.py` — my own XXH64/XXH32 from the xxHash spec, self-tested (`XXH64(“”)=ef46db3751d8e999`, `XXH64(“abc”)=44bc2cf5ad770999`, `XXH32(“”)=02cc5d05`, `XXH32(“abc”)=32d153ff`), seeds/layouts from `StarStaticRandom.hpp` (`1997293021376312589` / `2938728349`, LE64 seed ++ label etc.):

| Input | Expected (my xxh.py) | Worker vector in report | Match |
|---|---|---|---|
| `staticRandomU64(42, "Terrain")` | `16196973387081780793` | `16196973387081780793` | yes |
| `staticRandomU64(42, 0, "FGOreSelector")` | `1218853620263580861` | `1218853620263580861` | yes |
| `staticRandomU64(42, 1, "FGOreSelector")` | `17023390994605624789` | `17023390994605624789` | yes |
| `staticRandomI32Range(0, 99, 42, y, "LayerOffset")`, y=0,10,20,25 | `96, 59, 22, 30` | `96, 59, 22, 30` | yes |
| `staticRandomFloatRange(0.2, 0.6, 42, 2, 10)` (f32 endpoints) | `0.519397497177124` | `0.519397497177124` | yes |

## Commands

All via the lock wrapper; probe `/tmp/midori/ver-drafts/e223a/probe` (exact copy of the worker probe, hash `347a94a3…7312`).

| Command | Result |
|---|---|
| `check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E223a'` | `listed=0 picked=17 executed=17 passed=17 failed=0 skipped=0 refused=0`, exit 0 |
| prefix/symbol scan vs current `main.blood` (119,337 lines at 19:30Z) | `wly_`/`Wly`/`WLY_`: 0 occurrences |

## Deferred / risks
- **N1 (non-blocking, integration note):** the draft base is `git show HEAD:main.blood` (116,393 lines), 144 lines behind the working tree snapshot other drafts use; ORC must append to current `main.blood` and re-run check/tests (the worker's report says the same; my current-main scan found no prefix hits).
- Non-blocking divergences as documented by the IMP: stable insertion sorts vs `std::sort` tie order, `starAssert` in `expandRegionInLayer` returned as an error string, injected `WlyEnv` for `Root::singleton`, `Parallax::fadeToSkyColor` and `SkyColoring` deferred, E207 selector factory deferred to E223f.

## Next step
ORC may append `parts/impl1.blood` + `parts/tests1.blood` to `main.blood`, run `check`, `-k 'bloodbound.E223a'` (expect 17/17) and the full suite; then E223b.
