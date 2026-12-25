# E97 M22s: more scalar packets

## Sources read (original)
- `OpenStarbound/source/game/StarNetPackets.cpp` — ClientDisconnectRequestPacket 465-473 (trash u8 0), ClientContextUpdatePacket 555-561, SpawnEntityPacket 871-881, WorldStartAcknowledgePacket 991-999 (trash bool false), EntityDestroyPacket 1067-1077, CollectLiquidPacket 842-850.
- Headers StarNetPackets.hpp: ClientDisconnectRequestPacket 348-353, ClientContextUpdatePacket 411-419, SpawnEntityPacket 701-711, WorldStartAcknowledgePacket 755-760, EntityDestroyPacket 798-810, CollectLiquidPacket 680-689.
- Container wire (StarDataStream.hpp writeContainer/readContainer): VlqU count + elements (already modelled by ds_w_vlq_u + per-element writers).
- Vec2I element = Array operator (StarDataStreamExtra.hpp:43-54) => two int32 BE values.

## Ported
- pkt_client_disconnect_req_* (u8 0), pkt_world_start_ack_* (bool false).
- pkt_client_context_update_* (ByteArray VLQ).
- pkt_spawn_entity_* (u8 entity-type byte + 2 ByteArrays).
- pkt_entity_destroy_* (VlqI + ByteArray + bool).
- pkt_collect_liquid_* (container of Vec2IPair + LiquidId u8).
- New helpers: ds_w_vec2i/dsr_vec2i (with i32 sign-extension), ds_w_i32be/dsr_i32be, Vec2IPair.

## Divergences (documented)
- EntityType carried as opaque u8 (original enum underlying type varies; wire width follows the enum declaration in StarEntityTypes - not re-verified here).
- WarpAction (MVariant) and SystemLocation (MVariant) packets PlayerWarp/FlyShip/PlayerWarpResult deferred to a later part needing the MVariant wire (StarDataStreamExtra.hpp:263-274).

## Test
`test "E97 more scalar packets"` - trash-byte round-trips, ByteArray, spawn/destroy fields, CollectLiquid with negative Vec2I coordinates exactly preserved.

Gate: 160/160 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
