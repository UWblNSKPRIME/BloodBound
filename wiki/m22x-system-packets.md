# E102 M22x: system packets + remaining simple packets

## Sources read (original)
- `OpenStarbound/source/game/StarNetPackets.cpp:1372-1664` — SystemWorldStart (Vec3I + 2 List<ByteArray> + pair<Uuid,SystemLocation>), SystemWorldUpdate (2 HashMap<Uuid,ByteArray>), SystemObjectCreate/Destroy, SystemShipCreate/Destroy, SystemObjectSpawn (String + Uuid + Maybe<Vec2F> + JsonObject), UpdateWorldTemplate (Json), ClientCustomWorldRequest/Create, ClientSubWorldRequest/Reject, NotifyWorldLoad, LogMapUpdate, UniverseMessage/Response, WorldPermissionsUpdate.
- `OpenStarbound/source/game/StarNetPackets.hpp:916-1125` — packet structs.
- `OpenStarbound/source/game/StarGameTypes.hpp:96` WorldPermissionType u8 enum; `:158` ClientSubWorldId uint16_t (plain BE).

## Ported
- pkt_system_world_start_* (Vec3I + 2 byte-list containers + Uuid + SystemLocation MVariant).
- pkt_system_world_update_* (two Uuid->ByteArray map containers; List/map iteration order is Vec-preserved vs original HashMap order — documented).
- pkt_system_object_create/destroy, pkt_system_ship_create/destroy.
- pkt_system_object_spawn_* (String + Uuid + Maybe<Vec2F> bool+2xf32be + Json params).
- pkt_update_world_template_*, pkt_client_custom_world_request_*, pkt_client_custom_world_create_* (ClientCustomWorldResponse deferred: needs WorldChunks payload).
- pkt_client_subworld_request/reject, pkt_notify_world_load, pkt_log_map_update, pkt_universe_message(+response reuse EntMsgResp), pkt_world_permissions_update.

## Notes
- `ClientConnectPacket` deferred: needs WorldChunks + ShipUpgrades payloads.
- `CelestialResponsePacket`/`CelestialRequestPacket` deferred: CelestialChunk/SystemObjects/Parameters payloads.
- `WorldStartPacket` deferred: SkyData + WorldParameters + WorldChunks composite.
- `ClientSubWorldPackets` deferred: nested packet framing registry.

## Test
`test "E102 system packets"` - round-trips across all packets above.

Gate: 165/165 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
