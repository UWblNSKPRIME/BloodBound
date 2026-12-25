# E101 M22w: warp/connect packets + UpdateWorldProperties

## Sources read (original)
- `OpenStarbound/source/game/StarNetPackets.cpp` — ConnectSuccessPacket 251-261 (VlqU clientId + Uuid + CelestialBaseInformation), PlanetTypeUpdatePacket 357-363 (CelestialCoordinate), PlayerWarpPacket 491-499 (WarpAction + bool), PlayerWarpResultPacket 340-349 (bool + WarpAction + bool), FlyShipPacket 505-517 (Vec3I + SystemLocation + settings gated netRules.version()>=3), UpdateWorldPropertiesPacket 1180-1186 (map container of JsonObject).
- `OpenStarbound/source/game/StarNetPackets.hpp` — ConnectSuccessPacket 211-221, PlanetTypeUpdatePacket 289-297, PlayerWarpPacket 365-374, FlyShipPacket 376-386, UpdateWorldPropertiesPacket 893-904.
- `OpenStarbound/source/core/StarDataStream.hpp:347-389` — writeMapContainer/readMapContainer (VlqU count + key,value pairs).
- `OpenStarbound/source/game/StarCelestialCoordinate.hpp/.cpp` — CelestialCoordinate wire cpp:168-182 (Vec3I + 2 x int32be).
- `OpenStarbound/source/game/StarCelestialTypes.hpp:62-71` + `.cpp:134-152` — CelestialBaseInformation fields; wire EXCLUDES enforceCoordRange (3 x int32be + 2 x Vec2I).
- `OpenStarbound/source/game/StarWarping.hpp` — InstanceWorldId 18-36 (string + Maybe<Uuid> + Maybe<float>), ClientCustomWorldId 38-55 (Uuid + string), WorldId MVariant 60 (CelestialWorldId/ClientShipWorldId/InstanceWorldId/CustomWorldId/ClientCustomWorldId), SpawnTarget MVariant 73-76 (unique string / Vec2F / float X), WarpAction MVariant 99-105 (WarpToWorld/WarpToPlayer Uuid/WarpAlias enum).
- `OpenStarbound/source/game/StarWarping.cpp:32-46,63-74,314-322` — InstanceWorldId/ClientCustomWorldId/WarpToWorld wire ops.
- `OpenStarbound/source/game/StarSystemWorld.hpp:24-44` — CelestialOrbit fields (target coord, direction int, enterTime double, enterPosition Vec2F), SystemLocation MVariant (CelestialCoordinate/CelestialOrbit/Uuid/Vec2F).
- `OpenStarbound/source/game/StarSystemWorld.cpp:29-43` — CelestialOrbit wire.
- Vec3I wire = Array operator (StarDataStreamExtra.hpp) = 3 x i32be.

## Ported
- Vec3I helpers ds_w_vec3i/dsr_vec3i; CelCoord + celcoord_write/read.
- CelBaseInfo (enforceCoordRange omitted from wire, matching original) + pkt_connect_success_*.
- SpawnTgt (MVariant tag 0/1/2), WorldIdT (MVariant tags 0..4 incl. InstanceWorldId with Maybe uuid/level), WarpActionT (tags 0 WarpToWorld{world,spawn}/1 player uuid/2 alias u8).
- pkt_player_warp_*, pkt_player_warp_result_*, pkt_planet_type_update_*.
- CelOrbit + SysLoc (SystemLocation MVariant tags 0..3) + pkt_fly_ship_* (settings gated ver_ge3 flag).
- pkt_update_world_props_* (map container: VlqU count + (string key + Json value)*; port Vec order vs original JsonObject map order — documented).

## Notes
- `CelestialResponsePacket`/`CelestialRequestPacket` deferred: CelestialChunk/CelestialSystemObjects/CelestialParameters payloads are large (StarCelestialTypes.hpp:14-60) — later part.
- `ClientConnectPacket` deferred: needs WorldChunks + ShipUpgrades payloads.

## Test
`test "E101 warp/connect packets"` - round-trips for planet type, connect success, player warp (WarpToWorld with coordinate world id + position spawn), warp result, fly ship (both version gates), world properties, instance world id.

Gate: 164/164 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
