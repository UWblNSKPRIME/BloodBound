# E220h / M15h — World roles and net deltas (WorldServer / WorldClient facades)

Status: **implemented, awaiting independent verification** (ORC integration r13 2026-12-30). Value-core facades for entity role integration and net-delta orchestration, built on E220a/b `EmMap`/`EmEntity` and E220c `ef_*` tokens. Recon: `coord/reports/E220-T1--rcn-e220h-server--r1.md`, `--client--r1.md`, `--blood--r1.md`. Report: `coord/reports/E220-T1--orc-impl--r13.md`.

Originals: `game/StarWorldServer.cpp` (553-564, 646-692, 944-1104, 1141-1153, 2399-2449, 2625-2647), `game/StarWorldClient.cpp` (223-233, 235-268, 958-1009, 1354-1395, 1520-1534, 1619-1635, 1755-1788, 2244-2253), `game/interfaces/StarEntity.cpp` (29-47, 170-180), `game/StarGameTypes.cpp` (66-88), `core/StarException_windows.cpp` (170-193), `core/StarMap.hpp` (168-204), `game/StarEntityMap.cpp` (40-82, 92-143).

## Line map (`main.blood`, 119 297 lines)

| Part | Code | Tests |
|---|---|---|
| Shared model: constants `WSV_*`, `WsvErr`/`wsv_what`, `wsv_conn_space`, `wsv_entity_id_in_space`, `wsv_connection_for_entity`, `WsvEntSpec`/`wsv_spec_entity`, `WsvRole`, `WsvClient`, `WsvCacheEntry`, `WsvServer`, `Wsv*Pkt`/`WsvOut`, `WsvRecvRes`, `WsvStepRes`, `WsvWriteOut`/`WsvLoadOut`/`WsvStoreOut`/`WsvDestroyOut`/`WsvUpdateOut`, `WclTimer`, `WclClient`, `WclStepRes` | `116395-116537` | — |
| Server facade (`wsv_*`, helpers `wsv_*`) | `116539-117233` | fixtures `117235-117334`, 12 blocks `117336-118119` |
| Client facade (`wcl_*`, helpers `wcl_*`) | `118121-118677` | fixtures `118679-118764`, 6 blocks `118766-119297` |

## Semantics covered

- **Connection/id space** (`StarGameTypes.cpp:66-88`): `wsv_conn_space` server [1, 2147483647], client/subworld 1..32766 negative space `-conn*65536 .. +65535`, invalid `> 32766` -> `Invalid connection id in clientEntitySpace(<conn>)`; `wsv_entity_id_in_space`; `wsv_connection_for_entity` with C++ truncation quirks (`0 -> 1`, `-2147352577 -> 32767`).
- **Generic Entity init/uninit** (`StarEntity.cpp:29-47,170-180`): `wsv_ent_init` checks null world -> null id -> already initialized (`EntityException`); `uninit` clears mode and id, preserves `origin_connection` (matches `mon_uninit`).
- **Server local add** (`StarWorldServer.cpp:1141-1153`): reserve -> init(Master) -> `em_add`; reserve side effect kept on later failure; occupied requested id remaps; tile event for Plant/Object types.
- **Server incoming packets** (`StarWorldServer.cpp:553-564,646-692`): SpawnEntity gate (`can_modify` for Object/Plant), Master add with `origin_connection=client`; EntityCreate id-space check fatal outside try, duplicate replacement removes old with `andDie=false`, Slave init + add + optional `enableInterp`, catch -> `WorldServer: rejected EntityCreate from client <id>: <what>`; EntityUpdateSet filters by `connectionForEntity(entityId) == clientId`, missing delta reads empty bytes, `starAssert` release no-op event, sets `pending_forward`; EntityDestroy permission check before lookup, admin/owner/Build-or-origin matrix, `disableInterpolation`, `removeEntity`.
- **Server removal + final delta** (`StarWorldServer.cpp:2625-2647`): no entity -> no-op; tile hook; `and_die` -> destroy(false); per tracking client `maybeTake` version then `writeNetState(version, rules)` -> destroy packet (even for empty delta, death=`and_die`); map remove; `uninit`. Final delta is written after destroy and before map remove/uninit; version is consumed before write errors.
- **Server queue/update/cache** (`StarWorldServer.cpp:2399-2449,1087-1096,981-1010`): out-of-monitored-region destroy packet (empty delta, death=false, version removed, entity kept); update-set targets (`0` when `sendRemoteUpdates || local`, other clients with `pending_forward`); create vs update gating by update-set existence and `masterOnly`; `net_cache` keyed `(rules, id, from_version)` cleared by `wsv_end_tick`; `pending_forward` reset; `wsv_world_step` sorts by type, updates, tile hook, `em_set_entity_info`, queues only Master `shouldDestroy`, removes with `andDie=true`.
- **Client add/create/notify/resend** (`StarWorldClient.cpp:1619-1635,2244-2253,223-233,1755-1788`): `!in_world` no-op; `ClientSlaveOnly` sends SpawnEntity without adding; other modes reserve + Master init + add + notifyEntityCreate; `wcl_queue_update_packets` creates for unversioned masters and sends update-set (empty delta not added but version updated; empty update-set still emitted); `wcl_resend_entity` takes version -> destroy(death=false) -> re-create.
- **Client incoming + timers** (`StarWorldClient.cpp:958-1009,1354-1368,235-268`): duplicate create removes old (death=false) before load/read/init(Slave)/add; interp enable adds startup-hidden timer; update-set filters by `forConnection` and reads empty bytes for missing deltas; destroy reads final state and delays disable+remove by lead time when `interp_enabled && death`, else immediate; `wcl_advance_timers` fires `<= 0` timers in order; `wcl_remove_entity` destroy(true) -> final write for tracked masters -> map remove -> uninit.
- **Client world step** (`StarWorldClient.cpp:1370-1395,1520-1534`): sorted pass; Master update errors rethrow/abort, Slave errors log with dedup (`printException(e,true)` first, `what()` repeats); presence list for Master `ClientPresenceMaster` even when queued for removal; queue removals; queue update packets.

## Deviations / model notes

- Seam callbacks are plain function parameters (`write`, `read`, `store`, `load`, `destroy`, `uninit`, `update`, `tile`): Blood refuses `fn`-typed struct fields, so the recon `WsvNetSeam`/`WsvStepSeam` structs became parameter lists.
- No byte-level `writeNetState`/`readNetState` for entity types yet; payload bytes stay opaque seam data. Npc has a JSON pair (`npc_write_net_state`/`npc_read_net_state`) and is cross-checked in the last block together with `npc_init`/`npc_uninit`/`mon_init`/`mon_uninit`/`npc_net_store`.
- `wsv_ent_uninit` preserves `origin_connection` (recon V2 said clear; original `Entity::uninit` clears only world/mode/id).
- `wsv_add_client` duplicate guard is model-only (`StarException`, `Duplicate client id <id>`); original `OrderedHashMap::add` behavior not read.
- `wsv_queue_update_packets` creates in order write -> add version -> store (C++ statement order); store errors leave the version recorded.
- Events are model instrumentation (recon 4.7), not C++ output; `destroy:<id>:<render_cb>:<particles>:<audios>` uses the renderCallback flag, not `and_die`.
- Tile hooks are seam events only: `wsv_add_local` logs `tile:<id>:add` for Plant(0)/Object(1); `wsv_remove_entity` calls `tile(id, true)` + `tile:<id>:remove`; `wsv_world_step` calls `tile(id, do_break_checks)`.
- Duplicate unique-id stop in `wsv_world_step` is tested by seeding duplicate `unique_id`/`bound_unique_id` in the map (`em_add` itself rejects duplicates).
- `connectionForEntity(-5) == 1`: other-client warn vectors use `-70000`/`-70001` (client 2 space).
- In-memory iteration order is insertion order (C++ hash/spatial order unspecified); `monitored_ids` supplied by caller.

## Deferred

- Byte-level NetGroup/NetElement/DataStream for all entity types; Monster net model (26 elements), Object/Plant/PlantDrop/ItemDrop net bodies; Player/Vehicle/Projectile/Stagehand.
- Real `netLoadEntity`/`netStoreEntity` bodies (seams used), monitoring-region queries (`WorldClientState::monitoringRegions`), tile arrays/`updateTileEntityTiles`/`checkBroken` internals.
- Intermediate server update phases (scripts/damage/wiring/weather/liquid/storage), client render/audio/particle side effects, interpolation internals (`InterpM` exists but not wired).
- `WorldServer::removeClient`, `WorldClient::clearWorld` full reset, entity message routing, interact/damage routing, sockets/UniverseServer.
- Adapters from existing entity value models (`OjState`, `IdropState`, Npc/Monster role fields) to `WsvRole`/`WsvEntSpec`.

## Tests

18 blocks named `bloodbound.E220h ...`: 12 server (V1–V16) + 6 client (V17–V20, with V19 split in two and V20 cross-check in its own block). All vectors derived from the cited original lines.

## Gates (ORC, 2026-12-30, r13)

| Gate | Result |
|---|---|
| `blood check main.blood` | `ok: check` |
| Targeted `-k 'bloodbound.E220h'` | 18/18 passed |
| Full `blood test --engine native main.blood` | 516/516 passed |
| `blood lint main.blood` | 0 `: error lint`, 32 745 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, 851 456 B, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 119 297 lines, SHA256 `e58939501587267b25cf9f7e9c06033de06c741fee7722b74dae11495da47af2`. Blast-radius proof: appended definitions only (shared `Wsv*`/`wsv_*`/`wcl_*`/`e220h_*`), zero symbol overlap with pre-existing `main.blood` names (name scan: server 49, client 37, overlap 0), no existing line edited; existing 498 tests unchanged and still pass.

## Verification

- Pending: independent verifier on snapshot `e5893950…` (suggested focus: removeEntity final delta order, duplicate create replacement, missing-delta empty read, update-set existence gating + cache reuse, `starAssert` release no-op, client delayed destroy timer, exact warn/error texts with `(Type)` prefix).
