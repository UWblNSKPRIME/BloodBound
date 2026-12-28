# E207/M13f — LruCache/HashLruCache + TerrainSelector (parameters, factory, store/load, registry)

Originals read: `core/StarLruCache.hpp` (1-146, full: base contract 8-59, capacity/size 62-69, keys/values 72-73, ptr/set 76-82, remove 84-86, removeWhere 120-124, get 128-139, clear 142-144), `game/StarTerrainDatabase.hpp` (1-63, full: parameters 12-35, selector base 44-55, database 57-63), `game/StarTerrainDatabase.cpp` (1-155, full: ctor/scanFiles 57-77, selectorConfig 79-84, createNamedSelector 86-91, constantSelector 102-104, storeSelector 106-113, loadSelector 115-122, createSelectorType 124-153), `game/terrain/StarSelector.hpp`, `StarConstantSelector.hpp/.cpp`, `StarFlatSurfaceSelector.hpp/.cpp`, `StarPerlinSelector.hpp/.cpp`, `StarMaxSelector.cpp`, `StarMinMaxSelector.cpp`, `StarMixSelector.cpp`, `StarRotateSelector.cpp`, `StarCacheSelector.hpp/.cpp`, supporting excerpts: `core/StarOrderedMap.hpp` (145-165, 198-210, 278-283, 324-350, 383-390, 539-553, 587-603), `core/StarJson.cpp` (178-234, 326-332, 425-503, 1025-1031), `core/StarVector.hpp` (663-671 rotate), `core/StarInterpolation.hpp` (lerp), `core/StarPerlin.hpp/.cpp` (ctor decls, names), `core/StarRandom.cpp` (63-74, 243-246), `core/StarBiMap.hpp` (120-125, 219-221), `core/StarHash.hpp` (12-16, 75-94), `core/StarMaybe.hpp` (306-312). Recon report: `coord/reports/E207-T1--codex-rcn-03--r1.md` (vectors 1-7, all traced on these sources). `StarDisplacementSelector.cpp`, `StarIslandSurfaceSelector.cpp`, `StarWormCave.*`, `StarKarstCave.*`, `StarRidgeBlocksSelector.*` are deferred to E212-E214 (contracts only in that report).

Block marker in `main.blood`: `// ===== E207/M13f` at line 60081. Types 60098-60122, TlrCache LRU 60124-60259, parameters 60262-60297, strict Json config helpers 60299-60377, arena helpers 60379-60405, child readers 60407-60440, `tlr_create_type` 60442-60578, `tlr_get` 60580-60687, store/load 60689-60713, registry 60715-60766, test helpers 60768-60805, test `bloodbound.E207 terrain selectors` 60807-61307 (sections 1-7 at 60808, 60917, 60954, 60995, 61042, 61103, 61182).

## LRU contract (StarLruCache.hpp:8-146)

The `str -> i64` model already exists as E128 `LruCacheS` / `lru_*` (main.blood:33662-33737; unchanged). `HashLruCache<Vec2I, float>` used by `CacheSelector` is modelled separately as `TlrCache` with full `(i64, i64)` key equality — lookups behave as a hash map with working equality even on hash collisions (a colliding key still requires full equality; distinct keys never alias).

- `tlr_cache_new(max)` — ctor: capacity is `max` clamped to at least 1 (default members use 256; `CacheSelector` uses 20000). `max_size` = limit, `current_size` = actual occupancy.
- `tlr_cache_set_max_size(c, n)` — clamp to >= 1, then trim oldest (front) entries until `size <= limit`, **even when the new limit equals the old one** (hpp:66-69).
- `tlr_cache_ptr(c, x, y)` — miss: `None`, unchanged; hit: promote to newest, `Some(value)` (hpp:76-78).
- `tlr_cache_set(c, x, y, v)` — existing key: replace value and move to newest; missing key: append. **Never trims** — occupancy may exceed capacity (hpp:81-82).
- `tlr_cache_remove(c, x, y)` — `(cache, bool)`, true if removed (hpp:84-86).
- `tlr_cache_remove_where(c, drop_v)` — `removeWhere(predicate)` modelled as an equality filter on values (same modelling as E128 `lru_remove_where`): entries whose value equals `drop_v` are erased (hpp:120-124).
- `tlr_cache_clear(c)` — drops all entries, keeps the limit (hpp:142-144).
- `tlr_cache_keys` / `tlr_cache_values` — copies oldest -> newest, **do not promote** (hpp:72-73; OrderMap 198-210).
- `tlr_cache_get(c, x, y, produced)` — `get(key, producer)` (hpp:128-139) with the producer result precomputed: trims to **`max_size - 1` before the lookup**; hit -> move to newest and return the stored value (producer unused, and the oldest entry was still evicted first); miss -> append `produced` and return it. With capacity 1 every `get` recomputes (trim to 0, miss, insert). A producer error in the selector leaves the cache trimmed and does not insert.

Not modelled: pointers/references into list entries, allocator, hashing, clock/tick/TTL (StarTtlCache is a separate layer, E130), locking.

## TerrainSelectorParameters (StarTerrainDatabase.cpp:22-51)

`TlrParams { world_width: u64, base_height: f32, seed: u64, commonality: f32 }`.

- Default ctor (cpp:22-26): `seed = Random::randu64()` (injected argument of `tlr_params_default`), `world_width = 0`, `commonality = 1.0f`, **`base_height` left uninitialized upstream** — Blood uses `0.0f32` only as a placeholder; never rely on it (tests set it explicitly through JSON).
- JSON ctor `tlr_params_from_json` (cpp:28-33): required, in order — `worldWidth` getUInt, `baseHeight` getFloat, `seed` getUInt, `commonality` getFloat. `toJson` (`tlr_params_to_json`, cpp:35-39) emits those four keys in that order (float formatting via `std.json.Value.encode`, e.g. `12.5`, `0.25`, `1.0`).
- `tlr_params_with_seed` / `tlr_params_with_commonality` (cpp:41-51): copy and replace one field, no normalization.

## Strict JSON get layer (StarJson.cpp:178-234, 425-503, 1025-1031)

Reuses E202 `spt_to_double/uint/string/array` and `spt_key_get_or`; local `tlr_cfg_*` helpers:

- `tlr_cfg_get(cfg, key)` — non-object: `Cannot call get with key on Json type <t>, must be Object type` (`<t>` = `null/bool/int/float/string/array/object`); missing key: `No such key in Json::get("<key>")`.
- `tlr_cfg_float_req` / `tlr_cfg_uint_req` / `tlr_cfg_string_req` / `tlr_cfg_array_req` — `Json::get(key)` then conversion: `Improper conversion to double from <t>`, `Improper conversion to unsigned int from <t>`, `Cannot convert from <t> to string`, `Improper conversion to JsonArray from <t>`.
- `tlr_cfg_float_def` / `tlr_cfg_uint_def` / `tlr_cfg_bool_def` — default when the key is **missing or null**; a present wrong type still throws (`Improper conversion to double/unsigned int/bool from <t>`). This is the upstream `getFloat(key, def)` family.
- Perlin enum lookup: case-insensitive `uninitialized` (0) / `perlin` (1) / `billow` (3) / `ridgedmulti` (2) via `perlin_type_from_name_lower`; unknown: `Key '<k>' not found in Map::get()`. Blood enum codes follow the existing M13 codes (2 = RidgedMulti, 3 = Billow; upstream enum order is Billow=2, RidgedMulti=3) — JSON names are the upstream lowercase strings.
- `tlr_seed_add` is `@overflow(wrap)` for the uint64 seed bias addition; `tlr_octaves(f32)` models the float -> `unsigned` constructor truncation (2.9 -> 2; <= 0 -> 0; huge clamps to u32 max).

## Selector arena and `get`

`TerrainSelector` (hpp:44-55) stores `type`, `config`, `parameters` publicly and has one pure query `float get(int x, int y) const` (nonnegative = solid, negative = open, blend is caller-side). Blood cannot hold recursive child pointers by value, so selectors live in an arena `TlrTree { nodes: Vec<TlrSel> }`; children are indices into `nodes` (`-1` = none), appended before their parent, and the tree root is the index returned by the factory. Kind codes in `TlrSel.kind`: 1 constant, 2 flatSurface, 3 perlin, 4 max, 5 minmax, 6 mix, 7 rotate, 8 cache. Errors are returned as text (`""` = success) instead of `TerrainException` / `JsonException` / `MapException`.

`tlr_get(tree, idx, x, y) -> (tree, value, err)` threads the tree through every call because cache nodes own mutable LRU state (upstream `mutable` cache with `const get`). `tlr_tree_set` rebuilds the node vector with a replaced node (indexed assignment on fields is avoided). Invalid index: `Invalid terrain selector node`.

## Concrete selectors (key read order, defaults, query)

Table from the E207 recon report (paths relative to `OpenStarbound/source/game/terrain/`); each row cites the file read in the report and in line, and is implemented in `tlr_create_type` / `tlr_get` (main.blood:60442-60687):

| type | constructor (order) | get(x, y) |
| --- | --- | --- |
| `constant` · StarConstantSelector.cpp:5-14 | `value` getFloat required | returns `value` |
| `flatSurface` · StarFlatSurfaceSelector.cpp:5-16 | `adjustment` getFloat = 0; `flip` getBool = false stored as sign -1/1; `surfaceLevel` = `parameters.baseHeight` | `flip * (surfaceLevel - (y - adjustment))` |
| `perlin` · StarPerlinSelector.cpp:6-28 | `function` getString -> enum; `octaves`, `freq`, `amp` getFloat required; `bias` = 0, `alpha` = 2, `beta` = 2 getFloat def; `PerlinF(type, octaves->unsigned, freq, amp, bias, alpha, beta, first randu64 of RandomSource(seed))`; `xInfluence` = 1, `yInfluence` = 1 getFloat def | `function.get(x * xInfluence, y * yInfluence)`; uninitialized type: `::get called on uninitialized Perlin` |
| `max` · StarMaxSelector.cpp:6-25 | `sources` getArray required; per child: `type` getString, `seedBias` getUInt = 0 (added to a copy of the parent seed, wrapping), recursive `createSelectorType(type, sourceConfig, childParameters)` in order | folds `fmax32` from `-FLT_MAX` (`lowest<float>()`), including empty input |
| `minmax` · StarMinMaxSelector.cpp:6-30 | same child parser and fields as `max` | starts at 0; `max` when either operand is positive, otherwise `min`; empty = 0 |
| `mix` · StarMixSelector.cpp:6-27 | children `mixSource`, `aSource`, `bSource` in that order, each `type` getString, same parameters | `f = clamp(mix, -1, 1)`; `-1` -> A only; `1` -> B only; else `lerp_f32(f * 0.5 + 0.5, A, B)` |
| `rotate` · StarRotateSelector.cpp:7-25 | `rotation` getFloat required; `source` get + `type` getString, recursive child; center `(worldWidth / 2 unsigned, 0)`; local seeded RandomSource unused | `pos = (Vec2F(x, y) - center).rotate(rotation) + center`, `rotate` = `(x*cos - y*sin, x*sin + y*cos)` (StarVector.hpp:665-671), then components truncated toward zero to int and passed to the child's `get(int, int)` |
| `cache` · StarCacheSelector.hpp:9-18, .cpp:5-24 | `source` get, `type` getString, `seedBias` getUInt = 0, seed += bias, then **upstream dispatch bug**: recursive call passes the member `type` (`"cache"`) instead of the parsed source type; then `lruCacheSize` getUInt = 20000 and `m_cache.setMaxSize(...)` on a default 256-entry cache | memoized child sample at (x, y) through `HashLruCache<Vec2I, float>` |

Deferred types `wormcave`, `karstcave`, `islandSurface`, `displacement`, `ridgeblocks` (E212-E214) return the explicit marker `Deferred terrain selector type '<t>' (not implemented in E207)` instead of being reported as unknown. Any other type: `Unknown terrain selector type '<t>'` (StarTerrainDatabase.cpp:124-153 order: wormcave, karstcave, constant, max, minmax, islandSurface, flatSurface, displacement, rotate, mix, perlin, ridgeblocks, cache, else unknown — only the implemented subset is dispatched).

## storeSelector / loadSelector / constantSelector (cpp:102-122)

- `tlr_store_selector(tree, root)` — `root < 0` (absent) -> JSON `null`; otherwise an object with keys in order `type`, `config`, `parameters` (`parameters` via `tlr_params_to_json`). Neither caches nor nested runtime state are serialized.
- `tlr_load_selector(store)` — `null` -> `(empty tree, -1, "")`; otherwise reads `type` getString, `config` get, `parameters` get, `TerrainSelectorParameters(params)`, then `createSelectorType(type, config, params)`. Upstream argument evaluation order in the factory call is unspecified; fixed here left-to-right (`type`, `config`, `parameters`).
- `tlr_constant_selector(seed, value)` — builds `{"value": value}` via `ObjectBuilder` and calls `createSelectorType("constant", config, default parameters)` where the default `Random::randu64()` seed is injected.

## TerrainDatabase registry (cpp:57-100)

`TlrDb { entries: Vec<TlrEntry> }` with `TlrEntry { name, kind, stype, config }`. Asset scanning (`Root::singleton().assets()`, `scanExtension`, `queueJsons`) is injected through `tlr_db_register(db, kind, config)`:

- `name` getString required first. For composed kind `"terrain"`: `type` getString required as well, and duplicate check text `Duplicate composed terrain generator name '<name>'`. For other extension kinds (`karstcave`, `wormcave`, `ridgeblocks`; any non-`"terrain"` string in this model): no type read, duplicate check text `Duplicate terrain generator name '<name>'`, `stype = kind`. All kinds share one name map (a name registered by any kind collides with every later one).
- `tlr_db_selector_config(db, name)` — found entry, else `No such terrain selector '<name>'`.
- `tlr_db_create_named(db, name, params)` — `selectorConfig` then `createSelectorType(entry.stype, entry.config, params)` (composed entries use their `type`; extension entries forward the stored config to the factory of their kind).
- Order of registration/iteration is the injected call order (upstream `unordered_map` iteration order is unspecified and not modelled).

## Divergences / modelling decisions

- **cache dispatch bug preserved**: `tlr_create_type` for `"cache"` recursively calls itself with `typ` (`"cache"`) instead of the parsed source type, exactly as StarCacheSelector.cpp does. Consequence: a cache node can never be constructed through the factory — a child config without `"source"` fails with `No such key in Json::get("source")`, so the run aborts there (named "the current dispatch defect ... visible as explicit compatibility decision" in the E207 report). No successful cache construction vector exists; the cache lookup behaviour itself is verified at the `TlrCache` level (section 1) and via `tlr_get` kind 8 code which mirrors `get(Vec2I, producer)`.
- `baseHeight` uninitialized default: placeholder `0.0f32`; tests and store/load set it explicitly.
- `loadSelector` argument order fixed left-to-right (`type`, `config`, `parameters`), upstream is unspecified.
- `octaves` float -> unsigned: negative saturates to 0 and huge values clamp to `u32::MAX` (C++ conversion is UB there); 2.9 -> 2 matches C++ truncation.
- `removeWhere` is modelled by value equality (no first-class predicates); `keys()/values()` return copies.
- Registry `kind` is the asset extension string; `tlr_db_register` performs no asset I/O and no per-kind scan order (caller injects the order).
- Selector tree is a value-style arena; the caller threads the returned tree to keep cache mutations. Errors are texts, no exception types.
- Perlin type enum codes reuse existing M13 Blood codes (2 = RidgedMulti, 3 = Billow), while JSON names are the upstream lowercase strings.

## Deferred

- Concrete `wormcave`, `karstcave`, `islandSurface`, `displacement`, `ridgeblocks` selectors (E212-E214) and their Perlin caches (`staticRandomU64` seeded Perlins).
- Asset scanning (`Root::assets()`, `scanExtension("karstcave"|"wormcave"|"ridgeblocks"|"terrain")`, `queueJsons`), `TerrainSelectorConstPtr` shared-pointer identity, `WorldLayout` selector registry and `Region` generators (E212-E214 / E223).
- Real hash map iteration order of `HashLruCache`/`StringMap`, hash function specifics (only full equality matters and is modelled), allocator/BlockAllocator, pointers/references into cache entries, exception type names (`TerrainException`, `JsonException`, `MapException`), `Random::randu64()` global default seed injection, logging.
- Upstream `StarWorldTemplate` callers of the selector family (columns/sectors/orc/treasure caches) and `utility/render_terrain_selector.cpp`.

## Tests

`test "bloodbound.E207 terrain selectors"` (main.blood:60807-61307), one test with seven sections plus four local helpers (`tlr_test_const_cfg`, `tlr_test_mix_cfg`, `tlr_keys_str`, `lru_keys_str`):

1. **LRU contract** (60808-60916) — E128 `lru_*` cross-check: capacity 2 set A=10, B=20, `ptr(A)` -> 10 and order `[B,A]`; `get(A)` hit on `[B,A]` trims to 1 (drops B), returns 10, no promotion of the rest; `get(A, 11)` from `[A,B]` trims to 1 (drops A), miss inserts 11 -> `[B,A]`; `keys/values` never promote; capacity 0 clamps to 1 and two `get`s produce 1 then 2; `set(B)`+`set(C)` occupancy 3 over capacity 1; `setMaxSize(1)` -> `[C]`, same-limit call trims again; `remove` missing false/present true; `removeWhere` value-equality; `clear` keeps limit. `TlrCache` same trace with `(i64,i64)` keys and f32 values: `ptr` hit promotes, miss `None` unchanged; `get` hit trims first then promotes; `get` miss after trim appends produced 11; distinct keys `(1,1)/(1,2)/(2,1)` never collide; `set` replace+promote keeps occupancy 3; `setMaxSize` clamp 0 -> 1 and 5 keeps entries/limit; `remove`, `removeWhere(20.0f32)`, `clear`.
2. **Parameters** (60917-60953) — `{worldWidth:101,baseHeight:12.5,seed:42,commonality:0.25}` round-trip; `toJson` encoding with key order (`worldWidth`, `baseHeight`, `seed`, `commonality`); `withSeed(9)` / `withCommonality(-0.5)` leave the original untouched; default ctor seed injected 77, width 0, commonality 1, baseHeight placeholder 0; missing `worldWidth`/`baseHeight`/`seed`/`commonality` reported in order; `null` required float -> `Improper conversion to double from null`; bool for seed -> `Improper conversion to unsigned int from bool`; non-object -> `Cannot call get with key on Json type array, must be Object type`.
3. **constant / flatSurface** (60954-60994) — constant(-2.5) at (-7, 42) = -2.5, node keeps type/config/params; missing `value` / string `value` errors. flatSurface `baseHeight=12.5`, `adjustment=1.5`: y=13/14/15 -> 1, 0, -1; x irrelevant; `flip:true` stores -1 and reverses signs; `flip:null` -> default false (`flip` 1), adjustment missing -> 0 (`y=12` -> 0.5, `y=13` -> -0.5); present wrong types (`flip:"yes"`, `adjustment:"x"`) throw and add no node.
4. **store/load/constantSelector** (60995-61041) — `tlr_store_selector` object has 3 keys and encodes as `{"type":"constant","config":{"value":-2.5},"parameters":{"worldWidth":0,"baseHeight":12.5,"seed":5,"commonality":1.0}}`; `loadSelector` rebuilds the constant with identical params and value; `null` -> absent -1; store absent -> JSON `null`; load non-object / missing `type` / `config` / `parameters` / bad parameters (`worldWidth`) / unknown type errors in left-to-right order; `constantSelector(9, -2.5)` type/config/params/seed and get; unknown type, non-object config, invalid node index (`Invalid terrain selector node`).
5. **perlin** (61042-61102) — fixture `function=perlin, octaves=1, freq=1, amp=2, bias=0.25`: typ 1, defaults alpha/beta 2, offset/gain 1/2, influences 1, func.seed == first `rs_randu64(rs_new(5))` draw; `get(0,0)` = 0.25; influences `(0.5,-2)` with `get(6,-4)` equal `perlinf_get2(func, 3.0f32, 8.0f32)` and same seed; missing `function` before missing `octaves`; unknown function `Key 'nope' not found in Map::get()`; missing `octaves`/`freq`/`amp` and wrong-typed `amp`/`bias`; case-insensitive `PERLIN`, `Billow` (typ 3), `RIDGEDMULTI` (typ 2); `uninitialized` constructs but get -> `::get called on uninitialized Perlin`; fractional `octaves 2.9` -> 2; zero octaves `bias 0.75` at (3,-2) -> 0.75.
6. **max / minmax / mix / seedBias** (61103-61181) — max([-3,-8,0]) = 0 with children indices 0,1,2 and root 3; empty max = `0.0f32 - 3.4028235e38f32`; minmax([-3,-8,0]) = -8; minmax([-3,-8,2]) = 2; empty minmax = 0; `sources` missing / non-array (`Improper conversion to JsonArray from int`) / child missing `type` / unknown child type; seed bias wrap `u64::MAX + 2` -> child params.seed 1 and func.seed == first draw of `rs_new(1)`, parent params untouched; mix A=2 B=10 for mix -2, 0, 0.5, 2 -> 2, 6, 8, 10; endpoint spies (B child is uninitialized-perlin at mix -5 -> result 2 without error; A child uninitialized-perlin at mix 5 -> 10 without error; mix 0 evaluates the uninitialized A child and propagates its error); missing `aSource`, child missing `type`.
7. **cache bug, rotate, registry** (61182-61307) — cache wrapping `{"type":"constant","value":4}` -> `No such key in Json::get("source")` with empty tree; cache source missing `type` / missing `source` errors. rotate `rotation=1.5707964`, worldWidth 0 -> center (0,0), constant child 5 at (100,50) = 5; truncation: float32 cos(1.5707964) ~ -4.37e-8 -> (10,0) delegates to (0,10), (0,10) to (-10,0) and values equal `perlinf_get2` at those integer points; worldWidth 11 -> center 5.0, (10,0) about (5,0) -> rx rounds to 5.0f32, ry 5 -> child sees (5,5); rotate missing `rotation`/`source`, source missing `type`, unknown child type. Registry: register terrain `{"name":"nt","type":"max","sources":[]}` (stype `max`, kind `terrain`); duplicate composed `Duplicate composed terrain generator name 'nt'`; extension kind `perlin` with config `{"name":"gp"}` -> stype/kind `perlin`; duplicate generator name across kinds (`Duplicate terrain generator name 'gp'`) and composed-vs-generator (`Duplicate composed terrain generator name 'gp'`); terrain missing `type`; missing `name` for both kinds; `selectorConfig` hit/miss (`No such terrain selector 'nope'`); `createNamedSelector` max yields -FLT_MAX, extension perlin config `{name}` fails at `function` (`No such key in Json::get("function")`), missing name; composed constant 7.5 with params seed 5. Deferred markers for all five deferred types and through a max child.

## Follow-up E207-T2 (2026-12-28)

**worldWidth** приведён к типу оригинала: unsigned в TerrainSelectorParameters (StarTerrainDatabase.hpp:22, StarTerrainDatabase.cpp:24,29,37). Поле TlrParams.world_width теперь u32; при чтении выполняется to_u32(), при сериализации расширение в u64, rotate делит на 2u32 (StarRotateSelector.cpp:15). Seed остаётся u64.

Проверены worldWidth -1 -> 4294967295, 4294967296 -> 0 и центр rotate для 4294967307 -> 5. Локальный TrnSelParams для новых селекторов уже использовал u32 и не менялся. Патч codex-fix-01 применён ORC; check ok, VM/native targeted 2/2, полный native 319/319.
