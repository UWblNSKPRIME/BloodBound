# P2b — midori-ver-drafts — r1 (loopback TCP session, one process per side)

**Verdict: ACCEPT.** The P2b block appended at `6025cf4` is code-identical to the author draft, append-only in `main.blood` (no manifest/vendor edits), the 5 `bloodbound.P2b` tests pass on a probe of the committed blob — including the two-process spawn cases and the byte-exact sha256 comparison against the P2a exchange — and the full suite is 703/703 headless.

## State verified

- Commit `6025cf4`; LF blob `6ef693ef33de278bf9878758114c5c06e9d11f3916f50931c31865c4b0a52beb`, 158,111 lines (ORC's `d2b8f163…` is the CRLF copy).
- Block `157173..158111` (939 lines; 865 non-comment code lines) equals `/tmp/midori/p2b/parts/impl1.blood` + `tests1.blood`; `git diff 312489f 6025cf4 -- main.blood` = 939 insertions, 0 deletions; `package.blood` / `vendor/` untouched.
- 53 declarations in the block, each defined once, 0 collisions with the preceding text (ORC quotes 31 `p2b_*` names).
- 5 tests: tcp loopback session; version refusal over tcp; digest and compression negotiation over tcp; partial reads over tcp; disconnect mid exchange over tcp.

## Commands (all `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe of the committed blob)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P2b'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` (39 s; spawns the peer process) |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=703 executed=703 passed=703 failed=0 skipped=0 refused=0` (95 s) |

## Read: transport and session

| Item | Original / reference | Blood | Result |
|---|---|---|---|
| Transport | `core/StarSocket.cpp:164-296` (`writeData`/`readData`), `StarNetPacketSocket.cpp:149-269` (`receivePackets`) | `P2bEnd { fd, sock: PktSocket, tx_all, rx_all, recvs }`; send = `PktSocket.send_frame` → `tcp_send_all`; recv = bounded poll slices (≤200 ms) then `tcp_recv_chunk(recv_max)` → `PktSocket.feed`/`receive` | Match at the framing level; partial-chunk assembly is exercised by the partial-reads test (`recv_max` 1 and 3 → 135 recv calls). |
| State machines | P2a (`p2a_srv_run`/`p2a_cli_run`) | `p2b_srv_*` / `p2b_cli_*` moved onto `P2bEnd`, same packet order and texts | Match; the tests pin the same ordinals. |
| Byte-exact exchange | P2a in-process exchange (`/tmp/midori/p2b/ref`) | Tests assert client→server 191 B sha256 `c6dc818c…4c54`, server→client 135 B sha256 `852320b0…3e3d` on both server and client side (`main.blood:157981-157993`) | Confirmed by the passing test. |
| Refusal / digest paths | `StarUniverseServer.cpp:2108-2266` | version 746 → rx `[0]` / tx `[1]`; digest mismatch → tx `[1,4]` | Match. |
| Two-process harness | — | Parent listens on `127.0.0.1:0` (`tcp_listen_localhost`), spawns the same test binary via `std.sys.spawn_io` with `BLOODBOUND_P2B_JOB` / `BLOODBOUND_P2B_REPORT`, waits up to 10 s for accept and 30 s for the child; child rejoins the client branch by env | Works in this run (5/5, suite 703/703, no hang). Loopback only. |
| Disconnect | `StarUniverseServer.cpp:2480-2560` (save context, send `ServerDisconnect`, drop client) | `p2b_srv_disconnect` | Match, with the reported Deferred items (ClientContextUpdate first, ServerInfo to remaining clients). |

## Silence / isolation

- The tests bind loopback only, spawn their own binary, and use no window, display, audio or external network. Everything ran under `SDL_VIDEODRIVER=dummy` + `SDL_AUDIODRIVER=dummy` through the machine lock; the spawned child inherits the dummy env.

## Deferred (as reported by the author, confirmed in the block header)

zstd stream compression, IPv6, several clients on one listener; the P2a Deferred list is unchanged (asset digest, celestial info, JSON profile vs EntityFactory, ChatProcessor/ClientContextUpdate, world servers).

## Notes (non-blocking)

- Ports are ephemeral (`tcp_listen_localhost(0u16)`), so parallel runs do not collide; the suite ran 703/703 on this machine.
- Not re-run by me: lint, release build, `playable.mjs`, preview, `check-comments`.

## Next step

No change requested for P2b.
