# E201/M04b4 — SpawnTypeDatabase + SpawnParameters + SpawnType + SpawnProfile + WeightedPool<String>

Originals read: `game/StarSpawnTypeDatabase.hpp` (1-91, full contract), `game/StarSpawnTypeDatabase.cpp` (1-144, full), `core/StarWeightedPool.hpp` (60-191), `core/StarJsonExtra.hpp` (323-336), `core/StarJsonExtra.cpp` (30-46, 310-322, 454-456), `core/StarJson.cpp` (30-45, 181-236, 426-524, 568-580, 1026-1036), `core/StarMap.hpp` (184, 192, 266-272), `core/StarSet.hpp` (54, 60-61, 124, 222-226), `core/StarStaticRandom.hpp` (53-55, 95-98), `core/StarBiMap.hpp` (120-125, 218-221), sample `starbound-no-packed-assets/assets/devel/spawntypes/test.spawntypes`.

Block marker in `main.blood`: `// ----- E201/M04b4: SpawnTypeDatabase + SpawnParameters + SpawnType + SpawnProfile + WeightedPool<String> -----` (appended after the E200 test; test `bloodbound.E201 spawntypedatabase` right after the block).

## Types

- `SpawnParamM { areas: Vec<u8>, reg: i64, tm: i64 }` — `SpawnParameters` (hpp:14-48). Field names `reg`/`tm` because `region` is a Blood keyword. Area codes Surface=0 Ceiling=1 Air=2 Liquid=3 Solid=4; Region All=0 Enclosed=1 Exposed=2; Time All=0 Day=1 Night=2. `areas` = `std::set<Area>` → ascending unique `Vec<u8>`.
- `WpsItem { w: f64, v: str }`, `WpsPool { items, total }` — `WeightedPool<String>` (hpp:60-191); `wps_*` added because E129 `WeightedPoolS` is i64-valued.
- `SpawnTypeM` — `SpawnType` (hpp:50-64): `type_name`, `day_adj`/`night_adj` as `(f32, f32)` (Vec2F), `monster_is_pool` + `monster_type_name` or `monster_pool` (the `Variant<String, WeightedPool>`), `monster_params` (raw Json), `group_size` `(i64, i64)` (Vec2I), `spawn_chance: f32`, `spawn_params`, `seed_mix: u64`.
- `SpawnProfileM { spawn_types: StrSet, monster_params: Json }` — `StringSet` modelled as `StrSet` (insertion order; upstream HashSet order unspecified).
- `SpawnTypeDbM { entries: Vec<(str, SpawnTypeM)> }` — `StringMap<SpawnType>` (exact, case-sensitive, insertion order; upstream hash order unspecified).
- Errors: last `str` is the message, `""` = ok. All mutators/parsers are functional.

## Strict JSON helpers (`spt_*`)

Mirror `StarJson.cpp`: `spt_key_get` = `Json::get(String)` (`Cannot call get with key on Json type <type>, must be Object type` / `No such key in Json::get("<key>")`); `spt_key_get_or` = `Json::get(key, def)` (default **only on missing**, present null flows through); typed `spt_key_uint` / `spt_key_object` = `getUInt(key, def)` / `getObject(key, def)` (default on missing **or** null); `spt_to_double/int/uint/string/array/object` produce the exact upstream error texts (`Improper conversion to double|int|unsigned int|JsonArray|JsonObject from <type>`, `Cannot convert from <type> to string`); `spt_vec2f`/`spt_vec2i` = `jsonToVec2F`/`jsonToVec2I` (`Json not an array of size 2 in jsonToVec2F|I`, elements `toFloat`/`toInt`).

## Functions

| Blood | Upstream | Notes |
|---|---|---|
| `sparam_new(areas, reg, tm)` | cpp:8 | plain init |
| `sparam_default()` | cpp:11-16 | Null config → all areas, All, All |
| `sparam_from_json(cfg)` | cpp:10-29 | Null → default; `{} ` → `No such key in Json::get("region")`; `area` via optString (missing/null → None, present non-string throws); `"all"` is **case-sensitive**; `areas` only when `area` is absent/null; `"areas":["all"]` rejected; `region` then `tm` required getString; EnumMap lookups case-insensitive via `color_name_eq`, miss `Key '<s>' not found in Map::get()` |
| `sparam_compatible(a, b)` | cpp:31-35 | area intersection && (All or equal region) && (All or equal time) |
| `wps_new/wps_add` | hpp:66-73 | `weight <= 0.0` ignored (NaN passes) |
| `wps_from_json` | StarJsonExtra.hpp:323-336 | Null → empty; entries `[weight, item]` (get(0)/get(1); missing index → `Json::get(0|1) out of range`) or `{weight, item}`; weight evaluated before item |
| `wps_select_index_target/seed`, `wps_select_seed`, `wps_select_uniques` | hpp:140-191 | target walks `acc += w/total; target <= acc`; fallthrough last; empty → -1 / "" / []; uniques: `min(want, size)`, draw `++seed` with collision retries, emit **ascending index order** (std::set) |
| `spt_spawntype_from_json(entry)` | cpp:57-76 | order name, day, night, monsterType, monsterParameters, groupSize, spawnChance, spawnParameters, seedMix. Non-array monsterType → toString (object/null/number → `Cannot convert from <type> to string`; only String survives). Json-typed get defaults only on missing (null → vec2F/vec2I error, monsterParameters Null); `spawnChance` required getFloat; `seedMix` typed getUInt default 0 (null → 0, negative Int wraps to u64) |
| `sprofile_default/new/from_json/to_json` | hpp:68-77, cpp:78-93 | `spawnTypes` Json-typed get default [] (null → array error), elements toString; `monsterParameters` default Null only on missing; `toJson` always both keys, key order spawnTypes, monsterParameters (upstream HashMap order unspecified) |
| `sprofile_construct(cfg, seed, spawn_groups)` | cpp:95-112 | `groups` Json-typed get default [] (null → array error); per group `pool` required (String → `spawnGroups.get(name)`; else inline `wps_from_json`), then `select` required getUInt; `++seed` once per group, then `selectUniques` pre-increments per draw → first draw of group g uses `srand_d(seed0 + g + 2)`; `monsterParameters` typed getObject default {} (null → {}) |
| `spt_db_new(files)` | cpp:114-138 | files `Vec<(file, Option<Json>)>` (None = load failure → outer only); top-level array else wrapped; per entry parse then duplicate check (case-sensitive) → wrapped `Duplicate spawnType named '<n>' in config file '<file>'`; seedMix auto counter starts 0, `++` only when key absent (`"seedMix": null` counts present); entries parsed before a failure stay in the returned state |
| `spt_db_spawntype(db, name)` | cpp:140-144 | exact lookup; miss `No such spawnType '<name>'` |
| `spt_db_contains`, `spt_db_size`, `spt_db_empty` | helpers | — |

## Quirks preserved

- `"area":"all"` case-sensitive, table lookups case-insensitive; `"areas":["all"]` rejected.
- Empty object SpawnParameters invalid (region required) while Null config is all/all/all.
- Json-typed get(key, def) vs typed getX(key, def) default difference (see helpers).
- `monsterType` non-array non-string (incl. null and object) → `Cannot convert from <type> to string` (not a pool error).
- `seedMix` presence check via `contains`; explicit values never advance the counter.
- Duplicate name check after full parse; first entry stays on duplicate error.
- Wrapping style: `Error reading spawnType config file <file>` + `: <inner>` for parse/duplicate errors (house style; upstream `what()` nests `Caused by:`), outer only for a failed load.

## Divergences / leniencies

- Upstream `CaseInsensitiveStringSet` scan order and HashMap iteration orders are unspecified; model uses the supplied file order / insertion order / sorted areas.
- `/spawning.config:spawnGroups` and file loading are injected as arguments (no assets layer).
- `StringSet` iteration in `toJson` follows `StrSet` insertion order.
- Recon corrections verified against the originals during implementation: `compatible` with time All vs Day is true (cpp:34); `monsterType` object → `Cannot convert from object to string` (cpp:63-67); weight string `"0"` is a conversion error, only numeric `0` is dropped (StarWeightedPool.hpp:66-73); first draw of group g uses `seed0 + g + 2` because construct pre-increments once and selectUniques pre-increments per draw (cpp:106, hpp:147-148).

## Deferred

`Spawner` (`StarSpawner.cpp` spawnParametersForCell/adjustSpawnRegion/spawnInCell), `Assets::scanExtension/queueJsons`, `Root` loader plumbing, `EnumMap::getRight` names, `Biome::spawnProfile` wiring in E194's block (now representable).

## Tests

`test "bloodbound.E201 spawntypedatabase"`: all recon vectors 5.1-5.5 (SpawnParameters valid/invalid matrix + compatibility; spawnTypeFromJson defaults, pool forms, error texts, seedMix wrap; WeightedPool target boundaries, cross-check against E129 `wp_select_index_seed` for seeds 0,1,2,101,12345; SpawnProfile from/to JSON; constructSpawnProfile named/inline/null pools, select clamp/0, ascending emission, duplicate strings, seed advance; database auto/explicit/null seedMix, duplicate across/within files, failure wrapping, partial state, case sensitivity, load-failure ordering). Runtime-dependent picks are cross-checked via `wps_select_index_seed`/`wps_select_seed`/E129 pool.

Gate: 263/263 native, check ok, lint same warning classes as existing code (no errors), build ok, audit 53 names 0 unref.
