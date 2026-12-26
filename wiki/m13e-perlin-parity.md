# E198/M13e — Perlin parity (JSON ctor, toJson, error contract, default/assign)

Originals read: `core/StarPerlin.hpp` (22-103, 105-119, 121-129, 131-269, 270-362, 579-716), `core/StarPerlin.cpp` (5-10), `core/StarBiMap.hpp` (121-125), `core/StarJson.cpp` (181-236, 429, 432-509, 750-754, 1026-1036), `core/StarMap.hpp` (184, 192). Builds on the existing M13 (PerlinD 1D/2D), M13b (3D) and M13c (PerlinF f32) blocks (`perlin_new`, `perlin_new_f32`, `perlin_get*`, `perlinf_get*`, `perlin_type_from_name`/`perlin_type_name`, `perlin_from_json`, `perlin_from_json_f32`), which are unchanged. E198 adds the full JSON-ctor contract, `toJson`, Uninitialized get errors and copy-assign.

## Type names

- `perlin_type_from_name_lower(s) -> (i64, str)`: case-insensitive lookup over the lowercase names of StarPerlin.cpp:5-10 — `uninitialized`→0, `perlin`→1, `billow`→3, `ridgedMulti`→2. Miss → `Key '<given>' not found in Map::get()` (EnumMap is a case-insensitive BiMap, StarBiMap.hpp:121-125; Map::get miss StarMap.hpp:184,192). Implemented via `color_name_eq` against lowercase literals (it lowercases only its first argument).
- `perlin_type_name_lower(typ) -> str`: inverse mapping (0 `uninitialized`, 1 `perlin`, 3 `billow`, 2 `ridgedMulti`, unknown → `""`).
- Internal typ-code divergence kept for compatibility with existing M13/M13b/M13c tests: Blood code 2 = RidgedMulti, 3 = Billow; upstream enum order is Uninitialized=0, Perlin=1, Billow=2, RidgedMulti=3. Only the JSON/string names and the mapping functions expose the upstream order.

## Constructors

- `perlin_default()` / `perlinf_default()` (hpp:131-143): typ 0 (Uninitialized), all scalars 0, tables `p/g1/g2/g3` empty (upstream null).
- `perlin_new_full(typ, octaves, freq, amp, bias, alpha, beta, offset, gain, seed)` / `perlin_new_full_f32(...)` (hpp:484-522 init body with explicit offset/gain): 1026-entry tables filled from `rs_new(seed)` (p=g1/g2/g3, 512 entries then duplicated to 1026), Fisher-Yates shuffle of p[1..511] via `rs_randuint(r,511)`, then copy of p/g1/g2/g3 to [512..1025]. Results are table- and value-identical to `perlin_new`/`perlin_new_f32` (offset 1.0, gain 2.0).
- `perlin_from_json_full(cfg) -> (PerlinD, str)` / `perlinf_from_json_full(cfg)` (hpp:187-203): required `seed` (`getUInt`) and `type` (`getString` → lookup, see errors below); optional `octaves` (getInt, 1), `frequency` (1.0), `amplitude` (1.0), `bias` (0.0), `alpha` (2.0), `beta` (2.0), `offset` (1.0), `gain` (2.0). `init(seed)` runs unconditionally, including for type `uninitialized` (the JSON ctor never leaves tables empty). f32 variant narrows optional doubles to `f32` on store. On error returns default plus the message.
- `perlin_from_json_seed(cfg, seed)` / `perlinf_from_json_seed(cfg, seed)` (hpp:183-185): `Perlin(config.set("seed", seed))` — `Json::set` calls `toObject()` (StarJson.cpp:750-754, 232-235), so a non-object root fails with `Improper conversion to JsonObject from <type>`; otherwise `jp_obj_set(cfg,"seed",from_u64(seed))` (in-place replace, key order preserved) then the full JSON ctor.

## toJson

- `perlin_to_json(p)` / `perlinf_to_json(p)` (hpp:348-362): exact key order `seed, octaves, frequency, amplitude, bias, alpha, beta, offset, gain, type`; numeric fields as number (f32 widened via `to_f64`), `type` as the lowercase name from `perlin_type_name_lower`. Round-trips through `*_from_json_full` with identical tables and noise values.

## get* on Uninitialized

- `perlin_get1_err/get2_err/get3_err` and `perlinf_get1_err/get2_err/get3_err` (hpp:271-311): typ 0 → `(0.0 / 0.0f32, "::get called on uninitialized Perlin")`; otherwise delegate to the existing `perlin_get*`/`perlinf_get*` with empty error. (Legacy `perlin_get*`/`perlinf_get*` keep their lenient `return pl.bias` behaviour for typ 0 so M13/M13b/M13c stay green.)

## Copy-assign

- `perlin_assign(dst, src)` / `perlinf_assign(dst, src)` (hpp:215-248): if `src.typ == 0` the target keeps its scalar fields but gets `typ = 0` and four empty tables; otherwise deep copy of `src`.

## Error strings (verbatim)

| Case | Message |
|---|---|
| root not an Object, `Json::get(key)` | `Cannot call get with key on Json type <type>, must be Object type` (StarJson.cpp:1026-1028) |
| missing key | `No such key in Json::get("<key>")` (StarJson.cpp:429) |
| `seed` non-number / null | `Improper conversion to unsigned int from <type>` (StarJson.cpp:210-218) |
| `type` non-string | `Cannot convert from <type> to string` (StarJson.cpp:220-222) |
| `type` name unknown (any case) | `Key '<given>' not found in Map::get()` |
| seeded ctor, root not an Object | `Improper conversion to JsonObject from <type>` (StarJson.cpp:232-235) |
| `get*` on Uninitialized | `::get called on uninitialized Perlin` |

Type names in these messages come from `star_json_type_name`: null, bool, string, array, object, int, float.

## Leniencies recorded

- Optional numeric fields are lenient: a present-but-wrong-typed (or null) optional value falls back to its default (`star_json_opt_key_*` treating null as absent), while upstream `getDouble/getInt(key, def)` would throw on wrong types. Missing keys behave identically to upstream.
- Unknown `perlin_type_name_lower` code returns `""` (no upstream equivalent; upstream enum has no unknown value).
- `perlinf_from_json_full` reads optionals as f64 then narrows with `to_f32` (matches upstream double→Float narrowing at store time).

## Independent verification follow-up (E198-T3)

- Native explore verifier verdict: ACCEPT WITH NOTES (З-1…З-8). З-1 (lenient optional numbers / error order), З-5 (key order = initializer order, not a JsonObject contract) and З-3 (unknown internal codes → `""`) are the documented choices above; З-4 lists test gaps, not wrong expectations.
- З-2 fixed in a follow-up commit: `star_json_opt_uint` (main.blood:7644) tried `as_i64`, then fell through to `as_f64` (53-bit) for numbers above INT64_MAX, losing precision for seeds ≥ 2^63 in `perlin_from_json_seed` and in `toJson → from_json` round-trips. It now tries `as_u64()` before `as_f64()`.
- Test additions at the end of `bloodbound.E198 perlin parity`: seed `9223372036854775809` through seeded ctor → `perlin_to_json` → `perlin_from_json_full`, seeded override 5 on that JSON, f32 variant round-trip, `star_json_opt_uint(from_u64(18446744073709551615u64))` and plain `123`.
- Gate after the follow-up: 262/262 native (incl. E200), check ok, build ok.

## Deferred

- None new. True f32 intermediate rounding in the f32 noise path stays as documented in M13c (≤1-2 ulp).

## Tests

`test "bloodbound.E198 perlin parity"`: lowercase name lookup incl. case-insensitivity and miss message; `perlin_type_name_lower` mapping; default ctors fields + empty tables; rich JSON equals full ctor (tables and noise at 1D/2D/3D); minimal billow defaults and `get2(0,0) == -0.5`; RidgedMulti JSON with offset 0.8/gain 1.5 at origin ≈ -0.2 and defaults → 0.25; 8 f64 error strings (missing seed/type, type int, seed string/null, unknown type, array root, seeded array); seeded ctor override 99 and equality with `perlin_new(...,99)`; f32 seeded narrowing `0.1`→`(0.1f64).to_f32()`; f32 billow/ridgedMulti JSON; f64/f32 toJson 10-key order + round-trip (values, fields, noise); 6 `get*_err` Uninitialized messages + non-uninitialized passthrough; `perlin_assign`/`perlinf_assign` reset-from-Uninitialized keeps scalars and empties tables, non-Uninitialized deep copy.

Gate: 261/261 native, check ok, lint pre-existing zstd warnings only, build ok, audit 22 names 0 unref.
