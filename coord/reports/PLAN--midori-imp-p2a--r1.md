# P2a — BLOO-51 — r1 (local server + client session in one process)

Owner: BLOO-51 (particle-1). Wave: P2a. Draft parts only; ORC appends them to `main.blood`.
Verdict: **draft ready** — `blood check` ok, targeted `bloodbound.P2a` 5/5, 0 name collisions,
0 comment findings on both parts.

## 1. What / where

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/p2a/parts/impl1.blood` | 866 | prefix `p2a_` / `P2a*` / `P2A_*` (73 names): in-process link, player profile load, client context store, server state machine, client connect/disconnect, session runner |
| `/tmp/midori/p2a/parts/tests1.blood` | 209 | 5 tests `P2a …` (filter `-k bloodbound.P2a`) |

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`.
No new repo files, no manifest change, no FFI.

Original read: `game/StarUniverseServer.cpp:2093-2370` (acceptConnection: 2113 legacy flag,
2119 version gate, 2150 ClientConnect, 2176-2178 local login rule, 2180 digest, 2190 species,
2195-2222 account handshake, 2254 duplicate uuid, 2265 max players, 2294 ConnectSuccess batch,
2313-2356 warp selection, 2358-2362 ServerInfo), `:2480-2560` (doDisconnection: 2549
ClientContextUpdate, 2552 ServerDisconnect), `:360-363` (clientWarpPlayer),
`game/StarUniverseClient.cpp:106-217` (connect: 134-138 refusals, 166-172 ClientConnect,
178-189 handshake, 191-212 ConnectSuccess), `:224-245` (disconnect),
`:1004-1038` (UniverseTimeUpdate/ServerDisconnect/Pause/ServerInfo handling),
`game/StarUniverseConnection.cpp:49-172` (push/pull/send/receive queues),
`game/StarNetPackets.hpp:29-137` (PacketType ordinals), `game/StarNetPackets.cpp:211-247`
(ProtocolRequest/Response), `:426-478` (ClientConnect, ClientDisconnectRequest, HandshakeResponse),
`game/StarServerClientContext.cpp:404-423` (loadServerData/storeServerData keys),
`game/StarPlayerTypes.cpp:33-43` (ShipUpgrades(Json) field names), `game/StarPlayerStorage.cpp:19-98,:242-258`,
`game/StarWarping.cpp:75-94,177-186,229-231`.
Blood reuse: `PktSocket`/`ds_frame_mode` (main.blood:14477-14584), `pkt_protocol_response_*`
(8858-8876), `pkt_disconnect_*` (8872-8877), `pkt_handshake_*` (8878-8889), `pkt_universe_time_*`
(8890-8895), `pkt_pause_*` (8896-8909), `pkt_server_info_*` (8910-8922), `pkt_connect_failure_*`
(28356-28357), `pkt_client_disconnect_req_*` (28492-28493), `pkt_connect_success_*` (29450-29454),
`pkt_client_connect_*` / `ClientConnectWire` / `ShipUpg` / `BytesMaybeWire` (30291-30390),
`plog_from_json` (57256), `sha256_digest` (33407), `netcompat_*` (22916-22945).

### Transport and threads

- Link: one `std.sync.Channel<Vec<u8>>` per direction, the peer holds the matching `Sink`
  (`p2a_link`). One queue item is one `PktSocket.send_frame` byte string; the receiver does
  `recv_timeout` → `PktSocket.feed` → `PktSocket.receive`, so framing, partial reads and
  zlib packet compression are exactly the P2b wire format.
- `p2a_session` spawns two real OS threads (`std.sys.Thread.spawn`, default `Threads.Live`):
  `p2a_srv_run` (server) and `p2a_cli_run` (client), then joins both. Server thread is spawned
  first; the client thread talks to it only through the queues (no shared memory).
- Termination: the client sends `ClientDisconnectRequest`, the server answers `ServerDisconnect`,
  both call `p2a_end_close` (`Sink.close` + `Channel.close` + release of the linear handles) and
  return; both threads are joined. Every blocking receive has a bound (`wait_ns` = 2 s,
  `P2A_DRAIN_NS` = 100 ms), so a protocol mistake ends the thread with a `timeout`/`closed`
  status instead of a hang. `p2a_session` closes both ends if a spawn fails.

### Exchange (local session, ordinals = PacketType)

| # | direction | type | payload (existing pkt_* codec) |
|---|---|---|---|
| 1 | C→S | 0 ProtocolRequest | u32be 747, frame compressed (compression Enabled) |
| 2 | S→C | 1 ProtocolResponse | allowed bool + `{"compression":"None","openProtocolVersion":21}`, frame compressed |
| 3 | C→S | 13 ClientConnect | digest, allowAssetsMismatch, uuid, name, species, WorldChunks, ShipUpgrades, introComplete, account, info `{"brand":"OpenStarbound","openProtocolVersion":21}` |
| 4 | S→C | 3 ConnectSuccess | clientId vlq, serverUuid (16 B), CelestialBaseInformation |
| 5 | S→C | 7 UniverseTimeUpdate | vf 0.05 |
| 6 | S→C | 11 Pause | paused bool + timescale f32be |
| 7 | S→C | 12 ServerInfo | players u16be, maxPlayers u16be |
| 8 | C→S | 14 ClientDisconnectRequest | 0 byte |
| 9 | S→C | 2 ServerDisconnect | reason Vlq string (`""`) |

Remote (`remote = true`) adds 5 HandshakeChallenge (salt bytes) → 15 HandshakeResponse
(sha256(password+account+salt)) before 3, and rejects with 4 ConnectFailure (reason string):
assets digest mismatch ("Server assets do not match client assets." / "Client assets do not match
server assets."), "Unknown ship species", "No such account '<acc>' or incorrect password",
"Anonymous connections disallowed", "Duplicate player UUID", "Max player connections",
"connect timeout", "Expected HandshakeResponsePacket.". Local (`remote = false`) mirrors the
original `if (!remoteAddress) administrator = true` rule: no digest/species/account checks,
administrator true, straight to ConnectSuccess. A version mismatch (747 vs 746) gets
ProtocolResponse allowed=false and the client returns "Join failed! Server does not support
connections with protocol version 747" (StarUniverseClient.cpp:135-137).

### Player data load

- Client side: `p2a_player_load(profile_json)` → `P2aPlayer { uuid (32 hex → 16 B), name, species,
  intro_complete (via `plog_from_json` on the `log` object), upgrades (ShipUpgrades(Json) key
  names shipLevel/maxFuel/crewSize/fuelEfficiency/shipSpeed/capabilities),
  ship_chunks ([{key hex, val hex|null}]), account, password }`. The value fills ClientConnect
  (StarUniverseClient.cpp:166-172).
- Server side: on accept the server loads the per-uuid client context
  (`p2a_ctx_lookup` + `p2a_ctx_from_json`, keys shipCoordinate/systemLocation/isAdmin/team/
  reviveWarp/returnWarp, StarServerClientContext.cpp:404-423); a missing or malformed entry is
  ignored (loaded_ctx=false, defaults) like the original catch-and-ignore in acceptConnection.
  On disconnect the context is written back (`p2a_ctx_put`) with
  `reviveWarp = {"world":"ClientShipWorld:<uuid hex>","target":null}` (doDisconnection
  `setPlayerReviveWarp(WarpToWorld(ClientShipWorldId(uuid)))`). Session 2 of the main test proves
  the load: `loaded_ctx=true`, warp target `revive` instead of `ship`, store still 1 entry.

### Injected / Deferred / Divergence

- **Injected**: (a) the queue link replaces the TCP socket; (b) assets digest + CelestialBase-
  Information (`p2a_srv_new`) stand in for Root databases; (c) post-login warp target is a tag
  `ship` / `revive` / `default` / `intro:<instance>` recorded on the client context instead of a
  PlayerWarp into a world server, so P3 gets nothing from it; (d) the test character is a JSON
  profile instead of EntityFactory disk saves; (e) password salt = first 16 bytes of
  sha256("p2a-salt:<seed>") instead of secureRandomBytes; (f) config strings (mismatch messages,
  requireLatestVersion text).
- **Deferred**: ChatProcessor connectClient/disconnectClient; ClientContextUpdate before
  ServerDisconnect and in general; zstd stream compression (name accepted, no stream);
  shipworld binary chunks; world servers, warp delivery, clientFlyShip; ban list
  (isBannedUser); ServerInfo to remaining clients (one connection per session, path kept);
  ClientConnectPacket legacy/netRules read gates (the `legacy` flag is threaded but only the
  non-legacy path is exercised).
- **Divergence**: wrong-packet join errors carry the numeric type instead of PacketTypeNames;
  an admin duplicate UUID drops the old client record without sending it a ServerDisconnect
  (no second connection exists in this session model); `setAdmin(false)` for non-admins only
  (fresh context isAdmin is false anyway).

## 2. Comparison

| Item | Original | Blood (P2a) | Result |
|---|---|---|---|
| worker queues | `UniverseConnection` send/receive lists + mutex, `UniverseConnectionServer` threads StarUniverseConnection.cpp:49-172 | `std.sync.Channel`/`Sink` per direction, one item per framed write | equal model (Injected link) |
| local login | `if (!remoteAddress) administrator = true` StarUniverseServer.cpp:2177-2179 | `remote == false` → administrator, no remote checks | equal |
| version mismatch | ProtocolResponse allowed=false + client message :135-137 | same | equal |
| remote checks order | requireLatest → digest → species → account/anonymous → ban → duplicate → max players :2167-2250 | same minus ban (Deferred) | equal order |
| account handshake | challenge salt, sha256(pw+acc+salt) :2193-2218 | deterministic salt, same hash | equal hash, Injected salt |
| ConnectSuccess/time/Pause/ServerInfo order | :2294-2305, :2358-2362 | same bytes | equal |
| client connect order | :117-217 | same | equal |
| disconnect | `ClientDisconnectRequest` → doDisconnection → ServerDisconnect → remove → ServerInfo others :2480-2560 | same, ClientContextUpdate Deferred | equal minus Deferred |
| pause decode length | netRules legacy | pause read gated on `legacy_rules` | equal |

## 3. Independent vectors (asserted in tests1.blood)

| Input | Expected | Blood actual | Method |
|---|---|---|---|
| profile | uuid 00112233…ff, name P2a Tester, human, intro true, upgrades 2/400/1/1.25/3, caps 2, chunks 2 (1 absent) | all fields match | `p2a_player_load` asserts |
| profile with 1-byte uuid / no log | rejected (`None`) | `None` | asserts |
| session 1 | server rx [0,13,14], tx [1,3,7,11,12,2]; client sent [0,13,14], got [1,3,7,11,12,2]; clientId 1; warp `ship`; loaded_ctx false; disconnected; players_after 0; next_id 2 | matches | asserts |
| session 1 client fields | server uuid + celestial equal server's; time ≈1234.5; paused false; timescale 1.0; ServerInfo 1/8; disconnect reason "" | matches | asserts |
| session 2 (same server, store) | clientId 2; loaded_ctx true; warp `revive`; store still 1 entry; next_id 3 | matches | asserts |
| request version 746 | server rx [0] tx [1]; accepted false; next_id 1; client reason + got [1] | matches | asserts |
| remote: bad digest | server tx [1,4], rx [0,13]; client reason = server mismatch message | matches | asserts |
| remote: allow mismatch, client refuses | client reason = client mismatch message | matches | asserts |
| remote: anonymous disallowed / allowed | "Anonymous connections disallowed" / accepted | matches | asserts |
| remote account tester/hunter2, admin | rx [0,13,15,14]; tx [1,5,3,7,11,12,2]; client sent [0,13,15,14], got [1,5,3,7,11,12,2] | matches | asserts |
| remote account tester/wrong | tx [1,5,4]; reason "No such account 'tester' or incorrect password" | matches | asserts |
| remote max_players 0 | "Max player connections" | matches | asserts |
| ctx JSON | default valid; 1-key, null, isAdmin string rejected; put replaces | matches | asserts |
| warp intent | ship / intro:human_intro / revive / default | matches | asserts |

## 4. Commands (probe, lock wrapper, compiler 0.0.28)

Probe `/tmp/midori/p2a/probe/`: `probe.blood` = `main.blood` (154 858 lines) + impl + tests
(157 170 lines), `package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from the repo
(manifest already has `p14_gl_*`).

```bash
cd /tmp/midori/p2a/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe"
bash $B "$C" check probe.blood                 # ok: check (17 s)
bash $B "$C" test --engine native probe.blood -k 'bloodbound.P2a'
                                               # picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | ok: check |
| targeted `-k bloodbound.P2a` | 5/5 (5 executed) |
| collisions `grep -cE "p2a_\|P2a" main.blood` | 0 |
| `bun scripts/check-comments.mjs` on both parts | 0 findings |
| `bun scripts/playable.mjs parts impl tests` | ok / ok |

No full suite, no lint, no release build (ORC runs them on integration). Five tests:
`P2a session connect disconnect repeat`, `P2a protocol version refusal`,
`P2a remote login checks and account handshake`, `P2a context store and malformed context fallback`,
`P2a greet warp selection (injected world seam)`.

## 5. Deferred / risks

- Real TCP and separate processes stay P2b; `p2a_link` is the single seam to replace.
- World substitution is Injected only: no PlayerWarp is sent, so nothing here counts for P3.
- Duplicate-UUID admin replacement has no second connection to notify.
- Idle-server timeout path ("Disconnected due to connection lost") is implemented but not tested
  (would cost a 2 s wait).

## 6. Next step

ORC appends `impl1.blood` + `tests1.blood` to `main.blood`, runs check/full suite/lint/release,
and hands to VER; P2b swaps `p2a_link` for loopback TCP and reuses the same messages.
