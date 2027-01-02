# M26f — P3b-2 sector boundary crossing and world context transitions

Integrated 2027-01-02: `main.blood` 170 116–170 629 (`p3x_*`/`P3x*`, 4 test blocks `bloodbound.P3x`). Draft `coord/reports/PLAN--midori-imp-p3b2--r1.md`; ORC report `PLAN--orc-p3b2--r1.md`.

- Sector size 32×32 with `ws_sector_for`; the client window follows `p3m_camera_tile_rect` (`StarClientApplication.cpp:1424`, `StarWorldClient.cpp:517-526`).
- Crossing: a client state delta → the server recomputes active/pending (`StarWorldServer.cpp:478-490`) → `TileArrayUpdate` for the new sector; the client unloads everything outside the monitoring regions with a 32-tile padding (`StarWorldClient.cpp:1543-1556`).
- A server sector outside the active set is written into `WsStorage` (`ws_db_put`/`ws_tile_key`/`ws_tile_write`/`ws_tile_write_tiles`, `StarWorldStorage.cpp:538-548,665-812`) and restored on return. `WorldStop`/`WorldStart` clears entities, the grid and the client state.

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P3x` | 4/4 |
| full suite | 789/789, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
