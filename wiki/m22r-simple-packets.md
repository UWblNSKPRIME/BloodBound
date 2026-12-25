# E96 M22r: simple scalar packets

## Sources read (original)
- `OpenStarbound/source/game/StarNetPackets.cpp` — ConnectFailurePacket 267-273, WorldStopPacket 609-615, WorldLayoutUpdatePacket 621-627, CentralStructureUpdatePacket 645-653, WorldParametersUpdatePacket 633-639, EnvironmentUpdatePacket 769-777, WorldClientStateUpdatePacket 968-974, FindUniqueEntityPacket 981-987, RequestDropPacket 858-864, SetDungeonGravityPacket 1231-1251 (incl. JSON), SetDungeonBreathablePacket 1258-1278, SetPlayerStartPacket 1284-1304, FindUniqueEntityResponsePacket 1311-1319.
- `OpenStarbound/source/core/StarDataStreamExtra.hpp` — Maybe wire 280-311 (bool present + payload), Array wire 43-54 (Vec2F = two f32s).
- `OpenStarbound/source/core/StarJsonExtra.cpp` — jsonToVec2F/jsonFromVec2F 30-39 (size-2 array; throws otherwise).
- Headers StarNetPackets.hpp field declarations for each packet (201-232, 445-632).

## Ported
- String-reason packets: pkt_connect_failure_*, pkt_world_stop_* (VLQ string).
- Json-carrying: pkt_world_layout_*, pkt_central_structure_* (ds_w_json/dsr_json_value).
- ByteArray packets: pkt_world_params_*, pkt_world_client_state_*; pair pkt_env_update_* (skyDelta + weatherDelta).
- pkt_find_unique_entity_* (VLQ string); pkt_request_drop_* (VlqI).
- pkt_set_dungeon_gravity_* (u16 BE dungeonId + Maybe<f32>), pkt_set_dungeon_breathable_* (u16 + Maybe<bool>), pkt_set_player_start_* (Vec2F as LV2 pair of f32be + bool), pkt_find_unique_response_* (string + Maybe<Vec2F>).
- New helpers ds_w_vec2f/dsr_vec2f/ds_maybe_vec2f/dsr_maybe_vec2f.

## Notes
- JSON readJson/writeJson variants of Pause/ServerInfo/SetDungeon*/SetPlayerStart (StarNetPackets.cpp:383-423, 1241-1304) are not separately ported here; wire forms are. SetPlayerStart JSON uses jsonToVec2F which throws on non-2 arrays - port returns None on malformed wire instead (documented pattern).
- DungeonId is uint16_t written with plain operator<< (BE), 65535 = NoDungeon tested.

## Test
`test "E96 simple packets"` - round-trips for every packet above, including Maybe present/absent and Vec2F values.

Gate: 159/159 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
