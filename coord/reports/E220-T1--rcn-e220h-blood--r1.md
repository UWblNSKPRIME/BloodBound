# E220-T1 — rcn-e220h-blood — r1

Date: 29 December 2026
Role: RCN (read-only recon), task `E220-T1`, wave `E220h` ("Integration of roles and net deltas. Verify Slave creation and the final delta before uninit", `StarWorldServer.cpp:658-659, 2633-2646`).
Repo snapshot: `main.blood` 116 393 lines (`wc -l`), branch `main`, HEAD `3f474dc` per brief. No file other than this report was created or modified; no build, test, or git command was run.

## 1. Read

### 1.1 Original (OpenStarbound/source, read-only)

- `game/interfaces/StarEntity.hpp:1-235` (full: `ClientEntityMode` 21-29, `EntityType` 34-45, `Entity` 48-212, `init` 56, `uninit` 60, `writeNetState` 67, `readNetState` 71, `isMaster/isSlave` 185-189, `originConnection` 192-193, private fields 203-211).
- `game/interfaces/StarEntity.cpp:1-213` (full: `EntityTypeNames` 14-25, `init` 29-41, `uninit` 43-47, base `writeNetState`/`readNetState` 49-53, `clientEntityMode` 67-69, `masterOnly` 71-73, `world()` 145-150, `entityMode`/`isMaster`/`isSlave` 170-180, ctor 190-195).
- `game/StarGameTypes.hpp:115-164` (`EntityId` 120, `NullEntityId` 121, `MinServerEntityId` 122, `MaxServerEntityId` 123, `EntityMode` 128-131, `ConnectionId` 133, `ServerConnectionId` 134, client/subworld connection id constants 136-139, main/subworld conversions 141-154), `:204-206` (declarations of `entityIdInSpace`, `connectionForEntity`).
- `game/StarGameTypes.cpp:60-108` (`connectionEntitySpace` 66-76, `entityIdInSpace` 78-81, `connectionForEntity` 83-88).
- `game/StarEntityMap.cpp:18-55, 50-90` (`reserveEntityId()` 18-28, `maybeReserveEntityId` 30-38, `reserveEntityId(id)` 40-48, `addEntity` 51-74, `removeEntity` 76-82, `size`/`entityIds` 84-90).
- `game/StarWorldServer.cpp`:
  - `360-404` (`removeClient` 371-389),
  - `500-589` (`SpawnEntityPacket` 553-564, `RequestDrop` 565-570),
  - `600-739` (`EntityCreatePacket` 646-665, `EntityUpdateSetPacket` 666-675, `EntityDestroyPacket` 677-692),
  - `800-859` (entity message routing 813-840),
  - `950-1079` (update loop 981-1010, 1069-1070),
  - `1090-1219` (`queueUpdatePackets` call site 1087-1096, `addEntity` 1141-1153),
  - `2125-2164` (`connection()` 2142-2144),
  - `2380-2509` (`queueUpdatePackets` entity section 2399-2449),
  - `2560-2699` (`removeEntity` 2625-2647),
  - `2840-2929` (`sendEntityMessage` isMaster branch 2862-2887),
  - `3030-3119` (`ClientWorldInfo` ctor 3040-3041, `monitoringRegions` 3043-3049, `needsDamageNotification` 3051-3062).
- `game/StarWorldServer.hpp:295-364` (`ClientInfo` 307-311, `ClientWorldInfo` 313-347), `:410-459` (`m_netStateCache` 437, `m_clientInfo` `OrderedHashMap` 438).
- `game/StarWorldClient.cpp`:
  - `125-175` (ctor/clearWorld tail),
  - `190-289` (`reviveMainPlayer` 203-209, `resendEntity` 223-233, `removeEntity` 235-268),
  - `940-1029` (`handleIncomingPackets`: `EntityCreate` 958-979, `EntityUpdateSet` 981-989, `EntityDestroy` 991-1009),
  - `1160-1209` (entity message receive 1176-1204),
  - `1340-1409` (update start/timers 1354-1368, entity pass 1370-1395),
  - `1500-1549` (`toRemove` removal 1520-1521, `queueUpdatePackets` call 1534),
  - `1610-1654` (`addEntity` 1619-1635),
  - `1750-1809` (`queueUpdatePackets` 1755-1788),
  - `2105-2219` (`initWorld` main player 2120-2126, `clearWorld` 2165-2191, `m_masterEntitiesNetVersion.clear()` 2186),
  - `2230-2289` (`notifyEntityCreate` 2244-2253),
  - `2695-2729` (`sendEntityMessage` 2695-2724).
- `game/StarWorldClient.hpp:65-66` (`addEntity` overloads), `:80-120`, `:340-389` (`m_masterEntitiesNetVersion` 370, `m_interpolationTracker` 372, `m_entityUpdateTimer` 373, `m_outgoingPackets` 375).
- `game/StarNetPackets.hpp:690-819` (`SpawnEntityPacket` 701-711, `EntityCreatePacket` 772-783, `EntityUpdateSetPacket` 785-796, `EntityDestroyPacket` 798-810).
- `game/StarNpc.cpp:270-329` (`writeNetState`/`readNetState` 282-302 with `overrideNetPoly` hack 285-295), `:910-1029` (`setupNetStates` 912-971, `setNetStates` 973-984, `getNetStates` 986-1012).
- `game/StarMonster.cpp:195-229` (`writeNetState`/`readNetState` 209-215), `:690-799` (`setupNetStates` 696-730, `setNetStates` 732-743, `getNetStates` 745-768).
- `game/StarObject.cpp:300-339` (`writeNetState`/`readNetState` 318-324).
- `game/StarItemDrop.cpp:180-219` (`writeNetState`/`readNetState` 195-201).
- `game/StarToolUser.cpp:610-760` (`NetItem::initNetVersion` 613-618, `netStore` 620-626, `netLoad` 628-644, `writeNetDelta` 667-693, `readNetDelta` 696-729, `netElementsNeedLoad` 796-824, `netElementsNeedStore` 826-856).
- `game/StarNpc.cpp`, `StarMonster.cpp`, `StarObject.cpp`, `StarPlant.cpp`, `StarPlantDrop.cpp`, `StarItemDrop.cpp`, `StarPlayer.cpp`, `StarProjectile.cpp`, `StarStagehand.cpp`, `StarVehicle.cpp` — `grep` for `::writeNetState(`/`::readNetState(` (line numbers in section 2.3).
- `core/StarException.hpp:45-99` (`starAssert` debug vs release macro 60-75, `STAR_EXCEPTION` 77-93), `core/StarException_windows.cpp:155-224` (`what()` prints `(Type) message` 170-193, `printException` 218-222).
- `core/StarMap.hpp:155-230` (`take` 161-166, `maybeTake` 168-178 erases and returns, `get` 180-186 throws `Key '{}' not found in Map::get()`, `value` 197-204 returns default on miss).
- `game/StarInterpolationTracker` — **not re-read**; Blood's `InterpM` is used as an existing model (`main.blood:48678-48715`, which cites `StarInterpolationTracker.hpp:7-37, .cpp:7-66`).

### 1.2 Blood (`main.blood`, current lines)

- `em_*`: `73260-74084` (`EmEntity` 73268-73280, `EmMap` 73281, `em_new` 73283, `em_new_world` 73286, `em_entity_new` 73289-73301, `em_reserve_specific` 73366-73375, `em_add` 73378-73404, `em_remove` 73406-73420, `em_query_rect` 73847, `em_set_entity_info` 73960-73982, `em_sort_ids_by_type` 73985-74003, `em_update_all` 74013-74051, `em_world_step` 74057-74084, `EM_MODE_MASTER` 73745).
- `ef_*`: `74689-74869` (`EF_TYPE_*` 74689-74698, `ef_type_name` 74726-74738, `ef_net_store` 74769-74783, `ef_disk_store` 74785-74797, `ef_net_load` 74802-74814, `ef_disk_load` 74816-74829, `ef_store_versioned_json` 74832-74836, `ef_load_versioned_json` 74840-74849, `ef_load_versioned_entity` 74852-74861, `ef_store_versioned_entity` 74865-74869).
- Packets: `pkt_spawn_entity_write/read` 28525-28536, `pkt_entity_destroy_write/read` 28537-28548, `EntDelta` 28729, `pkt_entity_create_write/read` 28714-28728, `pkt_entity_update_set_write/read` 28730-28759.
- Interpolation tracker model: `InterpM` 48683, `interp_from_config` 48684-48693, `interp_enabled` 48694, `interp_extrapolation_hint` 48695, `interp_lead_time` 48710-48715.
- Object: `OjState` 77371-77411, `oj_new` 77851, `oj_init` 78049-78083, `oj_uninit` 78084-78094, `oj_disk_store` 78729, `oj_read_stored_data` 78801, `oj_load_disk` 78883.
- Plant: `PlState` 75561-75571, `pl_init` 75874, `pl_load_disk` 75884, `pl_disk_store` 75929, `pl_update` 75955-75971.
- Monster: `MonState` 88709-88776, `mon_is_master/slave` 89300-89301, `mon_init` 89303-89407, `mon_uninit` 89409-89432, `mon_disk_store` 89018, `mon_disk_load` 89106, `mon_disk_load_monster` 89168.
- Status/movement net fragments: `stcv_meta_net_store/load` 82937-82942, `stcv_animator_net_store/load` 82943-82948, `stcv_net_load_clear` 83223, `mvc_store_state` 84634, `mvc_load_state` 84641, `amc_store_state` 85279, `amc_load_state` 85289.
- Items/ToolUser/Armor/ItemDrop: `eg_desc_ds_write/read` 95273-95274, `eg_bag_write/read` 98428-98449, `TuOwner` 97123-97146, `TU_ENTITY_MASTER/SLAVE` 97117-97118, `tui_entity_mode` 97403-97406, `tu_disk_store/load` 99321/99332, `tu_net_elements_load` 99381-99430, `tu_net_elements_store` 99432-99473, `TuNetMsg` 99475, `TuNetDeltaRes` 99476, `tu_net_read_delta` 99477-99520, `aw_net_load` 99851, `aw_net_store` 99875, `IdropState` 99907-99923, `idrop_new` 99925-99960, `idrop_disk_store` 100071.
- Humanoid: `HumNet` 105280-105282, `hum_net_net_store` 105307-105314, `hum_net_net_load` 105315-105325.
- Npc: `NPC_MODE_MASTER/SLAVE` 106114-106115, `NpcState` 108201-108278, `npc_is_master` 108590-108593, `npc_is_slave` 108594-108597, `npc_init` 108755-108814, `npc_uninit` 108815-108849, `NpcNetStates` 110101-110135, `npc_net_states_default` 110174-110188, `npc_set_net_states` 110190-110230, `npc_net_states_to_json` 110231-110269, `npc_net_packet` 110270-110275, `npc_write_net_state` 110277-110297, `npc_read_net_state` 110298-110425, `npc_get_net_states` 110427-110460, `npc_net_store` 110461, `npc_enable_interpolation` 110462-110466, `npc_disable_interpolation` 110467-110471, `npcdb_net_load_npc` 110582.
- E220g tests (for style/npc net test): `116017-116095` (`bloodbound.E220g npc net states and override poly`).
- Helper reuse: `num_i64_str` 3591, `mo_fmt_f64` 81028.

### 1.3 Wiki and reports read

- `coord/reports/E220-T1--codex-rcn-15--r1.md` (full, 98 lines; wave table §5 line 90 defines E220h).
- `coord/reports/E220-T1--orc-impl--r8.md` (E220f), `--r10.md`, `--r11.md`, `--r12.md` (E220g integration and fixes), `--r9.md`.
- `wiki/m15a-entity-map.md`, `m15b-entity-map-spatial.md`, `m15c-entity-factory.md`, `m15d-tileentity-plant.md`, `m15e-object-lua-wire.md`, `m15f-controllers-monster.md`, `m15g-npc-humanoid-items.md`.
- `coord/tasks.json` E220-T1 card (status/deferred) and `coord/status-board.md` E220-T1 row (via grep).
- `docs/WORKFLOW.md`, `docs/GOALS.md`, `AGENTS.md`.
- Note: wiki line ranges for E220a–e are stale relative to current `main.blood` (for example `em_new` is now `73283`, not `72693`; `ef_net_store` is `74769`, not `74179`; `oj_new` is `77851`). All Blood line numbers in this report were taken from the current file.

## 2. Existing Blood inventory

### 2.1 EntityMap (E220a/E220b) — reusable

| Function | Current `main.blood` | Behavior relevant to E220h | Original |
|---|---|---|---|
| `EmEntity` | `73268-73280` | `id, ent_type, pos, box_mn, box_mx, unique_id, bound_unique_id, rects, destroy, mode: Option<i64>` | `StarEntity.hpp:34-45,159-189`; `StarEntityMap.hpp` |
| `EmMap` | `73281` | `entries: Vec<EmEntity>, next_id, begin_id, end_id, geom` | `StarEntityMap.hpp:119-130` |
| `em_new_world` | `73286-73288` | registry with world geometry and id range | `StarEntityMap.cpp:8-16` |
| `em_reserve_specific(m, id)` | `73366-73375` | `id == 0` → plain reserve; free requested id accepted without moving `next_id`; occupied requested id sets `next_id = id` then reserves next free; error `EM_NO_SPACE_ERR` | `StarEntityMap.cpp:40-48` |
| `em_add(m, e)` | `73378-73404` | failure order: duplicate id → negative/oversize box → null id → duplicate unique id; sets `bound_unique_id` and rects | `StarEntityMap.cpp:51-74` |
| `em_remove(m, id)` | `73406-73420` | removes entry and both keys; unknown id → `None` | `StarEntityMap.cpp:76-82` |
| `em_entity`, `em_contains`, `em_index`, `em_ids`, `em_unique_id` | `73303-73342` | lookups (insertion order) | `StarEntityMap.cpp:145-157` |
| `em_set_entity_info(m, idx)` | `73960-73982` | box check (`... in EntityMap::addEntity`), null id (`Null entity id in EntityMap::setEntityInfo`), rects recompute, unique check `Duplicate entity unique id on entity ids (<existing>) and (<current>)` | `StarEntityMap.cpp:92-124` |
| `em_sort_ids_by_type` | `73985-74003` | stable sort by type ascending | `StarWorldServer.cpp:1000-1002` comparator |
| `em_update_all(m, cb, adds, sort_mode)` | `74013-74051` | snapshot, sort by type when `sort_mode == 1`, callback, `adds`, `em_set_entity_info`; error returns map/visited at failure | `StarEntityMap.cpp:126-143` |
| `em_world_step(m, cb, adds)` | `74057-74084` | `em_update_all` sorted; queue `destroy && mode == Some(0)`; deferred `em_remove`; on error nothing removed | `StarWorldServer.cpp:986-1002,1069-1070` |
| `EM_MODE_MASTER` | `73745` | `0i64` (`EntityMode::Master = 0`, `StarGameTypes.hpp:128-131`) | `StarGameTypes.hpp:128-131` |

Gap: `em_*` has no per-client version maps, no final-delta write before uninit, no packet emission, no `Entity::init`/`uninit` error texts, no role metadata (`origin_connection`, `client_entity_mode`, `master_only`), and no connection/id-space helpers. `em_world_step` removes Master destroy candidates without `destroy`, final delta, or `uninit` (documented in `wiki/m15b-entity-map-spatial.md` §Отличия).

### 2.2 EntityFactory (E220c) — reusable as seam/token layer

| Function | Current `main.blood` | Relevant behavior | Original |
|---|---|---|---|
| `EF_TYPE_*` | `74689-74698` | 0 plant, 1 object, 2 vehicle, 3 itemDrop, 4 plantDrop, 5 projectile, 6 stagehand, 7 monster, 8 npc, 9 player | `StarEntity.hpp:34-45` |
| `ef_type_name` | `74726-74738` | `EntityTypeNames.getRight`; used for client error log type name | `StarEntity.cpp:14-25` |
| `ef_net_store` / `ef_net_load` | `74769-74783`, `74802-74814` | return tokens such as `"npc.netStore(rules)"`, `"npcDatabase.netLoadNpc(bytes,rules)"`; do not execute real stores/loads | `StarEntityFactory.cpp:43-97` |
| `ef_disk_store` / `ef_disk_load` | `74785-74797`, `74816-74829` | disk dispatch (Projectile/PlantDrop rejected) | `StarEntityFactory.cpp:99-145` |
| `ef_load_versioned_entity` / `ef_store_versioned_entity` | `74852-74861`, `74865-74869` | versioned store/load with stub version 1 | `StarEntityFactory.cpp:147-171` |

Gap for E220h: `ef_net_store`/`ef_net_load` are dispatch tokens, not entity store/load bodies. E220h should take `store`/`load` as injected seams rather than calling `ef_*` to create entities; `ef_type_name` can be reused for the client update-error text.

### 2.3 Per-entity net/delta models

| Entity | Existing Blood net model | Missing for E220h | Original net lines |
|---|---|---|---|
| **Npc** (type 8) | `npc_net_states_default` `110174-110188`; `npc_set_net_states` `110190-110230`; `npc_net_states_to_json` `110231-110269`; `npc_net_packet` `110270-110275`; `npc_write_net_state` `110277-110297` (JSON `{fromVersion, states}`, `overrideNetPoly` hack, returns `(NpcState, json, hacked)`); `npc_read_net_state` `110298-110425`; `npc_get_net_states` `110427-110460`; `npc_net_store` `110461`; `npc_enable_interpolation` `110462-110466`; `npc_disable_interpolation` `110467-110471`; `npcdb_net_load_npc` `110582` | No new-version return (C++ `NetGroup::writeNetState` returns `pair<ByteArray,uint64_t>`); JSON packet model, not `DataStream` bytes; no `DataStream` `NetGroup`; read takes JSON not bytes | `StarNpc.cpp:282-302,912-1012`; `StarNpc.cpp:162` (`netStore`) |
| **Monster** (type 7) | `mon_disk_store` `89018`, `mon_disk_load` `89106`, `mon_disk_load_monster` `89168`; role/init/uninit `89300-89432` | **No `mon_write_net_state`/`mon_read_net_state`/`mon_net_store`**; `m_netGroup` has 26 elements (`StarMonster.cpp:696-730`) and `setNetStates/getNetStates` (`732-768`) not ported; `m_networkedAnimator` etc. absent | `StarMonster.cpp:209-215,696-768`; `StarMonster.cpp:113` (`netStore`) |
| **Object** (type 1) | `oj_disk_store` `78729`, `oj_read_stored_data` `78801`, `oj_load_disk` `78883`; `OjState.is_master`/`in_world` | **No net write/read/store**; `m_netImageKeys`, `m_netGroup` elements not modeled (wiki m15e Deferred); `ClientEntityMode` deferred | `StarObject.cpp:318-324` |
| **Plant** (type 0) | `pl_disk_store` `75929`, `pl_load_disk` `75884`, `pl_update(s,dt,wind_level,is_master)` `75955-75971` | **No net write/read/store**; `tickNetInterpolation` deferred | `StarPlant.cpp:591-595` |
| **PlantDrop** (type 4) | none | No net model | `StarPlantDrop.cpp:366-370` |
| **ItemDrop** (type 3) | `idrop_new` `99925`, `idrop_disk_store` `100071`; `IdropState` `99907-99923` (`mode` is ItemDrop state, `client_entity_mode: str`, `owning_entity: i64`) | **No net write/read/store**; `m_netGroup`/`m_mode`/`m_owningEntity` NetElements absent | `StarItemDrop.cpp:195-201` |
| **ToolUser** (component) | `tu_net_elements_load` `99381-99430`; `tu_net_elements_store` `99432-99473`; `tu_net_read_delta` `99477-99520` (wire codes 0..3, decoded `Vec<TuNetMsg>`, EOF text `(EofException) Failed to read full buffer in readFull, eof reached.`); `TuNetMsg` `99475`; `TuNetDeltaRes` `99476` | No `tu_net_write_delta` / `NetItem::writeNetDelta` (codes 1/2/3 + terminator 0); no `NetItem::netStore/netLoad`; delta is decoded messages, not bytes | `StarToolUser.cpp:613-760,796-856` |
| **ItemDescriptor/ItemBag** | `eg_desc_ds_write/read` `95273-95274`; `eg_bag_write/read` `98428-98449`; `eg_idb_disk_store` `98053` | DataStream pieces exist; no entity-level `writeNetState` wiring | `StarItemDescriptor.cpp`, `StarItemBag.cpp` (not re-read for net) |
| **Humanoid** | `HumNet` `105280`; `hum_net_net_store` `105307-105314`; `hum_net_net_load` `105315-105325` (`NetHumanoid::netStore/netLoad`) | Only NetHumanoid element; no Npc group composition | `StarHumanoid.cpp:2524-2550` |
| **ArmorWearer** | `aw_net_load` `99851-99874`; `aw_net_store` `99875-99900` | netElementsNeedLoad/Store only; no per-slot delta bytes | `StarArmorWearer.cpp:325-342` |
| **StatusController** | `stcv_meta_net_store/load` `82937-82942`; `stcv_animator_net_store/load` `82943-82948`; `stcv_net_load_clear` `83223` | No `NetGroup` byte stream; fragments only | `StarStatusController.cpp:447-457,632-646` |
| **Movement/Actor** | `mvc_store_state/load_state` `84634/84641`; `amc_store_state/load_state` `85279/85289` | Used as Npc `movementController` net state; no NetElement version/delta bytes | `StarMovementController.cpp`, `StarActorMovementController.cpp` (net methods not re-read; referenced in m15f) |
| **Player/Vehicle/Projectile/Stagehand** | none | No net/disk models | `StarPlayer.cpp:1755-1759`, `StarVehicle.cpp:247-251`, `StarProjectile.cpp:152-156`, `StarStagehand.cpp:77-81` (grep only) |

Conclusion: **no entity type has a byte-level `writeNetState`/`readNetState` implementation in Blood**, and only Npc has an end-to-end (JSON) write/read pair. E220h must therefore keep entity payload/net I/O behind injected seams (`WsvNetSeam`) while porting the WorldServer/WorldClient orchestration and version bookkeeping faithfully.

### 2.4 Master/Slave role flags in existing value models

| Model | Role storage | Master/Slave helpers | Init / uninit behavior | Current `main.blood` |
|---|---|---|---|---|
| `EmEntity` (generic registry) | `mode: Option<i64>` (`None` = uninitialized; `Some(0)` = Master) | none; `em_world_step` tests `destroy && mode == Some(0)` | `em_entity_new` sets `None`; `em_add` copies mode; `em_remove` drops entry | `73268-73280`, `73745`, `74057-74084` |
| `NpcState` | `entity_mode: Option<i64>`; `origin_connection: u64`; `in_world: bool`; `entity_id: i64` | `NPC_MODE_MASTER = 0`, `NPC_MODE_SLAVE = 1`; `npc_is_master` (== 0), `npc_is_slave` (== 1) | `npc_init` rejects id 0 / already in world, sets `entity_mode = Some(mode)`, `origin_connection`, `in_world = true`; `npc_uninit` clears `entity_mode = None`, `entity_id = 0`, `origin_connection = 0`, `in_world = false`; `world() called while uninitialized` if not in world | `106114-106115`, `108201-108210`, `108590-108597`, `108755-108814`, `108815-108849` |
| `MonState` | `entity_mode: Option<i64>`; `origin_connection: u64`; `in_world: bool`; `entity_id: i64` | `mon_is_master` (== 0), `mon_is_slave` (== 1) | `mon_init` rejects null world / id 0 / already in world, sets `entity_mode = Some(mode)`, `origin_connection`, `in_world = true`; `mon_uninit` clears `entity_mode = None`, `entity_id = 0`, `in_world = false`; `world() called while uninitialized` if not in world | `88709-88718`, `89300-89301`, `89303-89407`, `89409-89432` |
| `OjState` (Object) | `is_master: bool`; `in_world: bool`; `entity_id: i64`; no `origin_connection`, no `client_entity_mode` | `oj_init(..., master: bool, ...)`; `oj_update` checks `is_master` | `oj_init` sets `entity_id`, `is_master`, `in_world = true`; `oj_uninit` sets `in_world = false` and clears script state, **leaves `is_master` and `entity_id` unchanged** (existing E220e model divergence) | `77371-77411`, `78049-78083`, `78084-78094` |
| `TuOwner` (ToolUser owner view) | `has_entity_mode: bool`; `entity_mode: i64` | `TU_ENTITY_MASTER = 0`, `TU_ENTITY_SLAVE = 1`; `tui_entity_mode(owner)` returns `(false, "(InvalidMaybeAccessException)", 0)` when `has_entity_mode == false` | caller-supplied owner snapshot | `97117-97118`, `97123-97146`, `97403-97406` |
| `PlState` (Plant) | `in_world: bool`; no mode field | `pl_update(s, dt, wind_level, is_master: bool)` | `pl_init` sets `in_world = true`; no `pl_uninit` | `75561-75571`, `75874-75883`, `75955-75971` |
| `IdropState` (ItemDrop) | `mode: i64` is **ItemDrop mode** (`Intangible/Available/Taken/Dead`, `99896-99899`), not `EntityMode`; `client_entity_mode: str`; `owning_entity: i64` | none | none | `99896-99923` |
| `HumNet` / `AwState` / `StcvCtrl` / `Mvc*` | no entity mode; net element fragments only | — | — | `105280`, `99533`, `80891+`, `83186+` |

No generic `Entity::init`/`uninit` helper exists for `EmEntity`/`Wsv*`; `npc_init`/`mon_init` implement the three `Entity::init` error texts for their own states (`108757-108758`, `89305-89307`) but `EmEntity` does not.

### 2.5 World-server / world-client orchestration in `main.blood`

Absent:
- No `wsv_`/`wcl_` (or `world_server_*`/`world_client_*`) functions or types; `grep` for `wsv_`, `wcl_`, `wsd_`, `wsr_`, `netd_`, `role_` returns 0 hits in `main.blood`.
- No connection-id space helpers (`connectionEntitySpace`, `entityIdInSpace`, `connectionForEntity`); `grep` finds only unrelated connection/nick helpers around `53369-53603`.
- No per-client slave/master net version maps, `pendingForward`, net state cache, monitoring-region set, or entity packet emission.
- Existing packet codecs (`pkt_entity_create_*` `28714-28728`, `pkt_entity_update_set_*` `28730-28759`, `pkt_entity_destroy_*` `28537-28548`, `pkt_spawn_entity_*` `28525-28536`) and `EntDelta` (`28729`) can be reused for byte-level packet shape, but E220h should model typed packet records (section 5) and can serialize them with these codecs in tests.
- `InterpM` (`48683-48715`) provides `interp_enabled`, `interp_extrapolation_hint`, `interp_lead_time`; E220h can take these values as seam inputs / client fields without wiring interpolation into entity models.

## 3. Gap analysis for E220h

Mapped to the original lines named by the wave plan and the task:

- **G1 connection/entity-id space** — `StarGameTypes.cpp:66-88`, `StarGameTypes.hpp:120-139`. Needed by server create id check (`StarWorldServer.cpp:647`), server update-set ownership (`670`), server destroy ownership (`679`), server queue-update routing (`2422`), client update-set filter (`StarWorldClient.cpp:985`), `sendEntityMessage` (`2707`), and `Npc::writeNetState` override condition (`StarNpc.cpp:287`). Missing in Blood.
- **G2 generic Entity role init/uninit** — `StarEntity.cpp:29-47,170-180`, `StarEntity.hpp:185-193`. Three exact `Entity::init` errors, `uninit` clears mode/id/world, `isMaster`/`isSlave` on `Option<EntityMode>`. Missing for `EmEntity`/facade (Npc/Monster have their own copies).
- **G3 server local Master add** — `StarWorldServer.cpp:1141-1153`. `reserveEntityId(requested)` → `init(..., Master, connection)` → `addEntity`. Missing.
- **G4 server incoming packets** — `StarWorldServer.cpp:553-564` (SpawnEntity), `646-665` (EntityCreate), `666-675` (EntityUpdateSet), `677-692` (EntityDestroy). Includes permission gates, duplicate replacement, Slave creation, `readNetState` before `init`, catch/warn behavior, `pendingForward`, `starAssert` release no-op (`StarException.hpp:60-75`). Missing.
- **G5 server removal + final delta ordering** — `StarWorldServer.cpp:2625-2647`. No entity → no-op; tile entity update; `andDie` → `destroy(nullptr)`; for each client with `maybeTake(clientSlavesNetVersion[id])` → `writeNetState(version, rules).first` → `EntityDestroyPacket(id, finalDelta, andDie)`; map remove; `uninit`. Final delta is written **after** `destroy` and **before** `uninit`; version is consumed even if delta is empty; packet is sent even if delta is empty. Missing.
- **G6 server update queue / monitoring** — `StarWorldServer.cpp:2399-2449`. Out-of-region destroy with empty final state and death=false (no write/destroy/uninit); create vs update; `masterOnly` skip; owner-client skip; update-set existence gating of write/version; `pendingForward` forwarding sets; `m_netStateCache` keyed by `(NetCompatibilityRules, (entityId, version))`; empty update-set packets still appended; cache cleared and `pendingForward` reset at tick end (`1093-1096`). Missing.
- **G7 server entity update loop** — `StarWorldServer.cpp:981-1010,1069-1070`. Sorted by type; `update`; TileEntity checkBroken/updateTileEntityTiles; `shouldDestroy && Master` queued; removal after pass with `andDie = true`; intermediate script/damage/wiring/weather/liquid/storage phases (deferred). Missing at facade level (`em_world_step` only removes map entries).
- **G8 client add/create/update/resend** — `StarWorldClient.cpp:1619-1635`, `1755-1788`, `2244-2253`, `223-233`, `2105-2126`, `2165-2191`. `ClientSlaveOnly` → `SpawnEntityPacket` only (not added); other modes → `reserveEntityId` + Master init + add + `notifyEntityCreate` (write 0 → store → create); `queueUpdatePackets` create loop + update set; `resendEntity` final delta death=false then re-create; `m_masterEntitiesNetVersion.clear()` on clearWorld. Missing.
- **G9 client incoming packets + interpolation delay** — `StarWorldClient.cpp:958-1009`. Duplicate create removes old with death=false; load/read/init(Slave)/add; interpolation enable + startup hidden + timer; update-set filter by `forConnection` and missing-delta empty read; destroy reads final state with lead time, delayed removal when interpolation enabled && death, immediate `disableInterpolation` + removal otherwise. Missing.
- **G10 client removal** — `StarWorldClient.cpp:235-268`. `andDie` → `destroy(&renderCallback)` + particle/audio/directive side effects; `maybeTake(m_masterEntitiesNetVersion[id])` → write final delta → destroy packet death=andDie; map remove; uninit. Missing.
- **G11 client update loop** — `StarWorldClient.cpp:1370-1395,1520-1521,1534`. Sorted; exception: Master rethrow, Slave log with dedup (`printException(e,true)` then `e.what()`); `shouldDestroy && Master` queue; `isMaster && clientEntityMode == ClientPresenceMaster` presence; removals with andDie=true; queue packets. Missing.
- **G12 role/net-model integration** — Existing entity value models store mode in different shapes (section 2.4) and only Npc/ToolUser/Humanoid/ArmorWearer/Status/Movement have net fragments (section 2.3). No byte-level entity net state exists. E220h cannot call existing net functions through a generic interface without inventing a wire format; it should expose seams and, in tests, cross-check the recorded `from_version`/`rules` against `npc_write_net_state` (`110277`) / `npc_net_store` (`110461`) and `ef_type_name` (`74726`). Full per-entity net wiring belongs to a later world/net wave.

## 4. Proposed E220h design

### 4.1 Scope, prefix, budget

- New prefix: **`wsv_`** for the WorldServer value facade and shared helpers; **`wcl_`** for the WorldClient value facade. Verified 0 existing `wsv_`/`wcl_`/`Wsv`/`Wcl` identifiers in `main.blood`. New types use `Wsv*` / `Wcl*`.
- Placement: append after E220g tests (`main.blood:116393`); implementation then tests; wiki `wiki/m15h-world-roles-net-deltas.md`; line map updated in the same ORC commit.
- Size target: ~550–750 implementation lines + ~500–700 test lines (18 test blocks, section 5). No existing function or test is modified; `em_*`, `ef_*`, `pkt_*`, `EntDelta`, `InterpM`, `ef_type_name`, `mo_fmt_f64`, `num_i64_str` are reused.
- Value-model conventions: state is cloned/mutated in place and returned; mutations return new `WsvServer`/`WclClient`; fallible operations return `(new_state, ..., WsvErr)` or a result struct; `WsvErr { etype, text }`, `wsv_what(e)` formats `(etype) text` / `(etype)` exactly like `StarException::what()` (`StarException_windows.cpp:180-184`).
- Observation: both facades keep an append-only `events: Vec<str>` call/order log (like `OjState.events` / `MonState.events`) so tests can assert seam-call order and counts (e.g., final delta written before `uninit`, cache reuse, missing-delta blank read). Event strings are model instrumentation, not C++ output; exact C++ log/warn texts are returned in `warns` / `err`.

### 4.2 Constants and shared helpers

```blood
priv const WSV_SERVER_CONNECTION: u64 = 0u64
priv const WSV_MIN_CLIENT_CONNECTION: u64 = 1u64
priv const WSV_MAX_CLIENT_CONNECTION: u64 = 16383u64
priv const WSV_MIN_SUBWORLD_CONNECTION: u64 = 16384u64
priv const WSV_MAX_SUBWORLD_CONNECTION: u64 = 32766u64
priv const WSV_ENTITY_SPACE: i64 = 65536i64
priv const WSV_MAX_SERVER_ENTITY_ID: i64 = 2147483647i64
priv const WSV_MODE_MASTER: i64 = 0i64
priv const WSV_MODE_SLAVE: i64 = 1i64
priv const WSV_CEM_SLAVE_ONLY: i64 = 0i64
priv const WSV_CEM_MASTER_ALLOWED: i64 = 1i64
priv const WSV_CEM_PRESENCE_MASTER: i64 = 2i64
```

- `wsv_conn_space(conn: u64) -> (i64, i64, WsvErr)` — port of `connectionEntitySpace` (`StarGameTypes.cpp:66-76`):
  - `conn == 0` → `(1, 2147483647, ok)`;
  - `1 <= conn <= 32766` → `begin = -(conn as i64) * 65536`, `end = begin + 65535`, ok;
  - otherwise → `(0, 0, WsvErr { etype: "StarException", text: "Invalid connection id in clientEntitySpace(<conn>)" })`.
- `wsv_entity_id_in_space(id: i64, conn: u64) -> (bool, WsvErr)` — `id >= begin && id <= end` (`StarGameTypes.cpp:78-81`); propagates the space error.
- `wsv_connection_for_entity(id: i64) -> u64` — `if id > 0 { 0 } else { ((-id - 1) / 65536 + 1) as u64 }` (`StarGameTypes.cpp:83-88`). Note `id == 0` yields `1` in C++ truncating division; preserve.
- `wsv_what(e: WsvErr) -> str` — `""` if `etype == "" && text == ""`; `"(<etype>)"` if `text == ""`; `"(<etype>) <text>"` otherwise (`StarException_windows.cpp:180-184`).
- `wsv_ok() -> WsvErr`.

### 4.3 Types

```blood
priv struct WsvErr { etype: str, text: str }

// Entity description supplied by caller (stands in for the entity object's
// position/metaBoundBox/uniqueId/clientEntityMode/masterOnly accessors).
priv struct WsvEntSpec {
    ent_type: i64,
    pos_x: f64, pos_y: f64,
    box_mn_x: f64, box_mn_y: f64, box_mx_x: f64, box_mx_y: f64,
    unique_id: Option<str>,
    client_entity_mode: i64,   // WSV_CEM_*
    master_only: bool,
    should_destroy: bool,
}

// Per-entity role metadata kept beside EmMap (keyed by entity id).
priv struct WsvRole {
    id: i64,
    origin_connection: u64,
    client_entity_mode: i64,
    master_only: bool,
    should_destroy: bool,
}

priv struct WsvClient {
    client_id: u64,
    admin: bool,
    local: bool,
    can_modify: bool,
    rules: str,                       // NetCompatibilityRules token
    interp_enabled: bool,
    interp_extrapolation_hint: f64,
    interp_lead_time: f64,
    pending_forward: bool,
    slaves_net_version: Vec<(i64, u64)>,   // insertion order; C++ HashMap order unspecified
}

priv struct WsvCacheEntry { rules: str, entity_id: i64, from_version: u64, delta: Vec<u8>, new_version: u64 }

priv struct WsvServer {
    map: EmMap,
    roles: Vec<WsvRole>,
    clients: Vec<WsvClient>,          // OrderedHashMap insertion order (StarWorldServer.hpp:438)
    net_cache: Vec<WsvCacheEntry>,    // cleared by wsv_end_tick
    events: Vec<str>,
}

priv struct WsvCreatePkt { client: u64, entity_type: i64, store: Vec<u8>, first_state: Vec<u8>, entity_id: i64 }
priv struct WsvDestroyPkt { client: u64, entity_id: i64, final_state: Vec<u8>, death: bool }
priv struct WsvUpdateSetPkt { for_connection: u64, deltas: Vec<EntDelta> }
priv struct WsvSpawnPkt { client: u64, entity_type: i64, store: Vec<u8>, first_state: Vec<u8> }

priv struct WsvOut {
    creates: Vec<WsvCreatePkt>,
    updates: Vec<WsvUpdateSetPkt>,
    destroys: Vec<WsvDestroyPkt>,
    spawns: Vec<WsvSpawnPkt>,
}

priv struct WsvRecvRes { ok: bool, err: WsvErr, warns: Vec<str>, out: WsvOut, entity_id: i64 }
priv struct WsvStepRes { ok: bool, err: WsvErr, visited: Vec<i64>, removed: Vec<i64>, out: WsvOut }

priv struct WsvWriteOut { delta: Vec<u8>, version: u64, err: WsvErr }
priv struct WsvLoadOut { ok: bool, handle: i64, err: WsvErr }
priv struct WsvStoreOut { bytes: Vec<u8>, err: WsvErr }
priv struct WsvDestroyOut { particles: i64, audios: i64, err: WsvErr }
priv struct WsvUpdateOut { should_destroy: bool, err: WsvErr, full: str }

priv struct WsvNetSeam {
    write: fn(i64, u64, str) -> WsvWriteOut,       // entity id, fromVersion, rules
    read: fn(i64, Vec<u8>, f64, str) -> WsvErr,    // entity/handle id, bytes, interpolationTime, rules
    store: fn(i64, str) -> WsvStoreOut,            // entity id, rules (netStoreEntity)
    load: fn(i64, Vec<u8>, str) -> WsvLoadOut,     // entityType, storeData, rules (netLoadEntity)
    destroy: fn(i64, bool) -> WsvDestroyOut,       // entity id, andDie/renderCallback flag
    uninit: fn(i64) -> WsvErr,                     // entity id
}

priv struct WsvStepSeam {
    update: fn(i64, f64, u64) -> WsvUpdateOut,     // entity id, dt, step (update + shouldDestroy)
    tile: fn(i64, bool) -> WsvErr,                 // entity id, doBreakChecks (TileEntity hook)
}

// Client side
priv struct WclTimer { delay: f64, kind: i64, entity_id: i64 }   // kind 0 = startupHidden remove, 1 = delayed destroy
priv struct WclClient {
    client_id: u64,
    in_world: bool,
    rules: str,
    interp_enabled: bool,
    interp_extrapolation_hint: f64,
    interp_lead_time: f64,
    map: EmMap,
    roles: Vec<WsvRole>,
    master_net_version: Vec<(i64, u64)>,
    startup_hidden: Vec<i64>,
    timers: Vec<WclTimer>,
    seen_errors: Vec<str>,
    events: Vec<str>,
}
priv struct WclStepRes { ok: bool, err: WsvErr, visited: Vec<i64>, removed: Vec<i64>, presence: Vec<i64>, out: WsvOut }
```

`WsvEntSpec` fields map to `EmEntity` via `em_entity_new(0, spec.ent_type, V2{spec.pos_x, spec.pos_y}, V2{spec.box_mn_x, spec.box_mn_y}, V2{spec.box_mx_x, spec.box_mx_y}, spec.unique_id)`. `WsvNetSeam` callbacks are pure named functions in tests (Blood has no closures/globals; same pattern as `mvc_tick_master` function parameters `84956-84964` and `MvcCollisionSeam` `84959-84962`).

### 4.4 Server functions (all `wsv_`)

1. `wsv_new(world_w: f64, world_h: f64, begin_id: i64, end_id: i64) -> WsvServer`
   - `map = em_new_world(world_w, world_h, begin_id, end_id)`, empty roles/clients/cache/events. Server id space is `begin_id = 1`, `end_id = 2147483647` in normal use (`StarGameTypes.hpp:120-123`); range is a constructor parameter for tests.
2. `wsv_add_client(s0, client_id, admin, local, can_modify, rules, interp_enabled, extrap_hint, lead_time) -> (WsvServer, WsvErr)`
   - Model helper (C++ `ClientWorldInfo` ctor `StarWorldServer.cpp:3040-3041` + `ClientInfo` `StarWorldServer.hpp:307-311` + `couldModify` 332). Appends to `clients` (insertion order). Duplicate client id behavior not in read original (`OrderedHashMap::add` not read): document precondition unique; return `WsvErr { etype: "StarException", text: "Duplicate client id <id>" }` only if implementer wants a guard — mark as model-only.
3. `wsv_add_local(s0, spec, connection, requested_id) -> (WsvServer, i64, WsvErr)`
   - Port of `WorldServer::addEntity` (`StarWorldServer.cpp:1141-1153`):
     1. `r = em_reserve_specific(s0.map, requested_id)`; on error return `(s0, 0, WsvErr{"EntityMapException", r.2})`; **apply the reserve-updated map** (next_id may advance even if later add fails; C++ argument evaluation order of `init(this, reserveEntityId(...), ...)` at `1148` is unspecified — Blood does reserve then init, documented).
     2. Build `EmEntity` from `spec`; run generic init (`wsv_ent_init` semantics): world present (always true for local add), `id != 0`, not already initialized (`mode is .Some`); on error return `(s_with_reserve, 0, err)`.
     3. Set `mode = Some(WSV_MODE_MASTER)`, call `em_add`; on error return `(s_with_reserve, 0, WsvErr{"EntityMapException", err})`.
     4. Push `WsvRole { id, origin_connection: connection, client_entity_mode: spec.client_entity_mode, master_only: spec.master_only, should_destroy: spec.should_destroy }`; events `"init:<id>:Master:<connection>"`, `"add:<id>"`.
     5. Tile entity hook (`updateTileEntityTiles`) deferred: event `"tile:<id>:add"` if caller marks `ent_type` as TileEntity; model keeps it as a seam/no-op (documented).
   - Return `(server, id, ok)`.
4. `wsv_remove_entity(s0, id, and_die, seam) -> (WsvServer, Vec<WsvDestroyPkt>, WsvErr)`
   - Port of `WorldServer::removeEntity` (`StarWorldServer.cpp:2625-2647`), exact order:
     1. `em_entity(s.map, id)`; if `None` → `(s, [], ok)` (2626-2628).
     2. TileEntity update (`2630-2631`): if entity type is TileEntity → event `"tile:<id>:remove"` (seam hook; no-op by default).
     3. If `and_die` → `seam.destroy(id, false)`; on error return `(s, packets_so_far, err)` without touching clients/map (C++ exception aborts `removeEntity`; `destroy` is `entity->destroy(nullptr)` `2633-2634`). Event `"destroy:<id>:false:<particles>:<audios>"`.
     4. For each `client` in `s.clients` insertion order: find and **remove** `(id, version)` from `client.slaves_net_version` (analog of `maybeTake`, `StarMap.hpp:168-178`); if present:
        - `w = seam.write(id, version, client.rules)`; on error return `(s, packets_so_far, w.err)` (version already removed; C++ `maybeTake` already erased before `writeNetState` may throw).
        - event `"write:<id>:<version>:<rules>-><new_version>:<len>"`.
        - append `WsvDestroyPkt { client: client.client_id, entity_id: id, final_state: w.delta, death: and_die }` **even when `w.delta` is empty** (`2640-2641`; `writeNetState(...).first` only).
     5. `em_remove(s.map, id)`; remove role; event `"map.remove:<id>"`; then `seam.uninit(id)`; on error return `(s, packets, err)` after map removal (C++ `uninit()` `2646` after `removeEntity` `2645`); event `"uninit:<id>"`.
   - Note final delta is written after `destroy` and before map removal and `uninit`; only clients with a stored version get packets; `and_die` is the packet `death` flag (`EntityDestroyPacket`, `StarNetPackets.hpp:798-810`).
5. `wsv_handle_spawn_entity(s0, client_id, spec, entity_type, store, first_state, seam) -> (WsvServer, WsvRecvRes)`
   - Port of `SpawnEntityPacket` handling (`StarWorldServer.cpp:553-564`):
     - Look up client; missing → `ok=false` `Key '<id>' not found in Map::get()`.
     - Gate `can_modify || !(entity_type == 0 || entity_type == 1)` (Object = 1, Plant = 0; `555`): if denied, return `ok=true`, empty out/warns (silently dropped; no seam calls).
     - `try`: `load = seam.load(entity_type, store, rules)`; if `!load.ok` → catch path. `read = seam.read(load.handle, first_state, 0.0, rules)`; if error → catch path. Build entity from `spec`; reserve `id = em_reserve_specific(map, 0)` (`addEntity(entity, clientId)` default `entityId = NullEntityId`, `1144-1148`); init Master with `origin_connection = client_id`; `em_add`. Any error → catch path.
     - Catch path: `warn = "WorldServer: rejected SpawnEntity from client <client_id>: " + wsv_what(err)` (`562`); `ok=true`, `warns=[warn]`, no add (reserve-advanced `next_id` remains, as in C++).
     - Success: event `"load:...->handle"`, `"read:<handle>:<len>:0:<rules>"`, `"init:<id>:Master:<client_id>"`, `"add:<id>"`; `out` empty; `entity_id = id`.
6. `wsv_handle_entity_create(s0, client_id, spec, entity_type, store, first_state, entity_id, seam) -> (WsvServer, WsvRecvRes)`
   - Port of `EntityCreatePacket` handling (`StarWorldServer.cpp:646-665`):
     - `check = wsv_entity_id_in_space(entity_id, client_id)`; if `!check.0` → `ok=false`, `err = WsvErr{"WorldServerException", "WorldServer received entity create packet with illegal entity id <entity_id>."}` (`648`, thrown outside try/catch, aborts handling), no state change.
     - Else `try` (`650-664`):
       - If `em_contains(map, entity_id)`: event `"error:WorldServer received duplicate entity create packet from client, deleting old entity <id>"` (`652`, no client id in text); call `wsv_remove_entity(s, entity_id, false, seam)`; if it errors → catch path with that error; append its `destroys` to `out.destroys` (old tracking clients receive final deltas death=false; old entity `destroy` not called).
       - `load = seam.load(entity_type, store, rules)`; if `!ok` → catch path.
       - `read = seam.read(load.handle, first_state, 0.0, rules)`; if error → catch path (read **before** init, `657`).
       - Generic init with `entity_id` directly (**not** `reserveEntityId`), `mode = Slave`, `origin_connection = client_id` (`658`; `init(this, entityCreate->entityId, EntityMode::Slave, clientId)`); errors `Entity::init called with null world pointer` / `... null entity id` / `... when already initialized` (`StarEntity.cpp:30-35`).
       - `em_add` with packet id (`659`).
       - If `client.interp_enabled`: event `"enableInterp:<id>:<hint>"` (`660-661`, `enableInterpolation(extrapolationHint)`).
       - Success: events `"load:..."`, `"read:..."`, `"init:<id>:Slave:<client_id>"`, `"add:<id>"`.
     - Catch path: `warn = "WorldServer: rejected EntityCreate from client <client_id>: " + wsv_what(err)` (`663`); `ok=true`, `warns=[warn]`, no new entity added; duplicate removal already applied is not rolled back.
7. `wsv_handle_entity_update_set(s0, client_id, deltas: Vec<EntDelta>, lead_time: f64, seam) -> (WsvServer, WsvRecvRes)`
   - Port of `EntityUpdateSetPacket` handling (`StarWorldServer.cpp:666-675`):
     - C++ ignores `entityUpdateSet->forConnection` on the server and checks `connectionForEntity(entityId) == clientId` (`670`); `forConnection` is not an input here (document).
     - Iterate entities in `s.map.entries` insertion order; for each `e` with `wsv_connection_for_entity(e.id) == client_id`:
       - if `e.mode != Some(WSV_MODE_SLAVE)` → event `"assert:not-slave:<id>"`; continue to read anyway (release `starAssert` is a no-op, `StarException.hpp:73-75`; document).
       - `delta = lookup(deltas, e.id) ?? Vec::new()` — **missing key reads an empty delta** (`deltas.value(entityId)` default, `StarMap.hpp:197-204`).
       - `r = seam.read(e.id, delta, lead_time, rules)`; on error return `ok=false, err=r` immediately (no catch; `pending_forward` not yet set).
       - event `"read:<id>:<len>:<lead>:<rules>"`.
     - After loop set `client.pending_forward = true` (`675`).
     - Return `ok=true`.
8. `wsv_handle_entity_destroy(s0, client_id, entity_id, final_state, death, lead_time, seam) -> (WsvServer, WsvRecvRes)`
   - Port of `EntityDestroyPacket` handling (`StarWorldServer.cpp:677-692`):
     - Look up client; `entity_connection = wsv_connection_for_entity(entity_id)`.
     - Permission check first (`680`): if `!(client.admin || entity_connection == client.client_id || entity_connection == 0)` → warn `"WorldServer: rejecting EntityDestroy from client <client_id> of other client entity <entity_id>"` (`691`), `ok=true`, no state change (warn is emitted even if the entity does not exist).
     - If entity exists (`681`):
       - Inner gate (`682`): `if entity_connection != 0 || (client.can_modify || role.origin_connection == client.client_id)`:
         - `seam.read(entity_id, final_state, lead_time, rules)`; on error return `ok=false` (no catch).
         - event `"read:<id>:<len>:<lead>:<rules>"`; event `"disableInterp:<id>"` (`686` `disableInterpolation()` always called).
         - `r = wsv_remove_entity(s, entity_id, death, seam)` (`687`); on error return `ok=false`; append `r.1` to `out.destroys`.
       - Else silently skip (no warn, no read, no remove).
     - Missing entity → no-op `ok=true`.
9. `wsv_queue_update_packets(s0, client_id, send_remote_updates, monitored_ids: Vec<i64>, seam) -> (WsvServer, WsvOut, WsvErr)`
   - Port of `WorldServer::queueUpdatePackets` entity section (`StarWorldServer.cpp:2399-2449`):
     - Look up client (missing → `Key '<id>' not found in Map::get()`).
     - `monitored_set` from `monitored_ids`; C++ builds `HashSet<EntityPtr>` from `entityQuery` over monitoring regions (`2399-2401`), order unspecified; Blood uses the supplied list order (documented; caller can compute via `em_query_rect` `73847`).
     - Out-of-region (`2404-2410`): for each `(id, version)` in `client.slaves_net_version` order not in `monitored_set`: emit `WsvDestroyPkt { client: client_id, entity_id: id, final_state: [], death: false }`; remove from `client.slaves_net_version`; **no write/destroy/uninit** (entity stays in map).
     - Build target update-set connections in order: `0` if `send_remote_updates || client.local` (`2413-2414`); then each other client `p` in `s.clients` order where `p.client_id != client_id && p.pending_forward` (`2415-2418`). Create one `WsvUpdateSetPkt { for_connection, deltas: [] }` per target.
     - For each `id` in `monitored_ids` (skip ids not in map? C++ iterates `monitoredEntity` pointers, so all exist; facade skips missing with no event or logs `"missing:<id>"` — document):
       - `connection_id = wsv_connection_for_entity(id)`; if `connection_id == client_id` → skip entirely (`2423`).
       - `rules = client.rules`.
       - If `(id, version)` in `client.slaves_net_version` (`2425`):
         - If a target update set exists for `connection_id` (`2426`):
           - cache key `(rules, id, version)` in `s.net_cache`; on miss call `seam.write(id, version, rules)`; on error return `(s, out, err)`; insert cache entry; event `"write:..."` (or `"cache:<id>:<version>:<rules>"` on hit). C++ cache key is `(NetCompatibilityRules, (entityId, fromVersion))` (`2428-2431`, `437`).
           - if `delta.len() > 0` append `EntDelta { entity_id: id, delta }` to that update set (`2433-2434`).
           - update stored version to `new_version` (`2435`) regardless of empty delta.
         - Else (no update set for `connection_id`): do nothing — no write, version unchanged (`2426` inner if).
       - Else if `!role.master_only` (`2437`):
         - `w = seam.write(id, 0, rules)`; on error return error; event `"write:<id>:0:<rules>-><new_version>:<len>"`.
         - `st = seam.store(id, rules)` (`entityFactory->netStoreEntity`, `2442`); on error return error; event `"store:<id>:<rules>:<len>"`.
         - Add `(id, w.version)` to `client.slaves_net_version` (`2440`).
         - Append `WsvCreatePkt { client: client_id, entity_type: e.ent_type, store: st.bytes, first_state: w.delta, entity_id: id }` (`2441-2442`) — emitted even if `first_state` is empty.
       - Else (`master_only`): nothing (`2437` condition false).
     - Append all target update-set packets to `out.updates` in order (`2447-2448`) **even when `deltas` is empty**.
10. `wsv_end_tick(s0) -> WsvServer`
    - Clear `net_cache`; set every `client.pending_forward = false` (`StarWorldServer.cpp:1093-1096`; called once after queueing all clients).
11. `wsv_world_step(s0, dt, step, do_break_checks, net_seam, step_seam) -> (WsvServer, WsvStepRes)`
    - Port of `WorldServer::update` entity pass and removal (`StarWorldServer.cpp:981-1010,1069-1070`):
      - Snapshot ids/types, `em_sort_ids_by_type` (`73985`) ascending type; for each visited id in order:
        - `u = step_seam.update(id, dt, step)`; if error return `ok=false`, visited so far, nothing removed (C++ throw aborts `updateAllEntities` before removal loop).
        - Update entity `destroy = u.should_destroy`, `role.should_destroy = u.should_destroy`; event `"update:<id>:<should_destroy>"`.
        - If TileEntity: `step_seam.tile(id, do_break_checks)` (C++ `989-996`: `checkBroken` only when `doBreakChecks && regionActive(...)`, then `updateTileEntityTiles`; seam models both); on error return `ok=false`, nothing removed; event `"tile:<id>"`.
        - Call `em_set_entity_info(s.map, index)`; on error return `ok=false` with `EntityMapException`, visited so far, nothing removed (C++ `updateEntityInfo` inside `updateAllEntities` can throw; `StarEntityMap.cpp:126-143`).
      - After pass: queue `visited` ids where `entity.destroy && entity.mode == Some(WSV_MODE_MASTER)` (`998-999`, `1069-1070`).
      - For each queued id in queue order: `r = wsv_remove_entity(s, id, true, net_seam)`; on error return `ok=false`, visited, removed so far, out packets so far (C++ exception aborts removal loop); append `r.1` to `out.destroys`; push id to `removed`.
      - Return `ok=true`, visited, removed, out. Intermediate script/damage/wiring/weather/liquid/storage phases (`1004-1067`) are not modeled; documented.

### 4.5 Client functions (all `wcl_`)

1. `wcl_new(client_id, rules, interp_enabled, extrap_hint, lead_time, world_w, world_h, begin_id, end_id) -> WclClient`
   - `in_world = true` (caller sets `in_world = false` via helper `wcl_set_in_world` or constructor parameter to test the `!inWorld()` no-op in `addEntity`), empty map/roles/versions/timers/events.
2. `wcl_add_entity(c0, spec, requested_id, seam) -> (WclClient, i64, WsvOut, WsvErr)`
   - Port of `WorldClient::addEntity` (`StarWorldClient.cpp:1619-1635`):
     - If `!c.in_world` → no-op `(c, 0, empty out, ok)` (`1623-1624`).
     - If `spec.client_entity_mode != WSV_CEM_SLAVE_ONLY` (`1626`):
       - `r = em_reserve_specific(map, requested_id)`; error → return error.
       - init Master: set `mode = Some(0)`, `origin_connection = 0` (default `ServerConnectionId`, `StarEntity.hpp:56`); `em_add`; error → return error.
       - `n = wcl_notify_entity_create(c, id, seam)` (`1629`); append `n.out`; return `(c, id, out, err)`.
     - Else (`ClientSlaveOnly`, `1630-1633`):
       - Entity is **not** added and gets no version. Call `w = seam.write(0, 0, rules)` (uninitialized entity id 0; C++ argument evaluation order of `EntityCreatePacket`/`SpawnEntityPacket` constructor args is unspecified — Blood does write then store, documented), then `st = seam.store(0, rules)`; emit `WsvSpawnPkt { client: client_id, entity_type: spec.ent_type, store: st.bytes, first_state: w.delta }`. Errors propagate. Return `(c, 0, out, ok)`.
3. `wcl_notify_entity_create(c0, id, seam) -> (WclClient, WsvOut, WsvErr)`
   - Port of `StarWorldClient.cpp:2244-2253`:
     - Find entity + role; if missing or not `isMaster` or `master_net_version` already contains `id` → no-op.
     - `w = seam.write(id, 0, rules)`; `st = seam.store(id, rules)`; store `(id, w.version)` in `master_net_version`; emit `WsvCreatePkt { client: client_id, entity_type, store: st.bytes, first_state: w.delta, entity_id: id }` (even if `first_state` empty). Events `"write:..."`, `"store:..."`.
4. `wcl_remove_entity(c0, id, and_die, seam) -> (WclClient, WsvOut, WsvErr)`
   - Port of `StarWorldClient.cpp:235-268`:
     - Missing entity → no-op (`236-238`).
     - If `and_die` (`240-258`): `d = seam.destroy(id, true)` (client passes `&renderCallback`); on error return error before versions/map; event `"destroy:<id>:true:<particles>:<audios>"`. (Directive index `unsigned(entityId) % directives->size()` and particle/audio accumulation deferred; counts returned by seam.)
     - Find and remove `(id, version)` from `master_net_version` (`260`, `maybeTake`): if present, `w = seam.write(id, version, rules)`; on error return error (version already removed; map not removed; destroy already done); emit `WsvDestroyPkt { client: client_id, entity_id: id, final_state: w.delta, death: and_die }` (`263`, even if delta empty).
     - `em_remove(map, id)`; remove role; event `"map.remove:<id>"`; `seam.uninit(id)`; event `"uninit:<id>"` (`266-267`).
5. `wcl_handle_entity_create(c0, spec, entity_type, store, first_state, entity_id, seam) -> (WclClient, WsvRecvRes)`
   - Port of `StarWorldClient.cpp:958-979` (no try/catch in original):
     - If `em_contains(map, entity_id)`: event `"error:WorldClient received entity create packet with duplicate entity id <id>, deleting old entity."` (`960`, trailing period); `r = wcl_remove_entity(c, entity_id, false, seam)`; on error return `ok=false`; append `r.1` to `out.destroys`.
     - `load = seam.load(entity_type, store, rules)`; `!ok` → return `ok=false, err=load.err` (propagates, no add).
     - `read = seam.read(load.handle, first_state, 0.0, rules)`; error → return `ok=false` (read before init, `966`).
     - Init Slave: `mode = Some(1)`, `origin_connection = 0` (default, `967`); `em_add`; error → return `ok=false` (no catch).
     - If `c.interp_enabled` (`970-978`): event `"enableInterp:<id>:<hint>"`; push id to `startup_hidden`; append `WclTimer { delay: c.interp_lead_time, kind: 0, entity_id: entity_id }`.
     - Success events `"load:..."`, `"read:..."`, `"init:<id>:Slave:0"`, `"add:<id>"`.
6. `wcl_handle_entity_update_set(c0, for_connection, deltas, lead_time, seam) -> (WclClient, WsvRecvRes)`
   - Port of `StarWorldClient.cpp:981-989`:
     - Iterate entities in insertion order; for each with `wsv_connection_for_entity(id) == for_connection`:
       - if `mode != Some(1)` → event `"assert:not-slave:<id>"`; still read (release `starAssert` no-op).
       - `delta = lookup(deltas, id) ?? Vec::new()` (missing key → empty delta).
       - `seam.read(id, delta, lead_time, rules)`; error → return `ok=false` (no catch); event `"read:..."`.
     - Return `ok=true`.
7. `wcl_handle_entity_destroy(c0, entity_id, final_state, death, lead_time, seam) -> (WclClient, WsvRecvRes)`
   - Port of `StarWorldClient.cpp:991-1009`:
     - If entity missing → no-op `ok=true` (no read, no timer, no packet).
     - `seam.read(entity_id, final_state, lead_time, rules)`; error → return `ok=false` (no catch); event `"read:..."`.
     - If `c.interp_enabled && death` (`998-1004`): append `WclTimer { delay: lead_time, kind: 1, entity_id }` (C++ `timer(interpolationLeadTime(), ...)`); no immediate disable/removal.
     - Else (`1005-1007`): event `"disableInterp:<id>"`; `r = wcl_remove_entity(c, entity_id, death, seam)`; append `r.1` to `out.destroys`; error propagates.
     - Return `ok=true`.
8. `wcl_advance_timers(c0, dt, seam) -> (WclClient, WsvOut, WsvErr)`
   - Port of timer update (`StarWorldClient.cpp:1354-1368`): subtract `dt` from each timer delay in insertion order; collect timers with `delay <= 0`, remove them; execute in collection order:
     - kind 0: remove `entity_id` from `startup_hidden`; event `"startupHidden.remove:<id>"`.
     - kind 1: event `"disableInterp:<id>"`; `r = wcl_remove_entity(c, entity_id, true, seam)` (the lambda captures `entityDestroy->death` which is true on this branch); append `r.1` to out; error → return error.
9. `wcl_queue_update_packets(c0, send_entity_updates, seam) -> (WclClient, WsvOut, WsvErr)`
   - Port of `StarWorldClient.cpp:1755-1788` (entity packets only; `StepUpdatePacket`/`WorldClientStateUpdatePacket`/damage packets deferred):
     - For each entity in insertion order: `wcl_notify_entity_create` (C++ `forAllEntities(notifyEntityCreate)` at `1765`); append creates.
     - If `send_entity_updates` (`1767-1780`): build `WsvUpdateSetPkt { for_connection: c.client_id, deltas: [] }`; for each entity with `(id, version)` in `master_net_version` (entity insertion order): `w = seam.write(id, version, rules)`; if `w.delta.len() > 0` append `EntDelta { id, delta }`; update stored version to `w.version` regardless; on error return error. Append update-set packet even if `deltas` empty (`1779`).
     - Return `(c, out, ok)`.
10. `wcl_resend_entity(c0, id, seam) -> (WclClient, WsvOut, WsvErr)`
    - Port of `StarWorldClient.cpp:223-233`:
      - Guard: entity missing, or not Master, or no version in `master_net_version` → no-op.
      - Remove/take `(id, version)`; `w = seam.write(id, version, rules)`; on error return error (version already taken); emit `WsvDestroyPkt { client: client_id, entity_id: id, final_state: w.delta, death: false }` (`231`); then `n = wcl_notify_entity_create(c, id, seam)` (writes from version 0 again, stores new version, emits create); append `n.out`.
11. `wcl_world_step(c0, dt, step, send_entity_updates, net_seam, step_seam) -> (WclClient, WclStepRes)`
    - Port of `StarWorldClient.cpp:1370-1395,1520-1521,1534`:
      - Snapshot ids/types, `em_sort_ids_by_type`; for each visited id:
        - `u = step_seam.update(id, dt, step)`.
        - If `u.err` non-empty:
          - if Master (`mode == Some(0)`): return `ok=false, err=u.err` (C++ `throw e;` at `1375-1376`; nothing removed, no queue packets).
          - else (Slave): `what = wsv_what(u.err)`; `key = if u.full != "" { u.full } else { what }`; `issue = if seen_errors contains key { what } else { insert key; if u.full != "" { u.full } else { what } }` (C++ dedup by `hashOf(printException(e,true))`, `1378-1384`); log `"WorldClient: Exception caught in <type_name>::update (<id>): <issue>"` (`1385`; `<type_name>` = `ef_type_name(e.ent_type)` or `"<unknown>"`); continue.
        - Else update `destroy = u.should_destroy`, `role.should_destroy = u.should_destroy`; event `"update:<id>:<should_destroy>"`.
        - If TileEntity → `step_seam.tile(id, false)`? C++ client update does not call TileEntity checkBroken/tile update in the entity callback (`1372-1395` only update/shouldDestroy/presence); no tile seam call on client.
        - `em_set_entity_info`; on error return `ok=false` (nothing removed).
        - If `destroy && mode == Some(0)` → queue removal (`1389-1390`).
        - If `mode == Some(0) && role.client_entity_mode == WSV_CEM_PRESENCE_MASTER` → append id to `presence` (`1391-1392`; even if queued for removal).
      - After pass: for each queued id in queue order `r = wcl_remove_entity(c, id, true, net_seam)`; append destroys; on error return `ok=false`, removed so far, out so far; push removed.
      - `q = wcl_queue_update_packets(c, send_entity_updates, net_seam)`; append `q.out` (`1534`); error propagates.
      - Return `ok=true`, visited, removed, presence, out.

### 4.6 Exact error / log texts

| Text | Source | Where produced |
|---|---|---|
| `Invalid connection id in clientEntitySpace(<conn>)` | `StarGameTypes.cpp:74` | `wsv_conn_space` for `conn > 32766` |
| `(EntityException) Entity::init called with null world pointer` | `StarEntity.cpp:30-31`, `StarException_windows.cpp:180-184` | generic init helper when world absent |
| `(EntityException) Entity::init called with null entity id` | `StarEntity.cpp:32-33` | generic init helper id == 0 |
| `(EntityException) Entity::init called when already initialized` | `StarEntity.cpp:34-35` | generic init helper `mode is .Some` |
| `(StarException) world() called while uninitialized` | `StarEntity.cpp:145-150` | `uninit`/world-access seam (existing Npc/Monster models use same raw text) |
| `WorldServer received entity create packet with illegal entity id <id>.` | `StarWorldServer.cpp:647-648` | `wsv_handle_entity_create` fatal (`ok=false`, etype `WorldServerException`) |
| `WorldServer received duplicate entity create packet from client, deleting old entity <id>` | `StarWorldServer.cpp:652` | error event, no period |
| `WorldServer: rejected EntityCreate from client <client>: <what>` | `StarWorldServer.cpp:663` | `warns` entry; `<what>` = `wsv_what(err)` |
| `WorldServer: rejected SpawnEntity from client <client>: <what>` | `StarWorldServer.cpp:562` | `warns` entry |
| `WorldServer: rejecting EntityDestroy from client <client> of other client entity <id>` | `StarWorldServer.cpp:691` | `warns` entry (permission check before entity lookup) |
| `WorldClient received entity create packet with duplicate entity id <id>, deleting old entity.` | `StarWorldClient.cpp:960` | error event, **trailing period** |
| `WorldClient: Exception caught in <type>::update (<id>): <issue>` | `StarWorldClient.cpp:1385` | client slave update error log; `<type>` from `ef_type_name` (`main.blood:74726-74738`) |
| `(EntityMapException) No more entity id space in EntityMap::reserveEntityId` | `StarEntityMap.cpp:20`; `main.blood:73267` | wrapped from `em_reserve_specific` |
| `(EntityMapException) Duplicate entity id '<id>' in EntityMap::addEntity` | `StarEntityMap.cpp:59`; `main.blood:73382` | wrapped from `em_add` |
| `(EntityMapException) Entity id: <id> type: <type> bound box is negative or beyond the maximum entity bound box size in EntityMap::addEntity` | `StarEntityMap.cpp:62-63`; `main.blood:73388` | wrapped from `em_add` |
| `(EntityMapException) Null entity id in EntityMap::addEntity` | `StarEntityMap.cpp:66`; `main.blood:73391` | wrapped from `em_add` |
| `(EntityMapException) Duplicate entity unique id (<unique>) on entity id (<id>) in EntityMap::addEntity` | `StarEntityMap.cpp:69-70`; `main.blood:73395` | wrapped from `em_add` |
| `(EntityMapException) Duplicate entity unique id on entity ids (<existing>) and (<current>)` | `StarEntityMap.cpp:108-109`; `main.blood:73977` | from `em_set_entity_info` in step pass |
| `Key '<key>' not found in Map::get()` | `StarMap.hpp:184` | missing client id lookup in facade |

`wsv_what` must include the `(Type)` prefix because C++ `Logger::warn("...: {}", e.what())` and `printException` embed `(Type) message` (`StarException_windows.cpp:170-193`).

### 4.7 Event log strings (model instrumentation)

- `load:<type>:<store_len>:<rules>-><handle>`
- `read:<id>:<len>:<lead>:<rules>` (`<lead>` via `mo_fmt_f64`, `main.blood:81028`)
- `write:<id>:<from_version>:<rules>-><new_version>:<len>`
- `cache:<id>:<from_version>:<rules>` (cache hit; no `write` event)
- `store:<id>:<rules>:<len>`
- `destroy:<id>:<and_die>:<particles>:<audios>`
- `uninit:<id>`
- `init:<id>:<Master|Slave>:<origin_connection>`
- `add:<id>`
- `map.remove:<id>`
- `enableInterp:<id>:<hint>` / `disableInterp:<id>`
- `update:<id>:<should_destroy>`
- `tile:<id>`
- `assert:not-slave:<id>`
- `startupHidden.remove:<id>`
- `error:<text>` / `warn:<text>`

### 4.8 Reuse map and implementation order

- Reuse: `em_new_world` `73286`, `em_entity_new` `73289`, `em_reserve_specific` `73366`, `em_add` `73378`, `em_remove` `73406`, `em_entity` `73313`, `em_contains` `73312`, `em_index` `73303`, `em_set_entity_info` `73960`, `em_sort_ids_by_type` `73985`, `EntDelta` `28729`, `ef_type_name` `74726`, `mo_fmt_f64` `81028`, `num_i64_str` `3591`.
- Do **not** call `em_world_step` (`74057`) inside `wsv_world_step`/`wcl_world_step` because it removes entries without `destroy`/final delta/`uninit`; reuse `em_sort_ids_by_type` + `em_set_entity_info` and call `wsv_remove_entity`/`wcl_remove_entity` explicitly.
- Implementation order for ORC integration: (1) constants + `wsv_conn_space`/`wsv_entity_id_in_space`/`wsv_connection_for_entity`/`wsv_what`; (2) types + default seams; (3) `wsv_new`/`wsv_add_client`/`wsv_add_local`/`wsv_remove_entity`; (4) server incoming handlers; (5) `wsv_queue_update_packets`/`wsv_end_tick`/`wsv_world_step`; (6) client add/remove/notify/resend; (7) client handlers/timers/queue/world step; (8) 18 test blocks; (9) wiki `m15h-world-roles-net-deltas.md`.

## 5. Test vectors (20)

All vectors below are derived from the original lines cited; `V1..V20` map to test blocks named `bloodbound.E220h ...`. Numbers were recomputed with Python for the connection space.

| # | Scenario / input | Expected (exact where text/number) | Original lines |
|---|---|---|---|
| V1 | **Connection space & connectionForEntity.** `wsv_conn_space(0)`, `(1)`, `(2)`, `(16383)`, `(16384)`, `(32766)`, `(32767)`; `wsv_connection_for_entity(1, 0, -1, -65536, -65537, -131072, -2147352577, -2147352576, -2147287041)` | `(1,2147483647,ok)`; `(-65536,-1,ok)`; `(-131072,-65537,ok)`; `(-1073676288,-1073610753,ok)`; `(-1073741824,-1073676289,ok)`; `(-2147352576,-2147287041,ok)`; `(0,0,err)` text `Invalid connection id in clientEntitySpace(32767)`. Connection: `1→0`, `0→1` (quirk), `-1→1`, `-65536→1`, `-65537→2`, `-131072→2`, `-2147352577→32767` (outside valid range), `-2147352576→32766`, `-2147287041→32766`. `wsv_entity_id_in_space(-1,1)=true`, `(-65536,1)=true`, `(-65537,1)=false`, `(0,1)=false`, `(1,0)=true`, `(2147483647,0)=true` | `StarGameTypes.cpp:66-88`; `StarGameTypes.hpp:120-139` |
| V2 | **Generic Entity init/uninit role errors.** Direct `wsv_ent_init` on `EmEntity` with world absent; id 0; already `mode=Some(0)`; then valid init Master and uninit | Errors in order: `Entity::init called with null world pointer`, `Entity::init called with null entity id`, `Entity::init called when already initialized` (etype `EntityException`); valid init sets `mode=Some(0)`, `origin_connection`; uninit clears `mode=None`, id 0, origin 0; `isMaster/isSlave` false when uninitialized | `StarEntity.cpp:29-47,170-180` |
| V3 | **Server add local Master.** `wsv_add_local(s, spec, connection=0, requested_id=0)` on empty map (1..64); then `requested_id=5`; then reserve with 0; then occupied requested 5; connection=7 | First id `1`, `mode=Some(0)`, origin 0, next_id 2; `requested_id=5` → id `5`, next_id unchanged (`1`); next `requested_id=0` → id `1`, next_id `2`; occupied requested 5 when 5 exists → next starts 5, skips occupied, returns `6`, next_id `7`; connection 7 stored as origin; event order `init:<id>:Master:<conn>` then `add:<id>` | `StarWorldServer.cpp:1141-1153`; `StarEntityMap.cpp:40-48`; `StarEntity.cpp:29-41` |
| V4 | **Server add local errors / advance.** Full map (begin 1, end 2, two entries) + `wsv_add_local`; negative box add on empty map with `requested_id=0`; duplicate unique id add | Full: error `No more entity id space in EntityMap::reserveEntityId` (etype `EntityMapException`), map unchanged. Negative box: `Entity id: 1 type: <t> bound box is negative or beyond the maximum entity bound box size in EntityMap::addEntity`; map size 0 but `next_id=2` (reserve side effect kept). Duplicate unique: `Duplicate entity unique id (u) on entity id (<id>) in EntityMap::addEntity`, map unchanged | `StarEntityMap.cpp:18-28,51-74`; `StarWorldServer.cpp:1148-1149` |
| V5 | **Server EntityCreate illegal id.** client 1 sends `entity_id=5` (positive/server space) and `entity_id=0`; also client 32767 invalid connection? | `ok=false`, etype `WorldServerException`, text `WorldServer received entity create packet with illegal entity id 5.` (and `... id 0.`); no load/read/init/add events, map unchanged | `StarWorldServer.cpp:646-649`; `StarGameTypes.cpp:66-81` |
| V6 | **Server EntityCreate Slave success.** client 1 (rules `R`, interp disabled), id `-5`, type 8, store `[1,2]`, first `[3,4]`; load seam returns handle 900 ok | Events in order: `load:8:2:R->900`, `read:900:2:0:R`, `init:-5:Slave:1`, `add:-5`; entity in map with `mode=Some(1)`, `origin_connection=1`; read called before init; no `enableInterp` event. Repeat with client interp enabled hint 2.5 → event `enableInterp:-5:2.5` after `add:-5` | `StarWorldServer.cpp:646-661` |
| V7 | **Server EntityCreate reject paths.** (a) load fails `(EntityException, "bad store")`; (b) read fails `(IOException, "bad read")`; (c) add fails duplicate unique id | (a) `ok=true`, `warns=["WorldServer: rejected EntityCreate from client 1: (EntityException) bad store"]`, no read/init/add; (b) warn `...: (IOException) bad read`, no init/add; (c) warn `...: (EntityMapException) Duplicate entity unique id (u) on entity id (-5) in EntityMap::addEntity`, map unchanged; reserve not used on this path | `StarWorldServer.cpp:650-664`; `StarException_windows.cpp:180-184` |
| V8 | **Server EntityCreate duplicate replaces old.** Existing entity `-5` tracked by client 2 (version 3, rules `S`); client 1 sends EntityCreate `-5` with valid store/first | Error event `WorldServer received duplicate entity create packet from client, deleting old entity -5`; old removal: no `destroy` event (andDie=false), `write:-5:3:S->...`, `map.remove:-5`, `uninit:-5`; destroy packet `{client:2, entity_id:-5, final_state:<d>, death:false}`; version 3 removed; then `load` → `read` → `init:-5:Slave:1` → `add:-5` | `StarWorldServer.cpp:651-659,2625-2647` |
| V9 | **Server SpawnEntity gates & success.** client 1 `can_modify=false`: type Object(1), Plant(0), Monster(7); then `can_modify=true` + Object; success with empty map, requested auto id | can_modify=false + Object/Plant: `ok=true`, no load/read/add/warn; Monster allowed; can_modify=true Object allowed. Success: `load`, `read` (lead 0), `init:1:Master:1`, `add:1`; entity id 1 (reserve auto), `mode=Some(0)`, `origin_connection=1`. Load error → warn `WorldServer: rejected SpawnEntity from client 1: (Type) text`, no add | `StarWorldServer.cpp:553-564,1144-1153` |
| V10 | **Server EntityUpdateSet filter + missing delta.** Entities: `-5` (client 1, Slave), `-6` (client 1, Slave), `7` (server, Master), `-70000` (client 2, Slave). Client 1 sends delta only for `-5`; lead 0.5 | Read seam called for `-5` with its delta and for `-6` with **empty** delta (missing key → `deltas.value` default), not for `7` or `-70000`; lead 0.5 passed; `pending_forward` becomes true. Repeat with `-5` mode Master → event `assert:not-slave:-5` but read still called (release `starAssert` no-op). Read error → `ok=false`, error returned, `pending_forward` remains previous value | `StarWorldServer.cpp:666-675`; `StarMap.hpp:197-204`; `StarException.hpp:73-75` |
| V11 | **Server EntityDestroy permissions.** client 1 admin=false, entity `-5` owned by client 2; admin=true; server entity `7` with client 1 `can_modify=false` and `origin_connection=0`; same with `origin_connection=1`; `can_modify=true`; missing entity `-5` owned by client 2 (non-admin); own entity `-5`; death=false | Non-admin other-client `-5`: warn `WorldServer: rejecting EntityDestroy from client 1 of other client entity -5`, no read/remove (also for missing `-5`). Admin=true: allowed. Server entity `7`, `can_modify=false`, origin 0: silent skip (no warn/read/remove). `origin_connection=1` or `can_modify=true`: allowed. Allowed with death=true: events `read:-5:<len>:<lead>:R`, `disableInterp:-5`, then removal (`destroy:-5:false`? `andDie=death`; final write per tracking client; `map.remove`; `uninit`). death=false: no destroy event, destroy packet death=false | `StarWorldServer.cpp:677-692,2625-2647` |
| V12 | **Server removeEntity final delta before uninit.** Entity `-5` (Slave, origin 1) tracked by clients 1 `(v=2, rules A)` and 2 `(v=5, rules B)`, not tracked by client 3; `and_die=true`; write seam returns `(deltaA, 7)` and `(deltaB, 9)`; then unknown id 999 | Known id: events exactly `destroy:-5:false:<p>:<a>`, `write:-5:2:A->7:<lenA>`, `write:-5:5:B->9:<lenB>`, `map.remove:-5`, `uninit:-5` (destroy before write, write before map remove and uninit); packets `{client:1, final_state:deltaA, death:true}`, `{client:2, final_state:deltaB, death:true}`; no packet for client 3; versions 2 and 5 removed; new versions 7/9 discarded. Unknown id: no events, no packets, `ok`. Empty delta from write still emits packet with `final_state=[]`. Write error on client 1: version 2 removed, no packet for client 1, map/role unchanged (client 2 not reached) | `StarWorldServer.cpp:2625-2647`; `StarMap.hpp:168-178` |
| V13 | **Server queueUpdatePackets: out-of-range, first create, masterOnly, owner skip.** Client 1 tracks `10` (v4) and `11` (v9); `monitored_ids=[11]`; `send_remote_updates=true`; entity 11 `master_only=false` unversioned; entity 12 `master_only=true`; entity `-5` owned by client 1 | Out-of-range `10`: destroy `{client:1, entity_id:10, final_state:[], death:false}`, no write event, version 10 removed. Entity 11: `write:11:0:R->v`, `store:11:R:<len>`, version added, create `{client:1, entity_type, store, first_state, entity_id:11}`. Entity 12 masterOnly: no write/store/create/version. Entity `-5` (connectionForEntity=-5 == 1): skipped entirely. Update-set packets appended for connection 0 (and 2 only if client 2 `pending_forward=true`), even when empty | `StarWorldServer.cpp:2399-2449` |
| V14 | **Server queueUpdatePackets: existing version, empty delta, no update-set.** Entity 11 tracked with `(v=3)`; `send_remote_updates=false`, `local=false`; write returns empty delta and `new_version=4`; then with `send_remote_updates=true` and non-empty delta `[9]` | Without update set for connection 0: write seam **not called**, version stays 3, no delta, no update-set packet; new unversioned entity still gets create packet (the `else if (!masterOnly)` branch is outside the update-set check). With update set: `write:11:3:R->4:0` (empty) → no `EntDelta`, version becomes 4, empty update-set packet still appended; non-empty delta `[9]` → `EntDelta {11,[9]}`, version updated | `StarWorldServer.cpp:2425-2448` |
| V15 | **Server netStateCache + pendingForward + end tick.** Two clients 1 and 2 both track entity 7 with version 0; same rules `R`; call `wsv_queue_update_packets` for client 1 then client 2; repeat with client 2 rules `S`; then `wsv_end_tick` and queue client 2 again | Same rules/version within one tick: exactly one `write:7:0:R->...` event; both clients get same delta and both versions become the new version; second client gets `cache:7:0:R`. Different rules `S`: separate `write:7:0:S->...`. After `wsv_end_tick`: cache cleared, `pending_forward=false` on all clients; next queue writes again. Entity owned by client 2 (`-70000`) forwarded to client 1 only when client 2 `pending_forward=true`: update-set `{for_connection:2, deltas:[...]}` appended to client 1's outgoing | `StarWorldServer.cpp:2412-2448,1087-1096,437-438` |
| V16 | **Server world step Master queue.** Entities: Plant id 3 (type 0, Master, shouldDestroy=true), Object id 6 (type 1, Master, false), Monster id 5 (type 7, Slave, true), Npc id 4 (type 8, Master, true); `do_break_checks=true`; tile seam for types 0/1 | Visit order `3,6,5,4` (type ascending); events `update:3:true`, `tile:3`, `update:6:false`, `tile:6`, `update:5:true`, `update:4:true`; queue `[3,4]` (Master only; Slave 5 not queued); removal `3` then `4` with `andDie=true` (destroy → final write per tracking client → map.remove → uninit); `removed=[3,4]`. Update error on 5 → pass stops, nothing removed, `visited=[3,6,5]`; `em_set_entity_info` duplicate-unique error → same stop/no removal | `StarWorldServer.cpp:981-1010,1069-1070`; `StarEntityMap.cpp:126-143` |
| V17 | **Client incoming EntityCreate Slave + duplicate + interpolation.** Client id 1, rules R, interp disabled: id `-5`, type 8. Duplicate: existing `-5` Master tracked `(v=3)` then create `-5`. Interp enabled hint 1.5 lead 0.25 | Success: `load`, `read` (lead 0, before init), `init:-5:Slave:0`, `add:-5`, entity mode Some(1), origin 0; no enableInterp. Interp enabled: `enableInterp:-5:1.5` after add, `startup_hidden=[-5]`, timer `(0.25, 0, -5)`; advance dt 0.2 → hidden still; dt 0.05 → removed. Duplicate: error event `WorldClient received entity create packet with duplicate entity id -5, deleting old entity.` (trailing period), old removal `destroy` not called, `write:-5:3:R->...`, destroy packet `{entity_id:-5, final_state, death:false}`, `map.remove:-5`, `uninit:-5`, then load/read/init/add. Load error → `ok=false`, raw error, no add (client has no catch) | `StarWorldClient.cpp:958-979,235-268` |
| V18 | **Client update set + destroy with interpolation timer.** Client has `-5` (conn 1, Slave), `7` (conn 0, Slave), `-70000` (conn 2, Slave). `wcl_handle_entity_update_set(for=1, deltas=[-5])`; `(for=0, deltas=[])`. Destroy `-5` with interp disabled death=true; with interp enabled lead 0.25 death=true; death=false | Update set: read only `-5` for for=1; for for=0 read `7` with **empty** delta, not `-5`/`-70000`. Destroy missing id: no-op. Interp disabled + death: `read:-5:<len>:<lead>:R` → `disableInterp:-5` → `destroy:-5:true` → (if master version) `write` → `map.remove` → `uninit`. Interp enabled + death: only `read` immediately + timer `(0.25,1,-5)`; advance 0.24 nothing; advance 0.01 → `disableInterp` → `destroy` → `write` → `map.remove` → `uninit`. Interp enabled + death=false: immediate branch, no destroy event, destroy packet death=false | `StarWorldClient.cpp:981-1009,235-268,1354-1368` |
| V19 | **Client removeEntity + addEntity + notify + queue + resend.** (a) `wcl_remove_entity(-5, true)` with master version 3 and destroy seam returning `(2,1)`; `(-5,false)`; slave id 7 (no version); missing id. (b) `wcl_add_entity` with `ClientSlaveOnly`, `ClientMasterAllowed`, `!in_world`. (c) `wcl_queue_update_packets(send=false/true)` with master entity version 3 and write empty/non-empty. (d) `wcl_resend_entity` for master tracked v3 | (a) andDie=true: `destroy:-5:true:2:1` → `write:-5:3:R->...` → `map.remove:-5` → `uninit:-5`; packet `{entity_id:-5, final_state, death:true}`; andDie=false: no destroy, packet death=false; slave: no write/packet, destroy if andDie; missing: no-op. (b) SlaveOnly: not added, write(0) then store, SpawnEntity `{type,store,first_state}`, no version; MasterAllowed: id reserved, `mode=Some(0)`, create packet after `write(0)` + `store`, version stored; `!in_world`: no-op. (c) send=false: create only (notifyEntityCreate for unversioned master), no update-set; send=true: update-set `{for_connection: client_id, deltas}`; empty delta → no `EntDelta` but version updated; empty update-set still emitted. (d) resend: guard for missing/slave/untracked no-op; tracked v3: take version, `write:-5:3:...` → destroy packet death=false, then `write:-5:0:...` → store → create packet; version stored new | `StarWorldClient.cpp:235-268,1619-1635,1755-1788,2244-2253,223-233` |
| V20 | **Client world step + Npc/Monster role cross-check.** Client entities: Monster id 4 (type 7, Master, shouldDestroy=true, cem PresenceMaster), Npc id 5 (type 8, Slave, update error), Npc id 6 (type 8, Slave, same error), Npc id 7 (type 8, Slave, shouldDestroy=true), Master id 8 with update error. `send_entity_updates=true`. Cross-check: `npc_init`/`npc_uninit` mode transitions and `npc_write_net_state` with `fromVersion=0`; `mon_init`/`mon_uninit`; `npc_net_store(st, 11)` | Visit order `4,5,6,7,8` (type ascending; Npc 8 > Monster 7; all type 8 in insertion order). Presence `[4]` even though 4 queued for removal. Slave errors 5 then 6: first log has `full` text, second has `what` only (`WorldClient: Exception caught in npc::update (5): ...` / `... (6): (Type) msg`). Master error on 8 → `ok=false`, pass stops, nothing removed, no queue packets. Otherwise: remove `[4]` (and 7? Slave 7 not queued; only Master 4), `destroy:4:true`, `map.remove:4`, `uninit:4`, then queueUpdatePackets: creates for unversioned masters, update set for tracked masters. Cross-check: `npc_init` Master → `entity_mode=Some(0)`, `npc_uninit` → `None`, id 0, origin 0; `mon_init`/`mon_uninit` same; `npc_write_net_state(st, 0, ns, 0, 0)` JSON has `fromVersion=0` and 32 states (no hack); `npc_net_store(st,11)` version 11 | `StarWorldClient.cpp:1370-1395,1520-1521,1534`; `StarNpc.cpp:174-235,282-302,912-1012`; `StarMonster.cpp:125-183,696-768`; `main.blood:108755-108849,89303-89432,110277-110461` |

Test blocks (18, one per group; V20 is split into two blocks if preferred):
`bloodbound.E220h connection space and entity ids` (V1), `entity init uninit role flags` (V2), `server add local master` (V3–V4), `server entity create slave and reject` (V5–V7), `server entity create duplicate replace` (V8), `server spawn entity gates and errors` (V9), `server entity update set owned and blank delta` (V10), `server entity destroy permissions and ordering` (V11), `server remove entity final delta before uninit` (V12), `server queue update packets create update out of range` (V13–V14), `server net state cache and pending forward` (V15), `server world step master destroy queue` (V16), `client entity create slave and duplicate` (V17), `client update set and destroy interpolation timer` (V18), `client remove entity final delta and destroy` (V19), `client add notify queue resend` (V19), `client world step errors presence removal` (V20), `npc monster role and net state cross-check` (V20).

## 6. Deferred / Injected / Divergences

### 6.1 Deferred

- **Byte-level entity net state (`NetGroup`/`NetElement`/`DataStream`)**: no entity type has a `writeNetState` byte encoder in Blood; Npc uses JSON `{fromVersion, states}` (`npc_net_packet` `110270`, `npc_write_net_state` `110277`), ToolUser `tu_net_read_delta` takes decoded `TuNetMsg` (`99477`), Humanoid/ArmorWearer/Status/Movement have fragments only (section 2.3). E220h seams carry opaque `Vec<u8>`; real byte compatibility and `writeNetDelta` for ToolUser (`StarToolUser.cpp:667-693`) are deferred.
- **Monster net model**: `m_netGroup` 26 elements, `m_networkedAnimator`, `setNetStates/getNetStates`, `netStore` (`StarMonster.cpp:113,209-215,696-768`).
- **Object/Plant/PlantDrop/ItemDrop net models**: `StarObject.cpp:318-324`, `StarPlant.cpp:591-595`, `StarPlantDrop.cpp:366-370`, `StarItemDrop.cpp:195-201`.
- **Player/Vehicle/Projectile/Stagehand**: no net models; factory net dispatch remains tokens (`ef_net_store`/`ef_net_load` `74769-74814`).
- **Real `netLoadEntity`/`netStoreEntity` bodies**: E220h uses `load`/`store` seams; wiring `ef_*`/`EntityFactory` and asset/db contexts is deferred.
- **Monitoring regions**: `WorldClientState::monitoringRegions` and `entityQuery(RectF)` (`StarWorldServer.cpp:2399-2401`, `3043-3049`) are not modeled; `wsv_queue_update_packets` takes `monitored_ids` (caller can compute with `em_query_rect` `73847`).
- **TileEntity hooks**: `updateTileEntityTiles`, `checkBroken`, `regionActive`, `m_tileEntityBreakCheckTimer`/`m_needsGlobalBreakCheck` (`StarWorldServer.cpp:981-996`) are seam events only.
- **Intermediate update phases**: server script contexts/damage/wiring/sky/weather/liquid/falling blocks/block damage/storage (`StarWorldServer.cpp:1004-1067`) and client render/audio/particles/etc. (`StarWorldClient.cpp:1406-1518`) between entity pass and removal; E220h removes queued entities right after the pass.
- **Client destroy side effects**: `ClientRenderCallback` particles/audios, directive index `unsigned(entityId) % directives->size()` (`StarWorldClient.cpp:240-258`); destroy seam returns particle/audio counts; directive quirk deferred.
- **Interpolation**: `enableNetInterpolation`/`disableNetInterpolation`/`tickNetInterpolation` internals; E220h records calls/events and models the client delayed-destroy timer; `InterpM` (`48683-48715`) is available but not wired into entity models.
- **`WorldServer::removeClient`** disconnect cleanup (`StarWorldServer.cpp:371-389`), `WorldClient::clearWorld` full reset beyond `m_masterEntitiesNetVersion.clear()` (`StarWorldClient.cpp:2165-2191`), entity message routing (`813-840`, `1176-1204`), interact/damage routing, sockets/UniverseServer.
- **`ClientEntityMode` in existing value models**: `OjState` lacks it (m15e Deferred); `IdropState.client_entity_mode` is a raw string (`99920`); Npc/Monster store int (`108271`, `87301`). E220h uses `WsvRole.client_entity_mode` supplied by caller; adapters from entity models are deferred to E230.
- **`Entity::persistent()` permission check** (`StarEntity.cpp:156-160`), `keepAlive`, `ephemeral`, `masterOnly` computed by entity models: caller supplies flags in `WsvEntSpec`.
- **`forAllEntities` / query order**: C++ `HashSet`/spatial hash order unspecified; Blood uses insertion order for map/role/client iteration, `monitored_ids` order, and version-list order; `m_clientInfo` is `OrderedHashMap` so client order is C++ insertion order (`StarWorldServer.hpp:438`).

### 6.2 Injected

- `WsvNetSeam`: `write`, `read`, `store`, `load`, `destroy`, `uninit` (all entity-specific net/side-effect work).
- `WsvStepSeam`: `update` (returns `should_destroy`, error, optional full exception text), `tile` (TileEntity hook with `doBreakChecks`).
- `WsvEntSpec`: entity position/metaBoundBox/uniqueId/clientEntityMode/masterOnly/shouldDestroy (stands in for entity accessors).
- `monitored_ids` for server queue; `directives_count` (if directive index is later modeled); `interp_enabled`/`extrapolation_hint`/`lead_time` values from `InterpM` or client config.
- `WsvNetSeam` default implementations (`wsv_net_seam_default`, `wsv_step_seam_default`) for tests that do not care about entity payload.

### 6.3 Divergences / quirks to preserve or document

- `wsv_what` reproduces `(Type) message` / `(Type)` (`StarException_windows.cpp:180-184`); server warn texts include it via `e.what()` (`StarWorldServer.cpp:562,663`).
- Server EntityCreate illegal id is thrown outside the inner try/catch (`StarWorldServer.cpp:647-648`) → fatal `ok=false`; load/read/init/add failures are caught → warn and no add (`650-664`). Client EntityCreate has no catch (`StarWorldClient.cpp:958-979`) → failures propagate.
- `starAssert(entity->isSlave())` (`StarWorldServer.cpp:671`, `StarWorldClient.cpp:986`) is compiled out in release (`StarException.hpp:73-75`); facade does not error, logs `assert:not-slave:<id>` and still reads.
- Missing delta key in `EntityUpdateSetPacket.deltas.value(entityId)` yields empty `ByteArray` (`StarMap.hpp:197-204`); both server (`StarWorldServer.cpp:672`) and client (`StarWorldClient.cpp:987`) still call `readNetState` with it.
- Server ignores `EntityUpdateSetPacket.forConnection` and filters by `connectionForEntity(entityId) == clientId` (`StarWorldServer.cpp:670`); client filters by `forConnection` (`StarWorldClient.cpp:985`).
- Server EntityDestroy permission check happens before entity lookup (`StarWorldServer.cpp:679-681`): missing entity owned by another client still warns; server-owned entity with `can_modify=false` and `originConnection != clientId` is silently skipped (`682`).
- Server out-of-monitored-region destroy packet uses empty `final_state`, `death=false`, no `writeNetState`/`destroy`/`uninit`, only removes version (`StarWorldServer.cpp:2404-2410`).
- Server update-set creation is conditional on target connection (`ServerConnectionId` when `sendRemoteUpdates || local`; other client when `pendingForward`), but new entity creates are sent regardless of update-set existence (`StarWorldServer.cpp:2413-2443`); existing versions without an update set are not written/advanced (`2425-2436`).
- `m_netStateCache` key is `(NetCompatibilityRules, (EntityId, fromVersion))` and lives across all clients in one tick, cleared at `1093`; `pendingForward` reset at `1095-1096`.
- `WorldServer::removeEntity` writes final delta after `destroy(nullptr)` and before map removal/`uninit`; packet is sent even for empty delta; `maybeTake` removes version before write (`StarWorldServer.cpp:2633-2646`, `StarMap.hpp:168-178`).
- `WorldClient::removeEntity` writes final delta for Master entities only (`m_masterEntitiesNetVersion`); Slave entities have no version/packet; `destroy(&renderCallback)` only when `andDie` (`StarWorldClient.cpp:240-267`).
- Client EntityDestroy with interpolation enabled && death delays `disableInterpolation` + `removeEntity` by `interpolationLeadTime()`; otherwise immediate (`StarWorldClient.cpp:991-1009`).
- Client update: Master exception rethrown; Slave exception logged with `printException(e,true)` first occurrence and `e.what()` on repeats (`StarWorldClient.cpp:1373-1386`); presence list includes Master `ClientPresenceMaster` even if it is queued for removal (`1391-1392`).
- Client EntityCreate interpolation adds startup-hidden id + timer (`StarWorldClient.cpp:970-979`); timer update subtracts dt and fires `<= 0` (`1354-1368`).
- `wsv_connection_for_entity(0) == 1` (C++ `(-0 - 1) / 65536 + 1` truncation); `connectionForEntity(-2147352577) == 32767` (outside valid client range; id is one below client 32766 begin). `EntityId` int32 `-INT_MIN` UB is not modeled.
- `wsv_add_local` does reserve before init/add (C++ argument evaluation order at `StarWorldServer.cpp:1148` unspecified); on add failure `next_id` remains advanced.
- `WorldServer::update` intermediate phases run between entity pass and removal; facade removes directly after pass (deferred phases documented).
- Existing E220e `oj_uninit` leaves `is_master` and `entity_id` unchanged (`78084-78094`) — not changed by E220h, noted for future integration.
- Wiki E220a–e line numbers are stale vs current `main.blood`; use current lines in section 1.2.

## 7. Verification notes / open questions

- No tests or builds were run (read-only recon; another agent is running the suite). All vectors are derived statically from the cited C++ lines and current `main.blood` functions.
- Unverified in original (mark as open for IMP/VER): `OrderedHashMap::add` duplicate-client behavior; `WorldClientState::monitoringRegions` details; `StarInterpolationTracker` internals (only via `main.blood` model); `StarPlant.cpp`/`StarObject.cpp`/`StarMonster.cpp` net element lists beyond grep/line citations; `StarWorldClient.cpp` render/audio code between `1406-1518`; `StarEntityMap.cpp` `forAllEntities`/filters (not ported, E220b deferred).
- Recommended verifier focus for E220h: exact order `destroy → write(final) → map.remove → uninit` (V12), duplicate create replacement order (V8/V17), update-set missing-delta empty read (V10/V18), update-set existence gating + cache reuse (V14/V15), `starAssert` release no-op (V10/V18), client delayed destroy timer (V18), and exact warn/error texts with `(Type)` prefix (V5–V9, V11, V17, V20).
