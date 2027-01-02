# P6a — BLOO-81 — r1 (two players in one world: server + two client processes)

Owner: BLOO-81 (particle-1). Wave: P6a. Draft parts only; ORC appends them to `main.blood`.
Status: **draft ready** — `blood check` ok, targeted `bloodbound.P6a` 3/3, full probe suite
809/809, 0 name collisions, 0 comment findings on both parts.

## 1. What / where

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/p6a/parts/impl1.blood` | 1197 | prefix `p6a_` / `P6a*` / `P6A_*` (93 definitions): P6a server state with per-client worlds, single-connection P2a login, world/entity/sector queue, chat/tile/interact handlers, P3s client loop with position deltas, scripts, report helpers |
| `/tmp/midori/p6a/parts/tests1.blood` | 372 | 3 tests (`-k bloodbound.P6a`): `P6a two process world packets`, `P6a three process coop world`, `P6a interpolation reference tolerance` |

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`.
No repo files changed, no manifest change, no FFI. Depends on symbols already in `main.blood`:
P2a/P2b (`P2aServer`, `ClientConnectWire`, `P2bEnd`, `p2b_end_*`, `p2b_next`, `p2b_test_*`),
P3a-1/3 (`P3tGrid`, `P3sSrv`, `P3sCli`, `p3s_srv_*`, `p3s_cli_*`, `p3s_cs_*`), P3b-1 (`p3m_pos_*`),
P3x (`p3x_*` helpers not used directly), ChatProcessor (`chatcp_*`), packet codecs (`pkt_*`).

Original read:
- `game/StarNetPackets.hpp:29-137` (PacketType ordinals), `game/StarUniverseServer.cpp:1933-1935`
  (ChatSend → pendingChat), `:1336-1342` (Broadcast/Party/Local dispatch), `:758-778`
  (sendPendingChat), `:2093-2370` (acceptConnection), `:2480-2560` (doDisconnection),
  `game/StarWorldServer.cpp:459-530` (start/state/ModifyTileList), `:621-640`
  (EntityInteract / EntityInteractResult), `:1267-1275` (`applyTileModifications`),
  `:2356-2371` (pending sectors/TileUpdate), `:2399-2449` (queueUpdatePackets),
  `:2554-2561` (queueTileUpdates), `game/StarWorldClient.cpp:948-1009`
  (handleIncomingPackets), `:1755-1788` (queueUpdatePackets), `:2052-2075` (initWorld),
  `:1354-1368` (timers), `game/StarInterpolationTracker.hpp:7-37` / `.cpp:7-66`
  (default config: interpolation disabled, extrapolationHint 0, lead 0).
- Blood reuse: P2a login `main.blood:156440-157500`, P2b TCP `main.blood:157509-158470`,
  P3a-3 world `main.blood:160650-161760`, P3b-1 position deltas `main.blood:169738-169836`,
  P3a-1 grid `main.blood:158458-158790`, ChatProcessor `main.blood:53403-53920`.
- Reports: `PLAN--midori-imp-p2a--r1.md`, `PLAN--midori-imp-p2b--r1.md`,
  `PLAN--midori-imp-p3b1--r1.md`.

## 2. Live 3-process run (server + A + B, separate journals)

Processes: parent = server; child A pid 36096; child B pid 33180 (from the run reports).
Each side wrote its own journal (`bloodbound-p6a3-server.log`, `-A.log`, `-B.log`); files are
copied to `~/.capy/artifacts/captain-midori/logs/p6a-coop/`.

Connection and world packet types (ordinals = PacketType; server log `srv-rx`/`srv-tx`):
- login: C→S `0` ProtocolRequest, `13` ClientConnect; S→C `1` ProtocolResponse, `3` ConnectSuccess,
  `7` UniverseTimeUpdate, `11` Pause, `12` ServerInfo (shared prefix, 191/135 bytes per P2b).
- world: S→C `21` WorldStart, `25` CentralStructureUpdate; C→S `48` WorldStartAcknowledge.
- sector: S→C `26` TileArrayUpdate 32×32 (18392 bytes, 1024 NetTiles) once per client
  (`srv-tx:A:26:18392`, `srv-tx:B:26:18392`; client `chunks=1`).
- entity create: C→S `50` own player (28/30 bytes: A `-65536`, B `-131072`); S→C `50` twice per
  client (NPC `1` and the peer player):
  `entity.create:1:1:7:18:16`, `entity.create:1:-131072:9:16:16`,
  `entity.create:2:1:7:18:16`, `entity.create:2:-65536:9:16:16`.
- entity update: `51` every client tick in both directions (server rx 9 per client, server tx 12
  update-set packets to A: 2 per tick for the two foreign connections, +1 for chat/disconnect
  tail; see per-type counts below).
- entity delete: S→C `52` for the NPC at step 8: `destroy.npc:1:1`, `destroy.npc:2:1`;
  both clients log `entity.destroy:1:false`, `npc_removed=1`.

Per-type server journal counters (3-process run; world phase only, login 5 tx / 2 rx per client
are included in the peer totals):

| direction | 21 | 25 | 26 | 50 | 51 | 52 | 27 | 54 | 6 | 2 |
|---|---|---|---|---|---|---|---|---|---|---|
| S→A tx | 1 | 1 | 1 | 2 | 12 | 1 | 1 | 1 | 4 | 1 |
| C→S A rx | 48=1 | 50=1 | 51=9 | 46=9 | 53=1 | 39=1 | 18=2 | 14=1 | | |

B is symmetric: rx_count 47 = server `srv-tx:B` 42 + 5 login; tx_count 35 = server `srv-rx:B` 33
+ 2 login; A rx_count 48 = 43 + 5, tx_count 36 = 34 + 2 (asserted exactly in the test).
Client ids 1 (A, uuid `aa00…ddee`, name Alpha) and 2 (B, uuid `bb00…ddee`, name Beta) are distinct.

### Entity states before / after the confirmed update

Tolerance and comparison moment were fixed before the run in the parts:
`P6A_POS_TOL = 0.0`, `P6A_INTERP_LEAD_US = 0` (reference `InterpolationTracker` default config:
`interpolationEnabled=false`, `extrapolationHint=0`, `interpolationLeadTime()=0`,
`StarInterpolationTracker.cpp:7-66`; `WorldStart.interp=false` on both clients, reports
`interp_enabled=0`, `interp_lead_us=0`). Comparison moment: after the `EntityUpdateSet` carrying
version `v8` is applied by each client and before server step 8's snapshot; final client reports
after clock 9 repeat the same state.

| Entity | server before (`srv.pos`) | client A sees | client B sees | server after (`snap:step:8`) |
|---|---|---|---|---|
| A player `-65536` | 16,16 | own 21.5,16 | peer 21.5,16 | `snap:step:8:id:-65536:x:21.5:y:16` |
| B player `-131072` | 16,16 | peer 24,16 | own 24,16 | `snap:step:8:id:-131072:x:24:y:16` |
| NPC `1` | 18,16 | seen 18,16 | seen 18,16 | `snap:step:8:id:1:x:18:y:16` (then destroyed) |

Position lines: `srv.pos:1:-65536:20:16`, `srv.pos:2:-131072:24:16` after tick 2 updates;
client logs `pos:2:-131072:24:16` (A), `pos:1:-65536:20:16` then `pos:1:-65536:21.5:16` (B);
A report `own_x=21.5 own_y=16 peer_id=-131072 peer_x=24 peer_y=16`; B `peer_id=-65536
peer_x=21.5 peer_y=16`. `A и B видят друг друга`: EntityCreate `-131072` in A's log,
`-65536` in B's log.

Chat exchange: A sends `hello from A`, B `hello from B` (mode 0 → `chatcp_broadcast`).
Both reports contain `m2|Alpha|hello from A` and `m2|Beta|hello from B`.
Allowed command: A sends `/ping` → handler rule returns `m4|server|pong from server`
(A `cmd_results=pong from server`). B sends `/nope` → handled, no response (`cmd_results=`
empty on B) — shows the command gate.
Tile change: A `ModifyTileList` (39) at `(17,17)` fg 101 → server `srv.tile:1:17:17:101`,
`TileUpdate` (27) 22 bytes to both; both reports `tile_fg=101 tile_seen=1` and logs
`tile:17:17:101`.
Same entity interaction: both send `EntityInteract` (53) targeting id `1`
(`srv.interact:1:-65536:1:1`, `srv.interact:2:-131072:1:2`) and get
`EntityInteractResult` (54): A `1:1:-65536`, B `1:1:-131072`.
Disconnect: both `ClientDisconnectRequest` (14) → `ServerDisconnect` (2); server world map
empty (`em_size == 0`), `fin.step=9`, `fin.inter_seq=2`, `fin.npc_alive=false`.

### 2-process run (server + one client)

`P6a two process world packets`: same exchange with one child: server→client types include
`21` WorldStart, `25` CentralStructure, `26` TileArray, `50` EntityCreate (NPC), `52`
EntityDestroy (NPC), `27` TileUpdate, `54` InteractResult, `6` ChatReceive, `2`
ServerDisconnect; client→server includes `0`, `13`, `48`, `50`, `51` (9), `18` (2), `39`,
`53`, `14`. Client report `rx_count=38` (= server tx 33 + login 5), `tx_count=36`
(= server rx 34 + login 2); `npc_seen=1`, `npc_removed=1`, `tile_fg=101`,
`cmd_results=pong from server`, `snap:step:8:id:1:x:18:y:16`, `snap:step:8:tile:101`.

## 3. Comparison

| Item | Original | Blood (P6a) | Result |
|---|---|---|---|
| Packet ordinals | `StarNetPackets.hpp:29-137` | `P6A_PT_*` constants match the enum | equal |
| Login on the same connection | `StarUniverseServer.cpp:2093-2370` | `p6a_srv_login` / `p6a_cli_session` run P2a frames then world frames on one TCP connection | equal model (Injected multiplex) |
| World start | `StarWorldServer.cpp:284-369`, `StarWorldClient.cpp:2052-2075` | `p3s_srv_connect` + `p3s_cli_start` | reused |
| Sector delivery | `StarWorldServer.cpp:2356-2371` | pending sectors on `WorldClientStateUpdate`, 32×32 `TileArrayUpdate` | reused |
| Entity create/replicate | `StarWorldServer.cpp:2399-2449` | `p6a_queue_entities` creates missing tracked entities and writes position deltas per `for_connection` | equal for monitored entities |
| Entity update | `StarWorldClient.cpp:1755-1788` | `p6a_cli_tick` writes 8-byte `p3m_pos_write` deltas for master entities | equal |
| Entity destroy | `StarWorldServer.cpp:2625-2647` | `wsv_remove_entity` at step 8 → `EntityDestroy` to tracking clients | equal |
| Chat | `StarUniverseServer.cpp:1933-1935,1336-1342,758-778` | `chatcp_broadcast` / `chatcp_pull_pending` on every tick and on send | equal model |
| Tile modify | `StarWorldServer.cpp:459-530,2554-2561` | PlaceMaterial applied to `P3tGrid`, `TileUpdate` to active-sector clients | PlaceMaterial path only |
| Interaction | `StarWorldServer.cpp:621-640` | server-owned target `1` answers `InteractAct` result to requester | equal for server-space target |
| Interpolation lead | `StarInterpolationTracker.cpp:7-66` | default config lead 0, hint 0; `P6A_POS_TOL=0` | equal |

Injected: child re-enters the same test via `BLOODBOUND_P6A_JOB` (P2b pattern); login is the
local/loopback path (`administrator=true`, no digest/handshake — P2a/P2b cover those); positions
are the P3b-1 f32×2 codec; chat uses the ChatProcessor value model; tile edit applies the
PlaceMaterial branch; interaction result is a deterministic `InteractAct(typ=1, data={"source","seq"})`;
journals are temp files, not protocol packets; `BLOODBOUND_P6A_DIR` only redirects logs for
collection (default temp_dir).
Deferred: zstd stream compression; Universe/World split; client simulation/animation; tile
collision freshening after edits; TileModificationFailure and permission variants; entity
scripts/damage; >2 clients; reconnect/P6b.
Divergence: tile edit has no material/liquid/mod validation and no overlap check; local chat
mode uses an empty channel name; interact result data is synthetic; interpolation smoothing is
disabled because the reference default is disabled.

## 4. Independent recomputations (asserted in tests1.blood)

| Input | Expected | Blood actual | Method |
|---|---|---|---|
| 2-process login | cid 1, rx `[0,13]`, tx `[1,3,7,11,12]` | matches | `P6a two process world packets` |
| 2-process packet classes | world 21/25, sector 26, create 50, update 51, destroy 52, tile 27, interact 54 | present with counts above | server type list |
| 2-process cross counts | client rx 38 = server tx 38; tx 36 = server rx 36 | matches | report vs server counters |
| 3-process ids | cid A=1 B=2, uuids `aa00…`/`bb00…`, entities `-65536`/`-131072` | matches | server peers + reports |
| 3-process mutual visibility | A sees `-131072`, B sees `-65536` | matches | `entity.create` logs |
| 3-process movement | server/A/B agree: `-65536` 21.5,16; `-131072` 24,16 | matches | `snap:step:8` + reports, tol 0 |
| 3-process chat | both reports contain `hello from A`, `hello from B` | matches | reports |
| allowed command | A `pong from server`, B `/nope` no result | matches | reports |
| tile change | server and both clients fg 101 at (17,17) | matches | `srv.tile`, `tile:17:17:101` |
| shared entity interaction | 2 interacts to id 1, 2 results | matches | `srv.interact`, `inter_results` |
| destroy | NPC 1 removed on both clients, `npc_removed=1` | matches | logs/reports |
| cross counts | A rx 48/tx 36, B rx 47/tx 35 equal server totals | matches | reports vs `n_rx`/`n_tx` |
| interpolation reference | default config lead 0; configured `stepLead=6` lead 0.1; tol 0 exact | matches | `P6a interpolation reference tolerance` |
| server snapshot | `step:8:id:-65536:x:21.5:y:16`, `-131072:24,16`, `1:18,16`, `tile:101` | matches | `fin.snaps` |

## 5. Commands (probe, lock wrapper, compiler 0.0.30)

Probe `/tmp/midori/p6a/probe/`: `probe.blood` = `main.blood` (174 473 lines, sha256
`05bc50aa008fb77dc3c689f24c94b283260923277a830a91000476ad7ba693be`) + `impl1.blood` +
`tests1.blood` = 176 042 lines; `package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied.

```bash
cd /tmp/midori/p6a/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
bash $B "$C" check probe.blood
bash $B "$C" test --engine native probe.blood -k 'bloodbound.P6a'
bash $B "$C" test --engine native probe.blood
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | ok: check |
| targeted `-k bloodbound.P6a` | picked=3 executed=3 passed=3 failed=0 skipped=0 refused=0 (33.6 s) |
| full suite solo | picked=809 executed=809 passed=809 failed=0 skipped=0 refused=0 (118.9 s) |
| collisions `grep -cE "p6a_\|P6a\|P6A_" main.blood` | 0 |
| `bun scripts/check-comments.mjs` on both parts | exit 0, 0 findings |
| `bun scripts/playable.mjs parts impl1.blood tests1.blood` | ok / ok |

Reproduce the live logs: rerun the targeted test with `BLOODBOUND_P6A_DIR=<dir>`; without it
the journals go to `std.sys.temp_dir()` and are copied to the artifacts `logs/p6a-coop/` for
this run. Tests are silent: loopback sockets only, no window, no audio, no user profile.

## 6. Deferred / risks

- The server world is single-sector in practice (window 16×16 around `(16,16)`), no map
  transition; P3b/P6b own multi-sector/reconnect.
- Chat delivery/pull happens on the server tick and immediately after a ChatSend; `mode 1`
  local channel is empty in this harness.
- Interpolation is disabled per the reference default; the tolerance check is exact position
  equality. A non-zero lead-time comparison is not exercised in the live run (only the
  reference formula in the unit test).
- The pending-frame queues on both sides are required for coalesced TCP reads (first run lost
  frames without them); kept in `P6aSrvSt.pend_a/pend_b` and `P6aCliSt.pending`.

## 7. Next step

ORC appends `impl1.blood` + `tests1.blood` at the end of `main.blood`, runs check/full
suite/lint/release and hands to VER. P6b can reuse the P6a server state, peer table and scripts
for mod replay, late join, connection drop and server restart.
