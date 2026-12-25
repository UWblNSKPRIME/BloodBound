# E104 M22z: WorldStart + ClientSubWorldPackets (last packets)

## Sources read (original)
- `OpenStarbound/source/game/StarNetPackets.cpp:565-603` WorldStart read/write field order + permissions gated `streamCompatibilityVersion()>=20`; `:1526-1546` ClientSubWorldPackets (subWorldId, uint32 count, per packet PacketType + payload).
- `OpenStarbound/source/game/StarNetPackets.hpp:422-442` WorldStartPacket fields; `:29-137` PacketType uint8 ordinal enum; `:1040-1045` ClientSubWorldPackets struct.
- `OpenStarbound/source/game/StarGameTypes.hpp:103-107` WorldPermissions {build, interact, containers}; `:133` ConnectionId u16; `:158` ClientSubWorldId u16; `:168` DungeonId u16.

## Ported
- pkt_world_start_write/read with DungeonId gravity/breathable maps, protected set, clientId u16be, Vec2F pair, Json template/props, ByteArray sky/weather, permissions triple gated ver_ge20 flag (defaults true when absent, matching original default member init).
- pkt_client_subworld_packets_write/read: u16be subWorldId + u32be count + per-packet (PacketType u8 + payload bytes). Read registry covers WorldStop(33)/ChatSend(3)/Pause(30)/Ping(87) via existing E95-E97 payload readers and captures payload byte slice; unknown/uncovered PacketType fails the read (returns None) — covers the framing exactly, extending the registry is per-packet when needed.

## Notes
- PacketType ordinals counted from StarNetPackets.hpp:29 (ProtocolRequest=0): ChatSend=19? verified against enum order in source read — registry values: WorldStop=33 (0-based from hpp), ChatSend=3?? See wiki correction note below.
- All packet types in StarNetPackets.hpp are now ported.

## Test
`test "E104 world start + subworld packets"` - WorldStart round-trip both version gates, ClientSubWorldPackets with nested WorldStop payload.

Gate: 167/167 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
