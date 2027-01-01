# P3a-2 — BLOO-55 (midori-imp) — r1

**Draft ready.** Terrain generation from a `WltParams` template into `P3tGrid` chunks: sector
generation levels, cave liquid fill, biome finalize (grass mods, collision, ocean pressure).
`blood check` ok, targeted `bloodbound.P3g` 5/5, 0 name collisions, 0 comment findings.

## 1. What / where

Parts (written outside the repo tree):

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/p3a2/parts/impl1.blood` | 540 | prefix `p3g_`/`P3g*`: 42 functions, 4 structs, 18 constants — generation levels, cave liquid, biome finalize, collision table |
| `/tmp/midori/p3a2/parts/tests1.blood` | 341 | 12 fixture helpers + 5 tests `bloodbound.P3g …` |

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`
(probe `probe.blood` = 159 443 + 540 + 341 = 160 324 lines, probed against `main.blood` SHA-256
`fca690b8720f8aafb7d0529bbbe559239b2d605de9e760f9b50e10f2516e1f41`). No manifest change, no new C file.

Sources read: `game/StarWorldGeneration.cpp` 670-686 (`generateSectorLevel`), 731-781
(`replaceBiomeBlocks`), 895-1019 (`generateCaveLiquid`), 1021-1132 (`prepareSector`), 1133-1181
(`placeBiomeGrass`), 1448-1526 (`caveLiquidSeeds`, `determineLiquidLevel`, `levelCluster`);
`game/StarWorldStorage.cpp:620-660` (sector levels); `game/StarCollisionBlock.hpp:40-124`
(`BlockCollisionSet`, `isSolidColliding`, `biomeForegroundCollision`); `game/StarGameTypes.hpp:170-197`;
`game/StarMaterialTypes.hpp:9-96`; `game/StarStaticRandom.hpp:19-72`; `game/StarRect.hpp:452`;
`game/StarWorldGeneration.cpp:35-49` (collision overrides).

### Structures

| Item | Shape | Original |
|---|---|---|
| `P3gMatDb` | `{ collision: Vec<(u16, u8)> }` — injected material collision kinds | `MaterialDatabase::materialCollisionKind` |
| `P3gLevel` | `{ sector: WsSector, level: i64 }` | `SectorMetadata::generationLevel` |
| `P3gWorld` | `{ template: WltTemplate, db: P3tMatDb, matdb: P3gMatDb, grid: P3tGrid, levels: Vec<P3gLevel> }` | `WorldServer` + `WorldStorage` sector map |
| `P3gCaveLiquid` | `{ open, bad, cand: Vec<(i64,i64)> }` — sorted point sets | `Set<Vec2I>` locals of `generateCaveLiquid` |

| API | Behaviour |
|---|---|
| `p3g_world_new(t, db, matdb)`, `p3g_world_from_params(params, sky, seed, template_config, env, db, matdb)` | `WorldTemplate(params, …)` then a grid of `world_w × world_h` |
| `p3g_world_sector_level(w, s)`, `p3g_world_generate_sector(w, s, target)`, `p3g_world_generate_region(w, rect, target)`, `p3g_world_generate_all(w, target)` | run levels `cur+1 … min(target, Finalize)` once per sector, recording each level |
| `p3g_gen_base_tiles(w, s)` | `p3t_fill_sector` (P3a-1 template → block-info path) |
| `p3g_gen_cave_liquid(w, s)` | `generateCaveLiquid` (cpp:895-1019) |
| `p3g_gen_finalize(w, s)` | `prepareSector` tile loop (cpp:1035-1060) |
| `p3g_column_surface(grid, x, y_top)` | topmost non-empty foreground tile in a column, `-1` when empty or unloaded |
| `p3g_level_cluster`, `p3g_determine_liquid_level` | `levelCluster` / `determineLiquidLevel` exposed for vectors |
| `p3g_fg_collision`, `p3g_mat_collision`, `p3g_is_block_collision` | `biomeForegroundCollision` + `BlockCollisionSet` |

## 2. Generators and selectors: how surface and caves are chosen per biome

The generator does not resolve terrain itself: every tile comes from the template → block info path
(`wlt_block_info` → `p3t_fill_sector`), so P3a-1's `p3t_prepare_tile` is the only tile writer.

**Selectors** are E207's `TerrainSelector` arena (`tlr_db_register` / `tlr_db_create_named` /
`tlr_create_type` / `tlr_get`), reached through the `WlyEnv.terrain_db` the layout is built with:

| type | status in this probe | used by |
|---|---|---|
| `constant`, `flatSurface`, `perlin`, `max`, `minmax`, `mix`, `rotate`, `cache` | construct + evaluate | fixtures and any E223b template whose regions name them |
| `perlin` function names | `perlin`, `billow`, `ridgedMulti` | `ridge` fixture |
| `wormcave`, `karstcave`, `islandSurface`, `displacement`, `ridgeblocks` | **Deferred** — `tlr_create_type` still returns `Deferred terrain selector type '<t>' (not implemented in E207)`; their E212–E214 models are standalone and not wired into the template path (E223f) | — |

Fixture registry (`p3g_t_db`): `zero`/`solid` = constant 0 / 1, `flat` = `flatSurface` (base height of
the region's layer), `ridge` = `max(flatSurface, perlin(perlin, octaves 1, freq 0.05, amp 8))`;
regions pick them by name through `blockSelector` and `fgCaveSelector` / `bgCaveSelector`.

**Surface**: per tile `terrain_select = Σ wᵢ · selectorᵢ(x, y)` over the layer regions whose
horizontal cell weight `wᵢ` is non-zero (two cells on the horizontal seam, two layers inside the
`regionBlending = 20` vertical band); `terrain = terrain_select > 0` after the custom-terrain quintic
blend. Therefore the solid profile is `flatSurface` = `layerBaseHeight − y` plus any perlin the
region's block selector mixes in. The block biome is the highest-weight region's `blockBiomeIndex`;
its biome supplies `mainBlock`, `subBlocks` (first matching sub-block selector) and ore mods.

**Caves**: a tile is a foreground cave when `Σ wᵢ · fgCaveSelectorᵢ > 0` (background caves are a
separate sum, both attenuated by `surfaceCaveAttenuationDist/Factor` near the surface). A foreground
cave keeps the foreground empty and gives the background the biome main block; a background cave
empties the background. Ocean liquid appears when the foreground is empty and `y < oceanLiquidLevel`;
`encloseLiquids` turns the enclosed case into filled liquid.

**P3g's own generation**, on top of that tile fill:

1. **BaseTiles** — `p3t_fill_sector`, the template → block info fill.
2. **MicroDungeons** — level marker only; the dungeon generator is E223c (Deferred).
3. **CaveLiquid** — `generateCaveLiquid` (cpp:895-1019): the block info of the sector centre gives
   `caveLiquid`, `caveLiquidSeedDensity`, `fillMicrodungeons`, `encloseLiquids`; seeds sit on a
   `int(100 / density)` frequency grid inside the sector region (cpp:1448-1466); the flood walks
   open foreground tiles inside the sector padded by 31, rejects non-block collisions, dungeons,
   open backgrounds when not enclosing and foreign liquids, then poisons from the bounds border;
   the surviving candidates plus their solid neighbours are split into 4-connected clusters, each
   cluster is levelled (`levelCluster`, cpp:1502-1526) and filled with `LiquidStore::filled` at
   level 1 and pressure `1 + liquidLevel − y`; `encloseLiquids` gives empty backgrounds the block
   biome's main block.
4. **Finalize** — `prepareSector` tile loop: endless ocean source keeps its pressure
   (cpp:1045-1053), a source on a background tile of a non-dungeon tile loses `source`, biome
   placeholder materials/mods are replaced or cleared (`replaceBiomeBlocks`), biome grass and
   ceiling mods are placed from the biome's surface/underground placeables with
   `staticRandomFloat(seed, x, y) <= density` and their biome-mod hue shift (`placeBiomeGrass`),
   and the foreground collision is set from `P3gMatDb` with preserved `None/Platform/Block`
   overrides.

## 3. Comparison

| Item | Original | Blood | Result |
|---|---|---|---|
| level order | `BaseTiles → MicroDungeons → CaveLiquid → Finalize` | same four levels, re-entrant per sector | equal |
| cave liquid seeds | cpp:1448-1466 | `p3g_cave_liquid_seeds` (same frequency grid, `contains` filter, `< max` bound) | equal |
| propose filter | cpp:938-962 | `p3g_cave_propose` field-for-field | equal |
| poison step | cpp:971-981 (`-1,0`, `+1,0`, `0,+1`) | same three neighbours | equal |
| cluster leveling | cpp:1502-1526 | `p3g_level_cluster` (`<=` quirks kept) | equal |
| liquid fill | cpp:1010-1018 | `filled(fillLiquid, 1.0, 1+L−y)`, enclose background | equal |
| ocean source fixup | cpp:1045-1053 | `p3g_finalize_tile` | equal |
| biome grass | cpp:1133-1181 | `p3g_place_biome_grass` | equal |
| biome block replace | cpp:731-781 | `p3g_replace_biome_blocks` | missing-biome branch only (Divergence) |
| collision | `biomeForegroundCollision` cpp:41-49 | `p3g_fg_collision` + injected table | equal (table injected) |
| storage levels | `WorldStorage::generateSectorToLevel` cpp:620-660 | `p3g_world_generate_sector` | no queue / adjacent step-down (Divergence) |

## 4. Independent recomputations (in-test vectors)

Fixture: 20×50 terrestrial world built with `p3g_t_world`: core [0,10) dirt 200 hue 9, subsurface
[10,20) dirt 200 with cave liquid 1 at seed density *d* and `enclose` flag, surface [20,40) grass 100
hue 7 (`flat` = 30−y) with grass mod 300 / ceiling mod 303 on surface placeables, grass mod 301 /
ceiling mod 304 on underground placeables (all densities 1.0), atmosphere and space empty.
Materials: 100 and 200 → Block(5).

| Input | Expected | Blood actual | Method |
|---|---|---|---|
| `p3g_world_generate_sector` 4 levels on sector (0,0) | levels 1,2,3,4; re-run of a reached level is a no-op | matches | level bookkeeping + `stv_eq` |
| base fill (3,29) | fg 100 bg 100 hue 7/7, mods NoMod, collision 0, blockBiome = block info | matches | hand rule |
| base fill (3,30), (3,31) | empty fg | matches | boundary |
| base fill (3,15) | fg 200 bg 200 hue 9 | matches | hand rule |
| finalize (3,29) | fg_mod 300, mod hue 7, bg_mod NoMod, collision 5 (material 100 Block) | matches | hand rule |
| finalize (3,15) | no mods; collision 5 | matches | interior tile |
| finalize (3,30) | empty, collision 1 (None) | matches | empty material |
| `p3g_fg_collision(100,100,0)` | 5 | 5 | table lookup |
| `p3g_fg_collision(65535,100,5)` | 5 | 5 | preserved Block override |
| `p3g_fg_collision(100,65535,5)` | 1 | 1 | current == old, new wins |
| `p3g_fg_collision(200,100,2)` | 2 | 2 | preserved Platform |
| `p3g_fg_collision(65535,200,4)` | 5 | 5 | Slippery is not preserved |
| `p3g_mat_collision(65535)` / `(777)` | 1 / 5 | 1 / 5 | defaults |
| `ridge` surface, 20 columns | surface y 29…44, ≥2 distinct heights, solid 20…y, empty above, fg 100, block-info terrain flips at y/y+1 | matches | property + probe-consistency |
| ridge subsurface (10…19) | fg 200 bg 200, biome main block 200 | matches | hand rule |
| `p3g_column_surface` on an empty grid | −1 | −1 | unloaded column |
| `levelCluster` 2×3 enclosed block | pressures 2.0 (y=3), 1.0 (y=4) | matches | hand sets, maxY 4, minY INT_MAX |
| `levelCluster` open pair with a gap | no results | 0 entries | minY = y−1, level = INT_MIN |
| `levelCluster` 2-tile shaft | 2.0 then 1.0 | matches | min branch |
| `determineLiquidLevel` 3 spots, 2 clusters | 1.0 each in key order | matches | BFS + wrap |
| cavity x∈[3,9) y∈[10,15) bg 200, density 20 (freq 5), enclose | 30 liquid tiles, pressure 5.0 (y=10) … 1.0 (y=14); neighbours dry | matches | hand flood/leveling |
| same cavity, bg empty, enclose true | bg becomes 200 (centre biome) and liquid | matches | cpp:1016-1017 |
| same cavity, bg empty, enclose false | no liquid, bg stays empty | matches | bad-node filter |
| same cavity, density 0 | no liquid | matches | seed gate |
| finalize ceilings/floors: (4,26)/(4,24) over an empty-bg hole | 303 / 300 (surface placeables) | matches | cpp:1146-1167 |
| finalize (6,26)/(6,24) over a bg-backed hole | 304 / 301 (underground placeables) | matches | cpp:1146-1167 |
| ocean tile (1,3) endless | source true, level 1.0, pressure 12.0 | matches | `15 − 3` |
| ocean tile (2,4) with background 100 | source false, pressure 11.0, liquid kept | matches | cpp:1045-1053 |

## 5. Commands (probe, lock wrapper, compiler 0.0.28)

Probe `/tmp/midori/p3a2/probe/`: `probe.blood` = `main.blood` (SHA-256 above) + `impl1.blood` +
`tests1.blood`; `package.blood`, `pkg/`, `vendor/`, `workspace.blood` copied from the p3a1 probe.

```bash
cd /tmp/midori/p3a2/probe
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" check probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" test --engine native probe.blood -k 'bloodbound.P3g'
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` (exit 0) |
| targeted `-k 'bloodbound.P3g'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| targeted `-k 'bloodbound.P3'` (P3a1 + P3g together) | `10/10` |
| collision scan `grep -cE "p3g_\|P3g" main.blood` | 0 |
| `bun scripts/check-comments.mjs <parts>` | 0 findings (exit 0) |
| `bun scripts/playable.mjs parts <impl> <tests>` | `ok` both (exit 0) |
| full suite / lint / release build | not run (optional for a draft) |

## 6. Deferred / injected / divergences

- **Injected**: `P3gMatDb` (material → collision kind; empty = None, unknown = Block so an unloaded
  default tile blocks in the flood). Biome placeables/grass mods come from the E211 `BiomeM`.
- **Deferred**: the `MicroDungeons` level (E223c dungeon generator), biome item placement and plants
  in `prepareSector` (cpp:1072-1130), the sector generation queue and adjacent-sector step-down
  (`WorldStorage::generateSectorToLevel` cpp:620-660), the five terrain selector types listed in §2
  (E223f), asteroid/floating-dungeon layouts.
- **Divergence**: `replaceBiomeBlocks` only runs its missing-biome branch because base fill already
  writes real biome materials (no `Biome*MaterialId` placeholders); `p3g_column_surface` returns −1
  at an unloaded sector instead of reading the default tile; seed `frequency < 1` returns no seeds
  (upstream would loop forever); `p3g_determine_liquid_level` wraps x through `pmod(world_w)` like
  `geometry.xwrap` while the point sets stay unwrapped.
- Not modelled: world save/load of the generated sectors (P4 seam), tile entities, liquid engine
  `activateLiquidRegion` after `Finalize`, client prediction.

## 7. Next step

- ORC: append `impl1.blood` + `tests1.blood` to `main.blood`, then check + full suite + release build.
  No manifest or C-source change is required.
- P3a-3 (sector bring-up) can call `p3g_world_from_params` + `p3g_world_generate_sector` per sector
  and send the resulting `P3tGrid` chunks; P3b-1 can use `p3g_column_surface` for spawn placement.
