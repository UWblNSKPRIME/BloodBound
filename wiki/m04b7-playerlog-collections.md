# E204/M04b7 — PlayerLog + CollectionDatabase

Originals read: `game/StarPlayerLog.hpp` (11-52, full), `game/StarPlayerLog.cpp` (6-125, full; default ctor 6-13, `toJson` 27-39, `fromJson` 41-125), `game/StarCollectionDatabase.hpp` (8-57, full), `game/StarCollectionDatabase.cpp` (9-126, full; type names 9-13, ctors 15-22, load 24-96, monster branch 98-107, item branch 109-126), `core/StarJson.cpp` (get/getString/getInt/getDouble/getBool/getArray/getObject error texts, 181-587), `core/StarJsonExtra.cpp` (`jsonToStringSet`/`jsonFromStringSet` 310-322), `core/StarMap.hpp` (184/192 `Map::get` missing-key text), `core/StarAssetPath.cpp` (`relativeTo` 129-136).

Block marker in `main.blood`: `// ----- E204/M04b7: PlayerLog + CollectionDatabase` at line 57177; PlayerLog impl 57192-57419, `// ----- E204/M04b7: CollectionDatabase` at 57420, CollectionDatabase impl 57425-57733, test helpers `e204_*` 57735-57752, test `bloodbound.E204 playerlog collections` at 57754-58224.

## Types

- `PlogM { deaths: i64, play_time: f64, intro_complete: bool, scanned: StrSet, radio: StrSet, cinematics: StrSet, colls: Vec<(str, StrSet)> }` — `PlayerLog` (hpp:11-52). `StringSet` is modeled by the existing `StrSet` (insertion order, no duplicates); `StringMap<StringSet> m_collections` by `Vec<(name, StrSet)>` in insertion order (a set for an existing name is replaced in place by `plog_colls_set`). Upstream `StringSet`/`StringMap` are hash containers, so iteration order is unspecified there.
- `CollM { name: str, title: str, typ: i64 }` — `Collection` (hpp:8-13); `typ` is `CollectionType`: `0` generic, `1` item, `2` monster (`3` formats as `""`).
- `CollableM { name: str, order: i64, title: str, description: str, icon: str }` — `Collectable` (hpp:15-22).
- `CollItemInfo { friendly: str, description: str, inventory_icon: Option<str>, directory: str }` — injected projection of an `ItemDescriptor` item: `friendlyName`, `description`, the configured `inventoryIcon` as optional string (the raw `Json` `inventoryIcon` can be a string or an object in the original, so a non-string value appears as `None`), and the item's asset directory for `AssetPath::relativeTo`.
- `CollDbM { colls: Vec<CollM>, collectables: Vec<(str, Vec<CollableM>)> }` — injected view of `CollectionDatabase` (hpp:48-56): the `m_collections` list (insertion order) and the separate `m_collectables` map (`StringMap<CollectableList>`, insertion order). Keeping the two maps apart preserves the upstream quirk that after a failed new collection `collectables(name)` succeeds on an empty list while `collection(name)` reports `Collection '<name>' not found`.

## Functions — PlayerLog

| Upstream | Blood | Notes |
|---|---|---|
| `PlayerLog::PlayerLog` (cpp:6-13) | `plog_default()` | zero counters, false intro, empty sets/maps. |
| `PlayerLog::toJson` (cpp:27-39) | `plog_to_json(p)` | object with exactly the 7 keys in order `deathCount`, `playTime`, `introComplete`, `scannedObjects`, `radioMessages`, `cinematics`, `collections`; `playTime` is always written as float (`.from_f64`), the others as int/bool/array/object; sets become arrays in insertion order, `collections` an object in insertion order. |
| `PlayerLog::fromJson` (cpp:41-125) | `plog_from_json(v) -> (PlogM, str)` | starts from `plog_default()`, reads the 7 keys in the order above and stops at the first failure returning the partially filled `PlogM` plus the verbatim error text (`""` = ok). Uses `plog_key_int_req`/`double_req`/`bool_req` (required `get(key)` + `toInt`/`toDouble`/`toBool`) and `plog_json_to_string_set` (`getArray` + per-element `toString`, duplicates collapse in `StrSet`). Nested `collections` is `getObject` then each value `getArray` of strings. |
| `addDeathCount`/`deathCount` (cpp:41-45) | `plog_add_death_count`, `plog_death_count` | value semantics: returns a new `PlogM` with `deaths + n`. |
| `addPlayTime`/`playTime` | `plog_add_play_time`, `plog_play_time` | doubles added as-is. |
| `setIntroComplete`/`introComplete` | `plog_set_intro_complete`, `plog_intro_complete` | |
| `scannedObjects`/`addScannedObject`/`removeScannedObject`/`clearScannedObjects` | `plog_scanned_objects`, `plog_add_scanned_object -> (PlogM, bool)`, `plog_remove_scanned_object`, `plog_clear_scanned_objects` | `add` returns `insert().second` (false when already present). `remove` of a missing entry is a no-op. |
| `radioMessages`/`addRadioMessage`/`clearRadioMessages` | `plog_radio_messages`, `plog_add_radio_message -> (PlogM, bool)`, `plog_clear_radio_messages` | no `removeRadioMessage` upstream. |
| `cinematics`/`addCinematic`/`clearCinematics` | `plog_cinematics`, `plog_add_cinematic -> (PlogM, bool)`, `plog_clear_cinematics` | no `removeCinematic` upstream. |
| `collections` | `plog_collections` | list of collection names in insertion order. |
| `collectables(col, name)` | `plog_collectables(p, col)` | absent collection → empty set, no error (`StringMap::operator[]`-style read in the original does not mutate the map; Blood returns a fresh empty `StrSet`). |
| `addCollectable(col, name)` | `plog_add_collectable(p, col, name) -> (PlogM, bool)` | creates the collection at the end of `collections` when missing; bool = newly inserted. |
| `clearCollectables(col)` | `plog_clear_collectables(p, col)` | removes the whole collection key (the name disappears from `collections`); missing key is a no-op. |

Helpers (private): `plog_to_bool`, `plog_key_int_req`, `plog_key_double_req`, `plog_key_bool_req`, `plog_key_int_def` (unused by `fromJson` itself; kept for the `getInt(key, def)` semantic of `collection` generic default order), `plog_json_to_string_set`, `plog_set_add`, `plog_set_json`, `plog_colls_set`, `plog_colls_get`.

## Functions — CollectionDatabase

| Upstream | Blood | Notes |
|---|---|---|
| `CollectionTypeNames` (cpp:9-13) | `coll_type_to_name(t)`, `coll_type_from_name(s) -> (i64, str)` | names `generic`/`item`/`monster`; unknown `t` → `""`. Lookup is case-insensitive (`color_name_eq`: `"ITEM"`, `"Item"`, `"MoNsTeR"` all resolve); miss → `Key '<s>' not found in Map::get()` (trailing space `"Item "` and `""` fail). `coll_type_from_name` is the inverted `EnumMap` (`StarBiMap.hpp:219-221`) lookup text from `StarMap.hpp:192`. |
| `Collection()`, `Collectable()` (cpp:15-22) | `coll_default_collection`, `coll_new(name, typ, title)`, `coll_default_collectable`, `collable_new(name, order, title, description, icon)` | defaults all empty / type 0 / order 0. |
| `CollectionDatabase::CollectionDatabase` (cpp:24-96) | `coll_load(files, monster_variants, items) -> (CollDbM, str)` | see assembly below. |
| `getCollection`/`collections`/`collectables`/`collectable`/`hasCollectable` | `coll_collections`, `coll_collection`, `coll_collectables`, `coll_collectable`, `coll_has_collectable`, `coll_find_collectables_index` | `collection(name)` miss → `Collection '<n>' not found`; `collectables(name)` reads the collectables map (miss → same text, entry present → list possibly empty); `collectable(name, coll)` any miss → `Collectable '<c>' not found in collection '<n>'`; `hasCollectable` true only when the name is in `colls` **and** the collectables list contains it; `coll_find_collectables_index` → `-1` when absent. |
| `collectableFromConfig` generic (cpp:66-82) | `coll_parse_generic(name, config) -> (CollableM, str)` | `order` = `getInt(key, 0)` (default on missing or null), `title` = `getString(key, "")`, `description` = `getString(key, "")`, `icon` = `getString(key, "")`. |
| `collectableFromConfig` monster branch (cpp:98-107) | `coll_parse_monster(name, config, monster_variants) -> (CollableM, str)` | generic first, then required `monsterType` string and lookup of `MonsterDatabase::monsterVariant(monsterType, seed 0)`: `title` = variant `shortDescription` ?? `""`, `description` = variant `description` ?? `""`; `icon` stays the config's generic value. Injected lookup list `Vec<(variant, (Option<str>, Option<str>))>`; miss → Blood-only `Unresolved monster variant '<t>' (deferred MonsterDatabase lookup)`. |
| `collectableFromConfig` item branch (cpp:109-126) | `coll_parse_item(name, config, items) -> (CollableM, str)` | generic first, then required `item` string and lookup in the injected `Vec<(spec, CollItemInfo)>` (miss → Blood-only `Unresolved item '<spec>' (deferred ItemDatabase lookup)`); `title` = `friendlyName`, `description` = `description`; the icon is resolved **after** the lookup: if the config `contains("icon")` → required `getString("icon")` (a null value is an error: `Cannot convert from null to string`); else if `inventory_icon` is `Some(s)` → `apath_relative_to(directory, s)` (an absolute `s` stays unchanged; an empty `s` yields the directory itself, e.g. `/items/`); else stays `""`. |
| assembly helpers | `coll_db_empty`, `coll_db_set_coll`, `coll_db_set_list`, `coll_db_get_list`, `coll_list_set`, `coll_contains` | `set_*` replace an existing key in place or append; `coll_contains` mirrors `Json::contains(key)`: non-object receiver → `contains() called on improper json type`, key presence includes null values. |

## Load assembly and read order (cpp:24-96)

1. For each injected file `(file, Option<Json>)`: `None` → `Error loading collection file <file>: asset json unavailable (deferred Assets::json)`, stop.
2. `name` — required `getString` (throws raw Json text on missing key/non-object/wrong type).
3. `title` — `getString("title", name)` (default on missing or null).
4. `type` — `getString("type", "generic")` then case-insensitive `CollectionTypeNames` lookup (unknown → `Key '<s>' not found in Map::get()`).
5. Reset `collectables[name]` to an empty list **before** reading the collectables object (so a failure below leaves an empty or partially filled list under `name`).
6. `collectables` — required key, `toObject` (`Improper conversion to JsonObject from <t>`), each entry's value must be an object (`Cannot call get with key on Json type <t>, must be Object type` otherwise); dispatch by type: 0 generic, 1 `coll_parse_item`, 2 `coll_parse_monster`; successful entries are appended to `collectables[name]` in document order; the first failing entry aborts with its verbatim error.
7. Only after the collectables loop succeeds is `colls[name]` inserted (replace in place, else append).

Read order inside each collectable: generic fields first (`order` → `title` → `description` → `icon`), then the type-specific keys (`monsterType` / `item`, lookup), then the item branch's `icon`. So a monster collectable with `order: "x"` fails on `order` before `monsterType` is read, and an unresolved item fails before an invalid `icon` is inspected.

Json error texts are reused verbatim from `spt_*`/`liq_*` helpers (`No such key in Json::get("<key>")`, `Cannot call get with key on Json type <t>, must be Object type`, `Cannot convert from <t> to string`, `Improper conversion to int from <t>`, `Improper conversion to double from <t>`, `Improper conversion to bool from <t>`, `Improper conversion to JsonArray/JsonObject from <t>`). `toInt` truncates doubles toward zero (`2.9 → 2`, `-2.9 → -2`, `-0.5 → 0`), `toDouble` accepts ints.

## Quirks preserved

- `fromJson` requires all 7 keys; a missing `collections` fails after everything else parsed; a missing key anywhere → `No such key in Json::get("<key>")` (no defaults, unlike `getString(key, def)`).
- `collections` values may be empty arrays; duplicates inside any set collapse; a collection name appears in `collections` in the order first seen in the JSON.
- `plog_collectables` never errors on an absent collection and never creates it.
- Collection type lookup is case-insensitive, collectable/collection names are case-sensitive.
- `title`/`type` default on null as well as on a missing key (`getString(key, def)` semantics); `order` defaults on null; generic `title`/`description`/`icon` default on null; but the monster branch's `monsterType` and the item branch's `item` and explicit config `icon` are strict (null → `Cannot convert from null to string`).
- After a failed new collection, `collectables(name)` succeeds (empty or partial) while `collection(name)` still says `Collection '<name>' not found`; after a failed duplicate, the old `colls` entry survives while `collectables[name]` has already been reset and refilled.
- A failing earlier file stops the load; everything registered before it (and the reset/partial collectables of the failing file) stays queryable in the returned db.
- Monster collectable keeps its config `icon` (typed by `getString`, so null → `""` via the generic default); item collectable derives the icon from `inventoryIcon` via `AssetPath::relativeTo(item directory)` only when the config does not contain `icon`.
- `addCollectable` appends a brand-new collection at the end, so `toJson` order depends on insertion history.

## Divergences / leniencies

- Upstream constructor throws and no object is produced; `coll_load` returns the partially built `CollDbM` together with the verbatim error text (`""` = success), the house style since E200.
- `CollectionDatabaseException` is not a distinct type; the original's wrapped inner message (e.g. `Error loading collection file <file>: <inner>` reduced to the inner text) is surfaced verbatim as a string.
- Upstream iterates unordered `Set`s/`StringMap`s (`scanExtension`, collectables object keys, collections map, file list); Blood consumes the injected file order and object document order, replacing in place on duplicate names.
- `PlayerLog` hash-container iteration order becomes insertion order in Blood (visible in `toJson` array/object ordering, deterministic instead of unspecified).
- Blood-only texts: `Unresolved monster variant '<t>' (deferred MonsterDatabase lookup)`, `Unresolved item '<spec>' (deferred ItemDatabase lookup)`, `Error loading collection file <file>: asset json unavailable (deferred Assets::json)`.
- `plog_key_int_def` is kept but unused by the model code (only the strict required getters are needed by `fromJson`).

## Deferred

`Root` singleton, `assets->scanExtension("collection")` / `queueJsons` (and the unordered scan order), `MonsterDatabase::monsterVariant` (seed 0), `ItemDatabase::itemShared` / `ItemDescriptor(String)` parsing / `friendlyName` / `description` / `instanceValue` / `itemConfig`, the `CollectionDatabaseException` type and `outputException` prefixes/traces, Lua bindings, collection/scan/colony-deed consumers (PlayerLog save/load plumbing included).

## Tests

`test "bloodbound.E204 playerlog collections"`: PlayerLog default + `toJson` key order/types/encode; full `fromJson` round-trip with dedupe and nested collections order, `toJson`→`fromJson` re-encode; numeric coercions (`2.9→2`, `-2.9→-2`, `-0.5→0`, int `playTime`→float); 48-case fromJson error table with read-order pairs (deathCount→playTime→introComplete→scannedObjects→radioMessages→cinematics→collections, receiver/element type texts); all accessors/mutators incl. bool returns, input immutability, clear/remove/auto-create ordering and re-serialization after mutation; collection type names and case-insensitive lookup + three `Map::get` misses; constructors; generic collection load (defaults, null title/type, float truncation/negative/null order, accessors, miss texts, index lookup, `hasCollectable`); 26-case single-file error table; monster collection (variant Some/None title/description, config icon/null icon, 8-case error table incl. unresolved and read order); item collection (`relativeTo` directory, explicit icon override, absolute icon, `None` icon, empty icon → directory, icon null error, 9-case error table, unresolved-before-icon-null order); DB assembly (insertion order across files, duplicate replace in place, failure at type keeps old entry, mid-collectables failure keeps reset list and old `colls` entry, new collection failing at `collectables` → `collection()` miss but `collectables()` empty ok and `hasCollectable` false, `None` file error and good file kept before it, failing later file keeps earlier good file queryable, empty input).

Gate: 267/267 native, check ok, lint 0 errors, release build ok; dead-name audit: every new `plog_*`/`coll_*`/`Coll*`/`e204_*` name referenced at least twice (no dead helpers; the regex overlap with pre-existing `CollisionSetM`/`CollisionBlockM` is unrelated).

## Follow-up E204-T3 (2026-12-28)

Повторная проверка исходников закрыла три замечания к модели:

- **deathCount**: хранение остаётся i64 в Blood, но значение соответствует C++ int (StarPlayerLog.hpp:17-18, cpp:16,32,41-46). При чтении, для аргумента addDeathCount и итоговой суммы применяется i32-сужение. Тесты: 9007199254740993 -> 1, 2147483648 -> -2147483648, аргумент 4294967299 -> 3.
- **order**: CollectionDatabase order тоже сужается до i32 при явном создании и чтении JSON (StarCollectionDatabase.hpp:21,24, cpp:19-22,89). Проверены 9007199254740993 -> 1 и -2147483649 -> 2147483647.
- **inventoryIcon**: отсутствующий icon даёт пустую строку, нестроковый результат item descriptor обозначается None. Теперь различаются nonstr -> пустая иконка, missing -> относительный путь каталога предмета и явный пустой icon -> пустая строка. Фикстуры исправлены так, чтобы missing не смешивался с nonstr.

Замечание о f64 снято: текущий парсер целых вызывает as_i64() до конвертации. Патч codex-fix-01 применён ORC. Проверка: check ok, VM/native targeted 2/2, полный native 319/319. Подробности: coord/reports/E204-E207-T3--codex-fix-01--r1.md.
