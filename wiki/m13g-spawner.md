# E208/M13g — Spawner + SpawnerFacade (config, cell qualification, placement, lifecycle, debug)

Originals read: `game/StarSpawner.hpp` (1-116, full: SpawnerFacade 17-41, Spawner state and API 64-114), `game/StarSpawner.cpp` (1-350, full: ctor 14-40, init/uninit 42-56, activate/deactivate 58-73, update 76-104, cell helpers 106-125, cell qualification 127-207, adjustSpawnRegion 209-259, spawnInCell 261-314, debug 320-348), `game/StarWorldGeneration.cpp` (578-664: SpawnerWorld adapter — isFreeSpace 600-602, isBackgroundEmpty 604-606, liquidLevel 608-610, spawningProhibited 612-625, polyCollision 627-650, spawnProfile 652-664), `game/StarRandom.cpp` (78-117, 243-246), `game/StarStaticRandom.hpp` (26-48), `core/StarXXHash.hpp` (67-98), `game/StarWeightedPool.hpp` (60-191). Recon report: `coord/reports/E208-T1--codex-rcn-04--r1.md` (10 numeric vectors, all traced on these sources).

Block marker in `main.blood`: `// ===== E208/M13g` at line 61309. Types 61337-61356 (`SpnCfg`), 61459-61479 (`SpnTile`, `SpnProfileArea`, `SpnEntity`, `SpnFacade`), 61620-61633 (`SpnCellInfo`, `SpnDebugInfo`, `SpnMBox`, `SpnSpawner`); config parsing 61362-61456; facade queries/mutations 61500-61617; spawner state helpers 61636-61815; randomness 61818-61864; cell qualification 61875-61931; position check 61939-61966; region adjustment + shuffle 61847-61864, 61971-61997; spawnInCell 62010-62068; activation/update/debug 62070-62225; test helpers 62226-62372; tests `bloodbound.E208 spawner` .. `spawner 4` 62378-63388 (12 sections: 62379, 62442, 62599, 62627, 62686, 62775, 62858, 62939, 63072, 63115, 63238, 63343).

Reused from earlier modules: `SpawnParamM`, `WpsItem`, `WpsPool`, `SpawnTypeM`, `SpawnProfileM` (54375-54380, E201), `sparam_*` (54522-54667), `wps_*` (54670-54760), `spt_db_*` (54929-55020), `rs_*` (`RandSrc`, 2194-2232, 38890-38925), `srand_hash64_u64` / `xxh64` (33827, 14971), `WorldGeom` (1171), `RectD` / `V2` / `rect_*` geometry (870-1195), `wg_split_rect` (16250-16304), `star_json_*` (7612-7700), `strset_*`.

## Spawner config (StarSpawner.cpp:14-40)

`/spawning.config` is not present in the asset tree, so `spn_cfg_from_json(cfg)` takes the config JSON value directly and fills `SpnCfg` in the upstream read order (all keys required unless noted):

| key | field | reader |
|---|---|---|
| `spawnCellSize` | `cell_size` (u64) | `spn_key_uint` |
| `spawnCellMinimumEmptyTiles` | `min_empty` | uint |
| `spawnCellMinimumLiquidTiles` | `min_liquid` | uint |
| `spawnCellMinimumNearSurfaceTiles` | `min_near_surface` | uint |
| `spawnCellMinimumNearCeilingTiles` | `min_near_ceiling` | uint |
| `spawnCellMinimumAirTiles` | `min_air` | uint |
| `spawnCellMinimumExposedTiles` | `min_exposed` | uint |
| `spawnCellNearSurfaceDistance` | `near_surface_dist` | uint |
| `spawnCellNearCeilingDistance` | `near_ceiling_dist` | uint |
| `minimumDayLevel` | `min_day_level` (f32) | `spn_key_float` |
| `minimumLiquidLevel` | `min_liquid_level` (f32) | float |
| `spawnCheckResolution` | `check_resolution` (f32) | float |
| `spawnSurfaceCheckDistance` | `surface_check_dist` (i64) | `spn_key_int` |
| `spawnCeilingCheckDistance` | `ceiling_check_dist` (i64) | int |
| `spawnProhibitedCheckPadding` | `prohibited_padding` (f32) | float |
| `spawnCellLifetime` | `cell_lifetime` (f32) | float |
| `windowActivationBorder` | `window_border` (u64) | uint |
| `defaultActive` | `default_active` | bool, default **true** when missing/null |
| `debug` | `debug` | bool, default **false** when missing/null |

Error texts are the E201 `spt_key_*` texts verbatim: non-object config -> `Cannot call get with key on Json type <t>, must be Object type` (`null`, `int`, ...); missing key -> `No such key in Json::get("<key>")`; conversion -> `Improper conversion to unsigned int from <t>` / `... to double ...` / `... to int ...` / `... to bool ...`. First failing key wins (left-to-right order above).

## SpawnerFacade model (StarSpawner.hpp:17-41)

Upstream `SpawnerFacade` is an abstract interface implemented by `SpawnerWorld`; Blood cannot hold virtual objects, so the facade is a plain value `SpnFacade` threaded explicitly through every Spawner call (`Spawner` keeps only `has_facade: bool`). Facade fields:

- `geom_w`, `geom_h: f64` — `geometry()` -> `WorldGeom`; `windows: Vec<RectD>` — active on-screen windows; `ready_all: bool` + `ready_cells: Vec<(i64,i64)>` — which cells are ready (`signalRegion`).
- `tiles: Vec<SpnTile { x, y, coll, bg_empty, liquid, dungeon }>` — sparse tile table; absent tile defaults: collision 1 (`None`), background empty `false`, liquid `0.0`, dungeon `false`. CollisionKind codes: Null=0, None=1, Platform=2, Dynamic=3, Slippery=4, Block=5; BlockCollisionSet={4,5}.
- `occupied: Vec<RectD>` — entity/poly collision boxes.
- `profiles: Vec<SpnProfileArea { x0, y0, x1, y1, profile }>` — `spawnProfile(pos)`: first area whose `[x0,x1)x[y0,y1)` contains `(floor(pos.x), floor(pos.y))`; otherwise the empty profile (`spawn_types` empty, `monster_params` Null).
- `spawn_seed: u64`, `day_level: f32`, `threat_level: f32`.
- `spawn_ids: Vec<i64>` + `spawn_next: u64` — `spawnEntity(e)` consumes `spawn_ids[spawn_next]` (0 when exhausted; `spawn_next` is always advanced), appends the entity (with assigned id) to `spawn_log`, and stores it in `entities` only when id != 0.
- `entities: Vec<SpnEntity { id, monster, pos, keep_alive, variant_seed, variant_params, create_params, level }>` — stored entities (list; duplicate ids are kept as separate entries).
- `despawned: Vec<i64>` — ids passed to `despawnEntity(id)`, which appends the id to `despawned` and removes matching entries from `entities`; `spawn_log: Vec<SpnEntity>` — every spawn call in order.

Facade queries (61500-61617): `collision(x,y)` (tile lookup, default 1), `isBackgroundEmpty(x,y)` (default false), `liquidLevel(x,y)` (default 0.0), `isFreeSpace(area)` = no `occupied` box intersects `area` (AABB overlap with **edges inclusive**, so touching an occupied box = not free), `spawningProhibited(area)` = `RectI::integral` = floor(min)..ceil(max) half-open — any tile in that range with `coll == 0` or `dungeon == true` (a tile absent from the table is not prohibited), `signalRegion(area)` = `ready_all` or `(floor(area.mn.x / cellSize), floor(area.mn.y / cellSize))` present in `ready_cells`.

## Spawner state, init, cell helpers

`SpnSpawner { cfg, active, has_facade, spawned: Vec<i64>, cells: Vec<SpnCellInfo { x, y, ttl }>, dbg: Vec<SpnDebugInfo { x, y, params, spawns, attempts }>, rng: RandSrc, db: SpawnTypeDbM, mboxes: Vec<SpnMBox> }`.

- `spn_new(cfg, rng_seed, db, mboxes)` — ctor (cpp:14-40) with injected collaborators: ambient RNG stream seeded with `rng_seed`, spawn type database, monster bound boxes (`SpnMBox { name, bx }`, lookup by name, missing -> zero rect at origin). `active = cfg.default_active`, `has_facade = false`.
- `spn_init(sp, f)` (cpp:42-46) — sets `has_facade = true`; state (cells, spawned, dbg, rng) untouched.
- `spn_uninit(sp, f)` (cpp:47-52) — when a facade is present, calls despawn for every tracked `spawned` id (ascending; even if the entity is already gone, the id is still sent to `despawnEntity`); then sets `has_facade = false`. `spawned`, `cells`, `dbg` survive (upstream clears nothing). No facade -> no-op.
- `spn_set_active(sp, active)` — only flips the flag.
- `spn_cell_for_position(cfg, pos)` (cpp:106-108) — `floor(pos / cellSize)` per axis.
- `spn_cell_region(cfg, cx, cy)` (cpp:122-124) — `[cx*S, cx*S+S] x [cy*S, cy*S+S]`.
- `spn_cell_indexes_for_range(cfg, f, range)` (cpp:110-120) — `wg_split_rect(range)` (null rect -> no cells; world x-wrap splits the range), each piece scaled by `1/S` then floor(min)/ceil(max); walks `x` outer, `y` inner over the half-open ranges (`x < x1`, `y < y1`), no dedup. `cell_size == 0` -> no cells (division by zero upstream).
- `cells` helpers: insertion-ordered list of `(x, y, ttl)`; `spn_cells_set` replaces in place or appends; `spn_cells_contains`; `spn_cells_ttl` returns 0.0 when absent.
- `spn_spawned_insert(ids, id)` — `HashSet<EntityId>::add` modelled as a duplicate-free list kept in **ascending id order** (upstream iteration order unspecified).

## Cell qualification — `spn_spawn_parameters_for_cell` (cpp:127-207)

Iterates every tile of the cell (`x` outer, `y` inner, `S x S` tiles from `cx*S, cy*S`):

- `empty_count`: tiles with `collision == 1` (`None`) only — `Dynamic` (3) and `Platform` (2) do not count as empty. For an empty tile:
  - `liquid_count` +1 when `liquidLevel(x,y) > min_liquid_level`.
  - `exposed_count` +1 when `isBackgroundEmpty(x,y)`.
  - `near_surface`: scan `sd = 1..=near_surface_dist` at `(x, y - sd)` for collision in {Slippery 4, Block 5, **Platform 2**}; if found -> `near_surface_count` +1.
  - else `near_ceiling`: scan `cd = 1..=near_ceiling_dist` at `(x, y + cd)` for collision in {4, 5} (no Platform); if found -> `near_ceiling_count` +1.
  - else `air_count` +1. (Near-surface and near-ceiling are mutually exclusive: ceiling is only scanned when the surface scan failed, and the tile falls into `air` only when both failed.)
- Area list built in enum order: **Surface** (0) when `near_surface_count > min_near_surface`; **Ceiling** (1) when `near_ceiling_count > min_near_ceiling`; **Air** (2) when `air_count > min_air`; **Liquid** (3) when `liquid_count > min_liquid`; **Solid** (4) when `empty_count < min_empty` (appended to the same list — it may stand alone or accompany other areas). Empty list -> `None`.
- Region: **Enclosed** (1) when `exposed_count < min_exposed`, else **Exposed** (2).
- Time: **Day** (1) when `day_level >= min_day_level`, else **Night** (2).

Area codes follow E201: surface=0, ceiling=1, air=2, liquid=3, solid=4; region 0=All/1=Enclosed/2=Exposed; time 0=All/1=Day/2=Night.

## Position acceptance — `spn_check_position` (cpp:211-246)

`box_area = rect_translate(bound_box, pos)`; `c = rect_center(box_area)`. Branches are checked in this exact order and the first applicable one returns:

1. **Occupied**: `!isFreeSpace(box_area)` -> return `areas contains Solid (4)` (accept iff Solid is in the cell areas; no prohibition check).
2. **Liquid**: `liquidLevel(floor(c)) >= min_liquid_level` -> return `areas contains Liquid (3)` (again before the prohibition check).
3. **Prohibited**: `spawningProhibited(box_area padded on all sides by prohibited_padding)` -> `false`.
4. **Air**: `areas contains Air (2)` -> `true`.
5. **Surface** (`areas contains Surface (0)`): scan `sd = 0..=surface_check_dist` at `(floor(c.x), floor(box_area.mn.y - sd))`; collision in {4, 5, **2**} -> `true`.
6. **Ceiling** (`else if` `areas contains Ceiling (1)` — only when Surface is absent): scan `cd = 0..=ceiling_check_dist` at `(floor(c.x), floor(box_area.mx.y + cd))`; collision in {4, 5} -> `true`.
7. Otherwise `false`.

Tests: section 5 (liquid threshold and branch order), section 6 (Surface/Ceiling/Air).

## Region adjustment — `spn_adjust_spawn_region` (cpp:209-259)

`check_resolution` not `> 0` (0, negative, NaN) -> `None` (upstream loops forever for 0/negative). Otherwise candidate points are enumerated `x` outer, `y` inner, from `mn` while `<= mx` stepping by `res` in f64 — **both max boundaries included** (the loop is `x = x + res` in f64, no integer-step guard).

Candidates are shuffled once with a backward Fisher-Yates on the spawner's ambient RNG: for `i` from `n-1` down to `1`, `j = rs_randu64(rng) % (i+1)`, swap `items[i]` and `items[j]` (`sp.rng` is updated and returned). Upstream `Random::shuffle` builds a fresh entropy-seeded `RandomSource` and uses implementation-defined `std::shuffle`, so the seed -> permutation mapping is a Blood modelling decision; vector 7 checks it against an independent replay of the documented shuffle.

Then candidates are tried in shuffled order: the box is translated to the candidate, `spn_check_position` is evaluated with the type's areas, and the first passing candidate is returned as `Some(pos)` (the box translation base). None passing -> `None`.

## spawnInCell (cpp:261-314)

1. `spn_spawn_parameters_for_cell` -> `None` -> return unchanged (no debug record).
2. When `cfg.debug`: `dbg[cell] = { params, spawns 0, attempts 0 }` — **before** the spawnType loop, so a cell whose chance roll skips still gets a zero-counter record.
3. `spawnRegion = cellRegion(cell)`; `profile = spawnProfile(center(spawnRegion))`.
4. For each name in `profile.spawnTypes` (StrSet insertion order in Blood):
   - DB lookup `spt_db_spawntype`; missing -> return error `No such spawnType '<name>'` (aborts the cell; caller propagates it).
   - `sparam_compatible(type.spawn_params, cell_params)` (area intersection non-empty and All-or-equal region/time) — incompatible -> skip.
   - One `randf` draw on the ambient stream: `roll < spawn_chance` -> continue; else skip the type.
   - `spawn_seed = spn_static_random_u64(seed_mix, facade.spawn_seed)` (XXH64 seeded with 1997293021376312589 over the little-endian u64 pair).
   - `target = rs_randint_range_checked(rng, groupSize.0, groupSize.1)`; code < 0 (hi < lo) -> return error `Maximum bound in randInt must be >= minimum bound!`; otherwise `rng` advanced.
   - `day = facade.day_level >= cfg.min_day_level`; `adj` = `day_adj` when day else `night_adj` (chosen once per type).
   - Per member `mi < target`, in order:
     1. Monster name: `monster_type_name`, or when `monster_is_pool` one `randd` draw on the ambient stream + `wps_select_index_target(monster_pool, roll)` (empty pool -> `""`).
     2. Bound box: `mbox_find(name)` (missing -> zero rect at origin).
     3. Debug: attempts +1 for the cell (when `cfg.debug`).
     4. `adjust_spawn_region(sp, f, spawnRegion, mbox, type.spawn_params)`; `None` -> member skipped (next member).
     5. `level = threat_level + randf_range(adj.0, adj.1)` (one randf draw; bounds error `Maximum bound in randf must be >= minimum bound!` returned and aborts; bounds are checked before the draw so the stream is not advanced on error).
     6. `create_params` = `monster_params` of `spawnProfile(accepted pos)` (profile lookup again at the accepted position).
     7. Entity: `{ id 0, monster name, pos = accepted, keep_alive true, variant_seed = spawn_seed, variant_params = type.monster_params, create_params, level }` passed to facade `spawnEntity` -> `(f, id)`. Facade always logs; stores entity only when id != 0.
     8. Non-zero id: inserted into `spawned` (sorted, unique). Debug: spawns +1 for the cell (when `cfg.debug`) — done for every placed member, including a null id.
5. Returns `(sp, f, "")`.

## Activation, update, debug view (cpp:58-104, 320-348)

- `spn_activate_region(sp, f, area)` (cpp:58-67): no facade -> no-op. For each cell index of `area`: `signalRegion(cellRegion)`; when ready: if `active && cell not in cells` -> `spawnInCell(cell)` (an error aborts **before** the TTL assignment); then `cells[cell] = cell_lifetime` (also when inactive, replacing an existing entry). Unready cells are left untouched.
- `spn_activate_empty_region(sp, f, area)` (cpp:69-73): no facade -> no-op; no signal, no spawn; assigns `cells[cell] = cell_lifetime` for every cell in range **including existing keys** (upstream header comment says "does nothing if already active" but the code refreshes the TTL unconditionally).
- `spn_update(sp, f, dt)` (cpp:76-104): no facade -> no-op. (1) For each `f.windows` rect: skip the zero rect `(0,0)-(0,0)` (default-constructed `RectF` modelled as zero), else `activateRegion(rect padded by window_border)` — a spawn error aborts the update. (2) TTL decay: every cell `ttl -= dt`, kept when `ttl >= 0`, erased when `< 0` (cells refreshed in step 1 decay in the same tick). (3) Sweep a copy of `spawned` ascending: entity missing from `f.entities` -> dropped silently, **no** despawn call; entity present, its position's cell (`floor(pos / S)`) still in `cells` -> kept; cell absent -> `despawnEntity(id)` on the facade and dropped. Inactive mode still refreshes cells and sweeps entities. (4) When `active && debug`: `dbg` pruned to cells still in `cells` (`spn_debug_prune`).
- `spn_debug_view(sp, f)` (cpp:320-348, drawing deferred): `dbg` entries whose cell is still in `cells` **and** visible to a client window, in insertion order. Visibility = any `f.windows` rect intersects the cell region through `WorldGeom` (`wg_split_rect` on both boxes then `rect_intersects` edges inclusive — wrap-aware). `spn_debug_prune` is the first step of upstream `debugShowSpawnCells`; polygon / area-region-time text drawing is deferred.

## Error texts

- Config/facade: E201 `spt_key_*` texts (see table above).
- `No such spawnType '<name>'` (from `spt_db_spawntype`).
- `Maximum bound in randInt must be >= minimum bound!` — reversed `groupSize` bounds.
- `Maximum bound in randf must be >= minimum bound!` — level range; checked before the RNG draw, so the stream is not advanced on error.
- All are returned as `str` error slots (`""` = success) instead of exceptions.

## Modelling decisions, divergences, deferred

- **f64 coordinates**: `RectD`/`V2` are f64 here where upstream uses `float`; no f32 rounding of positions, candidate points or box translations.
- **Facade as value**: the abstract `SpawnerFacade` is a value struct threaded through calls and returned back; mutations (spawn log, entities, despawns) are visible in the returned facade. Monster table (`SpnMBox` list) is injected by the caller; a missing monster name -> zero rect at origin, which is accepted at any free, prohibited-free candidate (tested).
- **Shuffle**: backward Fisher-Yates with `rs_randu64() % (i+1)` on the ambient stream vs. upstream's fresh entropy-seeded source + implementation-defined `std::shuffle`.
- **StrSet order**: profile `spawnTypes` iterate in insertion order (upstream hash order unspecified); `spawned` set kept ascending.
- **Default window rect** `(0,0)-(0,0)` skipped in `update` (upstream default ctor members are uninitialized); `cell_size == 0` yields no cells from range enumeration (upstream division by zero) and is not exercised in spawn logic.
- **Debug record before chance roll**: a zero-count debug record exists for a cell whose roll skipped (tested).
- **No facade**: `activateRegion`, `activateEmptyRegion`, `update` are no-ops; `init` sets the flag, `uninit` despawns tracked entities present on the facade.
- **Deferred**: `/spawning.config:spawnGroups` absent in the asset tree (spawner group list and Lua/config wiring), real `SpawnerWorld`/`WorldServer` tile queries (adapter = injected facade), `SpawnTypeDatabase` asset scans (E201 DB model reused), `spawnednpcs.config`, global `Random` seeding, Lua bindings (`setActive`, debug view exposure), exact `std::shuffle` permutation, debug polygon/text drawing.

## Tests

`bloodbound.E208 spawner` (62378-62625, sections 1-3), `bloodbound.E208 spawner 2` (62626-62937, sections 4-7), `bloodbound.E208 spawner 3` (62938-63341, sections 8-11), `bloodbound.E208 spawner 4` (63342-63388, section 12). Four blocks because a single block exceeds the Blood resolve depth limit. Helpers 62226-62372 (`spnt_cfg`, `spnt_cfg_json`, `spnt_cfg_base`, `spnt_db`, `spnt_profile*`, `spnt_set_tile` upsert, `spnt_fill_cell`, `spnt_cell_dungeon`, `spnt_rect`, `spnt_air_cell_facade`, `spnt_run_activate`, ...).

1. **config parsing** (62379) — all 19 keys in order, missing key text per key, non-object config, wrong types, `defaultActive`/`debug` defaults.
2. **cell indexing / range enumeration** (62442) — cell for position, cell region, indexes for range, facade queries: tile lookup first match wins (duplicate row), absent defaults, prohibited integral half-open rect (floor min, ceil max; fractional min still hits its tile; a max of 5.01 reaches tile 5), free space edges inclusive (touching false, 12.001 true), signalRegion `ready_all` vs cell key, profile lookup, spawnEntity id queue (0 logged only; exhausted -> 0; stored ids kept in a list; duplicate ids kept), getEntity first match, despawnEntity removes and records the id.
3. **static random / randf helpers** (62599) — `spn_randf` matches `rs_randf01` draw and cursor; range error does not advance the stream; equal bounds; `staticRandomU64` equals `xxh64` over the little-endian (seedMix, worldSeed) pair with seed 1997293021376312589; `spn_shuffle_positions` is a permutation using the ambient stream.
4. **qualification counts** (62627) — empty only `coll 1` (Dynamic is not empty: `min_empty 1` with all-Dynamic cell -> Solid alone), liquid threshold strictly `>`, exposed vs enclosed, day vs night, near-surface / near-ceiling distance scan, area list order, `None` when nothing qualifies.
5. **liquid threshold and placement branch order** (62686) — occupied-only candidate accepted in the Solid branch before prohibition; liquid at threshold; free Liquid candidates (0,0)/(3,3); no occupied box and liquid only at (0,0) -> entity at (0,0); dungeon prohibition rejects dry/free candidates; Surface vs Ceiling priority.
6. **Surface / Ceiling / Air placement** (62775) — surface scan distance, ceiling-only cell layout (Ceiling+Air, enclosed, night -> y=0, x in {0,1}), Surface priority over Ceiling (else-if), Air when allowed, dungeon-flagged tiles reject Air even on free candidates (boundary tiles on x==4 / y==4 flagged too, since candidates on the tile-map boundary fall outside the table).
7. **candidate enumeration and shuffled first passing** (62858) — 8x8 cell res 4 -> 9 candidates index `ix*3+iy`, dungeon tiles prohibit all but indices 4 and 8, result equals an independent replay of backward Fisher-Yates on seed 777 (x outer, y inner), max boundary (8,8) is enumerated when the other 8 are prohibited, `res == 0` and `res < 0` -> None, single-point region yields that point.
8. **chance roll, group size, level, variant seed, profiles** (62939) — 64-bit seeds `2^32+1` (roll 0.9497 skip then 0.0449 accept) and `2^32+2` (0.2152 accept) verified against `rs_new/rs_randf01` directly; skip leaves no spawn log and a zero-counter debug record; group size 2 with ids 7, 8; day/night level adjustment; variant seed = `staticRandomU64(seedMix, spawn_seed)`; variant params and create params (profile at accepted position, `{where}`); profile hit/miss by floor position.
9. **null ids, tracking set, missing entity** (63072) — id 0 logged/not stored/not tracked; id 42 stored and tracked; duplicate 42 in the next cell (ids 2,3 of the queue) adds two facade entities but keeps one tracking entry, spawn_log 4; missing tracked entity dropped without despawn.
10. **lifecycle: TTL, refresh, inactive mode, same-tick spawn+despawn, uninit** (63115) — TTL 4 then decay (dt 1 -> 3), exact zero preserved, `< 0` erased; cell expiry despawns its entity (42) while the re-activated cell's entity (43) survives; inactive: TTL assigned, no spawn, no debug record, re-activation of an existing cell does not spawn; unready cells not refreshed; inactive mode still decays and sweeps; `activateEmptyRegion` resets TTL without readiness; same-tick spawn+despawn when dt exceeds lifetime; uninit sends every tracked id (ascending), clears entities, keeps `spawned`/`cells`/`dbg`; second uninit is a no-op.
11. **error propagation** (63238) — unknown spawnType aborts before TTL assignment; reversed groupSize bounds; reversed night/day level adjustment bounds; night branch when `day_level < min_day_level` (`0.25 -> level 1.25`), day branch (`+5 -> 6.0`); weighted pool single item, empty pool -> `""` + zero-rect mbox, fixed name without mbox; two-item pool pick matches replay of chance roll / randInt / randd on the ambient stream.
12. **debug prune/view, gating, no-facade no-ops** (63343) — debug view lists active + visible records in insertion order; far window -> empty; wrap-aware window `[30,34]` sees cell (0,0); prune on update only when active && debug; inactive mode does not prune; no facade: `update`/`activateRegion`/`activateEmptyRegion` are no-ops.

## Verification

- `blood test --engine native` -> 274/274 passed (4 new blocks).
- `blood lint main.blood` -> 0 errors (warnings/advice only from earlier modules; no unused `spn_*`/`spnt_*` helper or `Spn*` struct remains — the unused `spnt_window` helper was removed).
- `blood build --release --opt 2 -o bloodbound.exe` -> built.