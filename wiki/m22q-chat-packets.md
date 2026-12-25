# E95 M22q: chat types + ChatSend/ChatReceive packets

## Sources read (original)
- `OpenStarbound/source/game/StarChatTypes.hpp` (66 lines, fully read) + `StarChatTypes.cpp` (100 lines, fully read): ChatSendMode enum + names (Broadcast0/Local1/Party2, cpp:5-8); MessageContext.Mode (Local0/Party1/Broadcast2/Whisper3/CommandResult4/RadioMessage5/World6, hpp:18-26) + names (cpp:17-25); MessageContext wire = mode u8 + channelName VLQ string (cpp:26-38); ChatReceivedMessage wire = context, fromConnection (ConnectionId = uint16_t, StarGameTypes.hpp:133, plain BE), fromNick, portrait, text VLQ strings, data JsonObject only when streamCompatibilityVersion>=5 (cpp:77-98); JSON ctor/toJson (cpp:49-75) with empty channelName/fromNick/portrait encoded as Null.
- `OpenStarbound/source/game/StarNetPackets.cpp` — ChatReceivePacket read/write 291-297 (delegates to ChatReceivedMessage), ChatSendPacket 525-537: text VLQ string + sendMode u8 + data JsonObject iff version>=5.
- Enum wire form: underlying type via StarDataStream.hpp:204-216 (ChatSendMode/MessageContext::Mode are :uint8_t).

## Ported
- MsgCtx/ChatRecvMsg structs; msgctx_write/read; chatrecv_write/read (ver_ge5 flag models streamCompatibilityVersion>=5; below 5, data is empty object on read, omitted on write); chatrecv_to_json/from_json (empty-string -> Null fields; unknown mode name -> Local0, original throws via EnumMap - documented); mode name converters for both enums.
- pkt_chat_send_write/read and pkt_chat_receive_write/read wrappers.
- Wire size check in test: version>=5 adds exactly 2 bytes for an empty JsonObject (tag 7 + VlqU count 0).

## Deferred
- Remaining StarNetPackets (~85 packet types in StarNetPackets.hpp/.cpp) - ported incrementally in later M22 parts; transport/framing already in M22c/E11.

## Test
`test "E95 chat packets"` - wire round-trips at version>=5 and below, byte-length deltas, JSON round-trip (context.mode Whisper, fromConnection 7), mode name tables.

Gate: 158/158 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
