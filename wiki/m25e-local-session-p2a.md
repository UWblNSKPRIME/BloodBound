# M25e — P2a local server + client session in one process

Integrated 2027-01-01: `main.blood` 156 097–157 172. Draft `coord/reports/PLAN--midori-imp-p2a--r1.md`; ORC report `PLAN--orc-p2a--r1.md`.

- Transport is **Injected**: one `std.sync.Channel<Vec<u8>>` + `Sink` per direction, each queue element a `PktSocket.send_frame` frame (the same bytes P2b will send over TCP; `p2a_link` becomes loopback TCP there).
- Threads: `p2a_session` spawns the server `p2a_srv_run` and the client `p2a_cli_run` via `std.sys.Thread.spawn` and joins both; timeouts (2 s connect, 100 ms drain); `p2a_end_close` closes the channels.
- Exchange order: `ProtocolRequest(0)` → `ProtocolResponse(1)` → `ClientConnect(13)` → `ConnectSuccess(3)` + `UniverseTimeUpdate(7)` + `Pause(11)` + `ServerInfo(12)` → `ClientDisconnectRequest(14)` → `ServerDisconnect(2)`; with `remote=true` also `HandshakeChallenge(5)`/`HandshakeResponse(15)` and `ConnectFailure(4)`.
- Player data: the client reads a test character from a JSON profile in `ClientConnect`; the server loads/saves the context by uuid (6 keys); a second session reports `loaded_ctx=true`.
- 73 new names, 0 collisions; 5 tests.

## Deferred / Injected (from the draft report)

Queue transport instead of sockets, asset digest, celestial info, JSON profile instead of `EntityFactory`, ChatProcessor/ClientContextUpdate/zstd and world servers.

## Gates (blood 0.0.28, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P2a` | 5/5 |
| full suite | 698/698 passed, failed=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build / preview | ok · `OK 102 sources` |
| check-comments | 0 findings |
