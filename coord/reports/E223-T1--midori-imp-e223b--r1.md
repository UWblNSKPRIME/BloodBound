# E223-T1 / M13r — E223b WorldParameters + WorldTemplate value core · midori-imp-e223 · r1

**Sandbox draft for E223b (recon W2).** Append-only value core for the three world-parameter types
(`TerrestrialWorldParameters` / `AsteroidsWorldParameters` / `FloatingDungeonWorldParameters` JSON read/store,
disk store/load, `generate*WorldParameters`) and `WorldTemplate` (ctors, levels, `seedFor`, `dungeons()`,
`findSensiblePlayerStart`, custom terrain regions + weighting, `blockInfo`/`getBlockInfo`, weather domains/layers,
preview/add/expand wrappers, `BlockInfo::toJson`) on top of E223a `Wly*`. Sandbox: `blood check` ok, targeted
`bloodbound.E223b` 9/9, full native suite 606/606 on the sandbox.

## Read

- Original (relative to `OpenStarbound/source`): `game/StarWorldParameters.hpp:10-189`; `.cpp:11-42,44-58,60-90,92-138,140-160,162-210,212-308,310-350,352-408,410-429,431-461,463-637,639-668,670-714`; `game/StarWorldTemplate.hpp:18-225`; `.cpp:16-18,20-44,46-65,67-85,87-99,101-164,166-191,193-206,208-254,256-283,285-366,368-390,392-411,413-483,485-581,583-597,599-617,619-670,672-702,704-860,862-881`; `game/StarSkyTypes.hpp:35-57`, `StarSkyTypes.cpp:32-84`; `core/StarStaticRandom.hpp:19-124`; `core/StarWeightedPool.hpp:62-69,140-152,154-184`; `core/StarJsonExtra.cpp:30-39,212-236,238-272,289-294,366-381,418-431`; `core/StarJsonExtra.hpp:323-350`; `core/StarJson.cpp:334-338,426-530,568-573,764-769,1016-1024,1038-1049`; `game/StarBiomeDatabase.cpp:40-60,62-65,67-99,102-105,198-206`; `game/StarLiquidsDatabase.cpp:105-107`; `game/StarRandom.hpp:128-143,157-180`; `game/StarInterpolation.hpp:82-84`.
- Blood base: `main.blood` working tree at HEAD `cb1b14f` (v0.1.0), 137,750 lines, SHA-256 `93afb2b92eea4d7e43ddc6c56967b48b889e10a52dd78c2abb07ce32e8c27265` (= `git show HEAD:main.blood`; working tree unchanged at snapshot time).
- Blood dependencies (in `main.blood`): E223a `Wly*`/`wly_*` (`126034-127700`: `WlyTerrestrialParams` 126093, `WlyEnv` 126129, `wly_layout_from_json` 126544, `wly_layout_to_json` 126657, `wly_get_weighting` 126837, `wly_find_layer_and_cell` 126873, `wly_preview_*` 127064/127080, `wly_expand_biome_region` 127089, `wly_env_new` 127159, `wly_finalize` 127449, `wly_build_terrestrial_layout` 127473, `wly_build_asteroids_layout` 127525, `wly_build_floating_dungeon_layout` 127570, `wly_add_biome_region` 127589, `wly_block_noise_apply` 126498); E194 `BiomeM`/`biome_new`; E207 `TlrDb`; E209 `AmbientTrackGroup` (not needed here); `spt_*` (`54406-54542`), `wly_j_*`/`wly_json_*`/`wly_bytes_*`/`wly_sr_*` (126340-126730), geometry `wgeo_*`/`poly_*` (`872-1200,42300-42540`), `color_*` (`255-500`), `jp_obj_set` (`8475`), `bps_xxh32_seeded`, `bps_sr_float`, `xxh64`, `rs_*` (`2194-2235`, `38913-38934`), `gtype_str_list`, `aps_obj_entries`, `star_json_*`, `perlinf_get2`, `fix_inside_out_poly`, `pfr_poly_from_json`, `ap_poly_to_json`.
- Wiki/reports: `coord/reports/E223-T1--midori-imp-e223--r1.md` (wave split, E223a conventions), `coord/reports/E223-T1--freecode-rcn-01--r1.md` (§4.1-4.6, §6.3), `wiki/m13u-world-layout.md` (E223a).

## Patch proposal (sandbox → main.blood)

Append only; no existing line of `main.blood` is edited.

- Parts: `/tmp/midori/e223b/parts/impl1.blood` (2,940 lines, SHA-256 `65c97548d7e27420465794d8b774e674333b38f5fb9d9038b86e8d4d5ac6048d`) + `/tmp/midori/e223b/parts/tests1.blood` (813 lines, SHA-256 `c92e9375e860da9a74f691edc259f11016ec8dc8631625a0cf36b9daae980236`).
- Sandbox probe `/tmp/midori/e223b/probe/probe.blood` = base (137,750) + impl1 + tests1 = 141,503 lines, SHA-256 `330ac15281e1b0342af325d627a86e4fd809b6a288f9505a46d7d78b793fc3c8`.
- Collision check: `grep -c -E "wlt_|Wlt|WLT_" main.blood` → 0 on the snapshot; impl adds 203 top-level `wlt_*`/`Wlt*`/`WLT_*` names (no duplicates), tests add 34 `wlt_t_*` helpers + 9 tests named `bloodbound.E223b *`.
- Integration steps for ORC: append `impl1.blood`, then `tests1.blood`, to the current `main.blood`; run `blood check`, `blood test --engine native -k 'bloodbound.E223b'`, full `blood test --engine native`. Note: with a warm cache (`slot3` here) the check is ~11 s and the full suite ~77 s; a *content change* to the probe in a cache dir costs a full re-typecheck (observed 40-80 min on this file, cold slot caches), so run the integration gates with the ORC's warm cache and a generous timeout, and do not run two heavy checks against one cache dir.
- Only shared-checkout write of this IMP: this report.

Changed ranges (sandbox `probe.blood`):

| Range | Content |
|---|---|
| 137752–137791 | header/scope/seams/Deferred/Divergence comment block |
| 137792–137855 | `WLT_WPT_*`, `WLT_BEAM_*`, `WLT_EDGE_*`, empty-id constants; `wlt_ci_eq`, enum name/from-name lookups |
| 137856–138124 | `wlt_j_*` Json accessors (`key`, `arr_req`, `arr_def`, `f32/bool/str/i64_def`, `opt_str`, `opt`), `wlt_str_list`/`wlt_directives_*`, `wlt_opt_*_json`, `wlt_json_to_color`/`from_color`, `wlt_pool_from_json`/`to_json`/`add`, `wlt_json_to_vec2f`/`from`, `wlt_json_to_polyf`/`from`, `wlt_json_merge` |
| 138125–138245 | static-random helpers (`wlt_sr_h64_strs`, `h32_strs`, `h64_i32`, `h64_shuffle`, `h64_seed`, `double_h`, `f32_h`, `i32_range`, `u32_range`, `f32_range`, `index`, `shuffle`, `u64_1s/2s/3s`, `f32_1s/2s`, `double_1s`) |
| 138246–138349 | `WltSkyColoring` + JSON |
| 138350–138937 | `WltCommon`/`WltTerrRegion`/`WltTerrLayer`/`WltTerrestrial`/`WltAsteroids`/`WltFloatingDungeon`/`WltParams`; ctors; JSON read/store for all three + base; `wlt_terrestrial_assign`; `wlt_params_*`; `wlt_disk_store_params`/`wlt_disk_load_params` |
| 138938–138968 | `Wlt*` → `Wly*Params` mapping |
| 138969–139360 | biome/liquid seams: `WltBiomeEntry`, `wlt_j_idx`, `wlt_binned_choice`, `wlt_biome_*` (airless/statusEffects/hueShift/hasWeather/weathers/skyColoring), `wlt_liquid_id`, `wlt_pool_select_index`/`uniques` |
| 139361–139845 | `wlt_gen_pick`/`pick_opt`/`read_region`/`read_layer`/`layer_take`; `wlt_generate_terrestrial`; `wlt_generate_asteroids`; `wlt_generate_floating` |
| 139846–140229 | `WltWeatherDomain/Layer/Dungeon/BlockInfo/CustomTerrainRegion/CelestialParams/Env/Template`; `wlt_block_info_to_json`; `wlt_template_base/new_size/apply_layout/determine_world_name/setup_weather_domains/new/from_celestial/from_json/store` |
| 140230–140313 | accessors/setters (`celestial_parameters`, `world_parameters`, `sky_parameters`, `world_layout`, `world_seed`, `world_name`, `size`, `set_world_*`, `set_sky_parameters`, `in_surface_layer`, `weathers`, `weather_domains`, `weather_layers`, `weather_domain`, `weather_layer_at`, `environment_status_effects`, `breathable`, `gravity`, `seed_for`) |
| 140314–140357 | custom terrain regions (`add_custom_terrain_region`, `add_custom_space_region`, `clear_custom_terrains`, `custom_terrain_weighting`) |
| 140358–140545 | `wlt_biome_at`, `wlt_selector_get`, `wlt_get_block_info`, `wlt_block_info`, `is_outside`, `is_outside_rect`, `block_biome_index`, `environment_biome_index` |
| 140546–140588 | `wlt_add_layer_dungeons`, `wlt_dungeons` |
| 140589–140629 | `wlt_find_player_start` |
| 140630–140690 | `wlt_preview_add_biome_region`, `wlt_preview_expand_biome_region`, `wlt_add_biome_region`, `wlt_expand_biome_region` |
| 140691–141503 | tests (`wlt_t_*` helpers + 9 `bloodbound.E223b *` tests) |

## Comparison

| Item | Original | Blood | Result |
|---|---|---|---|
| `VisitableWorldParameters(Json)` / `store()` | `StarWorldParameters.cpp:28-58` | `wlt_common_from_json` / `wlt_common_store` | 13 keys, source order; `typeName` default `""`, `gravity` 1.0f, `airless` false, `weatherPool` `getArray(...,{})`, `environmentStatusEffects` `opt().apply(jsonToStringList).value()`, `overrideTech`/`globalDirectives` optional, beam rule default `"Surface"`, edge default `"None"`; `store()` emits key order `typeName…worldEdgeForceRegions` |
| `TerrestrialRegion`/`TerrestrialLayer` read+store | `.cpp:93-120,166-210` | `wlt_terr_region_from_json`/`_to_json`, `wlt_terr_layer_from_json`/`_to_json` | exact key order (13 keys per region, 10 per layer), strict `getString/getUInt/getInt/getFloat/getBool/getArray`, `secondaryRegions`/`secondarySubRegions` transformed in order |
| `TerrestrialWorldParameters(Json)` | `.cpp:92-138` | `wlt_terrestrial_from_json` | order: base, `primaryBiome`, `surfaceLiquid`, `sizeName`, `hueShift`, `skyColoring`, `dayLength`, `blockNoise`, `blendNoise`, `blendSize`, 4 layers, `undergroundLayers`, `coreLayer` |
| `TerrestrialWorldParameters::operator=` | `.cpp:140-160` | `wlt_terrestrial_assign` | copies only derived fields; the base part of the destination is kept (quirk; tested) |
| `AsteroidsWorldParameters` default vs JSON | `.cpp:310-332` | `wlt_asteroids_new` / `wlt_asteroids_from_json` | default ctor sets `airless=true`; the JSON ctor runs only the base ctor, so absent `airless` → false (quirk; tested) |
| `FloatingDungeonWorldParameters` | `.cpp:352-380` | `wlt_floating_from_json`/`_store` | `biome`/`dayMusicTrack`/`nightMusicTrack`/`dayAmbientNoises`/`nightAmbientNoises` are `optString`; absent → JSON `null` |
| `diskStore/diskLoadVisitableWorldParameters` | `.cpp:410-429` | `wlt_disk_store_params`/`wlt_disk_load_params` | null pointer ↔ JSON null; `store().setAll({"type": name})`; `getString("type")` + case-insensitive name map; unknown → `Key '<x>' not found in Map::get()` |
| `SkyColoring` | `StarSkyTypes.cpp:32-84` | `WltSkyColoring` + JSON | 9 fields, pair order `get(0)`,`get(1)`; default all `Color::Clear` |
| `jsonToColor`/`jsonFromColor` | `StarJsonExtra.cpp:212-236` | `wlt_json_to_color`/`_from_color` | `[r,g,b(,a)]` in 0-255 f32 divided by 255, string `#hex`/named via `color_from_name`; export uses bytes and omits alpha 255; texts `Json not an array of size 3 or 4 in jsonToColor`, `Json of type <t> cannot be converted to color`, `Named color <s> not found` |
| `jsonToWeightedPool<String>`/`jsonFromWeightedPool` | `StarJsonExtra.hpp:323-350`, `StarWeightedPool.hpp:62-69` | `wlt_pool_from_json`/`_to_json`/`_add` | entry `[w,item]` or `{weight,item}`; `weight <= 0` dropped; null pool → empty; export `{weight,item}` |
| `jsonToDirectivesList`/`jsonFromDirectivesList` | `StarJsonExtra.cpp:366-381` | `wlt_directives_list`/`wlt_directives_json` | Directives = string; empty directives skipped on export (tested) |
| `jsonMerge` | `StarJson.cpp:1038-1049` | `wlt_json_merge` | recursive object merge, null merger keeps base, otherwise merger replaces |
| staticRandom shapes | `StarStaticRandom.hpp:19-124` | `wlt_sr_*` | XXH64(1997293021376312589)/XXH32(2938728349) over LE64(seed) ++ args; `int` args 4-byte LE; `staticRandomDouble`; `i32/u32` range without clamp; float range in f32; `staticRandomFrom`/`ValueFrom` (empty → default); shuffle `mix` first, forward Fisher-Yates |
| `WeightedPool::selectUniques(n, seed)` | `StarWeightedPool.hpp:140-152,154-184` | `wlt_pool_select_uniques` | `++seed` per draw, `staticRandomDouble(seed)`, accumulate `weight/total`, `target <= acc`; index set ascending |
| `binnedChoiceFromJson` | `StarJsonExtra.cpp:418-431` | `wlt_binned_choice` | descending on `pair[0]`, first `<= target`, default null; ties keep list order (upstream `std::sort` unstable — Divergence) |
| `BiomeDatabase` seams | `StarBiomeDatabase.cpp:40-105,198-206` | `wlt_biome_airless`/`status_effects`/`hue_shift`/`has_weather`/`weathers`/`sky_coloring` | `hueShiftOptions` `staticRandomU32(seed,"BiomeHueShift") % n`; weather binned list → `staticRandomFrom(..., "WeatherPool")` → pool; `skyOptions` via `staticRandomFrom(..., "BiomeSkyOption")` + `option.query("<key>[i]")` |
| `generateTerrestrialWorldParameters` | `.cpp:463-637` | `wlt_generate_terrestrial` | merge order planetDefaults→size→type; threat/gravity/dayLength/surfaceBiomeSeed; per-region biome (binned) + 6 selectors + cave/ocean liquid + enclose/fill; subRegion list; secondary count/shuffle/sub; dungeon count + `selectUniques`; layer order space, atmosphere, surface, subsurface, underground1..n, core; airless/statusEffects/hueShift/weatherPool/skyColoring from the biome seams; primarySurfaceLiquid = ocean ? ocean : cave; `beamUpRule` default `Surface`, edge default `Top` |
| `generateAsteroidsWorldParameters` | `.cpp:639-668` | `wlt_generate_asteroids` | `typeName="asteroids"`, `environmentStatusEffects` `getArray(...,{})`, edge default `TopAndBottom`, `asteroidsTop/Bottom` |
| `generateFloatingDungeonWorldParameters` | `.cpp:670-714` | `wlt_generate_floating` | `threatLevel` default 0, `dungeonSurfaceHeight` default base, `dungeonUndergroundLevel` default 0; `musicTrack`/`ambientNoises` aliases feed both day/night |
| `WorldTemplate` ctors | `.cpp:16-85,599-608` | `wlt_template_base`, `wlt_template_new_size`, `wlt_template_new`, `wlt_template_from_celestial`, `wlt_template_from_json` | base requires `customTerrainBlendSize`, `customTerrainBlendWeight`, `blockCacheSize`; default geometry 2048×2048; `Vec2U` ctor overrides size; params ctor rejects null (`Cannot create WorldTemplate from non-visitable world`); celestial ctor messages `Celestial parameters for constructing WorldTemplate not found!`; JSON ctor reads `celestialParameters`, `worldParameters`, `skyParameters`, `seed`, `size`, optional `regionData`, `customTerrainRegions` |
| `WorldTemplate::store()` | `.cpp:87-99` | `wlt_template_store` | 7 keys; `regionData` null when no layout; `customTerrainRegions` `{region, solid}` |
| `determineWorldName` | `.cpp:610-617` | `wlt_determine_world_name` | celestial name → floating dungeon display name (injected table; miss = `Key '<x>' not found in Map::get()`) → `""` |
| `setupWeatherDomains` | `.cpp:619-670` | `wlt_setup_weather_domains` | terrestrial definitions order core, undergroundN..1, subsurface(inherits), surface, atmosphere(inherits), space; `maxHeight` = next definition min or world height; terrain-weather biome appends its own domain; inherits lowers `surface.effectsMinHeight`; non-terrestrial: single `surface` domain at `(int)undergroundLevel()` and one layer 0..height |
| `surfaceLevel`/`undergroundLevel`/`inSurfaceLayer` | `.cpp:143-164` | `wlt_surface_level`, `wlt_underground_level`, `wlt_in_surface_layer` | terrestrial base/min height, floating underground, else height/2 and 0 |
| `seedFor` | `.cpp:595-597` | `wlt_seed_for` | `XXH64(LE64(seed) ++ LE32(xwrap(x)) ++ LE32(y) ++ "Block")` |
| `dungeons()` | `.cpp:256-283` | `wlt_dungeons` | floating single forced dungeon; terrestrial per layer `floor(W/n)` spacing, offset `staticRandomU32Range(0, W, seed, baseHeight)`, wrap `(off+spacing)%W`, `blendWithTerrain=true` |
| `findSensiblePlayerStart` | `.cpp:166-191` | `wlt_find_player_start` | 2 reads of template config; `randFrom(regions)` (`randUInt(n-1)`), `randInt(xMin,xMax)` (`Maximum bound in randInt must be >= minimum bound!`), top-down y scan for `terrain && !terrain(y+1)` and free rect `(x-r, y+1, x+r, y+1+h)`; returns `(x, y+1)` or None |
| `addCustomTerrainRegion`/`Space`/`clearCustomTerrains` | `.cpp:193-206` | `wlt_add_custom_terrain_region`/`space`/`clear` | bounds = poly bound box; solid flag |
| `customTerrainWeighting` | `.cpp:672-702` | `wlt_custom_terrain_weighting` | padded-bounds test, `polyDistance` < blendSize, weight `1 - d/blend`, non-solid negated, `total <= 0` handled by `min > blend` check → (0,0), else `(final*blendWeight, 1 - min/blend)`; `minimumDistance` starts at FLT_MAX |
| `getBlockInfo`/`blockInfo`/`isOutside`/`isOutside(RectI)` | `.cpp:285-366,704-860` | `wlt_get_block_info`, `wlt_block_info`, `wlt_is_outside`, `wlt_is_outside_rect`, `wlt_block_biome_index`, `wlt_environment_biome_index` | flat weighting; blend noise offset; block noise apply / block weighting with `x+offset` / transition weighting; biomeTransition threshold; weighted terrain select then `quintic2(ct.second, terrainSelect, ct.first)`; cave selectors only when `terrainSelect > 0`, attenuation below dist; liquids from primary flat region; `encloseLiquids && y < oceanLiquidLevel` forces terrain + foregroundCave; mainBlock/subBlocks/ores rules incl. `primaryBlock.xValue - blendNoiseOffset` for sub-blocks and raw `(x, y)` for ores |
| `BlockInfo::toJson` | `.cpp:862-881` | `wlt_block_info_to_json` | 16 keys in source order (tested) |
| preview/add/expand wrappers | `.cpp:208-254` | `wlt_preview_add_biome_region`, `wlt_preview_expand_biome_region`, `wlt_add_biome_region`, `wlt_expand_biome_region` | terrestrial: layout rects padded by `ceil(blendSize)`; non-terrestrial: empty result + log text `Cannot add biome region to non-terrestrial world!` / `Cannot expand biome region on non-terrestrial world!` |
| accessors/setters | `.cpp:101-141,413-483,583-593` | `wlt_template_*` / `wlt_weathers` / `wlt_weather_domain` / `wlt_weather_layer_at` / `wlt_breathable` / `wlt_environment_status_effects` / `wlt_gravity` / `wlt_threat_level` | `gravity` falls back to template config `defaultGravity`; `breathable` = `!airless` (true without parameters); `threatLevel` = 0 without parameters |

## Independent recomputations

Method: independent JS models in `/tmp/midori/e223b/vectors`: `m1.mjs` re-implements `generateTerrestrialWorldParameters`, `readLayer`/`readRegion`, `binnedChoiceFromJson`, `selectUniques`, biome seams over the same fixture JSON (`terr_cfg.json`); `m2.mjs`–`m5.mjs` recompute `seedFor`, `staticRandomU32Range` dungeon offsets, `quintic2` in f32 (explicit `Math.fround`) and the asteroids generator; XXH64/XXH32/MWC primitives come from the E223a model (`/tmp/midori/e223a/vectors/vec.mjs`). No Blood code imported. One model bug was found and fixed while cross-checking: `biomeHueShift` uses `SurfaceBiomeSeed` (not the world seed); after the fix the model matched Blood (0.2 for seed 42, 0.1 for seed 7).

| Input | Expected | Blood actual | Method |
|---|---|---|---|
| `generateTerrestrial("forest","small",42)` threat/gravity/dayLength/hue | 7.608778476715088 / 0.729893684387207 / 875.626708984375 / 0.20000000298023224 (f32) | same | JS `m1.mjs` |
| same, face params | primary `"alphaBiome"`, surface `layerMinHeight 1000`, `baseHeight 1200`, primary `caveLiquid 1` density `0.4320329427719116`, `oceanLiquid 1` level `1195`, primarySub `"betaBiome"/"sel_s1"`, 2 secondary regions (`"alphaBiome"`, `"gammaBiome"` ocean level `1203`), dungeons `["d3"]`, xv 7 | same | JS `m1.mjs` |
| same, other layers | core `100/150` density `0.3255347013473511` level `145`; underground1 `200` `"sel_a1"` density `0.4199390113353729` level `295`; underground2 `250` `"gammaBiome"` ocean `2` level `353`; subsurface `500/700`; atmosphere `1400/1300` `"sel_s2"`; space `1800/2000` | same | JS `m1.mjs` |
| `generateTerrestrial(...,7)` | threat `6.701578140258789`, gravity `0.743615984916687`, dayLength `605.596435546875`, hue `0.10000000149011612`; surface dungeons `["d1","d2","d3"]`; 1 secondary (`"gammaBiome"` cave `2` density `0.3425571918487549`); core density `0.38332605361938477`; underground1 `"sel_a2"` density `0.4139081835746765` | same | JS `m1.mjs` |
| weather pools | `alphaBiome` pool `[(1,"rain"),(2,"clear")]` (zero weight dropped) | same | JS `m1.mjs` |
| generated template (seed 42, 3000×2000) | surfaceLevel 1200, undergroundLevel 1000, 4 domains `surface(500), core(100), underground1(200), atmosphere(1400)`, 7 layers `core(100-250) underground2(250-200) underground1(200-500) subsurface(500-1000, domain surface) surface(1000-1400) atmosphere(1400-1800) space(1800-2000)` | same | JS `m1.mjs` + original cpp:619-670 |
| `dungeons()` on generated templates | seed 42: base_x `1599`; seed 7: `536, 1536, 2536` | same | JS `m3.mjs` `staticRandomU32Range(0,3000,seed,1200)` |
| `dungeons()` on the 20×50 fixture (seed 42, yBase 30, 2 dungeons) | base_x `7, 17`; spacing 10 | same | JS `m2.mjs` |
| `seedFor` | `(99, W=100, 5,7)` = 13509522897392277552; `(99,100,-1,0)` = 9081955788699388531; `(42,3000,3005,7)` = 11030155704351597697 | same | JS `m4.mjs`/`m5.mjs` |
| `generateAsteroids(42)` / `(7)` | threat `1.7608778476715088` / `1.670157790184021`; gravity `0.24597874283790588` / `0.24872320890426636`; airless true, typeName `asteroids` | same | JS `m2.mjs` |
| `customTerrainWeighting` + `quintic2` | solid square at distance 0 → `(0.5, 1.0)` then terrain true (quintic2 = 0.5); space square at distance 1 blended by 4 → `(-0.5, 0.75)`, quintic2 = `-0.3447265625` → terrain false; far point `(0,0)` | same | JS `m2.mjs` (f32 quintic2) + cpp:672-702 |
| block info fixture (20×50, terrain/zero selectors) | surface `(3,25)`: terrain true, fg/bg 100, mods 0; subsurface `(3,15)`: fgCave true, bgCave false, fg 65535, bg 201, bgMod 300; core `(3,5)`: enclose ocean forces terrain+fgCave, bg 400, ocean `2` level 15; atmosphere `(3,42)`: empty; space `(3,47)`: terrain, 100 | same | derived directly from cpp:704-860 |
| `SkyColoring`/colors round trip | fixture `[[100,150,200], [1,2,3] … [34,35,36]]` | equal after `store()` | JS/JSON direct equality |
| store key order | terrestrial 28 keys (`typeName … coreLayer`), asteroid 18, floating 23, BlockInfo 16, template 7 | same | `aps_obj_entries` order assertions |
| `WorldTemplate(Json)` round trip | stored terrestrial template reloads with identical layout JSON, 2 domains, 5 layers; custom terrain region survives; celestial name/seed survive | same | `star_json_equal(wly_layout_to_json(...))` |

## Commands

All heavy runs via the machine wrapper (`bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "<blood 0.0.28>" ...`), from `/tmp/midori/e223b/probe`, with `BLOOD_CACHE_DIR=D:\Projects\BloodStarBound\.blood-cache-slots\slot3` (warm slot cache).

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 (11.4 s) |
| `blood test --engine native probe.blood -k 'bloodbound.E223b'` | `ok listed=0 picked=9 executed=9 passed=9 failed=0 skipped=0 refused=0`, exit 0 (3.6 s warm) |
| `blood test --engine native probe.blood` (full suite, sandbox) | `ok listed=0 picked=606 executed=606 passed=606 failed=0 skipped=0 refused=0`, exit 0 (77 s) |
| `grep -c -E "wlt_\|Wlt\|WLT_" main.blood` | 0 on the snapshot (137,750 lines) |
| `grep -c "^test \"bloodbound.E223b" parts/tests1.blood` | 9 |

Iteration notes: the first checks on a *new* probe content in a cold/other cache took 40–80 min (full re-typecheck of the 140k-line probe) and one run exited 127 with empty output, so final verification was done on the warm `slot3` cache (check 11 s, tests 4 s, full suite 77 s). Test-expectation fixes during the round: `night_colors.1` is the blue channel (22,23,24); `seedFor` needs the template width; the generation fixture needed valid `perlin` noise configs and object-form pools to compare `store()` output; weather-layer y is below `core`'s min height 100 at y=50; `generateTerrestrial` bad type name is a `Json::get` miss (`No such key in Json::get("nope")`), not a map miss; a biome/liquid table miss is `Key '<name>' not found in Map::get()`. No implementation behaviour had to change after the build/model fixes except two real bugs caught at load: a wrong helper name (`wlt_j_f32` → `wly_j_f32`) and a missing `wlt_weather_layers` accessor.

## Deferred / risks

**Deferred**
- DataStream `read`/`write` of the three parameter types (`cpp:60-90,212-308,334-350,382-408`) and `netStore/netLoadVisitableWorldParameters` (`cpp:431-461`): the binary packet layer is not modelled here (JSON + disk store/load only), consistent with E223a's `WorldLayout` DataStream deferral.
- `m_blockCache` (`StarWorldTemplate.hpp:224`): pure memoization; `getBlockInfo` recomputes every call. `blockCacheSize` is still read/validated at construction.
- `SkyParameters` and `CelestialParameters` value cores: carried as raw JSON (`WltTemplate.sky_parameters`, `WltCelestialParams.json`), `SkyParameters(...)`/`diskStore()` conversion is not reimplemented. `WorldTemplate(Json)` reads `name`/`seed` from the celestial JSON for `determineWorldName`/`seed`.
- `Logger` calls (`Cannot add/expand biome region ...` are returned as the wrapper's error text).
- `store()` `celestialParameters` emits the raw JSON it was given (see above); `skyParameters` is emitted verbatim.

**Injected**
- `/world_template.config` (template config argument), `/terrestrial_worlds.config` (generation argument), `/asteroids_worlds.config` (`WltEnv.asteroids_config`, also passed to E223a `wly_build_asteroids_layout`), `/dungeon_worlds.config` sub-object (floating generation argument).
- `WltEnv` = `WlyEnv` (E223a: terrain selectors `TlrDb`, `WlyBiomeFactory` recipes, secondary-env flag, player-start y range) + asteroid config + `WltBiomeEntry` biome table (airless, status effects, hueShiftOptions, weather binned list + pool JSON, skyOptions) + `(dungeon name → displayName)` table.
- Liquids table `Vec<(name, u8)>` replaces `LiquidsDatabase::liquidId`.
- `RandSrc` (E211) replaces the global `RandomSource` in `findSensiblePlayerStart`; the blank-template `Random::randu64()` seed is an explicit argument.

**Divergences**
- Errors are returned as strings instead of thrown exceptions (project convention).
- JSON object key order follows the source literal; upstream `JsonObject` is a `std::map`, so serialised key order there is lexicographic; equality is order-insensitive in tests.
- `binnedChoiceFromJson` ties keep input order (upstream `std::sort` is unstable).
- `int` casts of JSON ints (`static_cast<int>(getInt(...))`) keep 64-bit values instead of truncating to `int32` (`TerrestrialRegion.oceanLiquidLevel`, layer heights). f32 casts (layer heights from `getFloat`) do truncate toward zero as in C++.
- Block-info config type errors (e.g. `biomeTransitionThreshold` wrong type) fall back to the documented default inside `getBlockInfo` instead of throwing.
- Selector index lists shorter than `subBlocks`/`ores` stop the loop instead of `List::at` out-of-range; a selector index out of range yields 0.
- `Color(String)` invalid hex text (upstream `hexToVec4B` throw) is reported as `Named color <s> not found`.
- `wlt_get_block_info` takes `i64` x/y (upstream funnels both through a `uint32_t` cache key).
- `PolyF` is modelled as `PolyD` (f64) through E223a's geometry helpers; `RectF::padded` → f64 `RectD` pad. Vectors chosen avoid half-way rounding differences.

**Risks**
- Record/Params structs are large values (`WltTemplate` embeds `WltParams` + `Option<WltCelestialParams>` which also embeds `Option<WltParams>`); every call clones. Fine for layouts/tests, but `WorldGeneration` (E223d) hot paths will want references or a shared arena.
- `getBlockInfo` without `m_blockCache` recomputes weighting/selectors per query; `findSensiblePlayerStart` and `isOutside(RectI)` do many queries. Restore a cache before any real-world generation workload.
- Weather layers can have non-monotonic `maxHeight` when underground layers are not ordered by height (`cpp:648-650` uses the next definition's `layerMinHeight`), which is preserved.
- `WorldTemplate(Json)` `worldParameters` round trip relies on `diskLoadVisitableWorldParameters`'s strict key set; any extra top-level keys are ignored as upstream.

## Next step

1. ORC: append `impl1.blood` then `tests1.blood` to `main.blood`; run `blood check`, targeted `-k 'bloodbound.E223b'`, full suite (sandbox: 606/606). Update E223 wave record / wiki (`m13u`/new `m13v-world-template.md`, M13r line).
2. VER: recompute the vectors above independently (JS models `m1.mjs`–`m5.mjs` + `terr_cfg.json` in `/tmp/midori/e223b/vectors` can be re-derived from the cited lines) and probe branch edges: `getWeighting` blending 0 inside block info, `blockNoise` on (not exercised in the fixture), biome `skyOptions` selection with several options, and `CustomTerrain` on wrapped coordinates.
3. Next IMP wave: E223c `DungeonGenerator` core on top of `WltTemplate`/`WlyLayout` (recon W3).

Reproduce:
```
cd /tmp/midori/e223b/probe
export BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-cache-slots\slot3'
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" check probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" test --engine native probe.blood -k 'bloodbound.E223b'
```
