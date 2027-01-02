# PLAN — orc P4 scoping — r1 (first playable loop that survives a restart)

Plan §P4: "Первая игра, к которой можно вернуться". D2 needs "the world is visible, input, camera and collision work" (P3) plus P4a; D3 needs mining, inventory, crafting, building, object interaction (P4a) and "after a full exit the world changes, the inventory and the character persist" (P4b). Owner's ask: split P4 into waves with author asks, map onto what is already in `main`, and list the Injected seams that are acceptable.

## What already exists in `main.blood` (164 496 lines, `9a92f8c`)

| piece | symbols | note |
|---|---|---|
| Inventory value core (E221b/c) | `pinv_*` (136 defs) | slots, stack/take/exchange/consume, currency, bags, links |
| Item database and recipes (E221b) | `idb_*` (`idb_can_make`, `idb_make_recipe`, `idb_max_craftable`, `idb_recipe_duration`, `idb_parse_recipe`, `idb_scan_recipes`) | recipe matching and crafting results exist; the craft queue and ingredient consumption driver do not |
| Item drops | `idrop_*` (`idrop_create_randomized_drop_desc`), `liq_itemdrop_from_json` | drop descriptors; spawn into the world still needs the entity seam |
| World storage value core | `ws_*` (sector keys, `ws_tile_write/read`, `ws_entity_write/read`, metadata, `ws_sector_load_level`, `ws_queue_activation`, `ws_load_sector`, `ws_activate_sector`, `ws_terraform_sector`, `ws_sync_sector`, `ws_chunks_diff`) | in-memory storage model; no disk layer, no files, no player storage |
| Sector grid and generation | `p3t_*`, `p3g_*`, `p3s_*` | tiles, terrain, sector bring-up over the P2a session |
| World Lua bindings | `p3l_*` | `world.entityQuery`, `callScriptedEntity`, `setTileProtection`, `spawnEntity`, `entityExists/Position/Type` |
| Player control | `p3m_*` (in review) | movement, collision, camera, position deltas |
| Assets and JSON boundary | `LiveAssets` (E218c), `live_json_v2`, `btj_*` limits | the only asset source |
| Harness | `scripts/playable.mjs` `baseline` (r1) and `title` (r2) | `session`, `enter`, `release` are still honest stubs |

Missing for P4: tile damage and harvest into an item, pickup into the inventory, the craft queue driver, placing a block or an object back into the grid, object interaction (container open/take/put), the world disk layer (file layout, atomic write, versioned chunks, save on exit, load on start), player and universe storage (`StarPlayerStorage`, the universe directory), and the harness scenario that restarts and compares.

## Proposed P4 wave split

| wave | scope | links to | author ask |
|---|---|---|---|
| **P4a-1** | Mining: tool use on a tile (tile damage state, per-tick progress, tool power/damage), material drop chance through `wlt_*`/`idb_*`, drop spawn through `p3l` `world.spawnEntity`/`wsv_*`. Show the before/after counters and the changed tile. | P3a-1 grid, P3a-2 fill, `idb_*`, `idrop_*` | wave draft (value core + tick, headless) |
| **P4a-2** | Pickup and inventory moves: drop magnet/collect into `pinv_*`, slot moves to the hotbar and between slots, stack split/merge, the held-item selection. | `pinv_*`, P4a-1 | wave draft |
| **P4a-3** | Crafting: real recipe flow — `idb_can_make`/`idb_make_recipe` with ingredient consumption, craft queue and duration from `idb_recipe_duration`, output into the inventory, refusal without ingredients. | `idb_*`, `pinv_*` | wave draft |
| **P4a-4** | Build and place: place a block from the held item into `P3tGrid` (consumes the item, records the tile), place an object (chest/door) as an entity, interact with it (open, take, put back). | P4a-2, P3a-1, `p3l_*` | wave draft |
| **P4b-1** | World disk layer: `ws_*` storage to real files — universe directory layout, chunk files, atomic write (temp + rename), versioned chunk read, error path keeps the last confirmed state, save on exit and load on start. | `ws_*`, `std.sys.Fs` | wave draft (paths and formats from `StarWorldStorage.cpp`) |
| **P4b-2** | Player and universe storage: character file (`StarPlayerStorage.cpp:159-174`), the universe directory and its index, character select reading the stored character (uuid, species, inventory, position), distinguishing player / ship / world / mod saves. | P4b-1, `pinv_*` | wave draft |
| **P4b-3** | Restart-and-return scenario: a `playable.mjs` `persist` check set — mine, place, craft, leave the sector, exit, relaunch on the same profile, compare uuid/world/tile/object/slots; a clean profile with the same seed shows no edits; repeat write and read; a write error keeps the last confirmed state. | P4a-1..4, P4b-1..2, harness | wave draft (harness + report) |

Dependencies: P4a-1 first (everything drops from it), then P4a-2 → P4a-3/P4a-4 in parallel; P4b-1 and P4b-2 can start as soon as P4b-1's layout is decided and are independent of P4a-3/4; P4b-3 last.

## Acceptable Injected seams

- **Filesystem**: `std.sys.Fs` (with the `std.sys.Host`/`std.os.Libc` capabilities already in the graph) is the only file seam; tests write into a temp directory they create and remove.
- **Transport**: `p2a_link`/`P2bEnd` stay the transport seam; the world exchange stays in-process over the P2a queue pair.
- **Entities**: `EmEntity`/`wsv_ent_*` and the P2a JSON test profile stand in for `EntityFactory` disk/net loads until the real species load is wired.
- **Assets**: `LiveAssets` from E218c with `live_json_v2` (patched, `btj_*` limits) is the only asset source; recipes and item descriptors come through it.
- **Time**: tick time from `UniverseTimeUpdate`/`p13` frame dt; the wall clock only for `os.time` and file timestamps.
- **Rendering**: tiles emit into the E12r tape; the P14Gl recording seam keeps tests headless (`SDL_VIDEODRIVER=dummy`); the scripted session harness (`--title-run`) is the model for any driver.
- **Harness**: new `playable.mjs` scenarios may drive the exe with new CLI flags (as `--title-run` did) and read small logs it writes; bounded writers stay in force.

## Not acceptable as Injected

- A synthetic save format different from the `StarWorldStorage` chunk layout (the `ws_*` codecs are the model — no parallel format).
- Bypassing `pinv_*` for inventory moves or `idb_*` for crafting (no test-only shortcut that writes slots directly).
- Skipping the template → block-info path when placing or dropping blocks.
- Lua calls that do not go through the real host bridge (`_bb` → `lua53x_host`/`p3l_host`).
- Disk writes outside the profile directory the harness names, and any write that is not atomic where a partial file could be read back.

## Author asks (in order)

1. **P4a-1** mining and drops (medium, value core + tick).
2. **P4a-2** pickup and inventory moves (medium).
3. **P4a-3** crafting queue (small–medium; can run parallel with P4a-4 after P4a-2).
4. **P4a-4** build, place, object interaction (medium).
5. **P4b-1** world disk layer (medium–large).
6. **P4b-2** player and universe storage (medium).
7. **P4b-3** restart-and-return scenario in the harness (medium).

**Owner decisions**: none needed to start P4a-1..4; P4b-3 will need the owner's answer on where the test profile directory lives on this machine (it must not touch the real Steam saves).
