# E203/M04b6 — TenantDatabase + Tenant + TenantSpawnable + TenantRent

Originals read: `game/StarTenantDatabase.hpp` (1-72, full), `game/StarTenantDatabase.cpp` (1-103, full), `core/StarJsonExtra.cpp` (`jsonToVec2F`), `core/StarJson.cpp` (`opt`, `optFloat`, `getObject`, `toUInt` error texts), `core/StarMap.hpp` (`value`, `maybe`, `contains`, `keys`), `core/StarSet.hpp` (unordered file set behind `scanExtension`), real fixture `assets/devel/tenants/chefmerchantwithpig.tenant`.

Block marker in `main.blood`: `// ----- E203/M04b6: TenantDatabase ...` at line 56530; implementation 56542-56879, test helpers 56881-56918, test `bloodbound.E203 tenantdatabase` at 56919-57177.

## Types

- `TntSpawnableM { kind: i64, species: Vec<str>, npc_type: str, monster_type: str, level: Option<f32>, overrides: Option<Json> }` — union of `TenantNpcSpawnable` (hpp:14-19) and `TenantMonsterSpawnable` (hpp:21-25) as a tagged struct: `kind == 0` NPC (uses `species`, `npc_type`), `kind == 1` monster (uses `monster_type`). Mirrors `MVariant<TenantNpcSpawnable, TenantMonsterSpawnable>` (hpp:27).
- `TntRentM { period_range: (f32, f32), pool: str }` — `TenantRent` (hpp:29-32).
- `TenantM { name: str, priority: f32, colony_tag_criteria: Vec<(str, u64)>, tenants: Vec<TntSpawnableM>, rent: Option<TntRentM>, config: Json }` — `Tenant` (hpp:34-50).
- `TntDbM { files: Vec<(str, Option<Json>)>, paths: Vec<(str, str)> }` — injected view of `TenantDatabase`: the scanned tenant files with their pre-loaded `assets->json` result (`None` = load failed in the injector) plus the name → path map (`m_paths`, hpp:67) kept sorted ascending by name. The mutex + `HashTtlCache` (hpp:68-69) are deferred; ids and cache entries are therefore not exposed.

## Functions

| Upstream | Blood | Notes |
|---|---|---|
| `Tenant::criteriaSatisfied` (cpp:6-13) | `tnt_criteria_satisfied(t, colony_tags)` + `tnt_tag_count` | for every criterion tag: `colony_tags.value(tag, 0) < need` → false. Missing tag counts as 0, so a criterion `tag: 0` is always satisfied. Counts are `u64` and compared directly; colony tags are a multiset summed by the caller. Tags are compared case-sensitively. |
| `TenantDatabase::TenantDatabase` (cpp:15-31) | `tntdb_new(files) -> (db, Vec<str> logs)`, `tntdb_add_file`, `tntdb_file_cfg` | every file is read in the order given: `name = json.getString("name")`; duplicate name → `Tenant <name> defined twice, second time from <file>` (first file wins); any error → `Error loading tenant file <file>: <inner>`. A `None` config logs `Error loading tenant file <file>: asset json unavailable (deferred Assets::json)` (Blood-only text for the injected load failure). |
| `getTenant` (cpp:38-46) | `tntdb_get_tenant(db, name) -> (Option<TenantM>, str)` | absent name → `No such tenant named '<name>'` with `None`. Present name → re-parses the file config each call (cache deferred); parse error comes back as the wrapped `readTenant` message with `None`. |
| `getMatchingTenants` (cpp:48-60) | `tntdb_matching_tenants(db, colony_tags) -> (Vec<TenantM>, str)` | loops over all registered names (sorted ascending in Blood; upstream `Map` key order), calls `getTenant` on each, returns those whose criteria are satisfied. The first parse error aborts the whole call (empty list + message), even if that tenant would not have matched. |
| `readTenant` (cpp:62-101) | `tnt_from_json(path, cfg) -> (TenantM, str)` + `tnt_parse_tenant`, `tnt_key_opt_json`, `tnt_key_opt_f32`, `tnt_key_obj_req`, `tnt_to_u32`, `tnt_species_from_json`, `tnt_spawnable_from_json`, `tnt_rent_from_json` | wraps every failure as `Error loading tenant '<path>': <inner>` (`outputException(e, false)` = inner text only). |
| `m_paths` helpers | `tntdb_empty`, `tntdb_paths_insert`, `tntdb_path`, `tntdb_names` | map modeled as a `Vec<(name, path)>` kept in ascending byte order of `name` (`tnt_str_less`, since Blood `str` has no `<`); `tntdb_names` returns names in that order. |

## Read order and parse semantics (cpp:67-97)

1. `name` — required `getString`.
2. `priority` — required `getFloat` (`optFloat`-style `liq_to_f32` on the double conversion; bool/null/string fail with `Improper conversion to double from <type>`).
3. `colonyTagCriteria` — required `getObject` (`Improper conversion to JsonObject from <type>`), then each entry's value `toUInt()` (int, float truncation, negative wraps via unsigned conversion) and the result is stored into `unsigned`, i.e. mod 2^32 (`tnt_to_u32`, cpp:72: `-1 → 4294967295`, `4294967296 → 0`, `4294967297 → 1`, `1.9 → 1`). Blood keeps document order; upstream iterates the `StringMap` in hash order, so which bad entry throws first is unspecified there.
4. `tenants` — required `getArray` (`Improper conversion to JsonArray from <type>`), each element parsed by `tnt_spawnable_from_json`:
   - `spawn` required string;
   - `spawn == "monster"` → `type` required string, `level` = `optFloat` (missing or null → `None`), `overrides` = `opt` (missing or null → `None`, any other value copied verbatim). `species` is never read, so a non-string species on a monster is accepted (cpp:77-78);
   - anything else takes the NPC branch: upstream `starAssert(spawn == "npc")` (cpp:80) is a release no-op, so `"NPC"`, `"foo"`, `""` all parse as NPC (documented divergence-free behaviour; the `STAR_DEBUG` abort is deferred). Then `species` is required (`get`, cpp:82): array → each element `toString`, else `toString` of the value itself (a string stays a one-element list); then `type` required string, `level` `optFloat`, `overrides` `opt`. Field order inside the NPC branch is species (read first) → type → level → overrides, and errors surface in that order.
5. `rent` — optional (`opt("rent")`: missing or null → `None`; non-object throws `Cannot call get with key on Json type <t>, must be Object type` only when the lambda reads `periodRange`). Object → `period_range` via `jsonToVec2F` (`Json not an array of size 2 in jsonToVec2F`, element `toDouble` errors preserved) then `pool` required string.
6. `config` — the whole parsed JSON is stored unchanged.

Json layer error texts are reused verbatim from the strict `spt_*` helpers (`No such key in Json::get("<key>")`, `Cannot call get with key on Json type <t>, must be Object type`, `Cannot convert from <t> to string`, `Improper conversion to double from <t>`, `Improper conversion to unsigned int from <t>`, `Improper conversion to JsonArray/JsonObject from <t>`).

## Quirks preserved

- Duplicate tenant file: first registration wins, later file only logs.
- `getMatchingTenants` parses every registered tenant; a broken one aborts the call with an error even when it would not match.
- Criteria with value 0 always satisfied; missing tag = 0.
- `colonyTagCriteria` `toUInt` then mod 2^32; counts compared as unsigned.
- Monster spawnable ignores `species` entirely; non-`"monster"` spawn values fall through to the NPC branch.
- `rent` present but non-object fails inside the `opt` lambda (not at `opt`); `rent` missing or null is `None`.
- Tenant names are case-sensitive; lookup of a wrong case reports `No such tenant named '<name>'`.
- `tntdb_matching_tenants` returns results in sorted name order (Blood) — upstream order comes from the hash `Map`.

## Divergences / leniencies

- Upstream constructor iterates the unordered `Set` from `scanExtension`; Blood consumes the injected file list in the given order (first file wins on duplicates, matching "later file only logs").
- Upstream `HashTtlCache` (10 s TTL, ±1 s smear, `cleanup` from `Root::update`) is not modeled; `tntdb_get_tenant` re-parses each call and returns the same values.
- `outputException` decorations ("(Type) " prefix, stack traces, log-only vs wrapped) are reduced to the inner exception text, matching the house style used since E200.
- Injected load-failure text `asset json unavailable (deferred Assets::json)` is Blood-only.
- `tnt_str_less` compares UTF-8 bytes, so path map ordering is byte-wise rather than `String` locale collation.

## Deferred

`Root` singleton / `assets->scanExtension("tenant")` / `queueJsons` (and its async loading), real `Assets::json`, `MutexLocker`, `HashTtlCache` (TTL, smear, cleanup), Lua bindings, `outputException` prefixes and stack traces, `STAR_DEBUG` `starAssert` abort, colony deed / tenant assignment consumers of `TenantDatabase`.

## Tests

`test "bloodbound.E203 tenantdatabase"`: criteria matrix (empty criteria, superset tags, lower/missing counts, case sensitivity `Light` vs `light`, zero criterion, u32 max boundary 4294967294/4294967295 and counts above 2^32); real `chefmerchantwithpig.tenant` inline fixture (full parse: name, priority, 5 criteria in document order, NPC + monster spawnables, monster overrides `anchorName`, rent, config encode round-trip, matching with exact and extra colony tags); `tnt_from_json` success variants (base, `rent: null`, integer priority, `0.1/2.5` float rent, criteria wrap `-1/4294967296/4294967297/1.9`); spawnable success (string/array/empty species, null/value level and overrides, monster ignores non-string species, non-`"monster"` spawns → NPC branch, empty spawn); 18 spawnable error cases and their read order; 40 wrapped tenant error cases (receiver types, name/priority/criteria/tenants/rent type and conversion errors, ordering name→priority→criteria→tenants→rent); DB assembly (duplicate file log and first-wins, sorted names independent of file order, bad-file logs incl. `None` load failure, good file still registered, `getTenant` missing/wrong-case/parse-error/hit, `getMatchingTenants` filter and extra tags, empty db, broken registered tenant aborting the whole call).

Gate: 266/266 native, check ok, lint 0 errors, release build ok; dead-name audit: all 35 new names referenced (unused `e203_tags` helper removed).
