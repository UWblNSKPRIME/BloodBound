# P6a — midori-ver-drafts — r1 (two players in one world: server + two client processes) — draft check

**Verdict: ACCEPT.** Parts `/tmp/midori/p6a/parts/impl1.blood` (1,197 lines) + `tests1.blood` (372 lines) compile on the current HEAD `402eedd` (`main.blood` 174,473 lines, LF blob `5ab67b37…`), the three `bloodbound.P6a` tests pass (loopback sockets only), the full suite is **809/809** solo, and the journals from my own run reproduce the author's logs and every number in the report.

## State verified

- Probe `/tmp/midori/ver-drafts/r4/probe_p6a/probe.blood` = HEAD `main.blood` (174,473) + `impl1.blood` + `tests1.blood` = 176,042 lines (the report's line count matches; its quoted main.blood sha256 `05bc50aa…` does not match the repo blob `5ab67b37…` — the length is identical).
- Journals written to `BLOODBOUND_P6A_DIR=/tmp/midori/ver-drafts/r4/p6a_logs`: `bloodbound-p6a1-*` (2-process) and `bloodbound-p6a3-{server,A,B}.log/.rep`. Compared with the copy in `~/.capy/artifacts/captain-midori/logs/p6a-coop/`: the four `.log` files are byte-identical; the three `.rep` files differ only in the `pid=` line.

## Commands (`SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, compiler 0.0.30)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P6a'` (with `BLOODBOUND_P6A_DIR`) | `ok listed=0 picked=3 executed=3 passed=3 failed=0 skipped=0 refused=0`, 33.0 s |
| full suite `test --engine native probe.blood` (solo) | `ok listed=0 picked=809 executed=809 passed=809 failed=0 skipped=0 refused=0`, 87.8 s |

## Numbers recomputed from the journals (my run)

Server per-type counters:

```text
srv-tx:A  2=1 6=4 7=9 21=1 25=1 26=1 27=1 50=2 51=12 52=1 54=1 61=9     (43 packets)
srv-rx:A  14=1 18=2 39=1 46=9 48=1 50=1 51=9 53=1 61=9                 (34 packets)
srv-tx:B  2=1 6=3 7=9 21=1 25=1 26=1 27=1 50=2 51=12 52=1 54=1 61=9
```

Both match the report's per-type table (plus the `7`/`61` heartbeats). Client reports:

| field | A | B |
|---|---|---|
| rx_count / tx_count | 48 / 36 (= 43+5 / 34+2) | 47 / 35 (= 42+5 / 33+2) |
| own_id, own pos | `-65536`, 21.5,16 | `-131072`, 24,16 |
| peer_id, peer pos | `-131072`, 24,16 | `-65536`, 21.5,16 |
| chats | `Player 'Beta' connected`, `hello from A`, `hello from B`, `pong from server` | `hello from A`, `hello from B`, `Player 'Alpha' disconnected` |
| cmd_results | `pong from server` | empty |
| inter_results | `1:1:-65536` | `1:1:-131072` |
| tile_fg / tile_seen | 101 / 1 | 101 / 1 |
| npc_seen / npc_removed | 1 / 1 | 1 / 1 |
| chunks, clock_n, step_ticks | 1, 9, 9 | 1, 9, 9 |
| interp_enabled / interp_lead_us | 0 / 0 | 0 / 0 |

Server journal agrees: `srv.pos:1:-65536:21.5:16`, `srv.pos:2:-131072:24:16`, `srv.tile:1:17:17:101`, `srv.interact:1:-65536:1:1`, `srv.interact:2:-131072:1:2`, `snap:step:8:id:1:x:18:y:16`, `…:-65536:x:21.5:y:16`, `…:-131072:x:24:y:16`, `snap:step:8:tile:101`, `destroy.npc:1:1`, `destroy.npc:2:1`, `srv.disconnect:1/2`. Client logs: A `entity.create:1` and `entity.create:-131072`, B `entity.create:1` and `entity.create:-65536`, both `entity.destroy:1:false`, `tile:17:17:101`, `pos:2:-131072:24:16` (A), `pos:1:-65536:20:16` → `pos:1:-65536:21.5:16` (B).

## Read against the original

| Item | Original | P6a | Result |
|---|---|---|---|
| Packet ordinals | `StarNetPackets.hpp:29-137` | `P6A_PT_*` for 0,1,2,3,4,5,6,7,11,12,13,14,15,18,21,22,25,26,27,39,46,48,50,51,52,53,54,61 — enumerated the enum, all equal | Match |
| Login prefix | `StarUniverseServer.cpp:2093-2370` (single connection) | P2a frames then world frames on one TCP connection (`p6a_srv_login` / `p6a_cli_session`) | Reused model; client report tx starts `0,13` and rx starts `1,3,7,11,12` |
| Chat | `:1933-1935, 1336-1342, 758-778` | `chatcp_broadcast` / `chatcp_pull_pending`; A's `/ping` answered `m4|server|pong from server`, B's `/nope` silent | Observed in journals |
| Interact | `StarWorldServer.cpp:621-640` | server target `1` answers `EntityInteractResult` (54) to the requester | Observed (`54` to both, ids per client) |
| Destroy | `StarWorldServer.cpp:2625-2647` | `wsv_remove_entity` at step 8 → `EntityDestroy` (52) to tracking clients | Observed at `snap:step:8` |
| Tile edit | `StarWorldServer.cpp:459-530, 2554-2561` | `ModifyTileList` (39) → `TileUpdate` (27) to active-sector clients | Observed |
| Interpolation default | `StarInterpolationTracker.cpp:7-66` | `interp_enabled=0`, `interp_lead_us=0`, `P6A_POS_TOL=0.0` fixed before the run | Declared and observed |

## Notes (non-blocking)

- The report's `main.blood` sha256 (`05bc50aa…`) is not the repo blob hash (`5ab67b37…`) for the same 174,473 lines; all results reproduce on the actual blob.
- Declared Divergence/Deferred stand: tile edit has no material/liquid/mod validation or overlap check; interact result data is synthetic; local chat mode has an empty channel name; interpolation smoothing off; zstd compression, World/Universe split, client simulation, >2 clients and reconnect are out of scope.
- The earlier `/tmp/midori/ver-drafts` wipe (my probes were removed by an external cleanup) required rebuilding the probe; the results above are from the rebuilt probe and a fresh run of the three tests.
- Not re-run by me: lint, release build, preview, `check-comments`.

## Reproduce for ORC

```bash
cd /tmp/midori/ver-drafts/r4/probe_p6a
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
bash $B "$C" check probe.blood
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" test --engine native probe.blood -k 'bloodbound.P6a'
```

`probe.blood` = `git show 402eedd:main.blood` + `parts/impl1.blood` + `parts/tests1.blood`.
