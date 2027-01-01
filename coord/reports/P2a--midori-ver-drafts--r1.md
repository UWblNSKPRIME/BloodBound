# P2a — midori-ver-drafts — r1 (local server + client session over an injected transport)

**Verdict: ACCEPT.** The P2a block appended at `312489f` is code-identical to the author draft, append-only in `main.blood` (no manifest/vendor edits), the 5 `P2a` tests pass on a probe of the committed blob, the full suite is 698/698 under `SDL_VIDEODRIVER=dummy` + `SDL_AUDIODRIVER=dummy`, and the packet-type ordinals, the handshake sequence and the error texts match `StarUniverseServer.cpp` / `StarUniverseClient.cpp`.

## State verified

- Commit `312489f`; LF blob `04264b571b741b15ad799afc76800d69b8a06042261f6740b55dc13db2ffb5d9`, 157,172 lines (ORC's `8c926ad1…` is the CRLF copy).
- Block `156097..157172` (1,075 lines; 966 non-comment code lines) equals `/tmp/midori/p2a/parts/impl1.blood` + `tests1.blood`; `git diff 4e213f9 312489f -- main.blood` = 1,076 insertions, 0 deletions; `package.blood` / `vendor/` untouched.
- 80 declarations, each defined once, 0 collisions with the preceding text (ORC quotes 73 `p2a_*`/`P2a*`/`P2A_*` names).
- 5 tests: session connect/disconnect/repeat (two sequential sessions, context store), protocol version refusal, remote login checks + account handshake + ban/max-players path, context store + malformed fallback + revive warp, greet warp selection.

## Commands (all `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe of the committed blob)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'P2a'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=698 executed=698 passed=698 failed=0 skipped=0 refused=0` |

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| Packet type ordinals | `game/StarNetPackets.hpp:28-58` (`ProtocolRequest` 0, `ProtocolResponse` 1, `ServerDisconnect` 2, `ConnectSuccess` 3, `ConnectFailure` 4, `HandshakeChallenge` 5, `UniverseTimeUpdate` 7, `Pause` 11, `ServerInfo` 12, `ClientConnect` 13, `ClientDisconnectRequest` 14, `HandshakeResponse` 15) | `P2A_PT_*` | Match for every ordinal used. |
| Protocol request/response | `StarUniverseServer.cpp:2108-2150`: expected `ProtocolRequestPacket`; version mismatch → `allowed = false`, warn `unsupported protocol version`, connection dropped; else response with `compression` + `openProtocolVersion` | `p2a_srv_run` | Match; refusal path sends `ProtocolResponse` only and closes (test 2 pins rx `[0]` / tx `[1]` and the client text `Join failed! Server does not support connections with protocol version 747`, `StarUniverseClient.cpp:138`). |
| Client connect | `:2149-2160`: expects `ClientConnectPacket`, else `connect timeout` failure | `p2a_srv_run` | Match. |
| Remote login checks | `:2162-2266`: `requireLatestVersion`, assets digest (server/client messages), ship species, account handshake (`sha256(password + account + salt)`, same message for missing account and wrong password), anonymous allowed/admin flag, banned user, `Max player connections` | `p2a_srv_login`, `p2a_pass_hash`, `p2a_user_find` | Match; the four failure cases and the five-step accounted handshake are pinned by test 3 (rx/tx ordinals `[0,13,15,14]` / `[1,5,3,7,11,12,2]`). |
| Local client | `:2172-2176`: local connection is administrator, no digest/species checks | `remote` flag in `p2a_srv_login` | Match. |
| Client context store | `StarServerClientContext.cpp:406-421`: keys `shipCoordinate`, `systemLocation`, `isAdmin`, `team`, `reviveWarp`, `returnWarp` | `p2a_ctx_default`, `p2a_ctx_from_json`, `p2a_ship_revive_warp` | Match (six keys, malformed store rejected, `reviveWarp` = `ClientShipWorld:<uuid>`). |
| Greet warp | `:2316-2352`: intro instance (species key, `!introComplete`) → revive warp → default revive warp → own ship | `p2a_warp_intent` | Match; test 5 covers all four branches. |
| Disconnect | `StarUniverseClient.cpp:225-245`: send `ClientDisconnectRequest`, read until `ServerDisconnect` | `p2a_cli_wait_disconnect`, `p2a_cli_drain` | Match; the session log pins the final `[2]` on both sides. |

## Transport seam (Injected, as reported)

- One `std.sync.Channel<Vec<u8>>` + `Sink` per direction (`p2a_link`); a queue element is a `PktSocket.send_frame` frame; `p2a_session` spawns `p2a_srv_run` and `p2a_cli_run` as threads and joins both, with a 2 s client wait and a 100 ms drain, closing through `p2a_end_close`. `P2b` is expected to replace `p2a_link` with loopback TCP.
- Tests run under `provide { std.sys.Threads.Live }`; nothing touches SDL, GL, audio, or the filesystem outside memory.

## Deferred (as reported by the author, confirmed in the block header)

Queue transport instead of sockets (P2b), asset digest, celestial info, JSON player profile instead of the EntityFactory, `ChatProcessor`, `ClientContextUpdate`, zstd compression, world servers.

## Notes (non-blocking)

- The 2 s / 100 ms waits use `std.sys.Clock`; the suite on this machine ran in 16 s for the five P2a tests and 84 s for the full 698, no flake observed.
- Not re-run by me: lint, release build, `playable.mjs`, preview, `check-comments`.

## Next step

No change requested for P2a.
