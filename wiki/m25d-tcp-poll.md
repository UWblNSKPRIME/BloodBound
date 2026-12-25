# M25d — неблокирующий Poll-цикл сокета (std.sys.Poll)

Источник: core/StarSocket.cpp (poll готовности перед recv/send в StarNetPacketSocket readData/writeData), Blood std.sys.Poll (std.sig:5892-5898: open/register/wait/close; Token:5862, Interest/InterestFlag:5865-5873, PollEvent:5883), std.sys.Net.set_nonblocking/accept_nonblocking (std.sig:5616,5620).

## Что портировано
- `tcp_set_nonblocking(fd, on) -> bool` и `tcp_accept_nonblocking(listener) -> Option<Fd>` — тонкие обёртки, ошибки IoError в false/None (как M25a).
- `tcp_wait_readable(fd, timeout_ns) -> bool`: открывает Poller, регистрирует fd (raw через Fd.borrow + BorrowedFd.raw_fd, токен 7, Interest Readable), ждёт (None = бессрочно, Some(0) = мгновенная проверка), смотрит PollEvent с readable/hangup/error и этим токеном, закрывает poller. Ошибка -> false.
- `tcp_poll_pump(fd, sock, max, timeout_ns) -> (PktSocket, Vec<PktFrame>, bool)`: ждёт готовности и только тогда делает блокирующий pump из M25a; флаг = было ли готово. Для реальных сокетов перед циклом нужен `tcp_set_nonblocking(fd, true)`, чтобы сам recv не блокировал.

## Тесты
`M25d tcp poll loop (sim)` на std.sim.NetEnv: пара SimNet — before==false при timeout 0 до отправки, после send_all poll-pump получает сжатый кадр 200 байт; listen(0)+connect+accept_nonblocking.

## Границы
- Poller создаётся на каждый wait (упрощение; оригинал держит poll-set на сокете). Регистрация по raw-fd, токен фиксированный 7 на вызов.
- Таймаут в наносекундах (std.sys.Poll.wait), не миллисекунды как у POSIX poll.
