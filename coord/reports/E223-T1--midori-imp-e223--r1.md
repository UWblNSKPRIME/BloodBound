# E223-T1 / M13r — E223a WorldLayout value core · midori-imp-e223 · r1

**Wave split + first sandbox slice (E223a, recon W1).** E223a is a self-contained, deterministic `WorldLayout` value core with injected seams; the sandbox typechecks, its 17 targeted tests pass, and the full suite on the sandbox is green (see Commands).

## Wave split (E223-T1 / M13r)

Aligned with recon `E223-T1--freecode-rcn-01--r1.md` §7.2 (W1–W5); one extra wave (E223f) closes the selector-arena gap left by E207.

| Wave | Scope (original files) | Depends on | Symbols / tests | Exit criterion |
|---|---|---|---|---|
| **E223a** (this wave = recon W1) | `WorldLayout` value core: `WorldRegionLiquids`/`WorldRegion` JSON, `BlockNoise`, `WorldLayout` JSON/roundtrip, `getWeighting`, cell lookup, `expandRegionInLayer`/preview/add/expand, `setLayerEnvironmentBiome`, `buildRegion`, `addLayer` (single + terrestrial), `finalize`, `buildTerrestrialLayout`/`buildAsteroidsLayout`/`buildFloatingDungeonLayout`, `addBiomeRegion` (`StarWorldLayout.hpp/.cpp`) | E207 `TlrDb`/`TlrTree`, E211 `bps_*`, E194 `BiomeM`, E212–E214 value cores (selector types via seam) | `Wly*`/`wly_*`; tests `bloodbound.E223a *` (17) | no `Root::singleton`; check ok; targeted + full green |
| **E223b** (= recon W2) | `WorldParameters` (`TerrestrialWorldParameters`/`AsteroidsWorldParameters`/`FloatingDungeonWorldParameters` JSON `store`/`read`/`write`, `generate*WorldParameters`) + `WorldTemplate`: ctors, `surfaceLevel`/`undergroundLevel`, `seedFor`, `dungeons()`, `findSensiblePlayerStart`, `blockInfo`/`getBlockInfo`, `customTerrainRegions`/`customTerrainWeighting`, weather domains/layers, preview/add/expand wrappers, `BlockInfo::toJson` (`StarWorldParameters.hpp/.cpp`, `StarWorldTemplate.hpp/.cpp`) | E223a + SkyParameters/WeatherPool/Ambient/Parallax value cores | `Wlt*`/`wlt_*`; tests `bloodbound.E223b *` | configs injected explicitly (`/world_template.config`, `/terrestrial_worlds.config`) |
| **E223c** (= recon W3) | `DungeonGenerator` core: `Rule`/`Brush` parse, `Tile`, `Connector`, `Part`, `PartReader` seam, `Writer` buffers (`finishPart`/`flushLiquid`/`flush`/`reset`), `DungeonDefinitions`/`DungeonDefinition` (LRU 20), `generate`/`buildDungeon`, `MicroDungeonFactory` (`StarDungeonGenerator.hpp/.cpp`, `StarMicroDungeon.cpp`) | E223a/b + in-memory `DungeonGeneratorWorldFacade` | `Dgn*`/`dgn_*`; tests `bloodbound.E223c *` | fake `PartReader` + fake facade; no real assets |
| **E223d** (= recon W4) | `WorldGeneration` integration: `DungeonGeneratorWorld`, `WorldGenerator::generateSectorLevel`, `prepareTiles`, `generateMicroDungeons`, `generateCaveLiquid`/`determineLiquidLevel`/`levelCluster`, `prepareSector`, `placeBiomeGrass`, `replaceBiomeBlocks`, `reapplyBiome`, `placePlant`, `enqueuePlacement` (`StarWorldGeneration.hpp/.cpp`) | E223a–c | `Wgn*`/`wgn_*`; tests `bloodbound.E223d *` | deterministic 64×64 in-memory run levels 1→4 |
| **E223e** (= recon W5) | `TMXPartReader`, `ImagePartReader`, real `BiomeDatabase`/`BiomeItemDistribution` wiring (E211), `TerrainDatabase` asset scan, `dungeon_generation_benchmark` (`StarDungeonTMXPart.cpp`, `StarDungeonImagePart.cpp`, `StarBiomeDatabase.cpp`) | E223a–d + real assets | `tpr_*`/`ipr_*`/`bdb_*` | real `.dungeon`/`.tmx`/`.png` roundtrip + benchmark |
| **E223f** (new) | Unified terrain selector arena: merge E207 `TlrTree` with E212 `Displacement`, E213 `WormCave`, E214 `KarstCave`, `ridgeblocks`, `islandSurface` into one `TerrainDatabase` factory used by `WorldLayout`/`WorldTemplate`; remove E207 `Deferred terrain selector type '<t>'` markers | E207, E212–E214, E223a | `trn_*` unified factory; tests `bloodbound.E223f *` | every selector type constructible through one factory |

Why E223a first: it is the only slice that needs no game assets, no world facade and no real selector configs; every later wave (`WorldTemplate`, `DungeonGenerator` world facade, `WorldGeneration`) consumes `WorldLayout` (recon §7.2).

## Read

- Original (relative to `OpenStarbound/source`): `game/StarWorldLayout.hpp:15-176`; `game/StarWorldLayout.cpp:12-104,106-316,318-376,378-388,390-488,490-531,533-645,647-792,794-864,866-955,957-985`; `core/StarStaticRandom.hpp:19-93`; `core/StarXXHash.hpp:59-124`; `core/StarPerlin.hpp:183-203`; `core/StarJson.cpp:170-234,426-503,526-531,750-754,1026-1036`; `core/StarJsonExtra.cpp:45-58,166-183`; `core/StarMathCommon.hpp:150-152`; `core/StarList.hpp:634-641,744-747`; `core/StarAlgorithm.hpp:178-190`; `core/StarMaybe.hpp:290-295`; `core/StarRandom.hpp:132-138`; `game/StarBiome.cpp:15-31`; `game/StarBiomeDatabase.cpp:67,143-192`; `game/StarTerrainDatabase.cpp:20-40`; `game/StarWorldParameters.hpp:38-177`.
- Blood base: `main.blood` snapshot at HEAD `9a97e00` (`main.blood` last commit `3f474dc`), 116,393 lines, SHA-256 `c6232bee206a5388788694e843dc46d2e28be9115fa930060249886733b1aa28` (content equals `git show HEAD:main.blood`; working tree had CRLF at snapshot). The current working-tree `main.blood` has uncommitted +144 lines from ORC (E220h) and 0 occurrences of `wly_`/`Wly`/`WLY_`.
- Blood dependencies used: E207 `TlrDb`/`TlrTree`/`tlr_*` (`main.blood:60139-60810`), E211 `bps_xxh32_seeded`/`bps_sr_float`/`bps_rng_pick`/`bps_perlinf_store` (`main.blood:68472-68980`), E194 `BiomeM`/`biome_*` (`main.blood:50453-50540`), `xxh64` (`14994`), `rs_*` (`2194-2235`), PerlinF helpers (`52913-53160`), JSON helpers (`7610-7790`), `spt_*` (`54406-54490`), `plx_*` (`65857-66000`), `jp_obj_set` (`8475`), `color_rgbf` (`255-258`), `RectI` (`872`), `imax`/`imin` (`22-27`).
- Wiki/reports: `coord/reports/E223-T1--freecode-rcn-01--r1.md` (§1.1, §7.2), `wiki/m13f-terrain-selectors.md`, `wiki/m13k-displacement.md`, `wiki/m13n-wormcave.md`, `wiki/m13o-karstcave.md`, `wiki/m04bz-effectemitter-universesettings-biome.md` (Biome section), `coord/reports/E214-T1--codex-imp-02--r1.md` (sandbox/native-test conventions).

## Patch proposal (sandbox → main.blood)

Append only; no existing line of `main.blood` is edited.

- Sandbox probe: `C:\Users\freska\AppData\Local\Temp\midori\e223a\probe\probe.blood` = `base.blood` (116,393 lines) + `impl1.blood` (1,677 lines) + `tests1.blood` (1,082 lines) = 119,152 lines; SHA-256 `347a94a3abec7a0349679c51cca2ee893bd9557b7c54e416857217608c2e7312`.
- `impl1.blood`: 1,677 lines, SHA-256 `2ea081ef6f34c9145daeeb83c9b238d611eab08fd5cfebd69f1d7e156a1d6506`; probe lines 116394–118070.
- `tests1.blood`: 1,082 lines, SHA-256 `7bb1a0a84f71cae600cf3658943b439555513229f95e015f1c5a17da3fdb9f9f`; probe lines 118071–119152.
- Collision check: `grep -c -E "wly_|Wly|WLY_" main.blood` → 0 on the snapshot and 0 on the current working-tree `main.blood`; all new top-level names are prefixed `Wly`/`wly_`/`WLY_` (tests use `wly_t_*` helpers and test names `bloodbound.E223a *`).
- Integration steps for ORC: append `impl1.blood`, then `tests1.blood`, to the current `main.blood`; run `blood check`, `blood test --engine native -k 'bloodbound.E223a'`, full `blood test --engine native`. The only shared-checkout write of this IMP was this report.

Changed ranges (sandbox `probe.blood`):

| Range | Content |
|---|---|
| 116394–116565 | `Wly*` types: `WlyRegionLiquids`, `WlyRegion`, `WlyBlockNoise`, `WlySel`, `WlyLayer`, `WlyRegionWeighting`, `WlyLayout`, `WlyRegionParams`, `WlyTerrestrialRegion`/`Layer`/`Params`, `WlyAsteroidsParams`, `WlyFloatingDungeonParams`, `WlyBiomeRecipe`/`Factory`, `WlyEnv`, `WlyRegionCell`, `WlyExpandOut`, `WlyAddRegionOut`, `WLY_*` constants |
| 116567–116703 | strict Json accessors `wly_j_*`, `wly_json_to_vec2i`/`vec2u`/`recti`, `wly_json_from_vec2u`/`recti`, `wly_perlinf_from_json`/`from_seed` |
| 116705–116747 | `wly_bytes_*`, `wly_sr_u64_str`, `wly_sr_u64_u64_str`, `wly_sr_hash32_3`, `wly_sr_float_range`, `wly_sr_layer_offset` |
| 116749–116849 | `WlyRegionLiquids`/`WlyRegion` ctors, JSON read/write, `wly_u32_list_*` |
| 116851–116943 | `WlyBlockNoise` default/fromJson/build/toJson/apply, `wly_clamp_f32` |
| 116945–117137 | `WlyLayout` ctor/sized, `wly_biome_from_json`, `wly_layout_from_json`/`to_json` |
| 117139–117205 | `wly_region_at`, `wly_get_biome`, `wly_get_terrain_selector`, `wly_sel_get`, `wly_layout_set_selector`, `wly_register_biome`/`selector`, `wly_xwrap` |
| 117187–117323 | `wly_find_containing_cell`, `wly_left_cell`, `wly_right_cell`, `wly_cell_weighting`, `wly_add_layer_weighting`, `wly_sort_weighting_desc`, `wly_get_weighting`, `wly_find_layer_and_cell` |
| 117325–117543 | `wly_insert_i64`/`u64`, `wly_sort_region_cells`, `wly_expand_region_in_layer`, `wly_preview_add_biome_region`, `wly_preview_expand_biome_region`, `wly_expand_biome_region`, `wly_set_layer_environment_biome` |
| 117545–117621 | `wly_biome_factory_*`, `wly_biome_create`, `wly_biome_sky_coloring`, `wly_env_new` |
| 117623–117894 | `wly_region_params_*`, `wly_build_region`, `wly_add_layer_single`, `wly_add_region`, `wly_add_layer_terrestrial`, `wly_finalize` |
| 117896–118010 | `wly_build_terrestrial_layout`, `wly_build_asteroids_layout`, `wly_build_floating_dungeon_layout` |
| 118012–118070 | `wly_add_biome_region` |
| 118071–119152 | helpers `wly_t_*` + 17 tests `bloodbound.E223a *` |

## Comparison

| Item | Original | Blood | Result |
|---|---|---|---|
| `WorldRegionLiquids`/`WorldRegion` fields + JSON | `StarWorldLayout.hpp:21-50`, `.cpp:12-63` | `WlyRegionLiquids`, `WlyRegion`, `wly_region_from_json`/`to_json` | exact read order (`terrainSelectorIndex`, `foregroundCaveSelectorIndex`, `backgroundCaveSelectorIndex`, `blockBiomeIndex`, `environmentBiomeIndex`, `caveLiquid`, `caveLiquidSeedDensity`, `oceanLiquid`, `oceanLiquidLevel`, `encloseLiquids`, `fillMicrodungeons`, 3 selector-index arrays); strict `getUInt`/`getInt`/`getFloat`/`getBool`/`getArray`; 14-key `toJson` order preserved |
| `BlockNoise` | `.cpp:65-104`, `.hpp:54-71` | `WlyBlockNoise`, `wly_block_noise_default`/`from_json`/`build`/`to_json`/`apply` | build labels `HorizontalNoise`, `VerticalNoise`, `XNoise`, `yNoise`; keys `horizontalNoise`/`verticalNoise`/`noise`/`noise`; angle in float*double→float, `sin`/`cos` float, `xc`/`zc` double intermediate→float, floor of float sums, y clamped to `[0, worldSize[1]]` inclusive (quirk kept) |
| `WorldLayout(Json)`/`toJson` | `.cpp:320-376`, `.hpp:150-160` | `WlyLayout`, `wly_layout_from_json`/`to_json` | read order `worldSize`, `biomes`, `terrainSelectors`, `layers`, `regionBlending`, `blockNoise`, `blendNoise`, `playerStartSearchRegions`; `opt()` null/missing → `None`; `toJson` key order; absent `Maybe` → JSON `null` (`Maybe::value()` default `Json()`); `jsonToVec2U` keeps `"jsonToVec2I"` error text |
| `getBiome`/`getTerrainSelector` | `.hpp:166-176` | `wly_get_biome`, `wly_get_terrain_selector` | 1-based; both error texts kept, including upstream copy-paste `"WorldLayout::getTerrainSelector called with null or out of range BiomeIndex"` |
| `registerBiome`/`registerTerrainSelector` | `.cpp:794-810` | `wly_register_biome`/`selector` | append + 1-based index; pointer dedup unreachable from `WorldLayout` call paths (every call passes a fresh object) — Injected/Divergence |
| `findContainingCell`/`leftCell`/`rightCell` | `.cpp:967-985` | `wly_find_containing_cell`/`left_cell`/`right_cell` | `xwrap` + lower_bound (x equal to boundary belongs to the left cell); wrap left/right x values (`x + W`, `x - W`) |
| `getWeighting` | `.cpp:390-488` | `wly_cell_weighting`, `wly_add_layer_weighting`, `wly_get_weighting` | lower_bound on `yStart`; vertical blend inside `regionBlending/2`; `x > (xMin+xMax)/2.0f`; `std::min(std::max())` clamp modelled NaN-propagating; inner/left/right append order; `total <= 0` skip; descending sort (stable insertion sort — Divergence on equal weights vs `std::sort`) |
| `expandRegionInLayer` | `.cpp:649-792` | `wly_expand_region_in_layer`, `wly_sort_region_cells` | single-cell no-op; `newWidth == worldW` shortcut (single cell, empty boundaries, one full rect); `currentWidth >= newWidth` no-op; `starAssert(size>0 && size<3)` → error text; `ceil(0.5*diff)` right / `floor(0.5*diff)` left; wrap split; overlap clip (`rInside` clips rBound to `target.lBound`, `lInside` clips lBound to `target.rBound`); sort by `rBound`; boundaries = all but last `rBound` |
| `previewAddBiomeRegion`/`previewExpandBiomeRegion`/`expandBiomeRegion` | `.cpp:490-518,620-628` | `wly_preview_add_biome_region`, `wly_preview_expand_biome_region`, `wly_expand_biome_region` | dummy cell + left target cell insertion (`insertX`, `insertX-1`); preview returns rects, expand commits layer |
| `setLayerEnvironmentBiome` | `.cpp:520-531` | `wly_set_layer_environment_biome` | sets every cell's region `environmentBiomeIndex` to containing cell's `blockBiomeIndex`; returns `getBiome(...)->baseName`; error from `getBiome` |
| `buildRegion` | `.cpp:812-864` | `wly_build_region` | selector/biome order: terrain (`Terrain`), fgCave (`ForegroundCaveSeed`), bgCave (`BackgroundCave`), biome (`BiomeSeed`), subBlocks (`subBlocks`), ores interleaved fg/bg per ore (`FGOreSelector`/`BGOreSelector`) with commonality from `ores[i].second`; `blockBiomeIndex = environmentBiomeIndex = registerBiome(biome)` |
| `addLayer` single + terrestrial | `.cpp:866-955` | `wly_add_layer_single`, `wly_add_region`, `wly_add_layer_terrestrial` | first `buildRegion(primary)` for `primaryEnvironmentBiomeIndex` (biome/selectors stay registered); `useSecondaryEnvironmentBiomeIndex`; `spawnBiomeIndexes`; cells `[region, sub, region]`; `staticRandomFloatRange` with `++mix`; `sub >= 1.0` → `"Relative size of subRegion must be less than 1.0!"`; boundaries `LayerOffset` + `(int)W * (rel/total)`; wrap rotate (`takeLast` to front, boundary minus W) then prepend last cell; `playerStartSearchRegions` `RectI(last, max(0,yBase-yRange), next, min(H,yBase+yRange))` |
| `finalize` | `.cpp:957-965` | `wly_finalize` | sort layers by `yStart` (stable insertion sort); `Parallax::fadeToSkyColor` Deferred |
| `buildTerrestrialLayout` | `.cpp:106-238` | `wly_build_terrestrial_layout`, `wly_region_params_from_terrestrial` | layer order core, reversed underground, subsurface, surface, atmosphere, space; every `String` → `Some` selector (even empty); `blendSize`; optional block/blend noise; `finalize(skyColoring.mainColor)` |
| `buildAsteroidsLayout` | `.cpp:240-290` | `wly_build_asteroids_layout`, `wly_region_params_from_asteroid_cfg` | injected asteroids config; `randSource.randFrom(terrains)` via E211 `bps_rng_pick` (upper-tail clamp inherited Divergence); base height `worldH/2`; 6 required cfg strings (`oreSelector` read twice); layers y0 empty, bottom asteroid, top empty; `opt("blockNoise")`; player-start rect `(0, bottom, W, top)`; `finalize(Color::Black)` |
| `buildFloatingDungeonLayout` | `.cpp:292-316` | `wly_build_floating_dungeon_layout` | one layer y=0; `biome Some` → `biomeSkyColoring(name, seed)` validated (result discarded), no finalize; `biome None` → `finalize(Color::Black)` |
| `addBiomeRegion` | `.cpp:533-618` | `wly_add_biome_region` | layer lookup by `layerMinHeight` across core/underground/subsurface/surface/atmosphere/space; copy target terrain/fg/bg selectors, ore index lists, liquids; `createBiome`; `newBiome.ores = oldBiome.ores`; subBlock selectors from new biome's `subBlocks`; env copied from target; insert `newRegion` at cell index + left target cell; expand `+1` to width |

## Independent recomputations

Method: separate JS model (`/tmp/midori/e223a/vectors/vec.mjs`, `gen.mjs`, `model.mjs`) with BigInt XXH64/XXH32, explicit `Math.fround`, MWC `RandomSource`, PerlinF, BlockNoise, weighting/expand/addLayer formulas; no Blood code imported. Self-test matched `XXH64("",0)=ef46db3751d8e999`, `XXH32("",0)=02cc5d05`, E214 `kcs_seed(-4, 0x0102030405060708, "CaveDecision")=e8d285cabe8df2a8`, E214 gate `a9c5fd0a`. One vector error was found and fixed during this work: the JS model initially subtracted f64 endpoints in `srFloatRange`; after switching to f32 endpoints (`0.6f - 0.2f`), the model matched Blood (`0.519397497177124`, not the earlier `0.5193974375724792`) — Blood follows C++ float arithmetic.

| Input | Expected | Blood actual | Method |
|---|---|---|---|
| `staticRandomU64(42, "Terrain")` | 16196973387081780793 | same | JS XXH64 seeded 1997293021376312589 over LE64(seed) ++ label |
| `staticRandomU64(42, i, "FGOreSelector")`, i=0/1 | 1218853620263580861 / 17023390994605624789 | same | LE64(seed) ++ LE64(i) ++ label |
| `staticRandomI32Range(0,99,42,0,"LayerOffset")` (y=0,10,20,25) | 96, 59, 22, 30 | same | LE64 ++ LE32(y) ++ label; `UINT64_MAX/(max-min+1)`; wrap seed 3 → 98 |
| `staticRandomFloatRange(0.2,0.6,42,2,10)` / `(0.2,0.6,123456789,2,0)` | 0.519397497177124 / 0.47067785263061523 | same | XXH32 seed 2938728349, `(h & 0x7fffffff)/2^31` f32, f32 `v*(max-min)+min` |
| `BlockNoise.apply` cfg perlin×3, seed 42, 100×50: (10,20),(0,0),(50,25),(99,49),(33,7),(1,49) | [13,19],[2,3],[52,21],[102,50],[35,2],[4,50] | same | JS PerlinF + apply formula; seed 123456789 (10,20)→[8,17], (50,25)→[46,27] |
| `getWeighting` 2 layers (y0 b[50] R0,R1; y20 b[30] R2,R3), blend 10 | (25,0) [(1,25,R0)]; (49,0) [(0.6000000238418579,49,R0),(0.4000000059604645,49,R1)]; (50,22) [(0.699999988079071,50,R3),(0.15000000596046448,50,R0),(0.15000000596046448,50,R1)]; (99,22) [(0.42000001668930054,99,R3),(0.2800000011920929,-1,R2),(0.18000000715255737,99,R1),(0.12000000476837158,-1,R0)]; (25,-1) [] | same | JS getWeighting (f32 weights, 3-cell inner/left/right, desc sort) |
| `getWeighting` blending 0 | (25,0) [(1,25,R0)]; (50,0) [] | same | NaN-propagating clamp quirk |
| `expandRegionInLayer` L1 b[30,70] R0,R1,R2 cell1→50 | rects [70,0,75,50],[25,0,30,50]; bounds [25,75]; cells [R0,R1,R2] | same | JS expand model |
| L2 b[10] cell0→30; L3 b[90] cell1→30 | L2 bounds [20,90] cells [R0,R1,R0]; L3 bounds [10,80] cells [R1,R0,R1] | same | wrap split + overlap clipping |
| L4 b[20,60] R0,R1,R0 cell0→70; previewAdd(30,10) w20; previewExpand(50,10) w60 | rects [20,0,25,50],[55,0,60,50]; previewAdd rects [30,0,40,50],[20,0,29,50]; previewExpand rects [50,0,55,50],[-5,0,0,50] | same | dummy-cell insertion + expand |
| `addLayer` W=100 seed 42 region(1,1) sub(0.5,0.5), y=0/10/20/30/40 | bounds [21,71,96]/[34,59,84]/[22,47,97]/[29,54,79]/[6,56,81]; cells PSPP/SPPS/PPSP/SPPS/PSPP | same | JS addLayer model (f32 rel sizes, wrap, prepend) |
| `addLayer` seed 42 y10 region(0.5,1.0) sub(0.2,0.5); seed 3 y0 | bounds [30,59,87] cells SPPS; seed 3 bounds [23,73,98] cells PSPP | same | same model |
| `buildRegion` seed 42, biome `alpha` subBlocks[10,11], ores[(100,.5),(101,.25)] | 9 selectors: seeds Terrain/FG/BG/`subBlocks0,1`/`FGOre0`,`BGOre0`,`FGOre1`,`BGOre1`; commonality 1,1,1,1,1,.5,.5,.25,.25; fgOre [6,8], bgOre [7,9] | same | JS staticRandom vectors |
| `buildTerrestrialLayout` fixture (100×50, seed 42, 5 layers, biome `beta`) | 15 biomes, 45 selectors, 10 regions, 20 start rects (e.g. y0 [0,0,21,13],[21,0,71,13],[71,0,96,13],[96,0,100,13]); blockBiome 2/3, 5/6, 8/9, 11/12, 14/15; env false 1/4/7/10/13, env true = blockBiome | same | JS addLayer model + fixture derivation |
| `addBiomeRegion` seed 42 pos(30,10) `alpha` `SB` width 20 | new region id 2, blockBiome 3, env 1, subBlock sel [4], ores copied [(99,1.0)], cells [0,2,0,1], bounds [20,40,50], selector seed 1683378751565551641 ww 100 bh 5 c 1 | same | expand model + staticRandom |
| `buildAsteroidsLayout` seed 42, 2 terrains | randu64 16745781535191484885 → idx 1; seed 123456789 → 8103424616534297905 → idx 0 | same | JS RandomSource MWC + `randUInt(1)` |
| `buildFloatingDungeonLayout` world 50×50, height 20, `Some("beta")`/`None`/`Some("nope")` | 1 layer y0, blockBiome 1 env 1 / blockBiome 0 env 0 / `"No such biome 'nope'"` | same | direct model |
| `WorldLayout` JSON roundtrip + `toJson` key order | 8 top keys, layer keys `yStart,boundaries,cells`, region 14 keys; absent noise → JSON null; null input → `None` | same | Blood `star_json_equal` + `aps_obj_entries` order checks |

## Commands

All heavy runs used the machine lock wrapper (`bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" ...`) from `/tmp/midori/e223a/probe`. Native tests compiled with the toolchain already on PATH (`D:\Apps\LLVM\bin\clang.exe`); no extra env vars were set by this IMP.

| Command | Result |
|---|---|
| `blood check probe.blood` (base+impl+tests) | `ok: check`, exit 0 |
| `blood test --engine native probe.blood -k 'bloodbound.E223a'` | `ok listed=0 picked=17 executed=17 passed=17 failed=0 skipped=0 refused=0`, exit 0 |
| `blood test --engine native probe.blood` (full suite on sandbox) | `ok listed=0 picked=515 executed=515 passed=515 failed=0 skipped=0 refused=0`, exit 0 (baseline 498 + 17 new; waited in the shared lock queue, run completed 15:13:04Z) |
| `grep -c -E "wly_|Wly|WLY_" main.blood` | 0 on snapshot (116,393 lines) and 0 on current working tree (116,537 lines) |

Notes on test runs: first targeted run gave 12/17 passed; the 5 failures were test-expectation errors (full-width expand leaves 1 cell; wrap-left expansion produces 3 cells; ore selector indexes are interleaved fg/bg per ore; single-cell asteroid layer; `srFloatRange` f32 endpoint fix), all corrected against the independent model; implementation needed no behavioural change after the initial keyword rename (`region` is a Blood keyword; field renamed `region_id`).

## Deferred / risks

**Deferred**
- `Parallax::fadeToSkyColor` in `finalize` (`.cpp:960-964`): `BiomeM.parallax` is raw `Json` in E194; no Parallax model yet.
- `SkyColoring` computation in `biomeSkyColoring` (`StarBiomeDatabase.cpp:67`): layout discards the result (`.cpp:310-311`); only the biome-name lookup/error is modelled.
- `WorldLayout` DataStream `operator<<`/`operator>>` (`.hpp:163-164`): declared only, no upstream definition; JSON-only here (recon R2).
- `Root::singleton`/asset scanning: injected via `WlyEnv` (`TlrDb` from E207, `WlyBiomeFactory` recipes, `use_secondary_environment_biome_index` from `/terrestrial_worlds.config`, `player_start_search_y_range` from `/world_template.config`).
- Selector types `displacement`, `wormcave`, `karstcave`, `ridgeblocks`, `islandSurface`: E207 returns `Deferred terrain selector type '<t>' (not implemented in E207)`; E212–E214 selectors are separate models with different signatures; unified factory is E223f.
- `WorldParameters` full structs/JSON and `WorldTemplate`: E223b.
- Log calls (`Logger::info`) omitted.

**Injected / Divergence**
- `WorldRegion` `shared_ptr` identity modelled as region ids into `WlyLayout.regions` (`WLY_NULL_REGION = UINT64_MAX` for the null dummy in `previewAddBiomeRegion`); `registerBiome`/`registerTerrainSelector` always append because pointer dedup is unreachable from `WorldLayout` call paths.
- Sorts (`getWeighting` weights, region cells by `rBound`, layers by `yStart`) use stable insertion sort; upstream `Star::sort` is `std::sort` (`StarAlgorithm.hpp:178-180`), tie order unspecified.
- `starAssert(targetCells.size() > 0 && < 3)` in `expandRegionInLayer` returns an error string instead of throwing; guards for empty cells/layers and out-of-range `secondarySubRegions` avoid upstream UB.
- `setLayerEnvironmentBiome` on empty layout returns an invented error string instead of UB.
- `Biome(Json)` strictness inherited from E194 `BiomeM` (lenient scalar defaults; raw `spawnProfile`/`parallax`/`ambientNoises`/`musicTrack`); only the non-object `Cannot call get with key on Json type <t>, must be Object type` error is enforced here (`StarBiome.cpp:15-31`).
- `bps_rng_pick` upper-tail clamp (E211 documented divergence) applies to `randFrom(terrains)`.
- `Wly*Params` are layout-input subsets of `VisitableWorldParameters`/`Terrestrial*`/`Asteroids*`/`FloatingDungeon*`; full parameter structs and `store()`/`generate*` are E223b.
- Base snapshot lag: working-tree `main.blood` gained +144 uncommitted lines (ORC E220h) after the snapshot; the integrator should append to current `main.blood` and re-run check/tests.

**Risks**
- All value structs are cloned per call (Vec/PerlinF/Json); not benchmarked. Fine for layout construction and tests; `WorldGeneration` hot paths (E223d) may need shared arenas or refs.
- `getWeighting` with `regionBlending == 0` and `x == xMax` produces NaN weights (upstream quirk, covered by test); callers must set blending first.
- `BlockNoise::apply` clamps y to `[0, worldSize[1]]` inclusive (recon R8) — kept.
- `addBiomeRegion` copies the old biome's ore list verbatim and creates no ore selectors for new ores (upstream behaviour); if new ore selectors are wanted, that is a later design change.
- Tests rely on f32 exact equality; the vectors are exact binary32 values computed by the JS model, not decimal approximations.

## Next step

1. ORC: append `impl1.blood` + `tests1.blood` (or the equivalent `E223a` part) to current `main.blood`; run `blood check`, targeted `blood test --engine native -k 'bloodbound.E223a'`, full `blood test --engine native`; then integrate E223a into the E223 wave record.
2. VER: recompute the vectors above independently (the JS model `vec.mjs`/`gen.mjs`/`model.mjs` can be reused or re-derived from the cited original lines) and confirm the E223a test block.
3. Next IMP wave: E223b `WorldTemplate`/`WorldParameters` on top of `Wly*`; E223f unified selector arena before any config referencing displacement/wormcave/karstcave/ridgeblocks/islandSurface is built through `WorldLayout`.
