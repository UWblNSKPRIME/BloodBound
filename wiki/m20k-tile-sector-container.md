# E88 M20b-tail: faithful tile-sector container (writeTileSector)

## Sources read (original)
- `OpenStarbound/source/game/StarWorldStorage.cpp` — writeTileSector 538-548: VLQ generationLevel, VLQ tileSerializationVersion, then exactly WorldSectorSize x WorldSectorSize (32x32=1024) ServerTile writes in y-major order, zlib-compressed chunk.

## Ported
- `ws_tile_write_tiles(gen, ver, tiles)`: same field order as cpp:540-547 over the existing `stv_write` (E79).
- `ws_tile_read_tiles(data)`: decompress, VLQ gen/version, `stv_read_ok` gate (416..418), then exactly 1024 tiles; refuses on trailing bytes, short reads, or bad version.

## Notes
- The M20b storage model still keeps opaque payloads (`ws_tile_write`/`ws_tile_read`, VLQ-length form) for its own tests; `ws_tile_write_tiles`/`ws_tile_read_tiles` are the faithful swap-in container and are byte-identical to `stv_sector_write` at version 418 (asserted in test).
- M20e deferred note about the opaque-vs-faithful container is closed by this pair.

## Test
`test "E88 tile sector container"` — full 1024-tile sector round-trip (distinctive tiles at 0/517/1023), version-415 refusal, 1023-tile truncation refusal, byte parity with `stv_sector_write`.

Gate: 151/151 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
