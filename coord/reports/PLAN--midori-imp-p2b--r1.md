# P2b — BLOO-53 — r1 (P2a session over real loopback TCP, one process per side)

Owner: BLOO-53 (particle-1). Wave: P2b. Draft parts only; ORC appends them to `main.blood`.
Status: **draft ready** — `blood check` ok, targeted `bloodbound.P2b` 5/5, 0 name collisions,
0 comment findings on both parts. P2a is already in `main.blood` (4e213f9), so the probe is
`main.blood` + the two P2b parts only.

## 1. What / where

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/p2b/parts/impl1.blood` | 508 | prefix `p2b_` / `P2b*` / `P2B_*` (31 definitions): `P2bEnd` socket transport, `P2bSrvOut`/`P2bCliOut` state machines, `p2b_srv_*`, `p2b_cli_*` |
| `/tmp/midori/p2b/parts/tests1.blood` | 430 | 5 tests `P2b …` (filter `-k bloodbound.P2b`) plus the probe/child harness |

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`.
No new repo files, no manifest change, no FFI. Depends on the P2a parts already in `main.blood`
(`P2aServer`, `P2aPlayer`, `p2a_ctx_*`, `p2a_salt`, `p2a_pass_hash`, `p2a_warp_intent`,
`p2a_bytes_eq`, `p2a_vec_has`, `pkt_*` codecs, `p2a_test_*` helpers) and on M25a/M25d
(`tcp_listen_localhost`, `tcp_connect_localhost`, `tcp_local_port`, `tcp_accept_nonblocking`,
`tcp_send_all`, `tcp_recv_chunk`, `tcp_wait_readable`, `tcp_close_opt`,
`std.sys.Poll`), all in `main.blood`.

Original read (same anchors as P2a, plus the socket layer): `core/StarSocket.cpp:164-296`
(writeData/readData loops), `game/StarNetPacketSocket.cpp:149-269` (sendPackets/receivePackets,
incomplete tail kept), `game/StarUniverseServer.cpp:2093-2370`, `:2480-2560`,
`game/StarUniverseClient.cpp:106-217`, `:224-245`.

### Transport (`P2bEnd`)

`P2bEnd { fd: std.os.Fd, sock: PktSocket, closed, recv_max, tx_all, rx_all, recvs }`.
`p2b_end_send` = `PktSocket.send_frame` -> `take_outgoing` -> `tcp_send_all`, and appends the
exact bytes to `tx_all`. `p2b_end_recv` = bounded wait (`tcp_wait_readable` in 200 ms slices up to
`timeout_ns`) then `tcp_recv_chunk(fd, recv_max)` -> `PktSocket.feed` -> `PktSocket.receive`,
appending the received chunk to `rx_all`. A zero-length chunk (EOF) marks the end closed.
`tx_all`/`rx_all` are the wire transcripts the tests hash.

The state machines are the P2a ones ported onto `P2bEnd` (same order, same payload writers, same
strings): `p2b_srv_run` -> `p2b_srv_login` -> `p2b_srv_accept` -> `p2b_srv_serve` ->
`p2b_srv_disconnect`; client `p2b_cli_run` -> `p2b_cli_after_connect` -> `p2b_cli_drain` ->
`p2b_cli_disconnect` -> `p2b_cli_wait_disconnect`. Only the link type changed.

### Two processes

The parent test listens on `127.0.0.1:0`, spawns a **second OS process** with
`std.sys.spawn_io` and accepts one connection. The child is the same test binary: a blood test
binary takes exactly one argument, its test index, so the parent passes its own
`std.os.args()[0]`; the child re-enters the same test body, sees `BLOODBOUND_P2B_JOB` in its
environment and takes the client branch (`p2b_test_is_child` -> `p2b_test_child_run`) instead of
spawning a grandchild. The job JSON carries the port, `recv_max`, requested protocol version,
digest hex, allow-mismatch flag, drop flag and the same JSON player profile P2a uses. The child
writes its own observations to `BLOODBOUND_P2B_REPORT` (temp dir) and exits 0; the parent asserts
on that report and on the child's exit code. `std.sys.Process.pid()` in the report proves the two
sides are different processes.

## 2. Comparison

| Item | Original | Blood (P2b) | Result |
|---|---|---|---|
| socket read/write | `StarSocket.cpp:164-296`, `StarNetPacketSocket.cpp:149-269` | `std.sys.Net.send/recv_upto` + `PktSocket.feed/receive` | equal model (real loopback TCP) |
| message order | P2a exchange table | identical, byte-identical streams (see §3) | equal |
| version gate | `StarUniverseServer.cpp:2119` | `p2b_srv_run` request_version != `protocol_version()` | equal |
| compression negotiation | `ProtocolResponse` compressed flag + `compression` name | client `legacy_server = !fr2.compressed`, name must be None/Zstd | equal (None) |
| asset digest | `StarUniverseServer.cpp:2180` | `p2b_srv_login` `p2a_bytes_eq(cc.digest, srv.assets_digest)` | equal |
| disconnect | `:2480-2560` | `p2b_srv_disconnect` (context saved, ServerDisconnect, drop) | equal minus Deferred |
| lost connection | `StarUniverseClient.cpp` "Disconnected due to connection lost" | EOF at the serve loop -> same reason | equal |

## 3. Control bytes compared with P2a

Reference = the wire transcripts of the P2a in-process link, captured in a separate probe
(`/tmp/midori/p2b/ref`: main.blood + a proxy that copies the P2a queues and logs every chunk):

| Direction | Bytes | sha256 (reference, hard-coded in the P2b tests) |
|---|---|---|
| client -> server (P2a) | 191 | `c6dc818c03d846aa3c1f9352a3067f9e27b7a87dfe4316e07f1906a56c764c54` |
| server -> client (P2a) | 135 | `852320b015dca659380f57e9f2d649b41d8e700dc6d41ca4508db6c7ab2b3e3d` |

The frames behind those transcripts are frames 1..9 of the P2a table (ProtocolRequest,
ProtocolResponse, ClientConnect, ConnectSuccess, UniverseTimeUpdate, Pause, ServerInfo,
ClientDisconnectRequest, ServerDisconnect).

P2b asserts, per direction and on **both** sides of the TCP wire:

- server `rx_all`/`tx_all` length 191/135 and the two sha256 values above (test 1, test 4);
- client `rx_sha`/`tx_sha` and `rx_len`/`tx_len` from the child report equal the same values
  (test 1), so the bytes that crossed the socket are the reference bytes exactly;
- the server's decoded ordinal lists `rx [0,13,14]`, `tx [1,3,7,11,12,2]` and the client's
  `sent [0,13,14]`, `got [1,3,7,11,12,2]` equal the P2a vectors;
- decoded fields: clientId 1, server uuid 16 B, celestial 1/1/8/xy_hi 3, universe time in
  [1234,1235), paused false, timescale 1.0, ServerInfo 1/8, disconnect reason "", warp `ship`.

## 4. Independent vectors

| Case | Input | Expected | Actual | Method |
|---|---|---|---|---|
| session | local profile, version 747 | accepted, clientId 1, warp ship, players_after 0, next_id 2, contexts 1 | matches | `P2b tcp loopback session` |
| session bytes | — | 191/135 B, P2a sha256 both sides | matches | hashes on `rx_all`/`tx_all` + child report |
| version | client asks 746 | server rx [0] tx [1], accepted false, reason "unsupported protocol version", next_id 1, clients 0, contexts 0; client reason "Join failed! Server does not support connections with protocol version 747", got [1] | matches | `P2b version refusal over tcp` |
| digest | remote, digest 0909 | server rx [0,13] tx [1,4], accepted false, reason = `srv.assets_mismatch_message`, next_id 1 | matches | `P2b digest and compression negotiation over tcp` |
| digest ok | remote, matching digest | accepted, streams equal the 135 B reference, client `legacy=0` (compressed ProtocolResponse, compression "None" accepted), paused false, timescale 1.0 | matches | same test |
| partial reads | client `recv_max=1`, server `recv_max=3` | 135 client recv calls for 135 bytes, >=60 server recv calls for 191 bytes, ordinals and hashes unchanged | matches (`recvs=135`, server `recvs>=60`) | `P2b partial reads over tcp` |
| mid-exchange drop | client closes right after ConnectSuccess | server rx [0,13], accepted, disconnected, reason "Disconnected due to connection lost", players_after 0, clients 0, contexts 1, next_id 2; client ok=1, got [1,3], disc "dropped" | matches | `P2b disconnect mid exchange over tcp` |
| port release | every case above | after the listener and both sockets close, `connect` to the same port is refused | `port_free` true in all 6 runs | `p2b_test_port_free` |

## 5. How the checks work

- **Partial reads**: `recv_max` is a field of `P2bEnd`; the partial-read test sets the child's
  chunk to 1 byte and the parent's to 3 bytes. `p2b_end_recv` loops `feed` + `receive` and only
  returns once a whole frame is assembled, so every frame is rebuilt from 1-byte TCP chunks; the
  ordinals, lengths and hashes prove the reassembly is lossless. `recvs` is asserted to be exactly
  135 (one per byte the client received).
- **Version refusal**: the client asks for protocol 746; the server answers `ProtocolResponse allowed=false`
  and returns before touching `next_id`, `clients` or `contexts` (all asserted unchanged), closes
  the socket; the client reports the original message. Port checked free afterwards.
- **Drop mid-exchange**: the child's `P2bCliArg.drop` makes it close the socket right after
  ConnectSuccess (no ClientDisconnectRequest). The server's serve loop gets EOF (`closed`), takes
  the `Disconnected due to connection lost` path, saves the context, drops the client
  (`players_after 0`, `clients 0`) and returns `disconnected`.
- **Port release**: `p2b_test_port_free` opens a fresh TCP connection to the listener port; a live
  listener would have accepted, so `connect` failing (`.None`) is the freed-port proof. The
  listener is closed immediately after `accept` and the accepted socket closes when the server
  state machine ends; both are asserted free in every case.

## 6. Commands

Probe `/tmp/midori/p2b/probe/`: `probe.blood` = `main.blood` (157 173 lines) + `impl1.blood` +
`tests1.blood`, with `package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from the repo.

```bash
cd /tmp/midori/p2b/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe"
bash $B "$C" check probe.blood                       # ok: check
bash $B "$C" test --engine native probe.blood -k 'bloodbound.P2b'
                                                     # picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0 (11.6 s)
bash $B "$C" test --engine native probe.blood -k 'bloodbound.P2a'
                                                     # picked=5 executed=5 passed=5 failed=0 (P2a unaffected)
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | ok: check |
| targeted `-k bloodbound.P2b` | 5/5 |
| targeted `-k bloodbound.P2a` | 5/5 |
| `grep -cE "p2b_\|P2b\|P2B_" main.blood` | 3, all inside P2a comments, no identifier |
| `bun scripts/check-comments.mjs` on both parts | 0 findings |
| `bun scripts/playable.mjs parts impl tests` | ok / ok |

No full suite, no lint, no release build (ORC runs them on integration). Tests are silent: only
loopback sockets, no window, no audio.

## 7. Injected / Deferred / Divergence

- **Injected**: the peer process re-runs its own test index because a blood test binary only
  accepts a test index argument; the child's report is a temp file, not a packet.
- **Deferred**: zstd stream compression (as in P2a), IPv6, more than one accepted client per
  listener, ClientContextUpdate before ServerDisconnect, ServerInfo to remaining clients, the
  2 s idle-server timeout path (only its EOF sibling is exercised).
- **Divergence**: `p2b_end_recv` gates availability with a bounded poll and then assembles the
  frame with blocking reads. Measured on this host: `std.sys.Poll.wait` takes the whole slice even
  when the socket is already readable (a 1-byte `recv_max` consumed exactly 200 ms per byte until
  the 2 s budget ran out), so charging that slice against the timeout made the partial-read case
  starve. A stalled peer mid-frame is therefore bounded by the `p2b_end_fill` chunk budget, not by
  the clock.

## 8. Next step

ORC appends `impl1.blood` + `tests1.blood` after the P2a parts, runs check / full suite / lint /
release. P3 can build on `P2bEnd` for a per-client socket; the two-process harness
(`p2b_test_run_case`) is reusable for a second client.
