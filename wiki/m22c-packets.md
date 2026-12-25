# M22c — simple packets + Json DataStream encoding

Source: StarNetPackets.cpp packet bodies; StarJson.cpp:888-953 Json stream operators; StarDataStream.hpp:282-290 vf read/write.

Json stream encoding (M06-level, needed by ProtocolResponse): tag byte = type+1 (Null=1, Float=2, Bool=3, Int=4, String=5, Array=6, Object=7 — old 0 INVALID compat kept on read: tag 0 and any unknown tag read as Null, matching original fallthrough). Float = f64 BE; Bool = u8; Int = VlqI; String = VLQ-U length + UTF-8 bytes; Array/Object = VlqU count + items (Object: key String + value Json pairs, ObjectBuilder on read — duplicate keys last-wins per std builder, noted divergence from map assignment which also last-wins in original, so consistent).

Blood Int/Float split: single Number kind in Blood std, so Int-vs-Float on write uses exactness check (`json_is_int_exact`: as_i64 round-trips through encode) — documented, matches original where types are distinct; values like 2.0 parsed from text `2.0` classify Float in original but Int-exact here (encode of 2 is `2` vs original text `2.0` differs) — known edge, round-trip of own writes is faithful.

Packets ported (modern/legacy branches preserved):
- ProtocolResponse: bool allowed + Json info only when modern; legacy write is bool only. Read assumes modern stream (original hack reads info when compression Enabled and external buffer not at end — Blood read requires the Json; legacy streams must use the legacy length knowledge at framing layer, documented).
- ServerDisconnect: VLQ string reason.
- HandshakeChallenge / HandshakeResponse: VLQ byte arrays (salt / passHash).
- UniverseTimeUpdate: ONLY `vf(universeTime, 0.05)` = VlqI(round(t/0.05)); timescale is NOT serialized and is lost on round-trip (original behavior, documented). New helpers `ds_w_vf`/`dsr_vf`.
- Pause: bool + (modern: f32 timescale BE; legacy: nothing written, read → 1.0f).
- ServerInfo: u16 players + u16 maxPlayers BE.
- Ping/Pong: modern VlqI(time); legacy writes trash bool false (packets can't be empty), read discards bool and time=0.
- StepUpdate: modern f64 BE; legacy VlqU(round(t*60)), read steps/60.0.

All reads return `(DsR, Option<...>)` (None = truncated/malformed, replacing original exceptions). Test covers round-trips for every packet, legacy byte shapes, Json tag bytes, unknown-tag → Null.

Deferred: compressed framing (zstd), sockets, crypto handshake, NetElementMap/DynamicGroup (M22d), chat/entity packets.
