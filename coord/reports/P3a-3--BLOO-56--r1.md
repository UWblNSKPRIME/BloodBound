# P3a-3 — BLOO-56 — r1 (sector bring-up: WorldServer/WorldClient over the P2a session and E220h)

**Verdict: draft ready** — `blood check` ok, targeted `bloodbound.P3s` 5/5 (plus `bloodbound.P2a` 5/5 in the same probe),
0 name collisions, 0 comment findings on both parts. Wave scope of `coord/reports/PLAN--orc-p3--r1.md` §P3a-3:
sector request, chunk delivery on connect, player spawn, `UniverseTimeUpdate` as the tick source.

## 1. What / where

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/p3a3/parts/impl1.blood` | 1101 | prefix `p3s_` / `P3s*` / `P3S_*` (86 definitions): wire ordinals, client world state + delta, `writeNetTile`/net-tile inverse, E220h seam callbacks, `P3sSrv` session (connect / handle / tick / disconnect), `P3sCli` (start / tick / packet handling), P2aEnd pump + `p3s_session` |
| `/tmp/midori/p3a3/parts/tests1.blood` | 293 | 5 tests `bloodbound.P3s …` + 6 `p3s_t_*` helpers |

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`. No new repo files,
no manifest change, no FFI. Depends on the integrated E220h (`wsv_*`, `wcl_*`), P2a (`P2aEnd`, `p2a_link`,
`p2a_end_send/recv/close`, `p2a_session`, `P2aPlayer`, `p2a_player_load`, `p2a_ctx_*`), P3a-1 (`P3tGrid`,
`p3t_prepare_tile`, `p3t_chunk_*`, `p3t_grid_*`), E79/E80 (`ServerTile`, `NetTile`, `nt_write/read`),
`ws_sector_*` geometry, `pkt_world_start_*`, `pkt_world_stop_*`, `pkt_central_structure_*`,
`pkt_tile_array_*`, `pkt_world_client_state_*`, `pkt_world_start_ack_*`, `pkt_entity_create_*`,
`pkt_entity_update_set_*`, `pkt_entity_destroy_*`, `pkt_step_update_*`, `pkt_universe_time_*`.

Original read: `StarWorldServer.cpp:284-369` (addClient: WorldStartPacket fields, playerStart),
`:371-417` (removeClient: connection entities + WorldStop "Removed"), `:459-489` (WorldStartAcknowledge
gate, WorldClientStateUpdate → active/pending sectors), `:553-564` (SpawnEntity gate),
`:646-692` (EntityCreate/UpdateSet/Destroy), `:981-1096` (update, net cache clear, pendingForward reset),
`:2328-2449` (queueUpdatePackets: StepUpdate, TileArrayUpdate per pending sector, entity pass),
`:2568-2587` (writeNetTile), `:3032-3049` (monitoringRegions over entity bounds);
`StarWorldClient.cpp:948-1009` (world start/stop/entity handlers), `:1320-1395` (update/timers/entity pass),
`:1619-1635` (addEntity, SpawnEntity for ClientSlaveOnly), `:1755-1788` (queueUpdatePackets),
`:2052-2075` (initWorld: ack, main player in the client id space), `:2244-2253` (notifyEntityCreate);
`StarWorldClientState.cpp:58-92` (monitoringRegions, writeDelta/readDelta);
`StarUniverseServer.cpp:858-870` (sendClockUpdates), `StarUniverseClient.cpp:1004-1005` (clock set);
`StarNetPackets.hpp:29-137` (PacketType ordinals), `StarNetPackets.cpp:563-603,655-678,963-998`.

Blood: `main.blood` E220h 115668-119337, P2a 156097-157186, P2b 157186-158110, P3a-1 158112-158790,
packet codecs 8941-8946, 28358-28660, 30464-30590.
Wiki/reports: `coord/reports/PLAN--orc-p3--r1.md`, `wiki/m26a-sector-tile-grid.md`,
`coord/reports/PLAN--midori-imp-p2a--r1.md`, `coord/reports/PLAN--midori-imp-p2b--r1.md`,
`coord/reports/E220-T1--midori-ver-drafts--r4.md`.

### Flow implemented

- **Sector request.** World client state (`P3sClientState`) holds window, player id, presence ids and the
  last-written copies; `p3s_cs_monitoring_regions` is `StarWorldClientState.cpp:58-78` (padded window,
  window-sized region around the player bounds, padded presence bounds). `p3s_cs_write_delta` writes only
  changed elements (`u8 count` + tagged window `i32be x4` / player `vlq_i` / presence `vlq_i*`) and bumps the
  version; `p3s_cs_read_delta` rejects an unknown tag or a short payload. The client sends it as
  `WorldClientStateUpdate` (46) every `state_every` ticks; the server ignores it until
  `WorldStartAcknowledge` (48) arrived (`ignore:not-started`), then recomputes active sectors over the
  client's monitoring regions (`ws_sectors_for_region`) and queues only the sectors that were not active
  before (`p3s_sector_diff` → pending).
- **Chunk delivery.** `p3s_srv_tick` sends, per connection: `UniverseTimeUpdate` (7) on the clock interval,
  `StepUpdate` (61), one `TileArrayUpdate` (26) per pending sector (min = sector corner, 32×32 or the clamped
  edge size, y-major `NetTile` from `p3s_net_tile`), then the E220h entity packets. A pending sector that
  is not loaded yet is filled through `p3s_fill_sector` (P3a-1 `p3t_prepare_tile` / `wlt_block_info` per
  tile, chunk loaded once) and its `NetTile` array is read off the grid. Pending is cleared after the send,
  so a second tick without a new request sends no tiles; a moved window delivers only the new sectors.
  The client (`p3s_cli_apply_tiles`) decodes the array into its own `P3tGrid` chunk.
- **Player spawn.** `p3s_cli_start` answers `WorldStart` with `WorldStartAcknowledge`, spawns the main player
  as `Master` through `wcl_add_entity` in the client entity space (`wsv_conn_space` → first id `-client_id*65536`,
  `-65536` for client 1), which yields an `EntityCreate` (50) packet; `p3s_cli_start` also sets the client
  state player id and centers the window on `playerStart`. The server applies the create through
  `wsv_handle_entity_create` (client-space check, `init Slave` with origin = the connection); server-added
  entities (`p3s_srv_add_entity` → `wsv_add_local`) reach the client through `wsv_queue_update_packets`
  (`EntityCreate`/`EntityUpdateSet`/`EntityDestroy`), applied by `wcl_handle_entity_*`.
- **Ticks.** No wall clock: `p3s_srv_tick(srv, dt, client_id)` advances `time`/`universe_time`/`step`, runs
  `wsv_world_step`, and emits `UniverseTimeUpdate(universe_time)` every `clock_every` ticks. The client
  adopts it in `p3s_cli_on_packet` (7): `clock_updates`, `dt = t - last_clock`, and only a positive `dt`
  drives one `p3s_cli_tick` (`wcl_world_step` → `StepUpdate`, state delta, entity packets). Same time or
  a backward time updates the clock without ticking; away from the world the clock is recorded but nothing
  ticks.
- **Disconnect.** `p3s_srv_disconnect` drops the connection's entities through `wsv_remove_entity`,
  drops the `wsv` client record, removes the connection and sends `WorldStop("Removed")` (22); the client
  leaves the world and stops ticking.

## 2. Comparison

| Item | Original | Blood (P3a-3) | Result |
|---|---|---|---|
| client state regions | `StarWorldClientState.cpp:58-78` | `p3s_cs_monitoring_regions` | equal (3 regions, borders parameterized) |
| state delta | NetElement group writes changes, version+1 (`:80-92`) | tagged changed elements + version | equal model (encoding Injected) |
| WorldStart payload | `:337-362` feed `:565-603` | `p3s_srv_connect` + `pkt_world_start_write(ver_ge20)` | equal fields; permissions derived from Build (Injected) |
| start ack gate | `:468-471` | `started` flag, state ignored before ack | equal |
| active/pending sectors | `:478-488` | monitoring regions → `ws_sectors_for_region` → diff | equal (x-wrap regions Deferred) |
| chunk packet | `:2356-2371`, `writeNetTile :2568-2587` | pending → `TileArrayUpdate`, `p3s_net_tile`, y-major | equal; sector activation replaced by on-demand fill (Injected) |
| tick packet order | StepUpdate, tiles, creates, update sets (`:2328-2449`) | same order in `p3s_srv_tick` | equal (clock packet prepended per `sendClockUpdates`) |
| entity pass | `:2399-2449` | `wsv_queue_update_packets` over `p3s_monitored_ids` | equal via E220h |
| player spawn | `WorldClient.cpp:2052-2075` (reserve id in client space, Master) | `wcl_add_entity` at `-65536`, `EntityCreate` | equal id space |
| removeClient | `:371-417` | remove connection entities, `WorldStop("Removed")` | equal for entities/stop; script/message teardown Deferred |
| clock update | `UniverseServer.cpp:858-870` | `UniverseTimeUpdate` every `clock_every` ticks | equal packet; client tick from its dt |
| client entity handling | `WorldClient.cpp:948-1009` | `wcl_handle_entity_create/update_set/destroy` | equal via E220h |

## 3. Independent vectors (tests1.blood)

| Test | Input | Expected | Blood actual |
|---|---|---|---|
| `P3s client state regions and delta` | window 16×16 at (40,40), border 16, player -65536 at (39,40)-(41,42), presence -7 | window region (16,16)-(64,64); player region (16,17)-(64,65); presence region (6,6)-(16,16); delta round-trip; no-change write = [0]; empty-window player region (24,25)-(56,57); 3 malformed deltas rejected | matches |
| `P3s sector request and chunk delivery` | 64×64 world, border 8; state before ack; ack + state for window centered (16,16) | state before ack ignored (`ignore:not-started:1`); 1 active/pending sector (0,0); tick = [7,61,26,51], universe time ≈1234.55, step time ≈0.05, 32×32×1024 tiles equal to the filled grid at (3,5) and (31,31); second tick [7,61,51]; moved window → pending (1,0) only → tick [7,61,26,51] with min (32,0) | matches |
| `P3s player spawn and entity exchange` | client connect → WorldStart; seam spec for -65536; NPC added at (18,18) | ack + player create (`store "s:-65536:v21"`, id -65536, type 9); client entity Master at -65536; server entity Slave, role origin 1; tick = [7,61,26,50,51] with NPC create id 1; client applies: 1 chunk, NPC Slave on the client, `read:1:` event, tiles equal | matches |
| `P3s universe clock drives ticks` | cli at clock 10.0 before/after WorldStart | no tick out of world; 10.5 → token only; 11.0 → tick 1, time ≈0.5; repeat 11.0 and back 10.0 → no tick; 10.25 → tick 2; StepUpdate 7.5 sets time only; WorldStop stops ticks; unknown type 99 ignored | matches |
| `P3s session over p2a link` | `p2a_session` local login + world exchange over `p2a_link`, 3 ticks × 0.05 | accepted, client 1; client received WorldStart, CentralStructure, 3×UniverseTime, 1×TileArray, ≥3×StepUpdate, ends with WorldStop; server received StartAck, EntityCreate, 3×ClientState, 3×EntityUpdateSet; `create:-65536:9:v21`, `world.start:1:-65536:16,16`; client chunks 1, ticks 3, clock_updates 3, `in_world` false, stop reason "Removed"; server player removed, conns/clients empty; client and server tile grids equal at (12,9) and (5,7) | matches |

## 4. Commands (probe `/tmp/midori/p3a3/probe/`, lock wrapper, compiler 0.0.28)

Probe: `probe.blood` = `main.blood` (158 790 lines) + `impl1.blood` + `tests1.blood` = 161 718 lines, with
`package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from the repo; only one `.blood` at the probe root.

```bash
cd /tmp/midori/p3a3/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe"
bash $B "$C" check probe.blood                             # ok: check (17 s)
bash $B "$C" test --engine native probe.blood -k 'bloodbound.P3s' -k 'bloodbound.P2a'
                                                           # picked=10 executed=10 passed=10 failed=0 (21 s)
bun scripts/check-comments.mjs <impl1.blood> <tests1.blood> # 0 findings (exit 0)
bun scripts/playable.mjs parts <impl1.blood> <tests1.blood> # ok / ok
grep -cE "p3s_|P3s|P3S_" main.blood                        # 0
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | ok: check |
| targeted `bloodbound.P3s` | 5/5 (5 executed) |
| targeted `bloodbound.P2a` (same probe) | 5/5 |
| collisions `p3s_|P3s|P3S_` in `main.blood` | 0 |
| `bun scripts/check-comments.mjs` on both parts | 0 findings |
| `bun scripts/playable.mjs parts` both parts | ok / ok |

No full suite, no lint, no release build (ORC runs them on integration). Tests are silent: no window, no
audio; the world exchange is value/queue based and the session runs the P2a in-process link.

## 5. Deferred / Injected / Divergence

- **Injected**: (a) after the `p2a_session` universe login the world exchange runs on a fresh P2a queue pair
  for the same client id (the original multiplexes both over one connection); (b) `p3s_fill_sector` stands in
  for `WorldStorage` sector activation and the P3a-2 terrain generator, using the P3a-1 `p3t_prepare_tile`
  (`wlt_block_info`) path with one chunk load; (c) entity stores stay opaque bytes (`p3s_write/p3s_store/p3s_load`)
  and `P3sSrv.seams` (or the session's player seam) supplies the entity spec, standing in for `EntityFactory`
  disk/net loads; (d) `window_border`, `presence_border`, window size, `state_every`, `clock_every`,
  `remote_every`, permissions and universe time are parameters (client.config / worldserver.config values);
  (e) the WorldStart template JSON, sky/weather deltas and world properties are empty placeholders;
  (f) client state delta encoding and `TileArrayUpdate` payloads are the ported wire codecs.
- **Deferred**: tile/liquid/damage update packets, `SpawnEntity` from the client (tile entities), world
  layout/environment/weather packets, `ClientSubWorld` wrapping, sub-world connection ids, x-wrap
  monitoring regions (regions beyond the world width wrap on the server only through `ws_sectors_for_region`),
  multi-client world ticks and broadcast (one connection per world session, like P2a/P2b),
  script/entity-message teardown in `removeClient`, client tile prediction and `disableInterp` on destroy,
  the P2b TCP variant of the world exchange (all frames are the same `PktSocket` frames that `P2bEnd` carries).
- **Divergence**: server-side fill happens inside the tick that sends the chunk (there is no separate
  `sectorActive` storage state); the client's tile storage is the P3a-1 `P3tGrid` over `ServerTile`
  (ClientTile damage/light fields absent); entity updates during a tick use `remote_every` (default 1) as the
  `entityUpdateTimer` stand-in; the tick loop is one-connection (`p3s_srv_tick(..., client_id)`), with
  `wsv_end_tick` run per tick.

## 6. Next step

ORC appends `impl1.blood` + `tests1.blood` to `main.blood`, runs check / full suite / lint / release. Then
P3a-2 replaces the on-demand `p3s_fill_sector` call with the generated sector, and P3a-4 binds Lua
`world.*` to `p3s_srv_add_entity` / `p3s_srv_tick`.
