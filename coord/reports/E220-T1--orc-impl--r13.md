# E220-T1 — orc-impl — r13 (E220h integration: World roles and net deltas)

**Verdict: WIP (implementation report).** E220h value-core facades (`wsv_*` server, `wcl_*` client) are integrated into `main.blood` with 18 test blocks; gates are green on snapshot `e5893950…`. Independent verification has not run yet.

## Read

- Recon (committed): `coord/reports/E220-T1--rcn-e220h-server--r1.md`, `coord/reports/E220-T1--rcn-e220h-client--r1.md`, `coord/reports/E220-T1--rcn-e220h-blood--r1.md` (design section 4, vectors V1–V20 section 5, quirks section 6).
- Original (read-only): `game/StarWorldServer.cpp:553-564,646-692,944-1104,1141-1153,2399-2449,2625-2647`; `game/StarWorldClient.cpp:223-233,235-268,958-1009,1354-1395,1520-1534,1619-1635,1755-1788,2244-2253`; `game/interfaces/StarEntity.cpp:29-47,170-180`; `game/StarGameTypes.cpp:66-88`; `core/StarException_windows.cpp:170-193`; `core/StarMap.hpp:168-204`; `game/StarEntityMap.cpp:40-82,92-143`.
- Blood: `main.blood` shared model `116395-116537`; server `116539-117233` + fixtures `117235-117334` + 12 blocks `117336-118119`; client `118121-118677` + fixtures `118679-118764` + 6 blocks `118766-119297`.
- Wiki: `wiki/m15h-world-roles-net-deltas.md` (new).

## What shipped

- **Shared model** (`116395-116537`): constants `WSV_*`; `WsvErr`/`wsv_ok`/`wsv_err`/`wsv_what`; `wsv_conn_space`; `wsv_entity_id_in_space`; `wsv_connection_for_entity`; `WsvEntSpec`/`wsv_spec_entity`; `WsvRole`, `WsvClient`, `WsvCacheEntry`, `WsvServer`, `WsvCreatePkt`/`WsvDestroyPkt`/`WsvUpdateSetPkt`/`WsvSpawnPkt`/`WsvOut`, `WsvRecvRes`, `WsvStepRes`, `WsvWriteOut`/`WsvLoadOut`/`WsvStoreOut`/`WsvDestroyOut`/`WsvUpdateOut`, `WclTimer`, `WclClient`, `WclStepRes`.
- **Server facade** (`wsv_*`, 13 public + 21 helpers): `wsv_ent_init`/`wsv_ent_uninit`; `wsv_new`; `wsv_add_client`; `wsv_add_local` (reserve -> init Master -> add); `wsv_remove_entity` (tile -> destroy(andDie) -> per-client maybeTake + writeNetState final delta -> map remove -> uninit); `wsv_handle_spawn_entity`; `wsv_handle_entity_create` (illegal id fatal; duplicate replacement; Slave init/add/interp; catch warn); `wsv_handle_entity_update_set` (owner filter, blank delta, pendingForward, release assert event); `wsv_handle_entity_destroy` (permission matrix before lookup); `wsv_queue_update_packets` (out-of-range destroy, create vs update gating, masterOnly, net cache); `wsv_end_tick`; `wsv_world_step` (sorted pass, tile hook, em_set_entity_info, Master-only destroy queue).
- **Client facade** (`wcl_*`, 12 public + 13 helpers): `wcl_new`, `wcl_set_in_world`; `wcl_notify_entity_create`; `wcl_add_entity`; `wcl_remove_entity`; `wcl_handle_entity_create`; `wcl_handle_entity_update_set`; `wcl_handle_entity_destroy`; `wcl_advance_timers`; `wcl_queue_update_packets`; `wcl_resend_entity`; `wcl_world_step`.
- **Seams**: callbacks are function parameters (`write`, `read`, `store`, `load`, `destroy`, `uninit`, `update`, `tile`) because Blood refuses `fn`-typed struct fields; payload bytes stay opaque until per-entity net models exist. Npc JSON net pair and `npc_init`/`npc_uninit`/`mon_init`/`mon_uninit`/`npc_net_store` are cross-checked in the last block.
- **Tests**: 18 blocks `bloodbound.E220h ...` — 12 server (V1–V16) + 6 client (V17–V20; V19 split in two, V20 cross-check separate).

## Blast radius (skill: blast-radius)

- **What changed**: pure appends of new `priv` definitions and tests at the end of `main.blood`; no existing line edited.
- **One fact it is safe because of**: the new symbols are disjoint from every pre-existing `priv fn/struct/const` name, so no existing definition is shadowed or redefined. Proof: name scan of server part (49 names) and client part (37 names) against `main.blood` -> 0 collisions, server/client overlap 0; then `blood check main.blood` ok and full suite 516/516 (existing 498 + new 18) passed.
- **Cleared**: shared helpers from E220a–g (`em_*`, `EntDelta`, `ef_type_name`, `mo_fmt_f64`, `num_i64_str`) are only called, not modified; test fixtures use unique `e220h_t_*`/`e220h_c_*` names.

## Deviations from recon

- `wsv_ent_uninit` preserves `origin_connection` (matches original `Entity::uninit`, `StarEntity.cpp:43-47` and `mon_uninit`; recon V2 wording said clear).
- Other-client destroy vectors use `-70000`/`-70001` (client 2 space) because `connectionForEntity(-5) == 1`.
- `wsv_queue_update_packets` create order is write -> add version -> store (C++ statement order).
- Events are model instrumentation (recon 4.7); `destroy:<id>:<render_cb>:<particles>:<audios>` uses the renderCallback flag.
- Tile hooks are seam events only (`wsv_add_local` logs `tile:<id>:add` for Plant/Object; `wsv_remove_entity` calls `tile(id, true)` + `tile:<id>:remove`; `wsv_world_step` calls `tile(id, do_break_checks)`).
- `wsv_add_client` duplicate guard is model-only (`StarException`, `Duplicate client id <id>`).

## Deferred

Byte-level NetGroup/NetElement for entity types; Monster/Object/Plant/PlantDrop/ItemDrop net bodies; Player/Vehicle/Projectile/Stagehand; real factory store/load bodies; monitoring regions; tile arrays; intermediate update phases; client render/audio/particle side effects; interpolation internals; `removeClient`/`clearWorld` full reset; entity message/damage/interact routing; adapters from existing entity value models to `WsvRole`/`WsvEntSpec`.

## Commands (lock wrapper, 0.0.23)

All heavy runs went through `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh` with `B="/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe"`.

| Command | Result |
|---|---|
| `blood check main.blood` | `ok: check`, exit 0 |
| `blood test --engine native main.blood -k 'bloodbound.E220h'` | `ok listed=0 picked=18 executed=18 passed=18 failed=0 skipped=0 refused=0`, exit 0 |
| `blood test --engine native main.blood` | `ok listed=0 picked=516 executed=516 passed=516 failed=0 skipped=0 refused=0`, exit 0 |
| `blood lint main.blood` | exit 1 (warnings only), 0 `: error lint`, 32 745 warnings |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, 851 456 B, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 119 297 lines, SHA256 `e58939501587267b25cf9f7e9c06033de06c741fee7722b74dae11495da47af2`.

## Coordinator batch in this commit

The same commit also records the uncommitted worker drafts and verifier reports that had landed in `coord/reports/` (E216-T1 follow-ups, E218 deferred, E219c/e219d verification, E222a, E223a, E225a, E226, E227a) and the dashboard updates from BLOO-9, so the repo has no untracked reports left. Their integration is tracked separately in `coord/tasks.json`/status board.

## Next step

Independent verification of E220h on snapshot `e5893950…` (suggested focus in wiki `m15h` verification section). After E220h: E219d B1 fix, E219c divergence wording, then wave-by-wave integration of the crew drafts and the Blood 0.0.26 toolchain migration.
