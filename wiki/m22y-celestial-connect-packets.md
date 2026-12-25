# E103 M22y: celestial request/response + client connect packets

## Sources read (original)
- `OpenStarbound/source/game/StarNetPackets.cpp:327-333` CelestialResponse read/write (List<CelestialResponse>), `:435-461` ClientConnect (info Json gated !isLegacy), `:543-549` CelestialRequest (List<CelestialRequest>), `:1498-1506` ClientCustomWorldResponse (name + WorldChunks).
- `OpenStarbound/source/game/StarNetPackets.hpp:267-275` CelestialResponsePacket, `:327-346` ClientConnectPacket fields, `:401-409` CelestialRequestPacket.
- `OpenStarbound/source/game/StarCelestialTypes.hpp:59-60` CelestialRequest=Either<Vec2I,Vec3I>, CelestialResponse=Either<CelestialChunk,CelestialSystemObjects>; `:16-57` CelestialChunk/Planet/SystemObjects fields.
- `OpenStarbound/source/game/StarCelestialTypes.cpp:7-27` CelestialPlanet wire (ByteArray planetParameters + map int->ByteArray satellites; orbit int = i32be), `:29-41` CelestialSystemObjects (Vec3I + map int->planet), `:108-132` CelestialChunk (Vec2I index, List<List<pair<Vec2I,Vec2I>>> constellations, map Vec3I->ByteArray params, map Vec3I->map int->planet objects).
- `OpenStarbound/source/game/StarWorldStorage.hpp:19` WorldChunks = HashMap<ByteArray, Maybe<ByteArray>>.
- `OpenStarbound/source/game/StarClientContext.cpp:7-25` ShipUpgrades wire (3 x uint32be, 2 x float, StringSet container); `StarPlayerTypes.hpp:39-56` fields.
- `OpenStarbound/source/core/StarDataStream.hpp:47` uint32_t operator<< is plain BE (not VLQ).

## Ported
- CelReq Either (tag 0 Vec2I via 2xi32be / tag 1 Vec3I via 3xi32be) + pkt_celestial_request_* list container.
- CelPlanet/CelSysObj/CelChunk wires with ByteArray CelestialParameters (netStore) — parameters payload itself modelled as opaque bytes, matching wire exactly.
- CelResp Either (tag 0 chunk / tag 1 system objects) + pkt_celestial_response_* list container.
- worldchunks_write/read (HashMap<ByteArray,Maybe<ByteArray>> map container; Vec order vs HashMap order documented).
- ShipUpg (u32be x3 + f32be x2 + string set container) + pkt_client_connect_* with legacy flag gating the trailing Json info.
- pkt_client_custom_world_response_* (name + WorldChunks).

## Notes
- Constellations use named Vec2PairWire struct (Blood parser rejects tuple types inside Vec<...> in struct fields); wire bytes identical.
- Map/list iteration order preserved as Vec insertion order vs original HashMap order — documented deviation, wire format identical.

## Test
`test "E103 celestial + connect packets"` - round-trips for celestial request (both Either sides), response (both sides), client connect (legacy + modern), custom world response.

Gate: 166/166 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
