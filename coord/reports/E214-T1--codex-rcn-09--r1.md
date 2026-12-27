# E214-T1: KarstCaveSelector recon

Upstream citations are relative to `OpenStarbound/source/`. Blood line numbers refer to `BloodBound/main.blood`. The vectors are source-derived, not results from a native OpenStarbound run.

## 1. Contract

### Base and factory

- `TerrainSelectorParameters` has public `unsigned worldWidth`, `float baseHeight`, `uint64_t seed`, `float commonality`. Default construction draws one global `Random::randu64()` (two 32-bit draws, high word first, after initialization if needed), sets width `0` and commonality `1.0f`, and leaves `baseHeight` uninitialized. JSON construction requires `worldWidth` (`getUInt`, narrowed to unsigned), `baseHeight` (`getFloat`), `seed` (`getUInt`), `commonality` (`getFloat`), in that order, with no RNG. `toJson()` emits those four keys. `withSeed` and `withCommonality` copy and replace one field. `game/StarTerrainDatabase.hpp:13-26`, `game/StarTerrainDatabase.cpp:22-50`, `core/StarRandom.cpp:59-67,243-247`.
- `TerrainSelector` stores public `String type`, `Json config`, `TerrainSelectorParameters parameters` by value. It has a virtual destructor and pure virtual `float get(int,int) const`. Neither base nor Karst has a `parameters()` accessor or `boundBox()`. The base comment describes solidness (`>=0` solid); Karst returns positive carve values and the world caller treats positive weighted cave signals as cave. `game/StarTerrainDatabase.hpp:28-39`, `game/StarTerrainDatabase.cpp:52-55`, `game/terrain/StarKarstCave.hpp:10-59`, `game/terrain/StarKarstCave.cpp:64-86`, `game/StarWorldTemplate.cpp:768-792`.
- `TerrainDatabase` holds `StringMap<Config> m_terrainSelectors`; `Config` has `String type` and `Json parameters` (the entire config). The constructor queues and scans `.karstcave`, `.wormcave`, `.ridgeblocks` through `Root` assets (type from extension, required `name`), then `.terrain` (required `name` and `type`). `selectorConfig(name)` returns a copy or throws; `createNamedSelector` forwards to `createSelectorType`, which dispatches exact `karstcave`. `constantSelector(value)` uses a `value` config and default parameters. `storeSelector` emits null for no selector, or `{type,config,parameters}`; `loadSelector` maps null to no selector and otherwise rebuilds via the factory. Caches are not serialized. Do not assume a fixed evaluation order among malformed factory arguments at load. `game/StarTerrainDatabase.hpp:41-61`, `game/StarTerrainDatabase.cpp:57-152`.

### Karst construction

`KarstCaveSelector::Name` is `karstcave`. The constructor passes it and the original config and parameters to the base, then reads in this order (`game/terrain/StarKarstCave.cpp:10-30`, `game/terrain/StarKarstCave.hpp:41-59`):

| Key or input | Getter and default | Member |
|---|---|---|
| `sectorSize` | `getUInt`, 64 | `int m_sectorSize` |
| `layerResolution` | `getInt`, required | `int m_layerResolution` |
| `layerDensity` | `getFloat`, required | `float m_layerDensity` |
| `bufferHeight` | `getInt`, required | `int m_bufferHeight` |
| `caveTaperPoint` | `getFloat`, required | `float m_caveTaperPoint` |
| `caveDecision` | raw `get`, required | `Json m_caveDecisionPerlinConfig` |
| `layerHeightVariation` | raw `get`, required | `Json m_layerHeightVariationPerlinConfig` |
| `caveHeightVariation` | raw `get`, required | `Json m_caveHeightVariationPerlinConfig` |
| `caveFloorVariation` | raw `get`, required | `Json m_caveFloorVariationPerlinConfig` |
| `parameters.worldWidth`, `parameters.seed` | copied | `int m_worldWidth`, `uint64_t m_seed` |
| `layerPerlinsCacheSize` | `getUInt`, 16 | mutable `HashLruCache<int, LayerPerlins> m_layerPerlinsCache` |
| `sectorCacheSize` | `getUInt`, 16 | mutable `HashLruCache<Vec2I, Sector> m_sectorCache` |

Construction draws nothing and builds no Perlin tables, layers, sectors, or grids. `baseHeight` and `commonality` stay in the base and are not used in generation. `name` and `type` are not read from this config by Karst. The four raw configs can be null at construction. `game/terrain/StarKarstCave.cpp:12-48,103-111`, `core/StarLruCache.hpp:61-77`.

### Sectors, layers, and values

1. `get(x,y)` uses absolute tile origin `(x-pmod(x,S), y-pmod(y,S))`, where `S=m_sectorSize`. For positive `S`, negative coordinates round toward negative infinity in sector units. x is not reduced modulo world width in the key. A sector miss runs `Sector(this,key)` before reading the cell. `game/terrain/StarKarstCave.cpp:32-40`, `core/StarMathCommon.hpp:201-205`.
2. `Sector` stores `KarstCaveSelector const* parent`, `Vec2I sector`, `List<float> values`, `float m_maxValue`. It allocates `S*S` zero-initialized floats and sets the maximum to positive zero. `inside` checks both local coordinates against `[0,S)`. `get` and `set` index `(x-sx)+S*(y-sy)` without an explicit bounds check. `set` stores the raw float. `get` returns a strictly positive cell unchanged, otherwise `-m_maxValue`, including negative zero. `game/terrain/StarKarstCave.hpp:26-39`, `game/terrain/StarKarstCave.cpp:39-44,81-101`, `core/StarList.hpp:197-210`, `core/StarMathCommon.hpp:114-117`.
3. Scan ascending `y` in `[sy-bufferHeight,sy+S+bufferHeight)`. Only `y % layerResolution == 0` triggers one `staticRandomFloat(seed,y)` evaluation. Accept if it is `<= float(layerDensity*layerResolution)`, with no clamp, x dependency, or commonality. Sector rebuilds repeat these hashes even when layer entries survive. `game/terrain/StarKarstCave.cpp:39-51`.
4. `layerPerlins(y)` returns a const reference from the cache keyed by absolute signed `y`. The aggregate fields are four `PerlinF`s, built in order: `caveDecision`, `layerHeightVariation`, `caveHeightVariation`, `caveFloorVariation`. Their seeds are `staticRandomU64(y,seed,label)` with exact labels `CaveDecision`, `LayerHeightVariation`, `CaveHeightVariation`, `CaveFloorVariation`. A successful miss hashes four times; a surviving hit hashes zero times. Construction stops at the first exception. All four configs must construct before sampling. `game/terrain/StarKarstCave.hpp:19-24,41,57`, `game/terrain/StarKarstCave.cpp:47-58,103-111`.
5. Each accepted layer scans ascending x in `[sx,sx+S)`. Compute `2*pi*x/worldWidth` in double and narrow to float angle. Take float `cos` and `sin`, multiply each by signed width in float, divide by `2*pi` in double, and narrow to float `noiseX,noiseY`. This is mathematical wrapping, not a promise of bitwise equality at `x+worldWidth`; x is not reduced before the float angle. `game/terrain/StarKarstCave.cpp:50-58`, `core/StarMathCommon.hpp:11-15`.
6. Let `D=caveDecision.get(noiseX,noiseY)`. Only `D>0` samples the other Perlins. Taper is `float(sin(0.5*pi*D/caveTaperPoint))` for `D<caveTaperPoint` (double sine), otherwise `1.0f`. In order compute `baseY=int(y+layerHeightVariation.get(...))`, `ceilingY=int(baseY+caveHeightVariation.get(...)*taper)`, `floorY=int(baseY+caveFloorVariation.get(...)*taper)`. Truncate each whole float sum toward zero, not just the offset. `game/terrain/StarKarstCave.cpp:57-67`.
7. `halfHeight=abs(ceilingY-floorY+1)/2.0f`, `midpointY=(floorY+ceilingY)/2.0f` use integer numerators. Update `m_maxValue` before clipping. For each `pointY` in `[floorY,ceilingY)` inside the sector, store `max(get(x,pointY),halfHeight-abs(midpointY-pointY))`. Overlap keeps the larger profile. Equal bounds contribute `0.5` to the maximum without writes. Reversed bounds are not swapped. Both reversed and wholly clipped spans can affect the fallback. A negative buffer can shrink or empty the scan. `game/terrain/StarKarstCave.cpp:39-47,64-101`.

### Hashes and Perlin precomputation

- The admission hash is XXH32 seeded with `2938728349`, over `LE64(world seed) || LE32(signed y)`, then `float((hash & 0x7fffffff)/2147483648.0)`. Division is double before float rounding, so `1.0f` is possible. Layer seeds use XXH64 seeded with `1997293021376312589`, over `LE32(signed y) || LE64(world seed) || label bytes` with no lengths or NUL. The signed y bytes are two's complement on the target. These are stateless hashes, not global RNG draws. `core/StarStaticRandom.hpp:9-49,73-77`, `core/StarXXHash.hpp:59-98,110-120`, `game/terrain/StarKarstCave.cpp:47,103-111`.
- `PerlinF` is `Perlin<float>`. State: type, seed, octaves, frequency, amplitude, bias, alpha, beta, offset, gain, and `p/g1/g2/g3` tables. Karst calls `PerlinF(config,derivedSeed)`, which uses `config.set(seed,derivedSeed)` on a copy, replacing any seed even if the old one has the wrong type. A nonobject fails at `set`. Delegated read order: `seed` (UInt, required), `octaves` (Int, 1), `frequency` (Double, 1), `amplitude` (Double, 1), `bias` (Double, 0), `alpha` (Double, 2), `beta` (Double, 2), `offset` (Double, 1), `gain` (Double, 2), `type` (String, required). Float fields narrow on assignment. `type` is case insensitive: `uninitialized`, `perlin`, `billow`, `ridgedMulti`. `get(float,float)` dispatches by type and throws on `uninitialized`. `toJson` is not used to store Karst layer state. `core/StarPerlin.hpp:22-52,82-103,183-203,285-297,348-362`, `core/StarPerlin.cpp:5-10`, `core/StarBiMap.hpp:120-125`, `core/StarJson.cpp:232-235,750-754`.
- Every successfully parsed Perlin initializes tables, even with `octaves=0` or `type=uninitialized`. `p,g1,g2,g3` each have 1026 slots of widths 1, 1, 2, 3. Its local `RandomSource(seed)` warms up with 32 `gen32` calls. For `i=0..511`, set `p[i]=i`, draw one `g1`, two `g2` then normalize, three `g3` then normalize. Draw values are `randInt(-512,512)/512` in float. For `i=511..1` swap `p[i]` with `p[randUInt(511)]`, always using the full range. Copy entries `0..513` to `512..1025` sequentially, including the just-copied entries for the final two. Each Perlin consumes 3,072 signed and 511 unsigned range calls, one `randu64` each: 7,166 `gen32` plus 32 warmups = 7,198. One full layer miss consumes 28,792 local `gen32` calls. Sampling consumes none. `core/StarPerlin.hpp:20,188-203,454-522,540-555,604-627,675-691`, `core/StarRandom.cpp:16-38,59-67,86-99,181-189`.

### Shared cache

`HashLruCache` is `LruCacheBase<OrderedHashMap<...>>` with hash/equality and block allocation. `LruCacheBase` exposes `Key`, `Value`, `ProducerFunction`; fields are `m_map` and `size_t m_maxSize`; standalone default is 256. `OrderedHashMap` aliases the `FlatHashMap` form of `OrderedMapWrapper`: `m_map` indexes linked-list iterators and `m_order` is the list. No clock, TTL, or locking is present in these operations. Karst has its own `Sector`, not `WormCaveSector` or `CacheSelector`. Worm shares the origin-key and LRU pattern. `core/StarLruCache.hpp:8-64,71-144`, `core/StarOrderedMap.hpp:15-20,153-165`, `game/terrain/StarKarstCave.hpp:26-39,57-58`, `game/terrain/StarWormCave.cpp:144-155`, `game/terrain/StarCacheSelector.cpp:7-23`.

- `setMaxSize` clamps to at least 1 and removes from the front until size fits. `maxSize`, `currentSize`, `keys`, `values` read state. `ptr` returns null on miss, promotes on hit. `set` appends or replaces and promotes without trimming. `remove` erases by key and returns success; `removeWhere` filters key/value pairs; `clear` empties. Karst only calls `setMaxSize` and `get`. `core/StarLruCache.hpp:66-144`, `game/terrain/StarKarstCave.cpp:28-36,103-111`.
- **Trim before lookup:** `get` removes oldest entries until size `<= maxSize-1`, then looks up the key. A surviving hit moves to the back without calling the producer. A miss calls the producer, then appends the result. A hit on a full cache can evict an unrelated entry and leave the cache one short; asking for the oldest entry in a full cache rebuilds it. Capacity one rebuilds on every `get`. A sector hit does not update layer recency. A failed producer inserts nothing, but earlier evictions and earlier layer-cache effects stay. A completed layer can be cached even when its later sample throws and the sector build fails. `core/StarLruCache.hpp:126-139`, `core/StarOrderedMap.hpp:324-332,546-548,599-602`, `game/terrain/StarKarstCave.cpp:32-48,58-66,103-111`.

## 2. JSON error contract

The table gives exact message payloads. Native `what()` prefixes `(JsonException) ` unless another exception class is named; see `core/StarException.hpp:77-92`, `core/StarException_windows.cpp:170-192`. JSON type names are `float`, `bool`, `int`, `string`, `array`, `object`, `null` (`core/StarJson.cpp:30-46`). Assume other inputs are valid.

| Input | Exact exception text or value | Source |
|---|---|---|
| Karst config `[]` | `Cannot call get with key on Json type array, must be Object type` | `game/terrain/StarKarstCave.cpp:14`; `core/StarJson.cpp:498-503,1026-1034` |
| Karst config `{}` | `No such key in Json::get(layerResolution)` | `game/terrain/StarKarstCave.cpp:14-15`; `core/StarJson.cpp:426-445` |
| Missing any other required Karst key | `No such key in Json::get(KEY)`, substituting the exact key in constructor order above | `game/terrain/StarKarstCave.cpp:15-23`; `core/StarJson.cpp:426-445` |
| `sectorSize`, `layerPerlinsCacheSize`, `sectorCacheSize` missing or null | 64, 16, 16, respectively | `game/terrain/StarKarstCave.cpp:14,28-29`; `core/StarJson.cpp:498-503,854-856` |
| `sectorSize:false` or `sectorCacheSize:false` | `Improper conversion to unsigned int from bool` | `core/StarJson.cpp:210-217,498-503,854-856` |
| `layerResolution:null` or `bufferHeight:null` | `Improper conversion to int from null` | `core/StarJson.cpp:200-207,444-446` |
| `layerDensity:1` or `caveTaperPoint:1` | `Improper conversion to double from string` | `core/StarJson.cpp:181-192,436-438` |
| `sectorSize:4.9`, `layerResolution:4.9`, `bufferHeight:-1.75` | 4, 4, -1, respectively | `game/terrain/StarKarstCave.cpp:14-17`; `core/StarJson.cpp:200-217` |
| Either cache size `0` | Effective capacity 1 | `game/terrain/StarKarstCave.cpp:28-29`; `core/StarLruCache.hpp:71-77` |
| Parameter object `{}`; or `commonality:null` | `No such key in Json::get(worldWidth)`; or `Improper conversion to double from null` | `game/StarTerrainDatabase.cpp:28-33`; `core/StarJson.cpp:181-192,426-449` |
| Parameter `seed:-1` as JSON Int | `18446744073709551615` | `game/StarTerrainDatabase.cpp:31`; `core/StarJson.cpp:210-217` |
| `caveDecision:null` | Karst construction succeeds; first admitted layer miss throws `Improper conversion to JsonObject from null` | `game/terrain/StarKarstCave.cpp:20,47-48,103-111`; `core/StarPerlin.hpp:183-185`; `core/StarJson.cpp:232-235,750-754` |
| `caveDecision:{}`; or `{type:null}` | On admitted miss, `No such key in Json::get(type)`; or `Cannot convert from null to string` | `core/StarPerlin.hpp:183-203`; `core/StarJson.cpp:220-223,426-454` |
| Nested `{type:bad,octaves:false}`; or `{type:bad,frequency:[]}` | On admitted miss, `Improper conversion to int from bool`; or `Improper conversion to double from array`. Both precede `type` lookup. | `core/StarPerlin.hpp:188-202`; `core/StarJson.cpp:181-187,200-207,470-475,491-496` |
| Nested `{type:PERLIN,octaves:null,frequency:null,seed:ignored}` | Perlin, octave 1, frequency 1.0, derived seed; no exception | `core/StarPerlin.hpp:183-203`; `core/StarBiMap.hpp:120-125`; `core/StarJson.cpp:470-475,491-496,750-754,854-856` |
| Nested `{type:bad}` | `MapException`: `Key 'bad' not found in Map::get()` on admitted miss | `core/StarPerlin.hpp:200`; `core/StarBiMap.hpp:120-125,219-221`; `core/StarMap.hpp:104,189-193`; `core/StarString.cpp:986-988` |
| Nested `{type:uninitialized}` | Accepted and initialized; when its 2D sample is reached, `PerlinException`: `::get called on uninitialized Perlin` | `core/StarPerlin.cpp:5-10`; `core/StarPerlin.hpp:188-203,285-297`; `game/terrain/StarKarstCave.cpp:58-66` |
| Duplicate asset name `c` in extension scan; or in `.terrain` scan | `TerrainException`: `Duplicate terrain generator name 'c'`; or `Duplicate composed terrain generator name 'c'` | `game/StarTerrainDatabase.cpp:60-85` |
| Missing selector name `c`; or unknown factory type `KarstCave` | `TerrainException`: `No such terrain selector 'c'`; or `Unknown terrain selector type 'KarstCave'` | `game/StarTerrainDatabase.cpp:89-100,124-152` |
| Null load or null selector store | No selector or JSON null, respectively | `game/StarTerrainDatabase.cpp:106-122` |
