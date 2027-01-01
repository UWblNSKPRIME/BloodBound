# PLAN — orc P3 scoping — r1 (sector: world from template to filled tiles, spawn, Lua; then control)

Plan §P3: "После P4? — P3 — …". Owner's ask: split P3 into waves with author asks, map onto what is already in `main`, and list the Injected seams that are acceptable.

## What already exists in `main.blood` (158 111 lines, `6025cf4`)

| piece | symbols | where | note |
|---|---|---|---|
| World parameters / template value core (E223b) | `wlt_*` (991 refs) | 148 343–152 095 | `WltParams` variant, `wlt_seed_for`, `wlt_get_block_info`, `wlt_surface_level`, sky colouring |
| World layout (E223a) | `wly_*` (840 refs) | ~125 8xx–134 5xx | value core for layout configs |
| World roles and net deltas (E220h r13) | `wsv_*`, `wcl_*` | 115 6xx–119 3xx | server/client entity roles, spec entity, delta write/load, destroy/update |
| Projectile manager and network (E222c) | `prjm_*` (132 refs) | 147 294–148 340 | spawn/projectile world messages |
| Local session (P2a) and loopback TCP (P2b) | `p2a_*`, `p2b_*` | 156 097–158 111 | connect/universe time/pause/server info, player context store |
| Window loop and input (P1a-2/3) | `p12_*`/`p13_*` | 152 370–153 831 | event pump, frame loop, frame diff |
| Title screen (P1b) | `p1b_*` | 154 859–156 096 | state machine, input, frame over the software buffer |
| Renderer models (E12r/E225a) | `RdRenderer`, `rd_*` | 130 2xx–131 5xx | command tape; P1a-4 walks it |

Missing for P3: a **tile grid** (no `tilegrid`/`Wtile` symbols exist), terrain generation waves E223c–f (`StarTerrainDatabase`, `StarWorldChunk`), entity spawn into a world from Lua (`world.spawnEntity`), world Lua bindings (`world.*` in `StarWorldLuaBindings.cpp`), the client-side world receive/predict loop, and the player controller/camera binding.

## Proposed P3 wave split

| wave | scope | links to | author ask |
|---|---|---|---|
| **P3a-1** | Tile grid value core: chunk tile storage (`StarWorldChunk`/`StarTileEntity` shapes), `getBlockInfo` → tile fill for a sector rectangle, tile render tape quads over the existing `RdRenderer`. | uses `wlt_*` from E223b for block info | wave draft (value core, headless) |
| **P3a-2** | Terrain generation: `StarTerrainDatabase` per-biome surface + caves, filling P3a-1 chunks from a `WltParams` template (E223c–f in the old split). | E223b `WltParams`, P3a-1 grid | separate draft (largest piece of P3) |
| **P3a-3** | Sector bring-up: `WorldServer`/`WorldClient` over `wsv_*`/`wcl_*` with the P2a/P2b session — sector request, chunk send on connect, spawn of the player entity, `UniverseTimeUpdate` driving ticks. | E220h, P2a/P2b | wave draft (server side first, headless) |
| **P3a-4** | Lua world bindings: `world.spawnEntity`, `world.entityQuery`, `world.setTile`, `world.callScripted`, wired to the `lua53x_*` host the same way assets are (new `_bb` ops). | E216f runtime, P3a-3 | wave draft (host ops + SQL-free snapshot) |
| **P3b-1** | Player control: movement/collision against the P3a-1 grid, camera clamping to the sector border, entity position sync into the `wsv_*` deltas. | P1a-3 input, P3a-1, E220h | wave draft |
| **P3b-2** | Sector border and transitions: crossing into the neighbouring sector, save on exit (P4 seams), reload with the saved context. | P3b-1, P2a context store | wave draft |

## Acceptable Injected seams

- **Network**: `p2a_link`/`P2bEnd` stay the transport seam; P3 may run the world exchange in-process over the P2a queue pair and over P2b loopback TCP, both already accepted.
- **Entities**: `EmEntity`/`wsv_ent_*` remain the entity model; the JSON test profile from P2a may stand in for `EntityFactory` until P3a-3 wires real species.
- **Assets**: `LiveAssets` from E218c is the only asset source; terrain and block data must come through `live_json_v2` (patched), not from constants.
- **Time**: wall clock only for `os.time`; tick time comes from `UniverseTimeUpdate`/`p13` frame dt, never from the system clock.
- **Rendering**: tiles emit into the E12r tape; the P1a-4 `P14Gl` recording seam keeps tests headless (`SDL_VIDEODRIVER=dummy`), live GL only under `P14_LIVE_GL=1`.
- **Threads**: `std.sys.Thread.spawn` + channel pair as in P2a; no hidden globals.

## Not acceptable as Injected

- Skipping the template → block info path (P3a-1 must take tiles from `wlt_*`, not from a hard-coded map).
- A synthetic world save format different from the P4 persistence seam (`StarWorldStorage`); the world must be written through the storage layer introduced in P4.
- Lua calls that do not go through the real host bridge (no direct mutation of state from tests).

## Author asks (in order)

1. **P3a-1** tile grid + tile render tape (medium, value core, headless).
2. **P3a-2** terrain generation from the template (large; start right after P3a-1 lands).
3. **P3a-3** sector bring-up over the P2a/P2b session (large; parallel with P3a-2 once P3a-1 is in).
4. **P3a-4** Lua world bindings (medium; after P3a-3).
5. **P3b-1/P3b-2** control, camera, borders (after P3a).

**Owner decisions**: none needed for P3a; the acceptance freeze (D1–D7) still only matters at P8.
