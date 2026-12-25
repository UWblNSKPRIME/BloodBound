# M22f — compressed packet framing (zlib) + in-memory packet socket

Источник: game/StarNetPacketSocket.cpp:149-269, core/StarCompression.cpp:11-111, StarCompression.hpp:13-18, StarNetPackets.hpp:146.

## Ключевая REA-находка
Пакетное сжатие в оригинале — **zlib** (compressData/zlib-ng deflate), НЕ zstd. Zstd (core/StarZSTDCompression.cpp) — отдельный потоковый путь P2PPacketSocket при compressionStreamEnabled (StarNetPacketSocket.cpp:364-377,484-486): весь исходящий поток сжимается одним CompressionStream. Настоящий zstd-кодек отложен (нужна внешняя библиотека).

## Что портировано
- Кадр: PacketType u8 + VlqI(len); len<0 => payload есть zlib-поток compressData (cpp:192). Пустой вход -> пустой выход (StarCompression.cpp:14-15).
- Режимы PacketCompressionMode (StarNetPackets.hpp:146): 0 Disabled, 1 Enabled (mustCompress — сжатие безусловно, cpp:183,191), 2 Automatic (только payload>64B, cpp:184, и только если сжатое меньше, cpp:191).
- ds_frame_mode/ds_unframe_any (поле compressed)/ds_parse_frames (конкатенация кадров, стоп на неполном хвосте)/ds_frame_consumed.
- Лимиты: PacketSizeLimit=64MiB (cpp:208) — действует и как лимит распаковки; PacketBatchLimit=131072 (cpp:210). В оригинале batch считает пакеты внутри чанка (do-while по packetStream, cpp:250-259); в порту — кадры, задокументировано.
- pkt_decompress: zlib через существующий png_inflate_zlib (adler проверяется), лимит размера.
- PktSocket: in-memory зеркало буферной семантики TcpPacketSocket — send_frame в outbuf, feed сырых байт, receive дренирует полные кадры и сохраняет неполный хвост (cpp:231-262), take_outgoing, close (после close send/feed no-op).

## Тесты
test "M22f compressed packet framing": 200 байт 'a' — Automatic сжимает (len<210, compressed=true), Disabled нет, Enabled сжимает даже 2 байта, Automatic на 2 байта не сжимает; лимит распаковки 100 -> None; конкатенация двух кадров; усечённый кадр -> 0 кадров; socket roundtrip + частичная подача (хвост сохранён) + close.

## Остаток E12
Реальный TCP под PktSocket: std.sys.Net (listen/accept/connect/recv_upto/send, std.sim.NetEnv для тестов) — следующий этап. Zstd-stream кодек отложен до доступности библиотеки zstd в Blood.
