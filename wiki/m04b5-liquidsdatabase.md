# E202/M04b5 — LiquidsDatabase + LiquidSettings + LiquidInteractionResult

Originals read: `game/StarLiquidsDatabase.hpp` (1-101, full), `game/StarLiquidsDatabase.cpp` (1-157, full), `game/StarItemDescriptor.cpp` (8-42, `ItemDescriptor(Json)`), `game/StarItemDescriptor.hpp` (13-70), `game/StarMaterialDatabase.hpp` (36, 177) / `.cpp` (`materialId`), `core/StarJsonExtra.cpp` (107-120), `core/StarColor.cpp` (74-85, 132-134, 326-328), `base/StarCellularLiquid.hpp` (57-69), `core/StarJson.cpp` (140-255, 331-590), `core/StarMap.hpp` (`add`), `core/StarVector.hpp` (`Vector()`), `core/StarJson.hpp` (15-19, 62-78, 273). Builds on E184/M04bp `LiquidLevel`/`liq_level_new`/`liq_level_empty` and E132 `EitherIS` — unchanged.

Block marker in `main.blood`: `// ----- E202/M04b5: LiquidsDatabase + LiquidSettings + LiquidInteractionResult -----` (appended after the E201 test; test `bloodbound.E202 liquidsdatabase` right after the block). Test helper `e202_base(extra)` builds minimal liquid configs.

## Types

- `LiqEngineParamsM` — `LiquidCellEngineParameters` (CellularLiquid.hpp:57-69), 11 `f32` fields, snake_case of the cpp read order (`lateralMoveFactor`, `spreadOverfillUpFactor`, `spreadOverfillLateralFactor`, `spreadOverfillDownFactor`, `pressureEqualizeFactor`, `pressureMoveFactor`, `maximumPressureLevelImbalance`, `minimumLivenPressureChange`, `minimumLivenLevelChange`, `minimumLiquidLevel`, `interactTransformationLevel`). Plain POD upstream: `liq_engine_default()` = zeros.
- `LiqSettingsM { name: str, id: i64, path: str, config: Json, descriptions: Json, tick_delta: u64, liquid_color: (u8,u8,u8,u8), radiant_light_level: (f32,f32,f32), item_drop: SDesc, status_effects: Json, interactions: Vec<(i64, EitherIS)> }` — `LiquidSettings` (hpp:19-37). `liquidColor` = `Vec4B`, `radiantLightLevel` = `Color::rgb(Vec3B).toRgbF()` = byte/255 as `f32` (`byte_to_float`), `itemDrop` = `ItemDescriptor` stored as existing `SDesc` (`params` = canonical JSON text of `parameters`), `statusEffects` = raw `JsonArray`, `interactions` = `HashMap<LiquidId, Maybe<LiquidInteractionResult>>` (stored values always engaged) in insertion order, last write wins, key `i64` holding the u8-truncated `LiquidId`.
- `LiquidInteractionResult = Either<MaterialId, LiquidId>` → `EitherIS`: Left = material id (`is_right=false`), Right = liquid id (`is_right=true`).
- `LiqDbM { engine: LiqEngineParamsM, background_drain: f32, settings: Vec<Option<LiqSettingsM>>, names: Vec<(str, i64)> }` — `m_settings` = `List<LiquidSettingsConstPtr>` indexed by liquid id (`None` = gap / null slot), `names` = `m_liquidNames` with `("empty", 0)` first.
- Errors: last `str` is the message, `""` = ok. All parsers/builders functional.

## Helpers (48 names, `liq_*` / `liqdb_*` / `Liq*`)

Strict JSON layer reused from E201 (`spt_key_get`, `spt_key_get_or`, `spt_to_double/int/uint/string/array/object`, `spt_key_object`, `spt_key_get` = `Json::get(key)`), `star_json_*`, `jp_obj_set`, `empty_json_obj`, `ends_with_str`, `byte_to_float`, `num_i64_str`, `eth_*`, `desc_is_null`.

- `liq_u64_str`, `liq_byte(i64)` (C++ `(uint8_t)` truncation: mod 256, negatives wrap), `liq_mod256_i64(u64)`.
- `liq_to_f32` = `toFloat()` = `(float)toDouble()` → error text keeps `double` (`Improper conversion to double from <type>`).
- `liq_key_f32_req` / `liq_key_str_req` / `liq_key_uint_req` / `liq_key_int` (typed `getInt(key, def)`) / `liq_key_str` (typed `getString(key, def)`) / `liq_key_array` (typed `getArray(key, def)`): typed getters default on missing **or** null; `Json::get(key)` required.
- `liq_idx_int` / `liq_idx_obj`: index variant `getX(index, def)` — present element (even null) converts, out of range → def.
- `liq_json_to_vec4b` / `liq_json_to_vec3b`: array of exactly 4/3 else `Json not an array of size N in jsonToVec4B/3B`; elements `getInt` (`Improper conversion to int from <type>`), then u8 truncation.
- `liq_itemdrop_from_json(spec)` → `(SDesc, str)` = `ItemDescriptor(Json)` (cpp:18-42): array `[name, count=1, parameters={}]` (index defs), object `name` (checked by `contains`) else `item` (checked by `contains`) else `Item name missing.`; `count` typed getInt default 1 → uint64 wrap; `parameters` typed getObject default `spec.getObject("data", {})` — the default argument is evaluated first, so a present non-null non-object `data` throws even when `parameters` is present; null `parameters` falls to `data`; string → name, count 1, `{}`; null → null descriptor (name `""`, count 0); other → `ItemDescriptor spec variant not list, map, string, or null`.
- `liq_mat_id_lookup(mat_ids, name)`: injected `materialDatabase->materialId` (meta index first, then material index) — first match in `mat_ids`, miss `Key '<name>' not found in Map::get()`.
- `liq_interactions_set`, `liq_interactions_from_json(arr, entry_id, mat_ids)`.
- `liq_engine_default`, `liq_engine_from_json(cfg)` (11 `getFloat` in cpp order inside `get("liquidEngineParameters")` then `toObject`).
- `liq_settings_default()` = `LiquidSettings()` (`id = EmptyLiquidId`; name/path `""`, config/descriptions Null, statusEffects `[]`, interactions empty, itemDrop null descriptor; tickDelta/liquidColor/radiantLightLevel indeterminate upstream → model 0).
- `liq_settings_from_json(file, cfg, mat_ids)`: exact cpp read order — `liquidId` (required getUInt), u64→u32 truncation + range check on u32 vs its u8 cast, `name` (getString), descriptions (copy top-level keys ending `Description`, case-sensitive, then `descriptions["description"] = getString("description", "")`), `tickDelta` (required getUInt, u32 truncation), `color` (`jsonToVec4B(get("color"))`), `radiantLight` (only if `contains`: `jsonToVec3B(get("radiantLight"))` → byte_to_float), `itemDrop` (`get("itemDrop", {})` = default-constructed `Json()` = Null → null descriptor when missing), `statusEffects` (typed getArray, default `[]`), `interactions` (typed getArray, default `[]`).
- `liq_desc_get` (typed getString on descriptions object: missing/null → default, present non-string throws).
- `liq_settings_vec_set` (List::set: grow with nulls, replace slot), `liq_names_contains`.
- `liqdb_empty`, `liqdb_init(config)` (engine → `backgroundDrain` getFloat → names `("empty", 0)`; any error → empty db + message), `liqdb_add_file(db, file, Option<Json>, mat_ids)` (None = load failure → outer only; parse; `m_settings.set`; duplicate name check → `Entry with key '<name>' already present.` wrapped), `liqdb_new(config, files, mat_ids)` (init + files in order, stop at first error, state keeps everything applied so far).

## Getter functions

| Blood | Upstream | Notes |
|---|---|---|
| `liqdb_engine`, `liqdb_background_drain` | cpp:106-112, hpp:92-94 | struct / f32 |
| `liqdb_liquid_names` | cpp:114-116 | `["empty", ...file order]` |
| `liqdb_all_settings` | cpp:118-120 | ascending liquid id, gaps/null slots skipped |
| `liqdb_is_liquid_name` | hpp:96-98 | exact, case-sensitive |
| `liqdb_is_valid_id` | hpp:100-102 | 0 always valid; else `id < size && settings[id]` present |
| `liqdb_liquid_id` | cpp:122-124 | miss `Key '<s>' not found in Map::get()` (returns `(0, err)`) |
| `liqdb_liquid_settings` | hpp:104-108 | `None` for id ≥ size or negative; **no** EmptyLiquidId special case |
| `liqdb_liquid_name` | cpp:126-133 | 0 → `"empty"`; else settings name; else `invalid liquid id {}` |
| `liqdb_liquid_description` | cpp:143-150 | 0 → `""`; `descriptions["description"]`; else `invalid liquid id {}` |
| `liqdb_liquid_description_for` | cpp:135-141 | 0 → `""`; `getString("<species>Description", getString("description"))`; non-string species key throws `Cannot convert from <type> to string`; else `invalid liquid id {}` |
| `liqdb_liquid_path` / `liqdb_liquid_config` | cpp:152-166 | 0 or invalid → `None`; else `Some` |
| `liqdb_radiant_light` | hpp:110-118 | `settings[level.liquid].radiantLightLevel * level.level` or `(0,0,0)`; no 0 special case |
| `liqdb_interact` | cpp:168-173 | `settings(target)` present and `interactions` has `other` → `Some(result)`, else `None` |

## Quirks preserved

- `liquidId`: `getUInt` u64 → `unsigned` (u32) → `LiquidId` (u8); range error text `Liquid id {u32} does not fall in the valid range, wrapped to {u8}` + newline; `4294967296` truncates to u32 0 and passes as id 0; `-1` wraps u64 → u32 4294967295 → error wrapped to 255.
- `tickDelta` u64 → u32 truncation (negative wraps to u64 then mod 2^32).
- `interactions`: key `liquid` and `liquidResult` silently truncate u64 → u8 (no range check; 300 → 44, 256 → 0, -1 → 255); `materialResult` wins when present non-null; both absent/null → `Neither resultMaterial or liquidResult specified in liquid interaction of liquid {entry.id}` (numeric id); duplicate keys last wins (slot kept).
- `radiantLight` presence via `contains` → key present with null throws `Json not an array of size 3 in jsonToVec3B`; absent → (0,0,0).
- `itemDrop` default `{}` is a default-constructed `Json()` = Null (Empty variant) → missing key = null descriptor; explicit `{}`-object without name/item throws `Item name missing.`
- `statusEffects` and `interactions` typed `getArray(key, {})`: default on missing or null, present non-array throws; element shapes are not validated in `statusEffects`.
- `descriptions` keys copied case-sensitively by suffix `Description`, `description` comes from `getString("description", "")` (missing or null → `""`, non-string throws); non-string species descriptions throw only when queried.
- id-0 file: `liquidSettings(0)` = Some(that entry), `radiantLight` contributes for `level.liquid == 0`, `interact(0, …)` works, `allLiquidSettings` includes it — while `liquidName(0)` = `"empty"`, `liquidDescription(0)` = `""`, `liquidPath(0)`/`liquidConfig(0)` = `None`, `isValidLiquidId(0)` = true.
- Duplicate `liquidId`: last file wins in `settings[id]`; both names stay in `liquidNames`; `liquidName(id)` returns the last name.
- Duplicate name (including `"empty"`): `Entry with key '<name>' already present.` wrapped with the file; `m_settings.set` happened before `m_liquidNames.add` throws, so the model's partial state keeps the new settings slot (documented model-only partial state — upstream the constructor throws and the object never exists).
- Wrapping house style: `Error loading liquid file <file>: <inner>` for parse / range / interaction / duplicate-name errors; load failure (`None`) → outer text only `Error loading liquid file <file>`.

## Divergences / leniencies

- Upstream `LiquidException(file, e)` nests `Caused by:` in `what()`; house style uses `: <inner>` (same as E194/E201). `assets->json` failure inner text is not modelled (`None` → outer only).
- `m_liquidNames` / `descriptions` / `interactions` iteration orders upstream are `HashMap` (unspecified); model uses insertion order.
- `materialDatabase->materialId` injected as one `(name, id)` list; first match wins (meta index precedes material index upstream).
- `LiquidSettings()` default `tickDelta`/`liquidColor`/`radiantLightLevel` are indeterminate in C++; model defaults 0. `liquidEngineParameters` is a POD without defaults; default 0.
- `isValidLiquidId` / `liquidSettings` / `radiantLight` / `interact` with negative ids (not representable in u8 upstream) return false / None / zeros / None.
- `entry->interactions[liquid] = interactionResult` stores an always-engaged `Maybe`; the model stores the `EitherIS` directly.

## Deferred

`Assets::scanExtension/queueJsons`, `Root` plumbing, `/liquids.config` loading, real `MaterialDatabase` parsing, `LiquidCellEngine` itself (`StarCellularLiquid`), renderer/light usage of `radiantLight`.

## Tests

`test "bloodbound.E202 liquidsdatabase"`: engine parameters all 11 fields + int coercion + drain + missing/non-object/missing-field/non-number errors; init with empty names; `liq_settings_default`; full water config (id, path, config round-trip, descriptions copy rules incl. case sensitivity and non-*Description keys ignored, color, radiantLight bytes, itemDrop string, statusEffects, interactions order/Left/Right/material precedence); liquidId truncation matrix (256, 257, -1, 4294967295, 4294967296 → id 0, 255, float 1.9, string, missing); field read order and name/tickDelta/color/description errors; tickDelta truncation (7.9, 2^32, -1, string); color Vec4B truncation and errors; radiantLight absent/null/bad/truncation; ItemDescriptor(Json) matrix (missing, null, string, array basic/errors, object name/item/count/data/parameters, eager data default, null name, negative count wrap, float count); statusEffects/interactions shape and entry errors (truncation, collisions, duplicate key last-wins, meta precedence, unknown material, non-string materialResult, null materialResult fallback, neither-result message); database assembly of 5 liquids (names order, settings length, ascending allLiquidSettings, isLiquidName case, isValidLiquidId, liquidId/name/description/description_for incl. present-null fallback and non-string species error, path/config/settings Some/None, radiantLight scaling/zero paths, interact all branches, engine getters); duplicate liquidId last-wins; duplicate name and reserved `empty` name with wrapped message and partial state; load failure outer-only; wrapped parse/range/neither errors; stop at first error; id-0 liquid file quirks (settings[0]/radiantLight/interact/allLiquidSettings vs name/description/path/config).

Gate: 264/264 native, check ok, lint 0 errors (new rows needless_clone/redundant_self_copy/clone_in_loop — same classes as existing code), build ok, audit 48 names 0 unref.
