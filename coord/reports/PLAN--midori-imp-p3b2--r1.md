# P3b-2 — midori-imp — r1 (sector border and world context transitions)

**Verdict: IMP patch proposal (sandbox parts + tests, no repo file touched).** Wave P3b-2 of
`coord/reports/PLAN--orc-p3--r1.md`: the client window follows the camera across the sector border,
the client sweeps sectors outside its monitored regions, a sector leaving every connection's active
set is written through the E78/M20b `WsStorage` seam and restored on return, and a WorldStop /
WorldStart pair clears the old client entities, grid and state.

## Read

- Original: `game/StarWorldClient.cpp:517-533` (`setClientWindow`, `centerClientWindowOnPlayer`),
  `1543-1556` (client sector sweep), `948-956` (WorldStart/WorldStop dispatch), `2052-2075`
  (`initWorld`), `2161-2240` (`clearWorld`); `client/StarClientApplication.cpp:1424` (`setClientWindow`
  from `camera.worldTileRect()`); `game/StarWorldServer.cpp:478-490` (pending sectors after a client
  state delta), `2356-2371` (TileArrayUpdate per pending sector), `371-417` (removeClient/WorldStop);
  `game/StarWorldStorage.cpp:538-548` (`writeTileSector`), `665-729` (`loadSectorToLevel` tile half),
  `732-812` (`unloadSectorToLevel` tile half); `game/StarWorldClientState.cpp:58-92` (monitoring
  regions, `WorldSectorSize = 32`).
- Blood: P3a-1 `P3tGrid`/`p3t_*` (`main.blood:158112-158790`), P3a-3 `P3sSrv`/`P3sCli`/`p3s_*`
  (`main.blood:160325-161718`), P3b-1 `P3mCamera`/`p3m_camera_*` (`main.blood:164895-164960`),
  E78/M20b `WsStorage` seam (`main.blood:25129-26160`: `ws_new`, `ws_db_put/get`,
  `ws_tiles_set/get/remove`, `ws_tile_key`, `ws_tile_write/read`, `ws_meta_*`), E88
  `ws_tile_write_tiles`/`ws_tile_read_tiles` (`main.blood` tail), E220h `WclClient`/`wcl_*`
  (`main.blood:115872-117990`), E220a `EmMap`/`em_*` (`main.blood:72781-73580`).
- Wiki/reports: `wiki/m26a-sector-tile-grid.md`, `wiki/m26c-sector-bring-up.md`,
  `coord/reports/PLAN--midori-imp-p3b1--r1.md`, `coord/reports/PLAN--orc-p3--r1.md`.

## What shipped

Parts (written outside the repo tree):

- `/tmp/midori/p3b2/parts/impl1.blood` — 249 lines, prefix `p3x_` / `P3x*` / `P3X_*`, 17 top-level
  definitions.
- `/tmp/midori/p3b2/parts/tests1.blood` — 265 lines, 4 tests `bloodbound.P3x …` + 8 helpers.

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood` (never edited here
by the worker; the probe was `main.blood` 165 372 lines + 249 + 265 = 165 886 lines).

### Sector boundary and what happens at a transition

- Boundary: a sector is 32×32 tiles (`WorldSectorSize`); `ws_sector_for(w, h, px, py)` derives the
  sector from the tile position (x wraps through `pmod(worldW)`), so crossing `x = 32·k` or
  `y = 32·k` is the sector border.
- Client window: `p3x_cli_step(c, dt, camera_rect)` sets the window to the camera tile rect
  (`StarClientApplication.cpp:1424` → `setClientWindow`, `StarWorldClient.cpp:517-519`) and ticks the
  client; `p3x_cli_center_window` is `centerClientWindowOnPlayer` (`:521-526`).
- Load side: the client state delta carries the new window; the server recomputes active sectors
  from `monitoringRegions` and queues new ones as pending (`StarWorldServer.cpp:478-490`); pending
  sectors are sent as `TileArrayUpdate` 32×32 (`:2356-2371`) and loaded into the client grid.
- Unload side: the client unloads every loaded sector outside `monitoringRegions` padded by
  `WorldSectorSize = 32` (`StarWorldClient.cpp:1543-1556`, `p3x_cli_unload_unneeded`). The client
  needed set is a superset of the server active set (unpadded), so a sector the client drops is
  already outside the server's active set.
- Server storage side: a loaded sector outside every connection's active + pending set is
  serialized through the existing `WsStorage` seam and dropped from the grid; when it becomes
  pending again it is restored before the P3a-3 fill would generate it.

## Comparison

| Item | Original | Blood | Result |
|---|---|---|---|
| Client window follows the camera | `ClientApplication::updateCamera` calls `setClientWindow(camera.worldTileRect())` (`StarClientApplication.cpp:1424`); `centerClientWindowOnPlayer` centres on `floor(pos)` (`StarWorldClient.cpp:521-526`) | `p3x_cli_set_window`, `p3x_cli_center_window`; `p3x_cli_step` takes the `p3m_camera_tile_rect` rect, sets the window, ticks `p3s_cli_tick`, then sweeps sectors | Match |
| Client sector sweep | `StarWorldClient.cpp:1543-1556`: `neededSectors = validSectorsFor(monitoredRegion.padded(WorldSectorSize))`, unload each loaded sector not needed | `p3x_cli_unload_unneeded(c, pad)`: `p3s_cs_monitoring_regions` → regions padded by `pad` → `p3s_sectors_for_regions` → `p3t_grid_unload` for the rest; `p3x_cli_step` uses `P3X_SECTOR_PAD = 32` | Match |
| Server pending sectors | `StarWorldServer.cpp:478-490`: active = sectors for monitoring regions, new ones → pending | unchanged `p3s_srv_handle`; tests drive it through `p3x_cli_step` packets | Match |
| Tile sector container | `writeTileSector` (`StarWorldStorage.cpp:538-548`): VLQ gen + VLQ tile serialization version + 1024 ServerTile, zlib; `readTileSector` mirrored | existing `ws_tile_write_tiles(gen, stv_ser_version(), tiles)` / `ws_tile_read_tiles`; tile order = P3t chunk index `ly*32+lx` | Match (order documented in chunk:32 tiles row-major) |
| Sector save on unload | `WorldStorage::unloadSectorToLevel` (`StarWorldStorage.cpp:799-806`): tiles written to the world db under `tileSectorKey`, metadata removed | `p3x_storage_save`: `ws_tiles_set` → `ws_db_put(chunks, ws_tile_key(sec), ws_tile_write(gen, tile_ver, payload))` → `ws_tiles_remove` → `ws_meta_remove` (same sequence as `ws_unload_to` `main.blood:26035-26040`) | Match (tile half; entities Deferred) |
| Sector restore on load | `WorldStorage::loadSectorToLevel` (`:685-706`): db lookup by `tileSectorKey`, tiles installed, generation tracked | `p3x_storage_load`: `ws_db_get` → `ws_tile_read` → `ws_tile_read_tiles` → `P3tChunk`; `ws_meta_ensure` + meta `load = 1` (Tiles), `gen` from the stored container | Match (tile half) |
| Server step with storage | `WorldServer::update` + `queueUpdatePackets` over `m_worldStorage` | `p3x_srv_step(s, wst, dt, client_id)`: restore pending → `p3s_srv_tick` → save inactive, threading the `WsStorage` value | Match |
| World stop clears context | `WorldStopPacket` → `WorldClient::clearWorld` (`StarWorldClient.cpp:954-956,2161-2240`): entities removed, entity map / tile array / state reset | `p3x_cli_clear_world`: `em_new_world` with the same bounds and id space, roles/versions/timers cleared, grid recreated, `cs` reset, step/time/chunks reset; returns removed count | Match (scripts/particles/audio Deferred) |
| World start clears first | `initWorld` calls `clearWorld()` before setup (`:2052-2053`) | `p3x_cli_on_packet`: WORLD_START → clear then `p3s_cli_on_packet`; WORLD_STOP → `p3s_cli_on_packet` then clear | Match |

## Independent recomputations (all in `parts/tests1.blood`, pure models, no window/audio)

| Test | Input | Expected | Blood actual |
|---|---|---|---|
| `P3x camera window crosses the sector boundary` | world 64×64, server borders 0, player spawned at (16,16), camera 128×128 px at 8 px/tile (16×16 tile rect) | first rect `(8,8)-(24,24)`, sector 0 requested and loaded (1 chunk); player moved to (34,16) → camera rect `(26,8)-(42,24)` equals the client window and `center_window`; server active/pending include sector (1,0); TileArray min `(32,0)` 32×32; client loads sectors 0 and 1 (2 chunks), tile `(34,5).fg` equals the server tile | matches |
| `P3x client unloads sectors outside monitoring` | grid 256×64 sectors 0,1,2 loaded; window centered (90,16), 16×16 | pad 0 → unload [0,1], keep 2; pad 32 → needed sectors 1..4, unload [0], keep 1 and 2; empty grid → nothing unloaded | matches |
| `P3x sector storage preserves edits across boundary` | world 128×64, sector 0 loaded, server tile (5,5).fg set to 7, player moved to (80,16) (window 72..88 → active sector 2), server player replicated at 80 | step writes sector 0 through `WsStorage` (db entry under `ws_tile_key(0,0)`, stored tile `5*32+5` fg 7, metadata and pending tiles removed), grid loses sector 0, client unloads it; move back to (16,16) → pending sector 0, restore from the db (meta load 1, gen BaseTiles), TileArray sent, client and server tile (5,5).fg == 7 | matches |
| `P3x world stop and re-entry clears old entities` | started session, server NPC id 1 created, client holds player (−65536) + NPC (2 entities), one loaded sector; `p3s_srv_disconnect` → WORLD_STOP; reconnect same client id → WorldStart | after stop: `in_world false`, reason `Removed`, 0 entities, 0 roles, 0 loaded sectors, `chunks 0`, `cs.version 0`; after WorldStart: 1 entity (new player −65536, id space restarted), START_ACK + EntityCreate; after one server step: 2 entities (−65536 and NPC 1 re-created), 1 sector, 1 chunk | matches |

## Commands (probe `/tmp/midori/p3b2/probe/`, lock wrapper, compiler 0.0.30)

Probe layout: `package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from
`D:/Projects/BloodStarBound/BloodBound`, `probe.blood` = `main.blood` + `impl1.blood` + `tests1.blood`,
one `.blood` at the probe root.

```bash
cd /tmp/midori/p3b2/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
bash $B "$C" check probe.blood
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy \
  bash $B "$C" test --engine native probe.blood -k 'bloodbound.P3x'
bun D:/Projects/BloodStarBound/BloodBound/scripts/check-comments.mjs \
  C:/Users/freska/AppData/Local/Temp/midori/p3b2/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p3b2/parts/tests1.blood
bun D:/Projects/BloodStarBound/BloodBound/scripts/playable.mjs parts \
  C:/Users/freska/AppData/Local/Temp/midori/p3b2/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p3b2/parts/tests1.blood
grep -cE 'p3x_|P3x|P3X_' D:/Projects/BloodStarBound/BloodBound/main.blood
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` |
| targeted `bloodbound.P3x` | `listed=0 picked=4 executed=4 passed=4 failed=0 skipped=0 refused=0` |
| collisions `p3x_|P3x|P3X_` in `main.blood` | 0 |
| `check-comments.mjs` on both parts | 0 findings (exit 0) |
| `playable.mjs parts` | ok / ok |

No full suite, no lint, no release build (ORC runs them on integration). Tests are silent: no window,
no audio, no socket, no file.

## Deferred / Injected / Divergence

- **Injected**: the window rectangle comes from the caller (`p3m_camera_tile_rect` in tests);
  `p3s_srv_tick` still uses the P3a-3 `p3s_fill_sector` generator when a sector is neither stored
  nor loaded; the `WsStorage` value is supplied and threaded by the caller; entity context is the
  E220h `WclClient` map.
- **Deferred**: entity sector store (`ws_entity_key`, persistent/keep-alive entity rules,
  `sectorTimeToLive`, generation queue and `ws_tick`), tile modification packets
  (`ModifyTileList`/`TileUpdate`), per-sector damage, client tile prediction, scripts and entity
  messages teardown in `clearWorld`, sky/weather/particle/audio reset, `ClientSubWorld` connection
  ids, P2b TCP variant, P4 persistence seams (save file / load screen over the same `WsStorage`).
- **Divergence**: a sector is stored the moment no connection has it active instead of after the
  upstream TTL/generation queue; the stored generation level is the existing meta value or
  `P3G_LEVEL_BASE_TILES` (P3a-3's fill is one-level, not P3a-2's full generation); tile payload
  order is the P3t chunk array index (`ly*32+lx`), while upstream writes its sector array in
  y-major x-inner order (both round-trip through the same codec); `load` metadata is set to Tiles
  (1) on restore and the Entities level (2) is not modelled; the client sweep runs once at the end
  of `p3x_cli_step` with the upstream `WorldSectorSize` pad; the window is set before the tick
  (upstream camera update runs beside the client update).

## Next step

ORC: append `impl1.blood` then `tests1.blood` to `main.blood`, run the full gate (check, full test
suite, lint, release, preview, check-comments), commit. Then P3b-2 is covered; next plan item is P4
(save and return to a session).
