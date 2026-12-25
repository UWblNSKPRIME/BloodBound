# M25a — TCP transport wrapper over PktSocket (std.sys.Net)

Источник: game/StarNetPacketSocket.cpp:149-296 (sendPackets/writeData/readData/receivePackets), core/StarSocket.cpp (socket->send/recv). В Blood: std.sys.Net (std.sig: listen/accept/connect/send/recv_upto/local_port/close_quiet), std.sim.SimNet.pair для in-memory тестов, слой std.sim.NetEnv.

## Что сделано
- tcp_listen_localhost / tcp_connect_localhost / tcp_accept_one / tcp_local_port — тонкие обёртки над std.sys.Net, ошибки IoError сворачиваются в Option/0 (оригинал бросает IOException -> shutdown сокета, StarNetPacketSocket.cpp:263-267).
- tcp_send_all(fd, bytes) -> bool: аналог writeData loop (cpp:281-296); tcp_recv_chunk(fd,max) -> Vec<u8>: recv_upto, пустой чанк = EOF/ошибка.
- tcp_pump(fd, sock, max): один блокирующий шаг — recv, feed в PktSocket, дренаж полных кадров (неполный хвост остаётся, как в receivePackets cpp:231-262).
- std.os.Fd — линейный тип (priv raw i32, без clone): хелперы принимают move Option<Fd> / move (Fd,Fd) и потребляют их через match; tcp_close_opt закрывает, если Some.
- Тест на std.sim.NetEnv (SimClock/SimNet/SimPoll + stores): пара SimNet.pair — send кадра (compressed, 200 байт) -> pump -> кадр получен, второй recv пуст; listen(0)+connect к local_port+accept; connect на порт без сервера -> None.

## Границы (задокументировано)
- Блокирующая семантика: нет Poll/nonblocking цикла (оригинал StarSocket poll-ит в readData/writeData); для живого сервера нужен отдельный неблокирующий слой на std.sys.Poll.
- Реальный zstd CompressionStream (P2P whole-stream, StarZSTDCompression.cpp) НЕ портирован: нет zstd в Blood std; пакетное сжатие (M22f) — zlib, как в TcpPacketSocket.
