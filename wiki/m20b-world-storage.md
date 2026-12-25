# M20b: WorldStorage sector loading core

## Sources read (original)
- `OpenStarbound/source/game/StarWorldStorage.hpp` (305 lines) and `.cpp` (927 lines) — fully read.
- `StarTileSectorArray.hpp` geometry (sectorFor 174-175, validSectorsFor 184-196, sectorRegion 198-208).
- `StarSectorArray2D.hpp` (sectorFor/sectorRange/sectorCorner).
- `StarGameTypes.hpp:118` — `WorldSectorSize = 32`.
- `StarDataStream.hpp` (BE default 11-19, cwrite/cread 236-246, vuwrite/vuread 249-269, containers 328-389).
- `StarVersioningDatabase.cpp` (VersionedJson binary 103-125, subversioning 43-65).
- `extern/xxhash.h` XXH32 (primes 2261-2264, round 2285-2290, finalize 2369-2378, avalanche 2339-2347, digest rotl 1/7/12/18 at 2477-2478).

## Ported
- Sector geometry: `ws_sector_for` (x pmod-wraps by world width, y plain /32),
  `ws_sector_region` (clamped to remaining world size), `ws_sectors_for_region`
  (yClampRect + x wrap-split, column-major), `ws_adjacent_sectors` (padded region,
  includes the sector itself), corner/valid helpers.
- xxHash32 (seed 0) matching `extern/xxhash.h`; known vectors:
  `""` -> 46947589, `"a"` -> 1426945110, `"abc"` -> 852579327.
- Chunk key codecs: metadata key (StoreType byte), tile/entity/sector-unique keys
  (u8 type + u16be sector coords), unique-index key (u8(3) + u32be xxh32(uid)).
- Chunk codecs: entity sector (VLQ count + uid/pos/keep/persist + VersionedJson
  payload, zlib-compressed), tile chunk (VLQ len + opaque payload), unique index
  (uid + u16be sector + Vec2F), sector uniques (uid list), world metadata
  (w/h + VersionedJson + subversioning) — over the existing DataStream helpers.
- Storage model `WsStorage` (pure value): chunk DB as `Vec<(Vec<u8>,Vec<u8>)>`,
  per-sector metadata (load/gen/ttl), generation queue, live entities, tiles.
- `ws_open`/`ws_new` + world metadata accessors.
- `ws_load_to` (recursive step loop; adjacent sectors brought to step-down level
  first, as in loadSectorToLevel cpp:665-730).
- `ws_gen_to` (generation steps incl. terraform flag 5 landing on Complete),
  `ws_generate_queue` (time budget), `ws_queue_activation`, `ws_zombie_check`.
- `ws_activate_sector`/`ws_load_sector` (load + randomized TTL; TTL randomness
  injected as a unit fraction `frac`, clamped [0,1]).
- `ws_unload_to`/`ws_unload_all`/`ws_sync`/`ws_sync_sector` (cpp:819-854, 364-392).
- `ws_tick` (TTL expiry unload, keep-alive hold, queue TTL expiry).
- Unique index: `ws_unique_get/set/remove`, `ws_update_sector_uniques`,
  `ws_merge_sector_uniques`, `ws_find_unique`, `ws_load_unique`.
- `ws_read_chunks` + `WsChunkUpd`/`ws_chunks_diff` (deletion -> None).

## Deferred / model divergences
- No real BTreeDatabase IO; the chunk DB is an in-memory vector modelled here.
- Tile payloads stay opaque bytes; the ServerTile codec is not ported.
- Entity model fields (uid/pos/keep/persist) precede the VersionedJson payload
  in `ws_entity_write` (the original reads them from the entity json).
- World generator facade is modelled as injected outcomes (`gen_log` entries
  and the `frac` TTL input), not a live generator.
- Metadata DB key is 1 byte (StoreType); the original DB keySize padding (5) is not modelled.
- Unique-index hash is written big-endian (the original writes the native u32).
- Compression is the existing zlib codec (M07/M22f), not a separate stream path.

## Test
`test "M20b world storage"` — geometry incl. x-wrap (`corner_secs` == 4, corner
adjacent == 6), region clamp, keys, xxhash vectors, tile/unique/sector-uniques
codec round-trips, metadata open, load-to-Tiles adopting generationLevel 4,
entity load + findUnique + loadUnique (after resetting metas, since load_to is a
no-op above target), activate with TTL 15.0 at frac 0.5 (lo=10, hi=20), terraform
flag 5 + gen-to-Complete, queue with zero/unlimited budget, tick expiry/keep-alive,
sync persistence, unloadAll metadata removal, chunks_diff incl. deletion -> None.

Gate: 141/141 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
