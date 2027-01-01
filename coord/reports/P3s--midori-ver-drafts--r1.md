# P3a-3 — midori-ver-drafts — r1 (sector bring-up over the P2a session)

**Verdict: ACCEPT.** The P3s block appended at `33b8365` is code-identical to the author draft, append-only in `main.blood`, the 5 `bloodbound.P3s` tests pass on a probe of the committed blob, and the full suite is 723/723 headless. Packet ordinals, the state-update/ack gating, the active-sector/pending logic and the spawn/packet order match `StarWorldServer.cpp` and `StarWorldClient.cpp`.

## State verified

- Commit `33b8365`; LF blob `d93e7685b40a6d92dcd2331e7b9baeef133016c58f70396d18c6ad7254dd986f`, 161,718 lines (matches ORC's LF hash; `b99e5296…` is the CRLF copy).
- Block `160325..161718` (1,394 lines; 1,304 non-comment code lines: impl `160325..161425`, tests `161426..161718`) equals `/tmp/midori/p3a3/parts/impl1.blood` + `tests1.blood`; `git diff 1e04487 33b8365 -- main.blood` = 1,394 insertions, 0 deletions; `package.blood` / `vendor/` untouched.
- 92 declarations, each defined once, 0 collisions with the preceding text.
- 5 tests: client state regions and delta; sector request and chunk delivery; player spawn and entity exchange; universe clock drives ticks; session over p2a link.

## Commands (all `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe of the committed blob)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P3s'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=723 executed=723 passed=723 failed=0 skipped=0 refused=0` |

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| Packet ordinals | `game/StarNetPackets.hpp` enum: `UniverseTimeUpdate` 7, `WorldStart` 21, `WorldStop` 22, `TileArrayUpdate` 26, `WorldClientStateUpdate` 46, `WorldStartAcknowledge` 48, `EntityCreate` 50, `EntityUpdateSet` 51, `EntityDestroy` 52, `StepUpdate` 61 | `P3S_PT_*` | Match for every ordinal used. |
| Ack gating | `StarWorldServer.cpp:468-475`: `WorldStartAcknowledge` sets `started`; packets from a client that has not acked are ignored | `p3s_srv_handle` (`ignore:not-started`) | Match. |
| State update → sectors | `:478-491`: `clientState.readDelta`, `old = take(activeSectors)`, new active from `monitoringRegions`, `pending += active - old` | `p3s_srv_handle` (`p3s_cs_read_delta`, `p3s_cs_monitoring_regions`, `p3s_sector_diff`) | Match. |
| Client state delta | `StarWorldClientState.cpp:58` monitoring regions; delta write/read | `p3s_cs_write_delta`/`p3s_cs_read_delta`, `p3s_cs_monitoring_regions` | Match; test 1 covers regions + delta. |
| Tick send order | `StarWorldServer.cpp:981-1096,2328-2449` + `StarWorldClient.cpp:1745-1775` (`StepUpdate`, state delta every `state_every`, entity creates) | `p3s_srv_tick`: `UniverseTimeUpdate` (7), `StepUpdate` (61), one `TileArrayUpdate` (26) per pending sector (32×32, y-major `NetTile`), then the E220h entity packets; pending cleared after send | Match; documented Divergence: server fill runs inside the send tick. |
| Client → server tick clock | `StarWorldClient.cpp`: ticks driven by `UniverseTimeUpdate` | `p3s_cli_tick` when `dt = t - last_clock > 0`; system clock not read | Match. |
| Player spawn | `StarWorldClient.cpp:2054` `WorldStartAcknowledge`; Master entity in the client id space; `EntityCreate` to the server | `p3s_cli_start` (ack + `wcl_add_entity` at −65536 for client 1) → `EntityCreate` (50) → `wsv_handle_entity_create` Slave | Match; test 3 pins the exchange. |
| Tile chunk wire | `NetTile` 32×32 per sector | `p3s_net_tile`/`p3s_tile_from_net`, `p3t_prepare_tile` for an untouched sector | Match; documented Divergence: client tiles are a `P3tGrid` without damage/light. |

## Injected / Deferred / Divergence (as reported, confirmed in the block header)

- Injected: the world exchange after `p2a_session` runs over a fresh pair of P2a queues for the same client id (the original uses one connection); `p3s_fill_sector` replaces the `WorldStorage` activation and the P3a-2 generator; entity stores are opaque bytes with specs from `P3sSrv.seams`; window/presence borders, `state_every`, `clock_every`, `remote_every`, permissions and universe time are parameters; `WorldStart` JSON and sky/weather deltas are stubs.
- Deferred: tile/liquid/damage packets, client `SpawnEntity` for tile entities, layout/environment/weather packets, `ClientSubWorld` and sub-world ids, multi-client ticks, script/message teardown in `removeClient`, client tile prediction, TCP variant of the world exchange.
- Divergence: server fill inside the send tick; client tiles without damage/light; entity updates every `remote_every` (default 1) as the `entityUpdateTimer` stub; one connection per tick loop.

## Notes (non-blocking)

- The session test runs over the P2a in-process channel pair under `provide { std.sys.Threads.Live }`; no socket, window, device or file is touched. Everything ran under the dummy drivers.
- Not re-run by me: lint, release build, preview, `check-comments`.

## Next step

No change requested for P3a-3.
