# E98 M22t: tile/entity update packets

## Sources read (original)
- `OpenStarbound/source/game/StarNetPackets.cpp` — TileArrayUpdatePacket 655-678 (viread/viwrite min position, VlqI w/h, w*h NetTiles y-major), TileUpdatePacket 680-690 (viread/viwrite position + NetTile), TileLiquidUpdatePacket 697-709 (position, LiquidId u8, level f32), TileDamageUpdatePacket 717-726 (ds.read(Vec2I) = 2 x i32be, TileLayer u8, TileDamageStatus), EntityCreatePacket 1026-1038 (EntityType u8 + storeData + firstNetState + VlqI entityId), EntityUpdateSetPacket 1042-1057 (VlqU connection + map container of VlqI id + ByteArray delta), UpdateTileProtectionPacket 1204-1212 (u16be + bool).
- Headers StarNetPackets.hpp: TileArrayUpdatePacket 487-497, TileUpdatePacket 499-506, TileLiquidUpdatePacket 508-517, TileDamageUpdatePacket 519-530, UpdateTileProtectionPacket 566-577, EntityCreatePacket 772-786, EntityUpdateSetPacket 788-796.
- TileLayer enum (StarGameTypes.hpp:62-65): Foreground 0, Background 1.
- Existing port helpers reused: NetTile nt_write/nt_read (E80), TileDmgStatus tds_write/tds_read (E81), ds_w_vec2i (E97).

## Ported
- pkt_tile_update_* (VlqI pair + NetTile), pkt_tile_array_* (VlqI min + VlqU w/h + w*h NetTiles), pkt_tile_liquid_* (VlqI pair + u8 + f32be), pkt_tile_damage_* (2 x i32be + layer u8 + TileDmgStatus wire).
- pkt_update_tile_protection_* (u16be + bool), pkt_entity_create_* (u8 + 2 ByteArray + VlqI), pkt_entity_update_set_* (VlqU + container of EntDelta).
- New helpers ds_w_pos_vi/dsr_pos_vi (VlqI pair — distinct from ds_w_vec2i i32be pair).

## Notes
- Position encodings differ per packet and are preserved exactly: TileUpdate/TileLiquidUpdate/TileArrayUpdate use viread/viwrite (VlqI pairs), TileDamageUpdate uses ds.read(Vec2I) (2 x i32be).
- EntityUpdateSet original writes a HashMap (iteration order unspecified); port preserves Vec order (documented divergence).
- EntityType carried as opaque u8 (same documented note as E97 SpawnEntity).

## Test
`test "E98 tile packets"` - round-trips for every packet, incl. negative VlqI positions, 2x2 array, and empty delta.

Gate: 161/161 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
