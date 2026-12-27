# E212 / M13k — DisplacementSelector reconnaissance

Read-only contract recon for OpenStarbound `DisplacementSelector` and its immediate dependencies. No existing file was modified; the only created file is this report.

Path convention: OpenStarbound citations are relative to `OpenStarbound/source/` (`game/...`, `core/...`); Blood citations are relative to the workspace (`BloodBound/main.blood`, `BloodBound/coord/reports/...`). “Derived” vectors are computed from the cited source and were not executed against compiled OpenStarbound C++.

## 1. Files read

- Primary, read in full: `game/terrain/StarDisplacementSelector.hpp:1-34`; `game/terrain/StarDisplacementSelector.cpp:1-69`.
- Terrain contract, read in full: `game/StarTerrainDatabase.hpp:1-63`; `game/StarTerrainDatabase.cpp:1-155`.
- Perlin contract: `core/StarPerlin.hpp:1-715` read in chunks; relevant ranges reopened at `1-50,95-114,150-194,234-245,275-304,480-564,595-634,668-697`; `core/StarPerlin.cpp:1-12` read in full.
- RandomSource: `core/StarRandom.hpp:1-215` and `core/StarRandom.cpp:1-346` read; relevant ranges reopened at `.cpp:18-42,60-101,178-192`.
- JSON: `core/StarJson.hpp:1-376` read in full; `core/StarJson.cpp:1-590,740-1098` read (relevant excerpts reopened at `24-229,324-351,420-524,740-794,848-857,884-958,1008-1039`); `core/StarJsonExtra.hpp:1-90` and `core/StarJsonExtra.cpp:1-75` read in full.
- Supporting core headers: `core/StarBiMap.hpp:105-244`; `core/StarMap.hpp:175-204`; `core/StarMathCommon.hpp:138-167`; `core/StarMaybe.hpp:300-319`; `core/StarInterpolation.hpp:25-46`.
- Blood overlap read: `BloodBound/main.blood:1-28,100-129,2190-2234,5982-6041,6134-6163,7840-7879,38874-38903,51855-51889,52877-53074,53115-53144,54382-54515`; coordination reference `BloodBound/coord/reports/E207-T1--codex-rcn-03--r1.md:1-58`.

## 2. Types, fields, defaults, constructor

### Type and fields

`DisplacementSelector` derives from `TerrainSelector`, exposes `static char const* const Name = "displacement"`, overrides `float get(int x, int y) const`, and has no explicit default constructor, destructor, copy/move declaration, `toJson`, or DataStream method (`game/terrain/StarDisplacementSelector.hpp:9-32`; `game/terrain/StarDisplacementSelector.cpp:7-11`). The factory registers it under `DisplacementSelector::Name` and constructs it with `this` as the database pointer (`game/StarTerrainDatabase.cpp:139-140`).

| Member | Declared type / line | Assigned at | Effective value / default |
| --- | --- | --- | --- |
| `xDisplacementFunction` | `PerlinF` (`StarDisplacementSelector.hpp:17`); `PerlinF` is `Perlin<float>` (`core/StarPerlin.hpp:102`) | `.cpp:22` | Direct positional `PerlinF` construction from `x*` fields and first `randu64()` draw |
| `yDisplacementFunction` | `PerlinF` (`StarDisplacementSelector.hpp:18`; `core/StarPerlin.hpp:102`) | `.cpp:32` | Same from `y*` fields and second `randu64()` draw |
| `xXInfluence` | `float` (`StarDisplacementSelector.hpp:20`) | `.cpp:34` | `getFloat("xXInfluence", 1.0f)` |
| `xYInfluence` | `float` (`StarDisplacementSelector.hpp:21`) | `.cpp:35` | `getFloat("xYInfluence", 1.0f)` |
| `yXInfluence` | `float` (`StarDisplacementSelector.hpp:22`) | `.cpp:36` | `getFloat("yXInfluence", 1.0f)` |
| `yYInfluence` | `float` (`StarDisplacementSelector.hpp:23`) | `.cpp:37` | `getFloat("yYInfluence", 1.0f)` |
| `yClamp` | `bool` (`StarDisplacementSelector.hpp:25`) | `.cpp:39` | `config.contains("yClamp")` — key presence, not value |
| `yClampRange` | `Vec2F` (`StarDisplacementSelector.hpp:26`) | `.cpp:41` | Assigned only if `yClamp`; `jsonToVec2F(config.get("yClamp"))` |
| `yClampSmoothing` | `float` (`StarDisplacementSelector.hpp:27`) | `.cpp:42` | Assigned only if `yClamp`; `getFloat("yClampSmoothing", 0)` (0 converted to `0.0f`) |
| `m_source` | `TerrainSelectorConstPtr` (`StarDisplacementSelector.hpp:31`) | `.cpp:47` | Child built from `source` config with the same `parameters` |

The header has no in-class member initializers for any of these fields (`game/terrain/StarDisplacementSelector.hpp:17-31`). Consequently, when `yClamp` is false, `yClampRange` and `yClampSmoothing` are never assigned; they are also never read because `clampY` returns before using them (`game/terrain/StarDisplacementSelector.cpp:39-43,56-60`). The two `PerlinF` members are default-constructible as `Perlin()` uninitialized, then overwritten in the constructor body (`core/StarPerlin.hpp:25-26`; `game/terrain/StarDisplacementSelector.cpp:22,32`).

### Base and constructor signature

The only constructor is `DisplacementSelector(Json const& config, TerrainSelectorParameters const& parameters, TerrainDatabase const* database)`, and its initializer list forwards only `TerrainSelector(Name, config, parameters)` (`game/terrain/StarDisplacementSelector.hpp:12-13`; `game/terrain/StarDisplacementSelector.cpp:9-11`). The base constructor moves `type`, `config`, and `parameters` into public fields (`game/StarTerrainDatabase.hpp:28-39`; `game/StarTerrainDatabase.cpp:52-53`). `TerrainSelectorParameters` is `{ unsigned worldWidth; float baseHeight; uint64_t seed; float commonality; }`; its default constructor draws a global random seed, sets width 0 and commonality 1.0f, and leaves `baseHeight` uninitialized; its JSON constructor requires `worldWidth`, `baseHeight`, `seed`, `commonality` in that order, and `toJson` emits those four keys in that order (`game/StarTerrainDatabase.hpp:13-26`; `game/StarTerrainDatabase.cpp:22-38`).

### Constructor read order

Every read is sequential and the first exception wins (`game/terrain/StarDisplacementSelector.cpp:12-47`).

| Step | Lines | Key(s), accessor, default | Behavior / dependency |
| --- | --- | --- | --- |
| 0 | `.cpp:12` | Construct `RandomSource random(parameters.seed)` | Top-level RNG uses `parameters.seed`; `RandomSource::init` seeds MWC data/carry and skips 32 `gen32()` calls (`core/StarRandom.cpp:20-38`). |
| 1 | `.cpp:14` | Required `xType` via `getString`; enum lookup via `PerlinTypeNames.getLeft` | Accepted names are `uninitialized`, `perlin`, `billow`, `ridgedMulti` (`core/StarPerlin.cpp:5-10`); lookup is case-insensitive (`core/StarBiMap.hpp:120-125,219-221`). |
| 2 | `.cpp:15-20` | Required `xOctaves`, `xFreq`, `xAmp` via `getFloat`; optional `xBias=0.0f`, `xAlpha=2.0f`, `xBeta=2.0f` via `getFloat(key, def)` | All are read before x Perlin is constructed. `xOctaves` is a `float` (`auto` from `getFloat`) passed to `PerlinF` whose constructor parameter is `unsigned octaves` (`core/StarPerlin.hpp:28-29,165`), so conversion occurs at the call boundary. |
| 3 | `.cpp:22` | `xDisplacementFunction = PerlinF(xType, xOctaves, xFreq, xAmp, xBias, xAlpha, xBeta, random.randu64())` | First `randu64()` belongs to x. Positional `PerlinF` constructor stores fields, sets `m_offset=1.0`, `m_gain=2.0`, then calls `init(seed)` (`core/StarPerlin.hpp:165-181`). |
| 4 | `.cpp:24-30` | Required `yType`, `yOctaves`, `yFreq`, `yAmp`; optional `yBias=0.0f`, `yAlpha=2.0f`, `yBeta=2.0f` | Same accessors and defaults, read after x Perlin construction. |
| 5 | `.cpp:32` | `yDisplacementFunction = PerlinF(..., random.randu64())` | Second `randu64()` belongs to y. Perlin `init(seed)` runs its own private `RandomSource(seed)` and consumes that private RNG for gradient tables and shuffle (`core/StarPerlin.hpp:484-522`); it does not advance the selector’s `random`. |
| 6 | `.cpp:34-37` | Optional `xXInfluence`, `xYInfluence`, `yXInfluence`, `yYInfluence`, each `getFloat(..., 1.0f)` | Read in that order; no range or finiteness validation. |
| 7 | `.cpp:39-43` | `yClamp = config.contains("yClamp")`; if true, `jsonToVec2F(config.get("yClamp"))` and `getFloat("yClampSmoothing", 0)` | `contains` checks key presence only, not truthiness or type (`core/StarJson.cpp:327-332`). Smoothing is not read at all when `yClamp` is false. |
| 8 | `.cpp:45-47` | `sourceConfig = config.get("source")`; `sourceType = sourceConfig.getString("type")`; `database->createSelectorType(sourceType, sourceConfig, parameters)` | Child is created last with the same `parameters` object; recursion is not blocked. `database` is dereferenced without a null check at `.cpp:47`. |

`RandomSource::randu64()` builds a value from two successive `randu32()` values, high word then low word (`core/StarRandom.cpp:63-68`), using the MWC step in `gen32()` (`core/StarRandom.cpp:181-189`).

## 3. Exact method behavior

### `float DisplacementSelector::get(int x, int y) const`

The body is three statements (`game/terrain/StarDisplacementSelector.cpp:50-54`):

1. Line 51 computes `auto x_ = x + xDisplacementFunction.get(x * xXInfluence, y * xYInfluence)`. The x-displacement Perlin is sampled at `(x * xXInfluence, y * xYInfluence)` — note the second argument uses `xYInfluence`.
2. Line 52 computes `auto y_ = y + clampY(yDisplacementFunction.get(x * yXInfluence, y * yYInfluence))`. The y-displacement Perlin is sampled at `(x * yXInfluence, y * yYInfluence)`; `clampY` wraps only the Perlin result, before adding to `y`.
3. Line 53 returns `m_source->get(x_, y_)`. The base query takes `int x, int y` (`game/StarTerrainDatabase.hpp:34`), so the `float` results `x_` and `y_` are implicitly converted to `int` at the call: truncation toward zero, not floor or rounding. If either value is outside `int` range, the floating-to-integral conversion is undefined behavior in C++ (not verified here).

Both `PerlinF::get(float, float)` calls dispatch on `m_type`: `Perlin` calls `perlin(x,y)`, `Billow` calls `billow(x,y)`, `RidgedMulti` calls `ridgedMulti(x,y)`, and any other value (including `Uninitialized`) throws `PerlinException("::get called on uninitialized Perlin")` (`core/StarPerlin.hpp:285-297`). Because line 51 is evaluated before line 52, an uninitialized x function throws before the y function is sampled.

There is no floor/ceiling/rounding option, no x clamp, and no clamp on the final coordinate. `yClamp` never affects x; a final `y_` may lie outside `yClampRange`.

### `float DisplacementSelector::clampY(float v) const`

The full method is `game/terrain/StarDisplacementSelector.cpp:56-67`:

- If `!yClamp`, return `v` unchanged (lines 57-58).
- If `yClampSmoothing == 0`, return `clamp(v, yClampRange[0], yClampRange[1])` (lines 59-60). Here `clamp` is `std::min(std::max(val, min), max)` (`core/StarMathCommon.hpp:149-152`). For ordinary non-NaN values, an inverted range (`lo > hi`) collapses to `hi` because the inner maximum is at least `lo`, then the outer minimum chooses `hi`.
- Otherwise, with `s = yClampSmoothing`, compute five independently clamped taps at `v - s`, `v - 0.5f*s`, `v`, `v + 0.5f*s`, `v + s`, sum them, and multiply by `0.2f` (lines 62-66). Negative `s` swaps the symmetric tap set and produces the same average; `-0.0f == 0` selects the exact-clamp branch. With nonzero `s`, values at or beyond a bound do not necessarily remain at that bound: e.g. `v = hi` averages lower taps with clamped `hi` taps and can move inside the range.

`PerlinF::get(float, float)` formulas for the recognized types: `perlin(x,y)` accumulates `val / scale`, multiplies `scale *= alpha`, scales both coordinates by `beta`, and returns `sum * amplitude + bias` (`core/StarPerlin.hpp:541-556`); `billow(x,y)` uses `val = 2.0 * fabs(val) - 1.0` and returns `(sum + 0.5) * amplitude + bias` (`core/StarPerlin.hpp:675-691`); `ridgedMulti(x,y)` uses `val = offset - fabs(val)`, squares it, multiplies by a clamped weight, and returns `((sum * 1.25) - 1.0) * amplitude + bias` (`core/StarPerlin.hpp:604-627`). With `amp = 0`, all three recognized types return `bias` for finite inputs (the loop terms are multiplied by zero). With `octaves = 0`, loops skip and the base formulas still apply; if `amp != 0`, billow returns `0.5*amp + bias` and ridgedMulti returns `-amp + bias`.

## 4. JSON contract and exact errors

### Shared JSON contracts

`Json::typeName` produces exactly `float`, `bool`, `int`, `string`, `array`, `object`, `null` (`core/StarJson.cpp:30-47`). Relevant error format strings and access rules:

- Key lookup on a non-object: `Cannot call get with key on Json type <type>, must be Object type` (`core/StarJson.cpp:1026-1028`). `ptr(key)` is what `get(key)`, `getString(key)`, `getFloat(key)`, and defaulted getters call.
- Missing required key: `No such key in Json::get("<key>")` (`core/StarJson.cpp:426-430`).
- Defaulted `getFloat(key, def)`: calls `ptr(key)`, then `if (p && *p) return p->toFloat(); return def;` (`core/StarJson.cpp:477-482`). `Json::operator bool()` is `!isNull()` (`core/StarJson.cpp:850-856`), so **missing or present `null`** returns the default; a present non-null wrong type calls `toFloat()` and throws.
- String conversion of a non-string: `Cannot convert from <type> to string` (`core/StarJson.cpp:220-224`); `getString(key)` is `get(key).toString()` (`core/StarJson.cpp:452-454`).
- Numeric conversion: `toDouble()` accepts `Float` or `Int` and otherwise throws `Improper conversion to double from <type>`; `toFloat()` is `(float)toDouble()` (`core/StarJson.cpp:181-192`); `getFloat(key)` is `get(key).toFloat()` (`core/StarJson.cpp:436-438`). JSON integers are therefore accepted and narrowed through `double` to `float`.
- `contains(key)` on a non-object throws `contains() called on improper json type`; on an object it checks key presence only (`core/StarJson.cpp:327-332`).
- `jsonToVec2F(v)` requires `v.type() == Array && v.size() == 2`; otherwise it throws `Json not an array of size 2 in jsonToVec2F`; it then returns `Vec2F(v.getFloat(0), v.getFloat(1))` (`core/StarJsonExtra.cpp:30-35`). Indexed `getFloat` calls `get(index).toFloat()` (`core/StarJson.cpp:334-346`), so a non-numeric element produces `Improper conversion to double from <type>`.
- Perlin type lookup uses `EnumMap` with a case-insensitive right map (`core/StarBiMap.hpp:120-125`); a miss in `m_rightMap.get` throws via `Map::get` with `Key '<key>' not found in Map::get()` (`core/StarBiMap.hpp:219-221`; `core/StarMap.hpp:188-193`). Thus `"PERLIN"` resolves to `Perlin`, while `"foo"` throws `Key 'foo' not found in Map::get()`.
- Unknown factory selector type throws `Unknown terrain selector type '<type>'` (`game/StarTerrainDatabase.cpp:151-152`). Factory dispatch compares exact strings with `==` (`game/StarTerrainDatabase.cpp:124-152`), so `"displacement"` is accepted by the factory and `"Displacement"` is not.

### Field-by-field contract

| Field | Accessor and timing | Missing / null | Present wrong type / other errors |
| --- | --- | --- | --- |
| whole `config` | First access is `getString("xType")` at `.cpp:14` | n/a if non-object | Non-object root: `Cannot call get with key on Json type <type>, must be Object type` (`core/StarJson.cpp:1026-1028`). |
| `xType`, `yType` | `getString` then `PerlinTypeNames.getLeft` (`.cpp:14,24`) | Missing: `No such key in Json::get("xType")` or `No such key in Json::get("yType")` | Non-string/null: `Cannot convert from <type> to string` (`core/StarJson.cpp:220-224`). Unknown string: `Key '<value>' not found in Map::get()` (`core/StarBiMap.hpp:219-221`; `core/StarMap.hpp:188-193`). Names are case-insensitive (`core/StarBiMap.hpp:120-125`). |
| `xOctaves`, `xFreq`, `xAmp`, `yOctaves`, `yFreq`, `yAmp` | Required `getFloat` (`.cpp:15-17,25-27`) | Missing: `No such key in Json::get("<field>")`; null is present, so it reaches `toDouble()` and throws `Improper conversion to double from null` | String/bool/array/object: `Improper conversion to double from <type>` (`core/StarJson.cpp:181-188,436-438`). Int/float accepted. `xOctaves`/`yOctaves` are floats converted to `unsigned` at `PerlinF` construction (`.cpp:22,32`; `core/StarPerlin.hpp:165`). |
| `xBias`, `xAlpha`, `xBeta`, `yBias`, `yAlpha`, `yBeta` | Defaulted `getFloat` (`.cpp:18-20,28-30`) | Missing or `null`: default (`0.0f`, `2.0f`, `2.0f`) (`core/StarJson.cpp:477-482,850-856`) | Present non-null wrong type: `Improper conversion to double from <type>`. Read at the listed positions, so x optionals are checked before yType. |
| `xXInfluence`, `xYInfluence`, `yXInfluence`, `yYInfluence` | Defaulted `getFloat(..., 1.0f)` (`.cpp:34-37`) | Missing or `null`: `1.0f` | Present non-null wrong type: `Improper conversion to double from <type>`. |
| `yClamp` | `contains("yClamp")` (`.cpp:39`) | Missing: `yClamp = false`; range/smoothing untouched | Present value is **not** inspected as bool. `null`, `false`, `0`, string, object, etc. all set `yClamp = true`, then `jsonToVec2F` runs and typically throws `Json not an array of size 2 in jsonToVec2F` (`core/StarJsonExtra.cpp:30-35`). |
| `yClamp` range value | `config.get("yClamp")` + `jsonToVec2F` (`.cpp:41`) | Key exists by step 7 | Not array or size != 2: `Json not an array of size 2 in jsonToVec2F`. Size-2 array with non-numeric element 0 or 1: `Improper conversion to double from <type>` (`core/StarJsonExtra.cpp:30-35`; `core/StarJson.cpp:181-192,334-346`). Numeric arrays of any ordering are accepted, including inverted ranges. |
| `yClampSmoothing` | `getFloat("yClampSmoothing", 0)` only inside `if (yClamp)` (`.cpp:39-43`) | If `yClamp` absent: never read, any value ignored. If `yClamp` present and key missing/`null`: default `0.0f` | If `yClamp` present and value is non-null wrong type: `Improper conversion to double from <type>` (`core/StarJson.cpp:477-482`). |
| `source` | `config.get("source")` then `sourceConfig.getString("type")` (`.cpp:45-47`) | Missing `source`: `No such key in Json::get("source")`. Present `source` non-object (including `null`): `Cannot call get with key on Json type <type>, must be Object type`. Object missing `type`: `No such key in Json::get("type")`. | `type` non-string: `Cannot convert from <type> to string`. Unknown selector type or nested constructor error propagates; unknown factory type is `Unknown terrain selector type '<type>'` (`game/StarTerrainDatabase.cpp:151-152`). |

Extra top-level keys are ignored because the constructor reads only the keys listed above (`game/terrain/StarDisplacementSelector.cpp:12-47`). Error precedence follows source order: e.g. missing `xType` wins over missing `xOctaves`; wrong-typed `xBias` wins over missing `xAlpha`; malformed `yClamp` wins over missing `source`; any x-field error wins over any y-field error.

### Concrete exact-error examples

All examples assume earlier constructor reads succeed where applicable:

- Root is `[]` or `null`: `Cannot call get with key on Json type array, must be Object type` / `Cannot call get with key on Json type null, must be Object type` (`core/StarJson.cpp:1026-1028`).
- `xType` missing: `No such key in Json::get("xType")` (`core/StarJson.cpp:426-430`).
- `xType: "foo"`: `Key 'foo' not found in Map::get()` (`core/StarBiMap.hpp:219-221`; `core/StarMap.hpp:188-193`).
- `xType: null`: `Cannot convert from null to string` (`core/StarJson.cpp:220-224`).
- `xOctaves` missing: `No such key in Json::get("xOctaves")`; `xFreq: "1"` or `xAmp: null`: `Improper conversion to double from string` / `Improper conversion to double from null` (`core/StarJson.cpp:181-188,426-438`).
- `xBias: "0"` (non-null wrong type): `Improper conversion to double from string`; `xBias: null` is accepted as `0.0f` (`core/StarJson.cpp:477-482,850-856`).
- `yClamp: null`, `yClamp: false`, `yClamp: true`, `yClamp: 0`, `yClamp: "x"`, `yClamp: {}`, `yClamp: [1]`, `yClamp: [1,2,3]`: `Json not an array of size 2 in jsonToVec2F` (`game/terrain/StarDisplacementSelector.cpp:39-41`; `core/StarJsonExtra.cpp:30-35`).
- `yClamp: ["1", 2]`: `Improper conversion to double from string`; `yClamp: [1, null]`: `Improper conversion to double from null` (`core/StarJsonExtra.cpp:34`; `core/StarJson.cpp:181-192,334-346`).
- `yClamp` absent and `yClampSmoothing: "bad"`: no error from smoothing because it is never read (`game/terrain/StarDisplacementSelector.cpp:39-43`). With `yClamp: [0,1]` and `yClampSmoothing: "bad"`: `Improper conversion to double from string` (`game/terrain/StarDisplacementSelector.cpp:42`; `core/StarJson.cpp:477-482`).
- `source` missing: `No such key in Json::get("source")`; `source: null`: `Cannot call get with key on Json type null, must be Object type`; `source: {}`: `No such key in Json::get("type")`; `source: {"type": 1}`: `Cannot convert from int to string`; `source: {"type": "nope"}`: `Unknown terrain selector type 'nope'` (`game/terrain/StarDisplacementSelector.cpp:45-47`; `core/StarJson.cpp:220-224,426-430,1026-1028`; `game/StarTerrainDatabase.cpp:151-152`).
- `xType: "uninitialized"` constructs without error, then the first `get` throws `::get called on uninitialized Perlin` (`game/terrain/StarDisplacementSelector.cpp:22,51`; `core/StarPerlin.hpp:286-296`). If only y is `"uninitialized"`, x is sampled first and then line 52 throws the same message.

## 5. DataStream and toJson / persistence

`DisplacementSelector` declares and defines no `toJson`, `store`, `load`, or DataStream serialization; the full header and implementation contain only the constructor, `get`, and `clampY` (`game/terrain/StarDisplacementSelector.hpp:9-32`; `game/terrain/StarDisplacementSelector.cpp:7-69`). Persistence is through the factory and base fields:

- `TerrainDatabase::storeSelector` returns null for a null selector, otherwise an object with keys `"type"`, `"config"`, `"parameters"` taken from `selector->type`, `selector->config`, and `selector->parameters.toJson()` (`game/StarTerrainDatabase.cpp:106-115`).
- `TerrainDatabase::loadSelector` returns null for JSON null, otherwise calls `createSelectorType(store.getString("type"), store.get("config"), TerrainSelectorParameters(store.get("parameters")))` (`game/StarTerrainDatabase.cpp:117-122`).
- `parameters.toJson()` emits `worldWidth`, `baseHeight`, `seed`, `commonality` in that order (`game/StarTerrainDatabase.cpp:28-38`). `selector->type` is the base `type` assigned from `Name`, i.e. always `"displacement"` regardless of any top-level `"type"` inside `config` (`game/terrain/StarDisplacementSelector.cpp:7,11`; `game/StarTerrainDatabase.cpp:52-53,110-114`). The base stores the original `config` unchanged (`game/StarTerrainDatabase.cpp:52-53`).
- The random Perlin seeds drawn at `StarDisplacementSelector.cpp:22,32` are **not** written into `config`. Reload determinism comes from persisting `parameters.seed`: `loadSelector` reconstructs the selector with the same parameters, and the constructor creates `RandomSource(parameters.seed)` and re-draws the first two `randu64()` values in the same order (`game/StarTerrainDatabase.cpp:117-122`; `game/terrain/StarDisplacementSelector.cpp:12,22,32`).
- Default-constructed `TerrainSelectorParameters` leaves `baseHeight` uninitialized (`game/StarTerrainDatabase.cpp:22-26`); storing/loading such a selector without initializing `baseHeight` can serialize an indeterminate value.
- Generic `Json` DataStream serialization exists in `core/StarJson.cpp:888-953`: it writes a type byte `(uint8_t)v.type() + 1`, then a `double` for Float, `bool` for Bool, VLQ int for Int, String for String, or VLQ count followed by elements/string-key pairs for Array/Object. There is no selector-specific DataStream envelope; selector persistence is the Json store/load shape above.

## 6. Deferred dependencies and Blood injection points

### Original dependencies to preserve or defer

- `TerrainSelector`, `TerrainSelectorParameters`, and the selector factory seam (`game/StarTerrainDatabase.hpp:13-39`; `game/StarTerrainDatabase.cpp:22-55,124-153`). E207 records that BloodBound has no terrain selector implementation or terrain factory yet and recommends using seams for nested selector construction and parameters (`BloodBound/coord/reports/E207-T1--codex-rcn-03--r1.md:44-48`). A Blood port should accept an injectable child factory/callback equivalent to `database->createSelectorType(sourceType, sourceConfig, parameters)` (`game/terrain/StarDisplacementSelector.cpp:47`) rather than depending on a full database implementation.
- Required RNG and Perlin helpers already exist in BloodBound: `RandSrc`/`rs_new`/`rs_randu64`/`rs_randuint`/`rs_randint_range` at `BloodBound/main.blood:2194-2231`; f32 `PerlinF` and its constructors/getters at `BloodBound/main.blood:5982-6158`; full constructor helpers at `BloodBound/main.blood:52955-53009`; error-returning f32 getter `perlinf_get2_err` at `BloodBound/main.blood:53127-53130`.
- Use the direct positional f32 constructor helper (`perlin_new_f32` at `BloodBound/main.blood:5993-6033`, or `perlin_new_full_f32` at `BloodBound/main.blood:52955-52994` with explicit offset 1.0f/gain 2.0f) with the first/second `rs_randu64` draws from `rs_new(parameters.seed)` (`BloodBound/main.blood:2204-2222`). Do not route through the JSON Perlin constructors (`perlin_from_json_full`/`perlinf_from_json_full`, `BloodBound/main.blood:53036-53062`): DisplacementSelector reads its own flat `x*`/`y*` keys and constructs `PerlinF` directly (`game/terrain/StarDisplacementSelector.cpp:14-32`).
- Internal Perlin type codes in Blood are not the upstream enum numeric order: Blood code `2` is `RidgedMulti` and `3` is `Billow` (`BloodBound/main.blood:52886-52904,5982-5984`), while upstream enum order is `Uninitialized`, `Perlin`, `Billow`, `RidgedMulti` (`core/StarPerlin.hpp:12-17`). Reuse the name-to-code mapping helper (`perlin_type_from_name_lower`, `BloodBound/main.blood:52890-52897`) rather than casting enum ordinals; its miss string matches the upstream `Key '<name>' not found in Map::get()` contract (`core/StarBiMap.hpp:219-221`; `core/StarMap.hpp:188-193`).
- Use `perlinf_get2_err` (`BloodBound/main.blood:53127-53130`), not plain `perlinf_get2` (`BloodBound/main.blood:6140-6143`), for this selector: plain `perlinf_get2` returns `pl.bias` for `typ == 0` (documented Blood divergence at `BloodBound/main.blood:2191-2193`), whereas the original `Perlin::get` throws `PerlinException("::get called on uninitialized Perlin")` (`core/StarPerlin.hpp:286-296`).
- Strict JSON helpers already exist in `BloodBound/main.blood:54382-54505`: `spt_key_get` (`54389-54404`), `spt_key_get_or` (`54406-54416`), `spt_to_double` (`54417-54425`), `spt_to_string` (`54442-54451`), `spt_vec2f` (`54493-54505`) produce the exact upstream key/type/vec2 messages. `perlin_json_req` (`BloodBound/main.blood:52998-53009`) is another exact non-object/missing-key helper. Be careful with the older lenient `star_json_opt_key_double` (`BloodBound/main.blood:7851-7863`): it returns `.None` for missing, null, **and** wrong type, so using `?? default` directly would silently default where original defaulted `getFloat` only defaults on missing/null and throws for present non-null wrong types (`core/StarJson.cpp:477-482,850-856`). Build strict wrappers around `spt_key_get` or check presence/null explicitly.
- Existing `clamp_f32` at `BloodBound/main.blood:113-115` is `fmin32(fmax32(val, lo), hi)` with the same argument order as `std::min(std::max(val, min), max)` (`core/StarMathCommon.hpp:149-152`), suitable for `clampY`.
- `spt_vec2f` returns `((f32, f32), str)` (`BloodBound/main.blood:54492-54505`), matching `Vec2F`’s float elements used by `clampY` (`game/terrain/StarDisplacementSelector.hpp:26`; `game/terrain/StarDisplacementSelector.cpp:60-66`; `core/StarJsonExtra.cpp:30-35`).
- Blood already documents a small f32 Perlin divergence from original double-literal arithmetic (pure f32 vs upstream `3.0`/`2.0` usual arithmetic conversions; `BloodBound/main.blood:5982-5983`). Any strict bit-for-bit Perlin comparison against original C++ should treat raw noise values as a separate parity decision, not something DisplacementSelector can fix.

## 7. Test vectors and edges

Vectors below are derived from the cited source. Some arithmetic values (specifically the seed-42 Perlin fixture and selected `clampY` values) were cross-checked in a temporary Blood VM probe using existing Blood helpers; they were not run against compiled OpenStarbound C++, and raw noise values can differ by the documented 1–2 ULP f32/double-literal divergence (`BloodBound/main.blood:5982-5983`). Prefer `amp = 0` vectors for exact selector-mapping assertions and tolerance/relative checks for raw Perlin values.

### A. Deterministic mapping with `amp = 0` (no noise dependence)

Config: `xType: "perlin"`, `xOctaves: 1`, `xFreq: 1`, `xAmp: 0`, `xBias: 1.9`; `yType: "billow"`, `yOctaves: 1`, `yFreq: 1`, `yAmp: 0`, `yBias: -0.9`; all influences default to `1.0f`; no `yClamp`; inject a spy child. Because `amp = 0`, both Perlin and Billow return `bias` (`core/StarPerlin.hpp:541-556,675-691`).

- `get(-10, -2)` computes `x_ = -10 + 1.9 = -8.1` and `y_ = -2 + (-0.9) = -2.9`; child receives `(-8, -2)` by truncation toward zero, not floor `(-9, -3)` (`game/terrain/StarDisplacementSelector.cpp:50-54`; `game/StarTerrainDatabase.hpp:34`).
- `get(10, 20)` delegates `(11, 19)` after truncating `11.9` and `19.1` (same source lines).
- Add `yClamp: [-1, 1]`, `yClampSmoothing: 0`: y displacement is clamped from `-0.9` to `-0.9` (inside range), while x is still `+1.9`; add `xBias: 5` separately to verify x displacement is never clamped by `yClamp` (`game/terrain/StarDisplacementSelector.cpp:39-43,51-52,56-67`).

### B. Perlin draw order and influence mapping

Parameters `seed = 42`; the first two `RandomSource(42).randu64()` values derived from the MWC formulas are:

- x seed: `16745781535191484885` (`0xe864f795536249d5`)
- y seed: `12090255336774328538` (`0xa7c9372c003460da`)

These come from `RandomSource` init/skip and `randu64` (`core/StarRandom.cpp:20-38,63-68,181-189`), and match the first and second draws used at `game/terrain/StarDisplacementSelector.cpp:22,32`.

Fixture: `xType: "perlin"`, `xOctaves: 2`, `xFreq: 0.5`, `xAmp: 2`, `xBias: 0.1`, `xAlpha: 2`, `xBeta: 2`; `yType: "billow"`, `yOctaves: 1`, `yFreq: 0.5`, `yAmp: 2`, `yBias: 2`, `yAlpha: 2`, `yBeta: 2`; influences `xXInfluence: 0.5`, `xYInfluence: 2`, `yXInfluence: -1`, `yYInfluence: 0.5`; `yClamp: [-1, 1]`, `yClampSmoothing: 0`; spy source. At `get(4, 5)`:

- x noise arguments are `(4 * 0.5, 5 * 2) = (2, 10)`; both are integer grid points, and the sampled x displacement is expected `0.10000000149011612f32` (`0x3dcccccd`, i.e. bias `0.1f` after two zero-valued octave terms; `core/StarPerlin.hpp:541-556`).
- y noise arguments are `(4 * -1, 5 * 0.5) = (-4, 2.5)`; in the Blood f32 helper the raw billow result is `1.7689781188964844f32` (`0x3fe26de0`) (`core/StarPerlin.hpp:675-691`). Treat this raw value as a near-equality reference; the clamped child mapping below is robust to 1–2 ULP raw noise differences.
- `yClampSmoothing: 0` clamps y displacement `1.768978...` to `1.0f`; `x_ = 4.099999904632568f32` and `y_ = 6.0f`, so the spy receives `(4, 6)` (`game/terrain/StarDisplacementSelector.cpp:50-54,59-60`).
- With `yClampSmoothing: 1`, the five-tap average in the Blood f32 calculation is `0.9537956118583679f32`; `y_ = 5.953795433044434f32` truncates to `5`, so the spy receives `(4, 5)` (`game/terrain/StarDisplacementSelector.cpp:62-66`). The change from `(4,6)` to `(4,5)` exercises the smoothing branch and truncation together.
- A direct check of the x/y draw assignment is: constructing with the same config but swapping `xType`/`yType` or using `amp=0` on one axis should change which Perlin consumes the first draw only according to constructor order; the x seed is always the first draw and the y seed the second (`game/terrain/StarDisplacementSelector.cpp:22,32`). The Perlin tables themselves are initialized from that seed’s own `RandomSource` (`core/StarPerlin.hpp:484-522`), not from further draws of the selector’s `random`.

### C. Optional defaults and fractional octaves

- Minimal valid config with only required `xType`, `xOctaves`, `xFreq`, `xAmp`, `yType`, `yOctaves`, `yFreq`, `yAmp`, and a valid `source`: omitted biases are `0.0f`, omitted alphas/betas are `2.0f`, omitted influences are `1.0f`, and `yClamp` is false (`game/terrain/StarDisplacementSelector.cpp:15-20,25-30,34-39`).
- `yClamp` absent plus `yClampSmoothing: "bad"`/object/array succeeds and ignores smoothing; with `yClamp` present and smoothing omitted or `null`, smoothing is `0.0f`; with `yClamp` present and smoothing `"bad"`, construction fails with `Improper conversion to double from string` (`game/terrain/StarDisplacementSelector.cpp:39-43`; `core/StarJson.cpp:477-482,850-856`).
- `xOctaves: 2.9` is a float truncated to unsigned `2` at the `PerlinF` constructor boundary; compare against `xOctaves: 2` (`game/terrain/StarDisplacementSelector.cpp:15,22`; `core/StarPerlin.hpp:28-29,165`). `0.9` becomes `0`, which skips the noise loop (`core/StarPerlin.hpp:548-555`). Negative/out-of-range values are undefined conversion behavior in C++ and are not valid parity vectors.
- Optional wrong-typed non-null values such as `xBias: "0"` throw `Improper conversion to double from string`; `xBias: null` is accepted as `0.0f` (`game/terrain/StarDisplacementSelector.cpp:18`; `core/StarJson.cpp:477-482,850-856`).

### D. `yClamp` / `clampY` vectors

Using range `[-1, 1]`:

| `v` | `smoothing = 0` | `smoothing = 1` |
| --- | --- | --- |
| `-3.0f` | `-1.0f` | `-1.0f` |
| `-1.5f` | `-1.0f` | `-0.9000000357627869f32` |
| `-0.8f` | `-0.8f` (`-0.800000011920929f32`) | `-0.5799999833106995f32` |
| `0.0f` | `0.0f` | `0.0f` |
| `0.8f` | `0.8f` (`0.800000011920929f32`) | `0.5800000429153442f32` |
| `1.2f` | `1.0f` | `0.7800000309944153f32` |
| `1.5f` | `1.0f` | `0.9000000357627869f32` |
| `3.0f` | `1.0f` | `1.0f` |

Additional vectors:

- Range `[0, 1]`, `v = 0.75f`, `smoothing = 0.5f`: taps `0.25, 0.5, 0.75, 1.0, 1.0`; expected `0.699999988079071f32` (Blood f32 calculation; `game/terrain/StarDisplacementSelector.cpp:62-66`).
- Range `[-1, 1]`, `v = 1.2f`, `smoothing = -1.0f`: expected `0.7800000309944153f32`, same as smoothing `+1.0f`, because the five taps are symmetric (`game/terrain/StarDisplacementSelector.cpp:62-66`). `smoothing = -0.0f` enters the `== 0` exact clamp branch (`game/terrain/StarDisplacementSelector.cpp:59-60`).
- Range `[-1, 1]`, `v = 1.0f`, `smoothing = 1.0f`: taps `0.0, 0.5, 1.0, 1.0, 1.0`; average is `0.7f` (`0.699999988079071f32`), showing smoothing moves boundary values inward (`game/terrain/StarDisplacementSelector.cpp:62-66`).
- Inverted range `[1, -1]`, `smoothing = 0`: `clampY(0.0f) == -1.0f` and `clampY(5.0f) == -1.0f`, because `std::min(std::max(val, 1), -1)` selects the second argument (`core/StarMathCommon.hpp:149-152`; `game/terrain/StarDisplacementSelector.cpp:59-60`).
- `yClamp` applies only to displacement, not final y: with `y = 5`, `yClamp: [-1, 1]`, smoothing 0 and raw y displacement `>= 1`, the child receives `y_ = 5 + 1 = 6`, outside the clamp range (`game/terrain/StarDisplacementSelector.cpp:52,59-60`). With `yClamp` absent and raw displacement `2.0f`, the child receives `y + 2` unchanged (`.cpp:57-58`).

### E. JSON error vectors and edge acceptance

| Input mutation (earlier required reads valid) | Expected result / exact message |
| --- | --- |
| Root `[]` or `null` | `Cannot call get with key on Json type array, must be Object type` / `... null ...` (`core/StarJson.cpp:1026-1028`) |
| Missing `xType` | `No such key in Json::get("xType")` (`core/StarJson.cpp:426-430`) |
| `xType: "foo"` | `Key 'foo' not found in Map::get()` (`core/StarBiMap.hpp:219-221`; `core/StarMap.hpp:188-193`) |
| `xType: null` or `xType: 1` | `Cannot convert from null to string` / `Cannot convert from int to string` (`core/StarJson.cpp:220-224`) |
| `xType: "PERLIN"` | Accepted as `Perlin` (case-insensitive map; `core/StarBiMap.hpp:120-125`; `core/StarPerlin.cpp:5-10`) |
| Missing `xOctaves` / missing `yAmp` | `No such key in Json::get("xOctaves")` / `No such key in Json::get("yAmp")` (`core/StarJson.cpp:426-430`) |
| `xFreq: "1"` / `xAmp: null` | `Improper conversion to double from string` / `Improper conversion to double from null` (`core/StarJson.cpp:181-188,436-438`) |
| `xBias: "0"` | `Improper conversion to double from string` (`core/StarJson.cpp:477-482`) |
| `yClamp: null` / `false` / `true` / `0` / `{}` / `[1]` / `[1,2,3]` | `Json not an array of size 2 in jsonToVec2F` (`game/terrain/StarDisplacementSelector.cpp:39-41`; `core/StarJsonExtra.cpp:30-35`) |
| `yClamp: ["1", 2]` / `[1, null]` | `Improper conversion to double from string` / `Improper conversion to double from null` (`core/StarJsonExtra.cpp:34`; `core/StarJson.cpp:181-192,334-346`) |
| `yClamp` absent + bad `yClampSmoothing` | Accepted; smoothing never read (`game/terrain/StarDisplacementSelector.cpp:39-43`) |
| `yClamp: [0,1]`, `yClampSmoothing: "bad"` | `Improper conversion to double from string` (`game/terrain/StarDisplacementSelector.cpp:42`; `core/StarJson.cpp:477-482`) |
| Missing `source` | `No such key in Json::get("source")` (`game/terrain/StarDisplacementSelector.cpp:45`; `core/StarJson.cpp:426-430`) |
| `source: null` / `source: []` | `Cannot call get with key on Json type null, must be Object type` / `... array ...` (`game/terrain/StarDisplacementSelector.cpp:46`; `core/StarJson.cpp:1026-1028`) |
| `source: {}` | `No such key in Json::get("type")` (`game/terrain/StarDisplacementSelector.cpp:46`; `core/StarJson.cpp:426-430`) |
| `source: {"type": 1}` | `Cannot convert from int to string` (`core/StarJson.cpp:220-224`) |
| `source: {"type": "nope"}` | `Unknown terrain selector type 'nope'` (`game/StarTerrainDatabase.cpp:151-152`) |
| `source: {"type": "Displacement"}` | Unknown selector error, because factory dispatch uses exact string `==` (`game/StarTerrainDatabase.cpp:124-152`) |
| `xType: "uninitialized"` with all reads valid | Construction succeeds; first `get` throws `::get called on uninitialized Perlin` (`game/terrain/StarDisplacementSelector.cpp:22,51`; `core/StarPerlin.hpp:286-296`) |

### F. Nesting and recursion

- A child configured as another `"displacement"` selector is allowed because `m_source` is assigned by the same factory call with the same `parameters` (`game/terrain/StarDisplacementSelector.cpp:45-47`); no depth limit or cycle check exists in this selector.
- Because each `DisplacementSelector` constructor creates a new `RandomSource(parameters.seed)` (`game/terrain/StarDisplacementSelector.cpp:12`), a nested displacement selector restarts the RNG from the same seed and its x Perlin consumes the same first draw as the outer selector’s x Perlin. This is observable if both selectors have random Perlin fields; it is not a shared RNG stream. A test can nest an identical displacement config and assert the outer and inner first draws match (with a spy terminal source).

## 8. Quirks and divergences

- `yClamp` is presence-only: `"yClamp": false`, `0`, or `null` still enables clamping and usually fails in `jsonToVec2F` with `Json not an array of size 2 in jsonToVec2F` (`game/terrain/StarDisplacementSelector.cpp:39-43`; `core/StarJsonExtra.cpp:30-35`).
- `yClampRange` and `yClampSmoothing` are left unassigned when `yClamp` is false; this is observationally safe only because `clampY` returns before reading them (`game/terrain/StarDisplacementSelector.hpp:25-27`; `game/terrain/StarDisplacementSelector.cpp:39-43,57-58`). Do not serialize or assert those members when clamp is disabled.
- Only y displacement is clamped. x displacement is never clamped, and the final y coordinate can exceed `yClampRange` (`game/terrain/StarDisplacementSelector.cpp:51-54`).
- `x_` and `y_` are `float` and converted to `int` at the child call: truncation toward zero, not floor/round (`game/terrain/StarDisplacementSelector.cpp:50-54`; `game/StarTerrainDatabase.hpp:34`). Negative fractional coordinates are therefore a compatibility edge.
- Influence cross-wiring is deliberate in the formulas: x Perlin receives `(x*xXInfluence, y*xYInfluence)` and y Perlin receives `(x*yXInfluence, y*yYInfluence)` (`game/terrain/StarDisplacementSelector.cpp:51-52`). Do not swap x/y influence names when porting.
- RNG draw order is x then y from a constructor-local `RandomSource(parameters.seed)`; each `PerlinF` init consumes its own seeded RNG, not the selector RNG (`game/terrain/StarDisplacementSelector.cpp:12,22,32`; `core/StarPerlin.hpp:484-522`). Nested source construction reuses `parameters.seed` and restarts the stream (`game/terrain/StarDisplacementSelector.cpp:45-47`).
- `xOctaves`/`yOctaves` are read as floats and implicitly converted to `unsigned` (`game/terrain/StarDisplacementSelector.cpp:15,22,25,32`; `core/StarPerlin.hpp:28-29,165`). Fractional positive values truncate; negative/out-of-range conversions are C++ undefined behavior. There is no minimum/range validation.
- `PerlinTypeNames` lookup is case-insensitive and includes `"uninitialized"` (`core/StarBiMap.hpp:120-125`; `core/StarPerlin.cpp:5-10`); `"uninitialized"` is accepted by the constructor and even runs `Perlin::init(seed)` before failing at `get` (`core/StarPerlin.hpp:165-181,286-296`). By contrast, the terrain factory’s selector-type match is exact string equality and case-sensitive (`game/StarTerrainDatabase.cpp:124-152`).
- `xType`/`yType` enumeration errors use the map miss text (`Key '<value>' not found in Map::get()`), while a non-string value fails earlier in `toString` with `Cannot convert from <type> to string` (`core/StarBiMap.hpp:219-221`; `core/StarMap.hpp:188-193`; `core/StarJson.cpp:220-224`).
- Defaulted `getFloat` defaults only for missing or JSON `null`; present wrong-typed non-null values still throw `Improper conversion to double from <type>` (`core/StarJson.cpp:477-482,850-856`). For `yClampSmoothing` this strictness applies only when `yClamp` exists because the read is inside the `if` (`game/terrain/StarDisplacementSelector.cpp:39-43`).
- `clampY` smoothing with `s != 0` is not a clamp of the final averaged value: it clamps five individual taps and averages them. Boundary values can move inward, negative `s` is symmetric, `-0.0f == 0` uses exact clamping, and an inverted range collapses to the second element under `std::min(std::max(...))` (`game/terrain/StarDisplacementSelector.cpp:59-66`; `core/StarMathCommon.hpp:149-152`).
- There is no selector-specific serialization of `yClamp`, influences, or Perlin sample state; only the original config and parameters are stored (`game/StarTerrainDatabase.cpp:106-122`). Perlin RNG seeds are regenerated from `parameters.seed`, and nested/recursive selectors reuse that seed (`game/terrain/StarDisplacementSelector.cpp:12,22,32,47`).
- Blood-specific parity risks: upstream enum ordinals (`Billow=2`, `RidgedMulti=3` at `core/StarPerlin.hpp:12-17`) are reversed versus Blood internal codes (`BloodBound/main.blood:52886-52904,5982-5984`); plain `perlinf_get2` returns bias on uninitialized instead of throwing (`BloodBound/main.blood:6140-6143` vs `core/StarPerlin.hpp:294-295`); older Blood option getters collapse missing/null/wrong-type to `None` (`BloodBound/main.blood:7851-7863`), unlike strict defaulted getter semantics (`core/StarJson.cpp:477-482`); and existing Blood f32 Perlin uses pure f32 where original uses double literals (`BloodBound/main.blood:5982-5983`).

## 9. Unverified items

- No compiled OpenStarbound binary or C++ harness was executed. All original behavior statements are from static source reading; vectors are source-derived and only selected arithmetic was cross-checked in Python/Blood VM outside the workspace. Raw Perlin fixture values and last-ULP float results were not compared against compiled original C++.
- C++ behavior for negative or oversized `xOctaves`/`yOctaves` float-to-unsigned conversion, and for `x_`/`y_` float-to-int conversion outside `int` range, is undefined; no parity vectors are defined for those inputs. NaN/Inf inputs, NaN smoothing, and exact `std::min/std::max` NaN behavior were not exhaustively tested.
- Passing a null `database` pointer is not checked by `DisplacementSelector` before `database->createSelectorType` (`game/terrain/StarDisplacementSelector.cpp:47`); caller-side null behavior was not tested. The normal factory passes `this` (`game/StarTerrainDatabase.cpp:139-140`).
- `core/StarJson.cpp:591-739` (query/path helpers) was not read; it is not called directly by `DisplacementSelector` beyond generic Json storage. `core/StarVector.hpp` was not reopened; `Vec2F` details beyond its use as float-indexed clamp bounds and `jsonToVec2F` construction are not documented here.
- No real in-repo `.terrain` asset using `"displacement"` was found/verified as a fixture, so all test configs are synthetic. Caller-supplied `parameters` (including how `seed`, `baseHeight`, and commonality are populated before selector creation) were not traced beyond the `TerrainSelectorParameters` contract (`game/StarTerrainDatabase.hpp:13-26`; `game/StarTerrainDatabase.cpp:22-38`).
- Generic `Json` DataStream compatibility details (`core/StarJson.cpp:888-953`) were read but not round-trip tested; no selector-specific DataStream exists to test.
