# E79 M20e: ServerTile codec

## Sources read (original)
- `OpenStarbound/source/game/StarWorldTiles.hpp` (374 lines) — struct layout (WorldTile 14-57, ServerTile 59-89, NetTile 110-130, RenderTile 166-195).
- `StarWorldTiles.cpp` (287 lines) — `ServerTile::write` 48-69, `read` 71-104, `updateCollision`/`updateObjectCollision` 106-124, `getCollision` 126-133, NetTile/RenderTile operators 151-284.
- Field widths: `StarMaterialTypes.hpp` (MaterialId u16, MaterialHue u8, MaterialColorVariant u8, ModId u16; EmptyMaterialId=65535, NullMaterialId=65534, NoModId=65535, DefaultMaterialColorVariant=0), `StarLiquidTypes.hpp` (LiquidId u8, EmptyLiquidId=0, LiquidStore = liquid u8 + level f32 + pressure f32 + source bool), `StarWorldLayout.hpp:15` (BiomeIndex u8, NullBiomeIndex=0), `StarCollisionBlock.hpp:9-18` (CollisionKind : u8 — Null=0, None=1, Platform=2, Dynamic=3, Slippery=4, Block=5), `StarGameTypes.hpp:168-170` (DungeonId u16, NoDungeonId=65535).
- `StarWorldStorage.cpp` writeTileSector shape (VLQ generationLevel + VLQ tileSerializationVersion + per-tile writes, zlib chunk).

## Ported
- `ServerTile` value struct (fg/bg material+hue+variant+mod+modHue, liquid id/level/pressure/source, collision, dungeon, block/env biome, biomeTransition, rootSource as `Option<V2>`).
- `stv_write`/`stv_read` in the exact `ServerTile::write/read` field order (cpp:48-104) over the existing `ds_*`/`dsr_*` helpers (u16be, u8, f32be, bool; Maybe<Vec2I> as bool + two i32be, stored via the existing `V2` f64 fields).
- `CurrentSerializationVersion = 418`; read gate 416..=418 (`stv_read_ok`) — version 416 has no biomeTransition byte, <418 skips one byte and leaves rootSource empty, exactly as the original.
- `stv_get_collision` (cpp:126-133): object collision wins unless it is None, or it is Platform while a kind is already set.
- `stv_update_collision` change flag (cpp:106-114) — the cache-clear side effect is not modelled (no collision cache in the port).
- Sector container `stv_sector_write`/`stv_sector_read`: VLQ genLevel + VLQ serialization version + per-tile writes, zlib-compressed (the ws_tile_write chunk shape).

## Deferred / model divergences
- `NetTile` and `RenderTile` wire operators (StarWorldTiles.cpp:151-284) not ported here.
- Object-collision cache invalidation (collisionCacheDirty/clear) not modelled.
- The M20b storage model still keeps tile payloads opaque (`ws_tile_write` VLQ-length form); `stv_sector_*` is the faithful ServerTile container to swap in.
- WorldTile defaults via `stv_default()` (NullMaterialId/ NoModId / NoDungeonId / Null collision), matching the C++ default ctor (hpp:199-214).

## Test
`test "E79 ServerTile codec"` — version gate (416/417/418 ok, 415/419 refused), defaults, field round-trip without root (31 bytes) and with root (-34,56) (39 bytes), short-input refusal, collision-combine cases, sector container round-trip (gen 4, version 418, 2 tiles).

Gate: 142/142 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
