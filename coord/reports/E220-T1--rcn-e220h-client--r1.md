# E220-T1 — rcn-e220h-client — r1

**Date:** 29 December 2026
**Role:** RCN (read-only). No tracked file was modified, no build/test was run, no git operation was performed after the initial read-only status check.
**Task:** E220h recon — client-side world entity lifecycle and net deltas, with the server-side contract `StarWorldServer.cpp:658-659` and `StarWorldServer.cpp:2633-2646` that E220h must mirror.
**Snapshot:** repo `HEAD 3f474dc` (branch `main`); `BloodBound/main.blood` = 116 393 lines (read only; current line numbers below are from this snapshot, not from older wiki line maps).
**Wave plan:** `coord/reports/E220-T1--codex-rcn-15--r1.md` section 5 (`E220h` row, line 90): "Integration of roles and net deltas. Verify Slave creation and the final delta before uninit (`StarWorldServer.cpp:658-659`, `2633-2646`)."

## Read

### Original (OpenStarbound/source, read-only)

| File | Lines read |
|---|---|
| `game/interfaces/StarEntity.hpp` | 1-235 (full) |
| `game/interfaces/StarEntity.cpp` | 1-213 (full) |
| `game/StarWorldClient.hpp` | 1-438 (full) |
| `game/StarWorldClient.cpp` | 1-330, 537-716, 941-1320, 1320-1569, 1610-1669, 1745-1824, 1917-1956, 2052-2271, 2550-2882 (targeted; lighting/render/audio bodies outside these ranges not read) |
| `game/StarWorldClientState.hpp/.cpp` | full |
| `game/StarWorldClientThread.cpp` | full |
| `game/StarInterpolationTracker.hpp/.cpp` | full |
| `game/StarWorldServer.cpp` | 1-235, 284-368, 371-699, 800-845, 960-1110, 1135-1180, 1786-1810, 2045-2114, 2390-2479, 2600-2669, 2860-2900, 3030-3060 (targeted; other ranges not read) |
| `game/StarWorldServer.hpp` | 305-360 (`ClientWorldInfo`) and grep hits |
| `game/StarWorldClientState.cpp` | full |
| `game/StarUniverseClient.cpp` | 180-369, 680-769, 1090-1169 |
| `client/StarClientApplication.cpp` | 390-432, 440-480, 900-1045, 1200-1260, 1300-1360, 1395-1430 |
| `game/StarGameTypes.hpp` | 120-146 |
| `game/StarGameTypes.cpp` | 55-107 |
| `game/StarEntityMap.cpp` | 20-143, 200-289 |
| `game/StarGameTimers.hpp/.cpp` | `GameTimer` (hpp 1-45, cpp 1-45) |
| `game/StarNetPackets.hpp` | 1-80, 415-465, 690-815 |
| `game/StarNetPackets.cpp` | 1015-1094 (entity packets), plus grep hits for constructors/reads |
| `core/StarNetElement.hpp`, `core/StarNetElementGroup.hpp/.cpp`, `core/StarNetElementTop.hpp` | full |
| `core/StarNetCompatibility.hpp` | full |
| `core/StarException.hpp` | 1-90; `core/StarException_unix.cpp` 120-185 |
| `core/StarMap.hpp` | 185-214 (`get`/`value`/`maybe`) |
| `game/StarMonster.cpp` | 125-185, 205-234, 350-390, 448-480 |
| `game/StarNpc.cpp` | 180-236, 237-309, 360-415 |
| `game/StarObject.cpp` | 120-140, 190-270, 390-430, 480-535 |
| `game/StarPlayer.cpp` | 335-350, 560-620, 1750-1779 |
| `game/StarItemDrop.cpp` | 145-320 |
| `game/StarProjectile.cpp` | 560-580 (grep hits) |
| `game/StarProjectileDatabase.cpp` | 140-175 |
| `game/StarDamageManager.cpp` | 210-245 |
| `game/StarWorld.cpp` | 1-153; `game/interfaces/StarWorld.hpp` 155-170 |
| `game/StarWorldServer.cpp:2045-2114` (`updateTileEntityTiles` start) |

### Blood (`BloodBound/main.blood`, read-only)

- E220a/b: 73260-74667 (`EmEntity` 73268, `EmMap` 73281, `em_new` 73283, `em_new_world` 73286, `em_entity_new` 73289, `em_reserve_id` 73350, `em_maybe_reserve_id` 73359, `em_reserve_specific` 73366, `em_add` 73378, `em_remove` 73406, `EM_MODE_MASTER` 73745, `em_update_all` 74013, `em_world_step` 74057); tests 73450-74667.
- E220c: 74668-75129 (`EfEntity` 74701, `EfRes` 74702, `ef_entity` 74708, `ef_net_store` 74769, `ef_disk_store` 74785, `ef_net_load` 74802, `ef_disk_load` 74816, `ef_load_versioned_entity` 74852, `ef_store_versioned_entity` 74865); tests 74872-75129.
- E220d/e/f/g sections: headers at 75130, 77174, 80468, 94835, 100823, 106055, 110620, 112726, 114753; `OjState` 77369-77371, `oj_new` 77851, `oj_config_value` 77992, `oj_init` 78049, `oj_uninit` 78084, `oj_should_destroy` 78264, `oj_destroy` 78375, `oj_update` 78432; `MonState` 88709, `mon_new` 88897, `mon_is_master` 89300, `mon_is_slave` 89301, `mon_init` 89303, `mon_uninit` 89409, `mon_should_destroy` 89546, `mon_update` 89548, `mon_destroy` 89651; `IdropState` 99907, `idrop_new` 99925, `idrop_take` 100033, `idrop_disk_store` 100071; `NpcState` 108201, `npc_setup_net_states` 108320, `npc_new` 108350, `npc_is_master` 108590, `npc_is_slave` 108594, `npc_init` 108755, `npc_uninit` 108815, `npc_should_destroy` 109015, `npc_update` 109166, `npc_destroy` 109316, `NpcNetStates` 110101, `npc_write_net_state` 110277, `npc_read_net_state` 110298, `npc_get_net_states` 110427, `npc_net_store` 110461, `npc_enable_interpolation` 110462, `npc_disable_interpolation` 110467, `npcdb_net_load_npc` 110582.
- Reusable infra: `GameTimer`/`gtimer_*` 2519-2534; `NetElD`/`netel_*` 4273-4305; `InterpM`/`interp_*` 48683-48714 (test 48785-48798); `NemMap`/`nem_*` 12301-12570; `NetSignal`/`nsig_*` 22108; `NetSync`/`nsync_*` 22387-22400; `NetTop`/`nettop_*` 22482-22514; `NetOverride`/`netov_*` 22562-22592; `NegFloat`/`negfloat_*` 22647-22750; `NetCompat`/`netcompat_*` 22944-22956; `pkt_world_stop_*` 28385-28386; `pkt_world_client_state_*` 28402-28403; `pkt_world_start_ack_*` 28521-28522; `pkt_spawn_entity_*` 28525-28536; `pkt_entity_destroy_*` 28537-28548; `pkt_entity_create_*` 28714-28729; `EntDelta` 28729 and `pkt_entity_update_set_*` 28730-28752; `pkt_step_update_*` 8941-8946; `WorldStartWire` 30490 and `pkt_world_start_*` 30491-30575.

### Wiki / reports

- `coord/reports/E220-T1--codex-rcn-15--r1.md` (full; section 5 line 90).
- `wiki/m15a-entity-map.md`, `wiki/m15b-entity-map-spatial.md`, `wiki/m15c-entity-factory.md`, `wiki/m15d-tileentity-plant.md`, `wiki/m15e-object-lua-wire.md`, `wiki/m15f-controllers-monster.md`, `wiki/m15g-npc-humanoid-items.md` (targeted/full as needed).
- `coord/reports/E220-T1--orc-impl--r12.md` (read; snapshot 116 393 lines, SHA256 `c6232bee…`; `main.blood` now has E220a starting at 73260, shifted from older wiki line maps).
- `coord/tasks.json` E220-T1 card (status `in_progress`; next wave E220h).

---

## 1. Verified client sequences (C++ contract)

All line numbers are `OpenStarbound/source/game/...` unless stated.

### 1.1 World join / `WorldClient::initWorld` (`StarWorldClient.cpp:2052-2159`)

1. `handleIncomingPackets` dispatches `WorldStartPacket` to `initWorld(*worldStartPacket)` (`StarWorldClient.cpp:951-952`). Before dispatch, if `!inWorld() && !is<WorldStartPacket>` it logs `Logger::error("WorldClient received packet type {} while not in world", PacketTypeNames.getRight(packet->type()))` (`:948-949`) **and still processes the packet** (no `continue`).
2. `initWorld` starts with `clearWorld()` (`:2053`) and appends `WorldStartAcknowledgePacket` (`:2054`).
3. Interpolation tracker: if `startPacket.localInterpolationMode` then `InterpolationTracker(m_clientConfig.query("interpolationSettings.local"))`, else `...("interpolationSettings.normal")` (`:2057-2060`); `m_entityUpdateTimer = GameTimer(m_interpolationTracker.entityUpdateDelta())` (`:2062`).
4. `m_clientId = startPacket.clientId` (`:2064`); `entitySpace = connectionEntitySpace(startPacket.clientId)` (`:2067`); `m_entityMap = make_shared<EntityMap>(m_worldTemplate->size(), entitySpace.first, entitySpace.second)` (`:2069`). Client entity map id range is the client's own (negative) connection id space; `EntityMap::addEntity` does not check range, so server-master positive ids are still accepted (`StarEntityMap.cpp:51-74`).
5. Sets template/tile array/damage manager/player start/world properties/dungeon maps/permissions/geometry/particles/sky/weather/lighting; `m_inWorld = true` (`:2120`).
6. If `!m_headless`: if `!m_mainPlayer->isDead()` → `m_mainPlayer->init(this, m_entityMap->reserveEntityId(), EntityMode::Master); m_entityMap->addEntity(m_mainPlayer);` (`:2122-2126`); `moveTo(startPacket.playerStart)` (`:2127`); override tech; `centerClientWindowOnPlayer()` (`:2135`). Note: main player is added without `notifyEntityCreate`; its `EntityCreatePacket` is emitted on the next `queueUpdatePackets` via `notifyEntityCreate` (`:1765`).
7. Initializes world script contexts (`:2138-2158`).

### 1.2 `EntityCreatePacket` → Slave entity creation (`StarWorldClient.cpp:958-979`)

Exact order:

```cpp
} else if (auto entityCreate = as<EntityCreatePacket>(packet)) {
  if (m_entityMap->entity(entityCreate->entityId)) {
    Logger::error("WorldClient received entity create packet with duplicate entity id {}, deleting old entity.", entityCreate->entityId);
    removeEntity(entityCreate->entityId, false);
  }
  auto netRules = m_clientState.netCompatibilityRules();
  auto entity = entityFactory->netLoadEntity(entityCreate->entityType, entityCreate->storeData, netRules);
  entity->readNetState(entityCreate->firstNetState, 0.0f, netRules);
  entity->init(this, entityCreate->entityId, EntityMode::Slave);
  m_entityMap->addEntity(entity);
  if (m_interpolationTracker.interpolationEnabled()) {
    entity->enableInterpolation(m_interpolationTracker.extrapolationHint());
    m_startupHiddenEntities.add(entityCreate->entityId);
    timer(m_interpolationTracker.interpolationLeadTime(), [this, entityId = entityCreate->entityId](World*) {
        m_startupHiddenEntities.remove(entityId);
      });
  }
}
```

Verified facts:
- Duplicate id: error log text exactly `WorldClient received entity create packet with duplicate entity id {}, deleting old entity.`; old entity removed with `removeEntity(id, false)` (no `destroy`; if old was a tracked master it sends an `EntityDestroyPacket(id, finalDelta, false)` before map removal).
- Order is **netLoadEntity → readNetState(firstNetState, 0.0f, rules) → init(this, id, Slave) → addEntity**. `readNetState` is called **before** `init` and with interpolation time `0.0f`.
- `init` omits `originConnection`, so default `ServerConnectionId = 0` (`StarEntity.hpp:56`; `StarEntity.cpp:29-41`).
- This is the only place on the client that creates an `EntityMode::Slave` (`StarWorldClient.cpp` grep: only `:967` uses `EntityMode::Slave`).
- Interpolation: only if tracker enabled; `enableInterpolation(extrapolationHint)`; id added to `m_startupHiddenEntities`; a `timer(interpolationLeadTime(), ...)` removes it later. `m_startupHiddenEntities` entities are skipped by `renderLightSources` (`:571-572`) and `render` (`:618-619`), but are still updated and are still in the entity map.
- No try/catch here: factory/read/init/add exceptions propagate out of `handleIncomingPackets` (see §1.10).

Server mirror (`StarWorldServer.cpp:646-665`), including the cited `658-659`:

```cpp
646  } else if (auto entityCreate = as<EntityCreatePacket>(packet)) {
647    if (!entityIdInSpace(entityCreate->entityId, clientInfo->clientId)) {
648      throw WorldServerException::format("WorldServer received entity create packet with illegal entity id {}.", entityCreate->entityId);
649    } else {
650      try {
651        if (m_entityMap->entity(entityCreate->entityId)) {
652          Logger::error("WorldServer received duplicate entity create packet from client, deleting old entity {}", entityCreate->entityId);
653          removeEntity(entityCreate->entityId, false);
654        }
655        auto netRules = clientInfo->clientState.netCompatibilityRules();
656        auto entity = entityFactory->netLoadEntity(entityCreate->entityType, entityCreate->storeData, netRules);
657        entity->readNetState(entityCreate->firstNetState, 0.0f, netRules);
658        entity->init(this, entityCreate->entityId, EntityMode::Slave, clientId);
659        m_entityMap->addEntity(entity);
660        if (clientInfo->interpolationTracker.interpolationEnabled())
661          entity->enableInterpolation(clientInfo->interpolationTracker.extrapolationHint());
662      } catch (std::exception const& e) {
663        Logger::warn("WorldServer: rejected EntityCreate from client {}: {}", clientId, e.what());
664      }
665    }
```

Differences from client mirror: id-space check (`entityIdInSpace`) outside the `try` (throws `WorldServerException`, not caught locally); `init` passes `originConnection = clientId`; server does not use `m_startupHiddenEntities`; errors inside `try` are logged as `WorldServer: rejected EntityCreate from client {}: {}` and swallowed.

### 1.3 `EntityUpdateSetPacket` application (`StarWorldClient.cpp:981-989`)

```cpp
} else if (auto entityUpdateSet = as<EntityUpdateSetPacket>(packet)) {
  float interpolationLeadTime = m_interpolationTracker.interpolationLeadTime();
  m_entityMap->forAllEntities([&](EntityPtr const& entity) {
      EntityId entityId = entity->entityId();
      if (connectionForEntity(entityId) == entityUpdateSet->forConnection) {
        starAssert(entity->isSlave());
        entity->readNetState(entityUpdateSet->deltas.value(entityId), interpolationLeadTime, m_clientState.netCompatibilityRules());
      }
    });
}
```

Verified facts:
- Iterates all entities via `EntityMap::forAllEntities` (`StarEntityMap.cpp:209-236`, no sort order → C++ hash order; catches callback exceptions, logs `[EntityMap] Exception caught running forAllEntities callback for {} entity {} (named "{}")` and rethrows).
- Selector is `connectionForEntity(entityId) == entityUpdateSet->forConnection` — not entity mode.
- `starAssert(entity->isSlave())` is debug-only (`StarException.hpp:60-75`: debug calls `fatalError("assert failure in file ... line ...", true)`; release expands to `{}`). In release a master entity with matching connection id would receive `readNetState`.
- `deltas.value(entityId)` uses `Map::value(key, mapped_type d = mapped_type())` (`core/StarMap.hpp:196-203`): a missing id returns a default-constructed empty `ByteArray`. Therefore **every** matching entity gets `readNetState(..., lead, rules)` called, even with an empty delta. Packet comment: "All entity deltas will be sent at the same time for the same connection where they are master, any entities whose master is from that connection can be assumed to have produced a blank delta." (`StarNetPackets.hpp:783-785`).
- `interpolationLeadTime` is computed once before the loop; returns `0.0f` when interpolation is disabled or time state missing (`StarInterpolationTracker.cpp:59-63`).
- `forConnection` is the connection that masters the entities (server `ServerConnectionId = 0` for server-master positive ids; another client's id for that client's negative id space).

Server mirror (`StarWorldServer.cpp:666-675`): filters `connectionForEntity(entityId) == clientId`, `starAssert(entity->isSlave())`, `readNetState(deltas.value(entityId), clientInfo->interpolationTracker.interpolationLeadTime(), clientInfo->clientState.netCompatibilityRules())`, then sets `clientInfo->pendingForward = true` (`:675`).

### 1.4 `EntityDestroyPacket` → final delta, death flag, interpolation delay (`StarWorldClient.cpp:991-1009`)

```cpp
} else if (auto entityDestroy = as<EntityDestroyPacket>(packet)) {
  if (auto entity = m_entityMap->entity(entityDestroy->entityId)) {
    entity->readNetState(entityDestroy->finalNetState, m_interpolationTracker.interpolationLeadTime(), m_clientState.netCompatibilityRules());
    if (m_interpolationTracker.interpolationEnabled() && entityDestroy->death) {
      timer(m_interpolationTracker.interpolationLeadTime(), [this, entity, entityDestroy](World*) {
          entity->disableInterpolation();
          removeEntity(entityDestroy->entityId, entityDestroy->death);
        });
    } else {
      entity->disableInterpolation();
      removeEntity(entityDestroy->entityId, entityDestroy->death);
    }
  }
}
```

Verified facts:
- Unknown entity id: silently ignored (no log).
- Final delta is applied first with `interpolationLeadTime()`; `readNetState` empty data routes to `blankNetDelta` (`StarNetElementTop.hpp:63-74`).
- If interpolation enabled **and** `death == true`: removal is delayed by `timer(interpolationLeadTime(), ...)`; at fire time `disableInterpolation()` then `removeEntity(id, death)`. State is interpolated to final during the lead time before destroy/removal.
- If `death == false` (or interpolation disabled): `disableInterpolation()` immediately (flushes pending interpolated data for NetElements that support it, e.g. `nem_disable_interp` at `main.blood:12517`) then `removeEntity(id, false)` immediately.
- The delayed lambda captures `shared_ptr<Entity>` and the packet; `removeEntity` looks the id up in the map again at fire time (quirk: if the id was reused or the world changed before the timer fires, it disables interpolation on the captured old entity but removes whatever now holds that id; `clearWorld` does not clear `m_timers`, see §1.9).

### 1.5 `WorldClient::removeEntity` (`StarWorldClient.cpp:235-268`)

```cpp
void WorldClient::removeEntity(EntityId entityId, bool andDie) {
  auto entity = m_entityMap->entity(entityId);
  if (!entity) return;

  if (andDie) {
    ClientRenderCallback renderCallback;
    entity->destroy(&renderCallback);
    // global directives appended to each particle using unsigned(entityId) % directives->size()
    m_particles->addParticles(std::move(renderCallback.particles));
    m_samples.appendAll(std::move(renderCallback.audios));
  }

  if (auto version = m_masterEntitiesNetVersion.maybeTake(entity->entityId())) {
    auto netRules = m_clientState.netCompatibilityRules();
    ByteArray finalNetState = entity->writeNetState(*version, netRules).first;
    m_outgoingPackets.append(make_shared<EntityDestroyPacket>(entity->entityId(), std::move(finalNetState), andDie));
  }

  m_entityMap->removeEntity(entityId);
  entity->uninit();
}
```

Verified facts:
- Missing entity: silent return.
- `andDie == true`: `destroy(&renderCallback)` is called **before** the final net state is written; render callback particles/audios are forwarded to particle manager/sample list (`:240-258`); directives appended per particle using `unsigned(entity->entityId()) % directives->size()` when world template globalDirectives exists (`:244-254`; empty directives list would divide by zero, not tested).
- `andDie == false`: `destroy` is **not** called.
- Outgoing destroy packet is sent only when the entity is in `m_masterEntitiesNetVersion` (i.e., client is master and has been replicated). `maybeTake` removes the tracked version. Packet is `EntityDestroyPacket(id, writeNetState(lastVersion, rules).first, andDie)` — `death` field equals `andDie`.
- For a slave entity there is no tracked version entry, so `removeEntity` sends nothing.
- Order: destroy (if andDie) → final delta + outgoing packet (if tracked master) → `m_entityMap->removeEntity(id)` → `entity->uninit()`.
- `m_startupHiddenEntities` is not cleaned here; `m_entityExceptionsLogged` is not cleaned.

### 1.6 Client update loop (`StarWorldClient.cpp:1320-1565`)

1. `m_expiryTimer.tick(dt)`; if `!inWorld()` return (`:1321-1324`).
2. Predicted tile expiry (`:1328-1342`).
3. Non-headless: set secret broadcast keys on main player (`:1344-1352`).
4. `++m_currentStep; m_currentTime += dt; m_interpolationTracker.update(m_currentTime);` (`:1354-1356`).
5. Timers: subtract `dt`, erase `<= 0`, append action; after erasure run all triggered actions in order (`:1358-1368`). `timer(delay, action)` is a no-op when `!inWorld()` (`:282-287`).
6. Entity update pass (`:1370-1395`):
   ```cpp
   List<EntityId> toRemove;
   List<EntityId> clientPresenceEntities;
   m_entityMap->updateAllEntities([&](EntityPtr const& entity) {
       try { entity->update(dt, m_currentStep); }
       catch (StarException const& e) {
         if (entity->isMaster()) // this is YOUR problem!!
           throw e;
         else { // this is THEIR problem!!
           auto issue = printException(e, true);
           auto hash = hashOf(issue);
           if (!m_entityExceptionsLogged.contains(hash))
             m_entityExceptionsLogged.insert(hash);
           else
             issue = e.what();
           Logger::error("WorldClient: Exception caught in {}::update ({}): {}", EntityTypeNames.getRight(entity->entityType()), entity->entityId(), issue);
         }
       }
       if (entity->shouldDestroy() && entity->entityMode() == EntityMode::Master)
         toRemove.append(entity->entityId());
       if (entity->isMaster() && entity->clientEntityMode() == ClientEntityMode::ClientPresenceMaster)
         clientPresenceEntities.append(entity->entityId());
     }, [](EntityPtr const& a, EntityPtr const& b) {
       return a->entityType() < b->entityType();
     });
   ```
   - Comparator sorts by ascending `EntityType` only; equal-type order is unspecified in C++.
   - Master update exception is rethrown (`throw e;` copies exception); slave exception is logged and swallowed, deduplicated by `hashOf(printException(e, true))`: first occurrence logs full `printException(e, true)`; subsequent identical issues log `e.what()` only. `m_entityExceptionsLogged` persists across steps and worlds.
   - `shouldDestroy()` is evaluated for all entities (after update), but only `entityMode() == Master` entities are queued for removal. Slaves never self-remove on the client.
   - `ClientPresenceMaster` master ids collected into `clientPresenceEntities`.
7. Headless expiry: if headless and `entityMap->size() > 0` reset expiry; else if expiry ready `requestDestroy()` (`:1397-1404`).
8. Non-headless client window/particle/weather setup (`:1406-1434`); `m_clientState.setClientPresenceEntities(std::move(clientPresenceEntities))` (`:1436`).
9. Script contexts update, damage manager update, `handleDamageNotifications()`, sky update, weather update (`:1438-1446`).
10. Non-headless: item drop pickup requests (`m_requestedDrops`, clears every `itemRequestReset` steps; removes id from `m_startupHiddenEntities` on pickup request at `:1464`), particles, ambient/music, etc. (`:1448-1518`).
11. `for (EntityId entityId : toRemove) removeEntity(entityId, true);` (`:1520-1521`).
12. Resolve finished `m_entityMessagePromises` (`:1523-1532`).
13. `queueUpdatePackets(m_entityUpdateTimer.wrapTick(dt));` (`:1534`).
14. Ping: `if ((!m_clientState.netCompatibilityRules().isLegacy() && m_currentStep % 3 == 0) || m_pingTime.isNothing()) { m_pingTime = now; append PingPacket(now); }` (`:1536-1539`).
15. LogMap sets (`:1541`, `:1562-1564`).
16. Sector unload based on monitoring regions (client state + player bounds + client presence entities) (`:1543-1557`).

Note: `m_currentStep` is incremented before step-14 checks; first update has step 1. For non-legacy rules, ping occurs at steps 3, 6, 9, ... (and at the very first update because `m_pingTime` is `Nothing`).

### 1.7 Render loop role gating / error handling (`StarWorldClient.cpp:537-686`)

- Returns immediately if `m_headless` or `!inWorld()` (`:538-539`, `:545-546`).
- `renderLightSources` and `render` skip entities in `m_startupHiddenEntities` (`:570-575`, `:617-619`).
- `render` catches `StarException` per entity: master → `throw e;`; slave → log `WorldClient: Exception caught in {}::render ({}): {}` with same hash dedup; then draws error sprite (`error_{direction}.png` for ToolUserEntity else `error.png`, pulsing red) into `renderCallback` at `RenderLayerMiddleParticle` (`:623-643`).
- `render` sorts entities by `entityId` ascending (`:684-686`), unlike update's `entityType` sort.

### 1.8 Local creation, tracking and outgoing updates

#### `WorldClient::addEntity` (`StarWorldClient.cpp:1619-1639`)

- Null entity or `!inWorld()` → return.
- `clientEntityMode() != ClientSlaveOnly` → `entity->init(this, m_entityMap->reserveEntityId(entityId), EntityMode::Master); m_entityMap->addEntity(entity); notifyEntityCreate(entity);`.
- `clientEntityMode() == ClientSlaveOnly` → `m_outgoingPackets.append(make_shared<SpawnEntityPacket>(entity->entityType(), entityFactory->netStoreEntity(entity, netRules), entity->writeNetState(0, netRules).first));`. Entity is **not** initialized, not added to map; `writeNetState` version result is discarded. `writeNetState` on uninitialized entity is allowed by contract (`StarEntity.hpp:62-67`).
- `addEntity(entity, ConnectionId, EntityId)` ignores the connection argument and delegates (`:1637-1639`), unlike `WorldServer::addEntity` which uses it as `originConnection`.

#### `WorldClient::notifyEntityCreate` (`StarWorldClient.cpp:2244-2253`)

- Only if `entity->isMaster() && !m_masterEntitiesNetVersion.contains(entityId)`:
  - `firstNetState = entity->writeNetState(0, netRules)` (full store from version 0);
  - `m_masterEntitiesNetVersion[entityId] = firstNetState.second`;
  - append `EntityCreatePacket(entityType(), netStoreEntity(entity, netRules), firstNetState.first, entityId)`.
- Note ordering: version entry is stored before packet construction; if `netStoreEntity` throws, the version entry remains.

#### `WorldClient::queueUpdatePackets(bool sendEntityUpdates)` (`StarWorldClient.cpp:1755-1788`)

1. Append `StepUpdatePacket(m_currentTime)` (`:1760`).
2. If `m_currentStep % m_clientConfig.getInt("worldClientStateUpdateDelta") == 0` append `WorldClientStateUpdatePacket(m_clientState.writeDelta())` (`:1762-1763`).
3. `forAllEntities(notifyEntityCreate)` (`:1765`) — ensures every master without a tracked version gets an `EntityCreatePacket`.
4. If `sendEntityUpdates`:
   - `EntityUpdateSetPacket(forConnection = *m_clientId)`;
   - for every entity with an entry in `m_masterEntitiesNetVersion`: `writeNetState(*version, netRules)`; if `first` non-empty, store `deltas[entityId] = first`; set `*version = second` (even if empty; `writeNetState` returns current version when no delta).
5. Append damage manager remote hit/damage/notification packets (`:1782-1787`).

#### `WorldClient::resendEntity` (`StarWorldClient.cpp:223-233`)

- Returns unless entity exists, `isMaster()`, and `m_masterEntitiesNetVersion.contains(id)`.
- `fromVersion = take(id)`; `finalNetState = writeNetState(fromVersion, rules).first`; append `EntityDestroyPacket(id, finalNetState, false)`; then `notifyEntityCreate(entity)` (writes full state from 0, stores new version, appends `EntityCreatePacket`). Packet order: Destroy(false) then Create.

#### `WorldClient::reviveMainPlayer` / `mainPlayerDead` (`StarWorldClient.cpp:196-209`)

- `mainPlayerDead()` = `inWorld() && !m_headless && !m_entityMap->get<Player>(m_mainPlayer->entityId())` (absent from map ⇒ dead).
- `reviveMainPlayer()`: if `inWorld() && !m_headless && mainPlayerDead()` → `m_mainPlayer->revive(m_playerStart); m_mainPlayer->init(this, m_entityMap->reserveEntityId(), EntityMode::Master); m_entityMap->addEntity(m_mainPlayer);` (no explicit `notifyEntityCreate`; next `queueUpdatePackets` sends create).

#### `WorldClient::tryGiveMainPlayerItem` (`StarWorldClient.cpp:2239-2242`)

- `addEntity(ItemDrop::createRandomizedDrop(...))` if pickup spills; goes through `addEntity` role/mode branch above.

#### Client `UniverseClient::reloadPlayer` (`StarUniverseClient.cpp:693-753`)

- `entityId = (playerInWorld || !world->inWorld()) ? player->entityId() : connectionEntitySpace(world->connection()).first;` (`:698-700`).
- If `playerInWorld`: optional loading-indicator projectile `world->addEntity(indicator)` (`:707-717`); `world->removeEntity(player->entityId(), false)` (`:719`).
- Reloads player data; `world->addEntity(player, entityId)` (`:737`); removes indicator if still in world (`:739-740`). Player `clientEntityMode()` is `ClientPresenceMaster` (`StarPlayer.cpp:343-345`), so it becomes a local Master in the client's id space and `notifyEntityCreate` emits an `EntityCreatePacket` to the server.

### 1.9 `clearWorld` and `WorldStopPacket` (`StarWorldClient.cpp:954-956`, `2161-2237`)

- `WorldStopPacket`: `Logger::info("Client received world stop packet, leaving: {}", worldStopPacket->reason); clearWorld();`.
- `clearWorld`:
  1. `preUninit` on script contexts (`:2162-2163`);
  2. while `m_entityMap->size() > 0`: `for (auto entityId : m_entityMap->entityIds()) removeEntity(entityId, false);` (`:2165-2170`) — `andDie = false`, so no `destroy`; for tracked masters `removeEntity` appends `EntityDestroyPacket(..., false)` to `m_outgoingPackets`;
  3. `uninit` scripts, clear contexts, `waitForLighting()`, reset `m_currentStep = 0`, `m_currentTime = 0`, `m_inWorld = false`, `m_clientId.reset()`, `m_interpolationTracker = InterpolationTracker()` (default disabled), `m_masterEntitiesNetVersion.clear()`, **`m_outgoingPackets.clear()`** (`:2187`, discarding destroy packets generated in step 2), `m_pingTime.reset()`, reset maps/pointers, `m_clientState.reset()` (only resets net version; `StarWorldClientState.cpp:98-100`), clear message promise maps, `m_forceRegions`, `m_expiryTimer.reset()`, `m_requestedDestroy = false`.
- Not cleared by `clearWorld`: `m_timers`, `m_startupHiddenEntities`, `m_entityExceptionsLogged`, `m_requestedDrops`, `m_entityUpdateTimer`. Pending timers (including delayed death removals) survive into the next world and fire in the new world's update; they capture old `shared_ptr<Entity>` and call `removeEntity(id)` against the new map.

### 1.10 Error handling summary

| Site | Condition | Exact behavior / text |
|---|---|---|
| `StarEntity.cpp:30-35` | `Entity::init` | null world → `EntityException("Entity::init called with null world pointer")`; id 0 → `"Entity::init called with null entity id"`; already initialized → `"Entity::init called when already initialized"` (in that order) |
| `StarEntity.cpp:145-150` | `Entity::world()` uninitialized | throws `EntityException("world() called while uninitialized")` |
| `StarEntity.cpp:135-143` | `inWorld()` | debug asserts only; release returns `m_world != nullptr` |
| `StarWorldClient.cpp:949` | packet while not in world | `Logger::error("WorldClient received packet type {} while not in world", ...)`, then still dispatched |
| `StarWorldClient.cpp:960` | duplicate EntityCreate id | `Logger::error("WorldClient received entity create packet with duplicate entity id {}, deleting old entity.", id)`, old removed with `andDie=false` |
| `StarWorldClient.cpp:1289` | unknown packet type | `Logger::error("Improper packet type {} received by client", (int)packet->type())` |
| `StarWorldClient.cpp:1385` | slave `update` throws | `Logger::error("WorldClient: Exception caught in {}::update ({}): {}", typeName, id, issue)`; master rethrows |
| `StarWorldClient.cpp:635` | slave `render` throws | `Logger::error("WorldClient: Exception caught in {}::render ({}): {}", typeName, id, issue)`; master rethrows; error sprite drawn |
| `StarWorldClient.cpp:1183-1188` | `EntityMessagePacket` target missing / slave | response left `"Unknown entity"` / log `"Server has sent a scripted entity response for a slave entity"` + response left `"Entity delivery error"` |
| `StarWorldClient.cpp:1202-1203` | master `receiveMessage` returns Nothing | response left `"Message not handled by entity"` |
| `StarUniverseClient.cpp:324-332` | `handleIncomingPackets` throws `StarException` | `Logger::error("Exception caught handling incoming server packets {}", outputException(e, true))`; `reset()`; if no reason: `"Exception caught handling incoming server packets, check log"` |
| `StarClientApplication.cpp:1326` | exception in client main loop | `setError("Exception caught in client main-loop", e)` |
| `StarWorldClientThread.cpp:121-129` | subworld packet handling throws | `Logger::error("WorldClientThread exception caught handling incoming packets: {}", outputException(e, true))`; sends `ClientSubWorldRequest(subWorldId, WorldId())`; `m_errorOccurred = true` |
| `StarWorldServer.cpp:648` | EntityCreate id outside client space | throws `WorldServerException("WorldServer received entity create packet with illegal entity id {}.")` (outside try) |
| `StarWorldServer.cpp:652` | duplicate EntityCreate | `Logger::error("WorldServer received duplicate entity create packet from client, deleting old entity {}", id)`; `removeEntity(id, false)` |
| `StarWorldServer.cpp:663` | EntityCreate load/init/add throws | `Logger::warn("WorldServer: rejected EntityCreate from client {}: {}", clientId, e.what())` |
| `StarWorldServer.cpp:562` | SpawnEntity load/read/add throws | `Logger::warn("WorldServer: rejected SpawnEntity from client {}: {}", clientId, e.what())` |
| `StarWorldServer.cpp:691` | EntityDestroy of other client's entity without permission | `Logger::warn("WorldServer: rejecting EntityDestroy from client {} of other client entity {}", clientId, id)` |
| `StarGameTypes.cpp:74` | bad connection id | throws `StarException("Invalid connection id in clientEntitySpace({})", connectionId)` |
| `StarNetElementGroup.cpp:115,140` | empty group / out-of-order indexes | `IOException("readNetDelta called on empty NetElementGroup")`; `IOException("group indexes out of order in NetElementGroup::readNetDelta")` |
| `StarEntityMap.cpp:227-234` | callback throws in `forAllEntities` | logs `[EntityMap] Exception caught running forAllEntities callback for {} entity {} (named "{}")`, rethrows |

### 1.11 Packet wire contract (verified fields)

- `SpawnEntityPacket`: `EntityType entityType` (u8), `ByteArray storeData`, `ByteArray firstNetState` (`StarNetPackets.hpp:701-710`; serialization `StarNetPackets.cpp:866-881`; modeled in Blood `pkt_spawn_entity_write/read` at `main.blood:28525-28536`).
- `EntityCreatePacket`: `EntityType entityType`, `ByteArray storeData`, `ByteArray firstNetState`, `EntityId entityId` (`VlqI`); (`StarNetPackets.hpp:772-781`; `StarNetPackets.cpp:1023-1038`; Blood `main.blood:28714-28729`).
- `EntityUpdateSetPacket`: `ConnectionId forConnection` (`VlqU`), `HashMap<EntityId, ByteArray> deltas` (`writeMapContainer` of `VlqI id + ByteArray`) (`StarNetPackets.hpp:788-796`; `StarNetPackets.cpp:1040-1057`; Blood `EntDelta` + `pkt_entity_update_set_*` at `main.blood:28729-28752`).
- `EntityDestroyPacket`: `EntityId entityId` (`VlqI`), `ByteArray finalNetState`, `bool death`; default `entityId = NullEntityId`, `death = false` (`StarNetPackets.hpp:798-809`; `StarNetPackets.cpp:1059-1077`; Blood `main.blood:28537-28548`).
- `WorldStartPacket`: includes `clientId` (u16be), `localInterpolationMode` (bool) (`StarNetPackets.hpp:422-442`; `StarNetPackets.cpp:563-603`; Blood `WorldStartWire`/`pkt_world_start_*` at `main.blood:30490-30575`).
- `WorldStopPacket`: `String reason` (`StarNetPackets.hpp:445-453`; Blood `main.blood:28385-28386`).
- `WorldStartAcknowledgePacket`: single trash bool false (`StarNetPackets.cpp:991-999`; Blood `main.blood:28521-28522`).
- `StepUpdatePacket`: remote time (`StarNetPackets.cpp` read/write; Blood `pkt_step_update_*` at `main.blood:8941-8946`).
- `WorldClientStateUpdatePacket`: ByteArray delta (`StarNetPackets.hpp:735-744`; Blood `main.blood:28402-28403`).

### 1.12 Net delta format and interpolation (`core/StarNetElementTop.hpp`, `StarInterpolationTracker.cpp`, `StarWorldClient.cpp`)

- `NetElementTop::writeNetState(fromVersion, rules)` (`StarNetElementTop.hpp:46-60`):
  - `fromVersion == 0`: writes `bool true` then `BaseNetElement::netStore(ds, rules)`; returns `{bytes, m_netVersion.increment()}` (version 0 → 1).
  - `fromVersion != 0`: writes `bool false`; if `writeNetDelta(ds, fromVersion, rules)` returns false → returns `{ByteArray(), m_netVersion.current()}` (empty delta, version unchanged); else returns `{bytes, m_netVersion.increment()}`.
- `NetElementTop::readNetState(data, interpolationTime, rules)` (`StarNetElementTop.hpp:63-74`):
  - `data.empty()` → `BaseNetElement::blankNetDelta(interpolationTime)` (no state change; tells interpolators a blank tick occurred so extrapolation does not overshoot).
  - leading bool true → `netLoad(ds, rules)` (interpolationTime ignored; full state).
  - leading bool false → `readNetDelta(ds, interpolationTime, rules)`.
- `NetElementGroup::writeNetDelta` returns false when no element changed (or `expectedSize == 0`); `readNetDelta` calls `blankNetDelta(interpolationTime)` for elements with no entry when interpolation is enabled (`StarNetElementGroup.cpp:70-152`).
- `InterpolationTracker` (`StarInterpolationTracker.hpp:7-37`, `.cpp:9-65`):
  - config defaults: `interpolationEnabled=false`, `entityUpdateDelta=3/60`, `stepLead=0/60`, `extrapolationHint=0`, `stepTrackFactor=1.0`, `stepMaxDistance=0/60`.
  - `receiveTimeUpdate(remoteTime)` stores `lastUpdate`; `update(newLocalTime)` computes dt; if predicted/last missing or dt<0 → `predicted = lastUpdate`; else `lastUpdate += dt`, `predicted += dt`, `predicted += (lastUpdate - predicted)*trackFactor`, clamp `predicted` to `[lastUpdate - maxDistance, lastUpdate + maxDistance]`.
  - `interpolationLeadTime()` = 0 if disabled or missing times; else `lastUpdate - predicted + stepLead` (returned as f32).
  - `extrapolationHint()` = 0 if disabled else configured hint.
- Client tracker creation: `initWorld` chooses `interpolationSettings.local` if `startPacket.localInterpolationMode`, else `interpolationSettings.normal` (`StarWorldClient.cpp:2057-2060`); `clearWorld` resets to default `InterpolationTracker()` (`:2184`).
- Server tracker: `addClient` (`StarWorldServer.cpp:311-318`) uses `interpolationSettings.local`/`normal`, then `tracker.update(m_currentTime)`; `m_entityUpdateTimer` at `:1820` uses `interpolationSettings.normal.entityUpdateDelta/60` regardless of local.
- Existing Blood model: `InterpM` + `interp_*` (`main.blood:48683-48714`) matches these semantics; `GameTimer` + `gtimer_*` (`main.blood:2519-2534`) matches `GameTimer`; `NetTop`/`nettop_write_state`/`nettop_read_state` (`main.blood:22482-22514`) matches the top wrapper; `NetCompat` (`main.blood:22944-22956`) matches `NetCompatibilityRules` (protocol 21, AnyVersion 0xFFFFFFFF, Legacy 0).

### 1.13 Client wiring outside `WorldClient`

- `UniverseClient::connect` creates `m_worldClient = make_shared<WorldClient>(m_mainPlayer, m_luaRoot, this)` and sets `clientState().setNetCompatibilityRules(compatibilityRules)` (`StarUniverseClient.cpp:191-200`); compatibility version comes from handshake: legacy 0, protocol response `openProtocolVersion` default 1, or 1 for old OpenStarbound (`:140-164`).
- `UniverseClient::update(dt)`: receives packets, `handlePackets(m_connection->pull())` inside try/catch (`:323-332`); if not paused calls `m_worldClient->update(dt)` (`:341-345`); then `m_connection->push(m_worldClient->getOutgoingPackets())` (`:356`).
- `UniverseClient::handlePackets`: subworld packets go to `WorldClientThread` (`:1094-1101`); other packets first try `m_systemWorldClient->handleIncomingPacket(packet)`, else `m_worldClient->handleIncomingPackets({packet})` (`:1127-1130`).
- `ClientApplication::updateRunning` calls `m_universeClient->update(dt)` (`client/StarClientApplication.cpp:1241`); `ClientApplication::render` calls `worldClient->render(m_renderData, TilePainter::BorderTileSize)` (`:459-465`); `updateCamera` calls `worldClient->setClientWindow(camera.worldTileRect())` (`:1424`).
- `WorldClientThread` (subworlds): runs `handleIncomingPackets` then `update(dt)` in its own thread, forwards outgoing packets as `ClientSubWorldPackets`, and sends `ClientSubWorldRequest` on error or `pullRequestedDestroy()` (`StarWorldClientThread.cpp:90-167`).

---

## 2. Slave creation from net store and Master-only gating on the client

### 2.1 Client Slave creation (verified sequence)

1. Server sends `EntityCreatePacket(entityType, storeData, firstNetState, entityId)` (`StarWorldServer.cpp:2441-2442`).
2. Client `WorldClient::handleIncomingPackets` (`StarWorldClient.cpp:958-979`):
   - duplicate id → `removeEntity(id, false)`;
   - `netLoadEntity(entityType, storeData, netRules)` (E220c dispatcher; all 10 types supported, `StarEntityFactory.cpp:71-97`, Blood `ef_net_load` `main.blood:74802-74815`);
   - `readNetState(firstNetState, 0.0f, netRules)` (full state, leading bool true, before init);
   - `init(this, entityId, EntityMode::Slave)` (default originConnection `ServerConnectionId = 0`);
   - `m_entityMap->addEntity(entity)`;
   - if interpolation enabled: `enableInterpolation(extrapolationHint)`, add to `m_startupHiddenEntities`, timer removes it after `interpolationLeadTime()`.
3. `Entity::init` (`StarEntity.cpp:29-41`) sets `m_world`, `m_entityMode = Slave`, `m_entityId`, `m_originConnection`; rejects null world, id 0, already-initialized.
4. `Entity::isSlave()` = `m_entityMode == EntityMode::Slave`; `isMaster()` = `m_entityMode == EntityMode::Master` (`StarEntity.cpp:174-180`). Uninitialized → both false.

No other client path creates `EntityMode::Slave`: `WorldClient::addEntity` always initializes `EntityMode::Master` for non-`ClientSlaveOnly` entities (`:1627`), and for `ClientSlaveOnly` does not initialize locally at all (`:1630-1634`). `initWorld`/`reviveMainPlayer` initialize main player as Master (`:206`, `:2124`).

### 2.2 `ClientEntityMode` semantics and per-type defaults

`StarEntity.hpp:17-30`:

| Value | Meaning |
|---|---|
| `ClientSlaveOnly` | Always a slave on the client |
| `ClientMasterAllowed` | Can be a master on the client |
| `ClientPresenceMaster` | Can be a master on the client, and when it is, contributes to client presence |

`Entity::clientEntityMode()` default = `ClientSlaveOnly` (`StarEntity.cpp:67-69`); names map `ClientEntityModeNames` (`StarEntity.cpp:8-12`, `EnumMap` ASCII case-insensitive getLeft).

Per-type overrides verified:

| Type | Source | Default / behavior |
|---|---|---|
| `Entity` | `StarEntity.cpp:67-69` | `ClientSlaveOnly` |
| `Player` | `StarPlayer.cpp:343-345` | always `ClientPresenceMaster` |
| `Monster` | `StarMonster.cpp:121-123`; `StarMonsterDatabase.cpp:385` | variant `parameters.clientEntityMode`, default `ClientSlaveOnly` |
| `Npc` | `StarNpc.cpp:170-172`; `:55` | `overrides.clientEntityMode`, default `ClientSlaveOnly` |
| `Object` | `StarObject.cpp:152-154`; `:133` | `configValue("clientEntityMode", "ClientSlaveOnly")` |
| `ItemDrop` | `StarItemDrop.cpp:166-168`; `:85,101,116` | `configValue("clientEntityMode", "ClientSlaveOnly")`; `throwDrop` forces `ClientSlaveOnly` (`:496`) |
| `Projectile` | `StarProjectile.cpp:568-570`; `StarProjectileDatabase.cpp:160-161` | config `clientEntityMode` default **`ClientMasterAllowed`**; `masterOnly` default false |
| `Stagehand` | `StarStagehand.cpp:194-196`; `:140` | config default `ClientSlaveOnly` |
| `Vehicle` | `StarVehicle.cpp:161-163`; `:22` | config default `ClientSlaveOnly` |
| `Plant`, `PlantDrop` | no override found by grep | inherit `ClientSlaveOnly` |

### 2.3 Master-only gating on the client (both meanings)

**(a) `masterOnly()` entity flag** (`Entity::masterOnly()` default false, `StarEntity.cpp:71-73`; only `Projectile::masterOnly()` overrides, `StarProjectile.cpp:572-574`, config default false, `StarProjectileDatabase.cpp:161`):
- Server replication filter: `else if (!monitoredEntity->masterOnly())` gates `EntityCreatePacket` creation (`StarWorldServer.cpp:2437`); a `masterOnly` entity is never sent to any client.
- Damage authority: `DamageManager::isAuthoritative` returns true if either causing or target entity is `masterOnly` (`StarDamageManager.cpp:219-240`, specifically `:233`), meaning such interactions are always decided on the machine where the entity resides.
- `WorldClient` itself does **not** call `masterOnly()` anywhere (verified grep across `game/` and `client/`; only server `:2437` and `StarDamageManager.cpp:233` use it). So on the client, `masterOnly` is not a local gate; it is a server-side replication filter plus damage-authority rule.

**(b) Master vs Slave entity role on the client** (`isMaster()` / `isSlave()`):
- Update pass: master `update` exceptions rethrow; slave exceptions logged/swallowed (`StarWorldClient.cpp:1373-1387`).
- Render pass: master `render` exceptions rethrow; slave logged + error sprite (`:623-643`).
- Self-removal: `shouldDestroy() && entityMode() == Master` queues removal (`:1389-1390`); slaves are removed only by server `EntityDestroyPacket` or duplicate-id create.
- Client presence: only `isMaster() && clientEntityMode() == ClientPresenceMaster` ids are sent in `WorldClientState::clientPresenceEntities` (`:1391-1392`, `:1436`), which expands server monitoring regions (`StarWorldClientState.cpp:72-75`, `StarWorldServer.cpp:3043-3048`).
- Network tracking: only `isMaster()` entities get `m_masterEntitiesNetVersion` entries and outgoing `EntityCreate`/`EntityUpdateSet`/`EntityDestroy` packets (`:2244-2253`, `:1771-1778`, `:260-264`).
- `EntityMessagePacket`: server-scripted message responses only allowed on master; slave gets log + `"Entity delivery error"` (`:1186-1188`). Client `sendEntityMessage`: master handled locally; otherwise packet to server (`:2709-2723`). `interact`: master handled locally, otherwise `EntityInteractPacket` (`:1933-1946`).
- Inside entities: `init`/`uninit`/`update`/`destroy`/`applyDamage`/`damagedOther`/`hitOther`/scripts gate on `isMaster()`; slaves tick interpolation/slave controllers and animators. Verified examples:
  - Monster `init` master script callbacks vs `world->isClient()` scripted animator (`StarMonster.cpp:125-163`); `uninit` (`:165-183`); `update` master tickMaster vs slave `m_netGroup.tickNetInterpolation(dt)` + `tickSlave` (`:448-480`); `destroy` treasure only if `isMaster()` (`:384`).
  - Npc `init` master callbacks vs client animator (`StarNpc.cpp:183-217`); `uninit` (`:215-235`); `shouldDestroy` (`:368-380`); `destroy` die always, treasure only if `isMaster()` (`:382-409`); `damagedOther` `inWorld() && isMaster()` (`:406-409`).
  - Object `init` master scripts/color vs client animator (`StarObject.cpp:196-235`); `uninit` (`:260-268`); `update` master vs animator slave branch (`:391-429`); `destroy` drop plan only if `isMaster()` (`:485-531`).
  - ItemDrop `init`/`uninit` scripts only if `isMaster()` (`StarItemDrop.cpp:147-181`); `update` master vs slave (`:231-320`).
  - Player `hitOther`/`damagedOther` return unless `isMaster()` (`StarPlayer.cpp:594-609`); `shouldDestroy()` = `isDead()` (`:618-620`).
- `World::isClient()` is a separate check: `isServer() = connection() == ServerConnectionId`; `isClient() = !isServer()` (`game/interfaces/StarWorld.cpp:6-12`). `WorldClient::connection()` returns `*m_clientId` (`StarWorldClient.cpp:1567-1569`); `WorldServer::connection()` returns `ServerConnectionId` (`StarWorldServer.cpp:2142`). On the client, entities initialized via `EntityCreate` have `originConnection = ServerConnectionId`; locally created masters also get default `ServerConnectionId` because `WorldClient::addEntity` does not pass a connection.

---

## 3. Net deltas, final delta/death flag, entity map and uninit

### 3.1 Server-side replication state (`StarWorldServer.cpp`, `StarWorldServer.hpp`)

- Per-client state (`ClientWorldInfo`, `StarWorldServer.hpp:313-348`): `clientState` (`WorldClientState`), `pendingForward`, `started`, `outgoingPackets`, `clientSlavesNetVersion: HashMap<EntityId, uint64_t>` ("All slave entities for which the player should be knowledgable about"), `interpolationTracker`.
- `WorldServer::m_entityMap` is `WorldStorage`'s map with id space `[MinServerEntityId=1, MaxServerEntityId=INT32_MAX]` (`StarWorldServer.cpp:1800`; `StarWorldStorage.cpp:55,76,92`; `StarGameTypes.hpp:120-123`). Explicit client-space negative ids are accepted by `EntityMap::addEntity` because it has no range check (`StarEntityMap.cpp:51-74`); `reserveEntityId()` only allocates within the map's own range (`StarEntityMap.cpp:18-48`).
- `WorldServer::addEntity(entity, connection, entityId)` (`StarWorldServer.cpp:1141-1153`): null check; `entity->init(this, m_entityMap->reserveEntityId(entityId), EntityMode::Master, connection)`; `m_entityMap->addEntity(entity)`; if `TileEntity` → `updateTileEntityTiles(tileEntity)`.
- `WorldServer::queueUpdatePackets(clientId, sendRemoteUpdates)` (`StarWorldServer.cpp:2399-2449`):
  1. `monitoredEntities = entityQuery(RectF(monitoredRegion))` over `clientInfo->monitoringRegions(m_entityMap)` (`:2399-2401`; regions from `WorldClientState::monitoringRegions`, `StarWorldClientState.cpp:58-78`).
  2. Out-of-monitored tracked entities: for each id in `clientSlavesNetVersion` not in `monitoredEntities`: append `EntityDestroyPacket(entityId, ByteArray(), false)` and remove version entry (`:2404-2410`). Note: empty final state, `death = false`, no `writeNetState` call.
  3. `updateSetPackets`: `ServerConnectionId` packet if `sendRemoteUpdates || clientInfo->info->local`; for each other client with `pendingForward` a packet keyed by that client id (`:2412-2418`).
  4. For each monitored entity (`:2420-2445`):
     - `connectionId = connectionForEntity(entityId)`; skip if `connectionId == clientId` (do not echo a client's own entities back to it; this is also how server-master positive ids are sent to all clients, since `connectionForEntity(positive)=ServerConnectionId != clientId`).
     - If `clientSlavesNetVersion` has `entityId` (client already knows it): if an update-set packet exists for `connectionId`, look up cache keyed by `netRules` then `(entityId, *version)`; on miss compute `monitoredEntity->writeNetState(*version, netRules)` and cache; if first non-empty, `updateSetPacket->deltas[entityId] = first`; set `*version = second` (even when empty).
     - Else if `!monitoredEntity->masterOnly()`: `firstUpdate = writeNetState(0, netRules)`; `clientSlavesNetVersion.add(entityId, firstUpdate.second)`; append `EntityCreatePacket(entityType, netStoreEntity(entity, netRules), firstUpdate.first, entityId)`.
  5. Append all `updateSetPackets` after the loop (`:2447-2448`). Ordering in a tick's outgoing list: out-of-range destroy packets → create packets → update-set packets.
- Server update (`StarWorldServer.cpp:1087-1097`): `sendRemoteUpdates = m_entityUpdateTimer.wrapTick(dt)`; per client `queueUpdatePackets(pair.first, sendRemoteUpdates)`; `m_netStateCache.clear()`; all `pendingForward = false`.
- `WorldServer::removeEntity` (`StarWorldServer.cpp:2625-2647`, the cited final-delta contract):

```cpp
void WorldServer::removeEntity(EntityId entityId, bool andDie) {
  auto entity = m_entityMap->entity(entityId);
  if (!entity)
    return;

  if (auto tileEntity = as<TileEntity>(entity))
    updateTileEntityTiles(tileEntity, true);

  if (andDie)
    entity->destroy(nullptr);

  for (auto const& pair : m_clientInfo) {
    auto& clientInfo = pair.second;
    if (auto version = clientInfo->clientSlavesNetVersion.maybeTake(entity->entityId())) {
      auto netRules = clientInfo->clientState.netCompatibilityRules();
      ByteArray finalDelta = entity->writeNetState(*version, netRules).first;
      clientInfo->outgoingPackets.append(make_shared<EntityDestroyPacket>(entity->entityId(), std::move(finalDelta), andDie));
    }
  }

  m_entityMap->removeEntity(entityId);
  entity->uninit();
}
```

  Verified order: (1) missing → return; (2) `TileEntity` tile-space removal (`updateTileEntityTiles(tileEntity, true)`, `StarWorldServer.cpp:2045-2114`); (3) `destroy(nullptr)` iff `andDie`; (4) for every client whose `clientSlavesNetVersion` contains the id: `maybeTake` version → `writeNetState(*version, netRules).first` → `EntityDestroyPacket(id, finalDelta, andDie)`; clients without a tracked version receive no destroy packet; (5) map remove; (6) `entity->uninit()` **after** the final delta and after map removal. Because `destroy` runs before `writeNetState`, state changes made in `destroy` (e.g., scripts/die) are included in the final delta.

- Server update loop (`StarWorldServer.cpp:985-1002`, `1069-1070`): `updateAllEntities` sorted by `entityType`; `update`; tile entity break checks/update; `shouldDestroy() && entityMode() == Master` → `toRemove`; after the rest of the tick, `for (id : toRemove) removeEntity(id, true);` (`:1069-1070`).
- Client-originated flows on server:
  - `SpawnEntityPacket` (`StarWorldServer.cpp:553-564`): allowed if `canModify || !(type == Object || type == Plant)`; `netLoadEntity` → `readNetState(firstNetState, 0.0f, rules)` → `addEntity(entity, clientId)`; catch logs `WorldServer: rejected SpawnEntity from client {}: {}`. `addEntity(entity, clientId)` calls `addEntity(entity, clientId, NullEntityId)` → `reserveEntityId(0)` allocates a server-space positive id; entity is server Master with `originConnection = clientId`, then replicated to all clients including sender via normal `EntityCreate`.
  - `EntityCreatePacket` (`:646-665`): id-space check `entityIdInSpace(id, clientId)` else throw; duplicate → removeEntity(id,false); load/read/init(Slave, originConnection=clientId)/add; interpolation enable; catch logs warn.
  - `EntityUpdateSetPacket` (`:666-675`): applies deltas to entities with `connectionForEntity(id) == clientId`, asserts slave, `readNetState(delta, lead, rules)`; sets `pendingForward = true`.
  - `EntityDestroyPacket` (`:677-692`): permission check `admin || entityConnection == clientId || entityConnection == ServerConnectionId`; if entity exists and `(entityConnection != ServerConnectionId || canModify || originConnection == clientId)` → `readNetState(final, lead, rules)`, `disableInterpolation()`, `removeEntity(id, death)`; else warn `WorldServer: rejecting EntityDestroy from client {} of other client entity {}`.
  - `removeClient` (`:371-417`): entities with `connectionForEntity(id) == clientId` → `removeEntity(id, false)`; entities with `originConnection == clientId` → if `canModify` set originConnection to `ServerConnectionId` (disown), else `removeEntity(id, false)`; sends `WorldStopPacket("Removed")`.
- Server `addClient` (`StarWorldServer.cpp:284-368`): creates tracker from `interpolationSettings.local`/`normal` (config, default disabled), `tracker.update(m_currentTime)`, `clientState.setNetCompatibilityRules(netRules)`, sends `WorldStartPacket` with `clientId = clientId`, `localInterpolationMode = isLocal`.

### 3.2 Client-side master replication and delta flow (summary)

| Event | Client action | Packet / state |
|---|---|---|
| Local master added (`addEntity` non-SlaveOnly, `initWorld` player, `reviveMainPlayer`, reloadPlayer) | `init(..., Master)`, `addEntity` map; `notifyEntityCreate` either immediately (`addEntity`) or on next `queueUpdatePackets` | `writeNetState(0, rules)` → store version in `m_masterEntitiesNetVersion`; `EntityCreatePacket(type, netStoreEntity(entity, rules), firstState, id)` |
| Each tick (`update` → `queueUpdatePackets(entityUpdateTimer.wrapTick(dt))`) | `StepUpdatePacket(currentTime)` every tick; `WorldClientStateUpdatePacket` every `worldClientStateUpdateDelta` steps; `notifyEntityCreate` for all; if timer fired: `EntityUpdateSetPacket(forConnection=*m_clientId)` with non-empty deltas for tracked masters only, advancing each tracked version | `writeNetState(*version, rules)`; empty delta omitted from map, version unchanged |
| `removeEntity(id, true)` (master `shouldDestroy`) | `destroy(&renderCallback)` → particles/audios/directives; `maybeTake` version → `writeNetState(*version).first` → `EntityDestroyPacket(id, final, true)`; map remove; `uninit` | outgoing destroy with `death = true` |
| `removeEntity(id, false)` (duplicate create, clearWorld, reloadPlayer, indicator removal, `resendEntity` path) | no `destroy`; if tracked master → `EntityDestroyPacket(id, final, false)`; map remove; `uninit` | outgoing destroy with `death = false`; `clearWorld` later discards outgoing packets |
| `resendEntity(id)` | take tracked version → `EntityDestroyPacket(id, final, false)` → `notifyEntityCreate` (full from 0) | Destroy(false) then Create |
| Server `EntityCreatePacket` | `netLoadEntity` → `readNetState(first, 0.0, rules)` → `init(Slave)` → map add → optional interpolation enable + hidden timer | incoming Slave creation |
| Server `EntityUpdateSetPacket` | for entities with `connectionForEntity(id) == forConnection`: `readNetState(deltas.value(id), lead, rules)` (empty default → blank delta) | incoming delta application |
| Server `EntityDestroyPacket` | `readNetState(final, lead, rules)`; if interp enabled && death: timer(lead) → `disableInterpolation` + `removeEntity(id, true)`; else `disableInterpolation` + `removeEntity(id, death)` | final delta + death flag; unknown id ignored |
| Server out-of-range destroy | `EntityDestroyPacket(id, ByteArray(), false)` | client applies empty delta (blank), disables interp, removes without destroy |

### 3.3 Entity map / uninit effects

- `EntityMap::removeEntity(id)` (`StarEntityMap.cpp:76-82`) removes id and unique-id binding and returns the entity; it does not call `destroy` or `uninit` (Blood `em_remove` `main.blood:73406-73420`). World wrappers do `destroy`/final delta/uninit around it.
- `Entity::uninit()` (`StarEntity.cpp:43-47`): sets `m_world = nullptr`, `m_entityMode = {}` (None), `m_entityId = NullEntityId`. It does **not** reset `m_originConnection`, `m_persistent`, `m_keepAlive`, `m_uniqueId`, `m_team`.
- After `uninit`: `inWorld()` false, `isMaster()`/`isSlave()` false, `entityMode()` None, `world()` throws `"world() called while uninitialized"`. `originConnection()` still returns the last connection.
- `Entity::persistent()` (`StarEntity.cpp:156-160`): if in world and `!m_world->connectionHasPermission(m_originConnection, WorldPermissionType::Build)` → false; else `m_persistent`. `clientEntityMode`/`masterOnly`/`ephemeral` defaults as in §2.2/§2.3.
- `Entity::writeNetState` default returns `{ByteArray(), 0}`; `readNetState`, `enableInterpolation`, `disableInterpolation`, `update`, `destroy`, `render`, `renderLightSources`, `shouldDestroy` (false), `receiveMessage` (Nothing), `applyDamage`/`selfDamageNotifications` (empty), `lightSources`/`damageSources` (empty) are no-ops/defaults (`StarEntity.cpp:49-125`).
- Client-side uninit after `removeEntity`: entity object may still be referenced by delayed timer lambdas (captured `shared_ptr`), which may call `disableInterpolation()` on it later.
- `clearWorld` removes all entities with `andDie=false`, then resets `m_entityMap.reset()`; `removeEntity` uses `m_particles`/`m_samples`/`m_worldTemplate` which are still alive during the loop; outgoing destroy packets are cleared right after (`:2187`).

### 3.4 Verified quirks worth reproducing/documenting

1. `WorldClient::removeEntity` sends `EntityDestroyPacket` only for tracked master versions; a Slave removed by `EntityDestroyPacket` never echoes a destroy back.
2. `WorldClient::removeEntity` writes final delta **after** `destroy(&renderCallback)` (same as server after `destroy(nullptr)`).
3. Server `removeEntity` writes final delta for every client that had `clientSlavesNetVersion[id]` via `maybeTake`; clients that never received an `EntityCreate` get no destroy packet. Out-of-range destroys use empty `finalNetState` and never call `writeNetState`.
4. Client `EntityDestroyPacket` with interpolation enabled delays removal only when `death == true`; `death == false` removes immediately. The final delta is applied immediately with `interpolationLeadTime()` in both cases.
5. `EntityUpdateSetPacket` applies empty deltas to every entity matching `forConnection` (missing map entry → `ByteArray()` default via `Map::value`); `readNetState(empty)` = `blankNetDelta`, not "no call".
6. `starAssert(entity->isSlave())` is debug-only; release does not check role.
7. Client `EntityMessagePacket` branch computes a sanitized local `fromConnection` (replacing own `clientId` with `ServerConnectionId`) but calls `entity->receiveMessage(entityMessagePacket->fromConnection, ...)` with the original packet field (`StarWorldClient.cpp:1191-1195`) — the sanitized variable is unused. Verified quirk.
8. `WorldClient::addEntity` ignores the `connection` overload argument; client-created masters get default `originConnection = ServerConnectionId`.
9. `WorldClient::addEntity` for `ClientSlaveOnly` calls `writeNetState(0, rules)` and discards its returned version; entity stays uninitialized locally.
10. `notifyEntityCreate` stores `m_masterEntitiesNetVersion[id]` before constructing the `EntityCreatePacket` (if `netStoreEntity` throws, the version entry remains).
11. `WorldClient::initWorld`/`reviveMainPlayer` add main player as Master without explicit `notifyEntityCreate`; create packet is emitted by next `queueUpdatePackets`.
12. `WorldClient::clearWorld` does not clear `m_timers`, `m_startupHiddenEntities`, `m_entityExceptionsLogged`, `m_requestedDrops`, `m_entityUpdateTimer`; delayed death timers can fire in a subsequent world.
13. `WorldClient::clearWorld` clears `m_outgoingPackets` after `removeEntity` calls, discarding destroy packets for tracked masters during world teardown.
14. `WorldClient::handleIncomingPackets` logs an error for non-`WorldStart` packets while `!inWorld()` but continues dispatch (e.g., `EntityCreate` would dereference null `m_entityMap`).
15. `WorldClient::removeEntity` directives indexing `unsigned(entityId) % directives->size()` has no empty-list guard (C++ UB if globalDirectives is an empty list).
16. `connectionForEntity(0)` computes `(-0 - 1) / 65536 + 1` with truncating division = `1` (not `ServerConnectionId`); `NullEntityId` is not supposed to be queried. `connectionForEntity(INT32_MIN)` overflows int32 in C++ (`-entityId` UB) — mark as UB/deferred, do not test.
17. `WorldClient::queueUpdatePackets` uses `*m_clientId` (`Maybe` deref) — only valid while `inWorld()`.
18. Server `EntityCreatePacket` id-space check throws outside `try`; client has no id-space check at all.
19. Server `SpawnEntityPacket` rejects `Object`/`Plant` when `!canModify` silently (no warn) — condition at `StarWorldServer.cpp:555`.
20. Server `EntityUpdateSetPacket` sets `pendingForward = true` even for deltas that match nothing; cleared after the world tick's queueing (`:1096`).

---

## 4. Seams and state needed for a Blood value-core model

### 4.1 Existing Blood pieces to reuse (current snapshot line numbers)

| Piece | `main.blood` | Notes |
|---|---|---|
| `EmEntity`, `EmMap`, `em_new/new_world/entity_new/reserve_id/maybe_reserve_id/reserve_specific/add/remove/entity/unique_id/update_all/world_step` | 73268-74085 | Reuse map registry and spatial index; `em_add` already accepts any non-zero id (no range check), matching C++ client/server cross-space ids; `em_world_step` currently only queues `destroy && mode == Master` removals — E220h can wrap/extend with client update semantics or add a separate client/server step function |
| `EfEntity`, `EfRes`, `ef_net_store`, `ef_net_load`, `ef_disk_store`, `ef_disk_load` | 74668-74870 (net store 74769-74784, net load 74802-74815) | Currently returns branch tokens (`"npc.netStore(RULES)"` etc.); E220h should use them as dispatch contract or inject `netStoreEntity`/`netLoadEntity` callbacks returning synthetic bytes/stores |
| `GameTimer`, `gtimer_*` | 2519-2534 | `gtimer_wrap_tick` matches `GameTimer::wrapTick`; use for `m_entityUpdateTimer` and timers |
| `InterpM`, `interp_*` | 48683-48714 | Exact `InterpolationTracker`; use for client/server tracker, lead time, extrapolation hint, update delta |
| `NetCompat`, `netcompat_*` | 22944-22956 | Protocol 21, AnyVersion, Legacy 0, `isLegacy`, equality/hash ignore admin |
| `NetElD`, `netel_*`, `NetTop`, `nettop_write_state/read_state` | 4273-4305, 22482-22514 | Existing NetElementTop/delta model: full-vs-delta bool, empty → blank, version increment; use for per-entity byte delta seams |
| `NemMap`/`nem_*`, `NetSync`/`nsync_*`, `NetOverride`/`netov_*`, `NetSignal`/`nsig_*`, `NegFloat`/`negfloat_*` | 12301-12570, 22387-22592, 22108, 22647-22750 | Existing NetElement variants if tests need concrete delta producers/consumers |
| `pkt_spawn_entity_*`, `pkt_entity_destroy_*`, `pkt_entity_create_*`, `EntDelta`, `pkt_entity_update_set_*`, `WorldStartWire`, `pkt_world_start_*`, `pkt_world_stop_*`, `pkt_step_update_*`, `pkt_world_start_ack_*`, `pkt_world_client_state_*` | 28525-28548, 28714-28752, 30490-30575, 28385-28386, 8941-8946, 28521-28522, 28402-28403 | Wire encode/decode already exists; use packet tokens/bytes in model and tests |
| Entity state cores: `PlState`/`pl_*` (75130+), `OjState`/`oj_*` (77369-78500), `MonState`/`mon_*` (88709-90000), `IdropState`/`idrop_*` (99907-100100), `NpcState`/`npc_*` (108201-110617) | see ranges | Role/lifecycle fields present today: `MonState` and `NpcState` have `entity_id`, `entity_mode: Option<i64>`, `in_world`, `origin_connection`, `persistent`, `unique_id`/`team` and `mon_is_master/slave` (89300-89301) / `npc_is_master/slave` (108590-108594); `OjState` has `entity_id`, `unique_id`, `is_master: bool`, `in_world` (no `entity_mode`/`origin_connection`); `PlState` has `in_world`, tile position, `ephemeral` only (no id/mode/origin); `IdropState` has `client_entity_mode: str`, `owning_entity`, `persistent`, `mode` (drop mode, not EntityMode), no entity id/mode/origin. E220h's generic entity record must supply the missing lifecycle fields for Plant/PlantDrop/ItemDrop/Object wiring or wrap them. |
| Npc net model: `npc_setup_net_states` (108320, 32 entries incl. version gates 6/10), `NpcNetStates` (110101), `npc_write_net_state` (110277, overrideNetPoly hack), `npc_read_net_state` (110298), `npc_net_store` (110461), `npc_enable_interpolation` (110462), `npc_disable_interpolation` (110467), `npcdb_net_load_npc` (110582) | see ranges | JSON-packet model (`{fromVersion, states}`) + event logs, not byte deltas; E220h can adapt Npc as a concrete entity seam or keep as optional adapter |

Not present yet in `main.blood` (verified by grep):
- `connectionEntitySpace`, `entityIdInSpace`, `connectionForEntity` and constants `ServerConnectionId`, `MinClientConnectionId`, `MaxClientConnectionId`, `MinClientSubWorldConnectionId`, `MaxClientSubWorldConnectionId`, `MinServerEntityId`, `MaxServerEntityId`.
- `ClientEntityMode` constants/names/`clientEntityMode`/`masterOnly`/`ephemeral` helpers and `Entity::init`/`uninit`/default net methods as a generic base.
- `WorldClient`/`WorldServer`/`WorldClientState` value models, `m_masterEntitiesNetVersion`, `clientSlavesNetVersion`, `m_startupHiddenEntities`, `m_entityExceptionsLogged`, `m_timers`.
- Generic entity `writeNetState`/`readNetState`/`enableInterpolation`/`disableInterpolation` adapters for Object/Plant/Monster/ItemDrop (their waves deferred DataStream/net/interpolation; E220e wiki line 118 and m15f/m15g deferred lists confirm).

### 4.2 Proposed E220h value-model shape

Naming: `wc_`/`wcl_` function prefixes are unused in `main.blood` (grep: `wcs_` is taken by worm config; `ent_` is taken by entity-message packet helpers at 29298-29349). Suggest ORC pick e.g. `wcl_` (client), `wsv_` (server), or `wc_`/`ws_` if free, and `Wc*`/`Ws*` structs; avoid `wc_` collision check first.

**A. Shared role/id-space layer (small, exact):**
- `WcEntityMode` constants `MASTER=0`, `SLAVE=1`, `ClientEntityMode` `SLAVE_ONLY=0`, `MASTER_ALLOWED=1`, `PRESENCE_MASTER=2`, names + case-insensitive lookup (with MapException-equivalent text `Key '<name>' not found in Map::get()` or documented error).
- `conn_entity_space(conn) -> (i64, i64)` (server 0 → `(1, 2147483647)`; 1..32766 → `(conn * -65536, conn * -65536 + 65535)`; else error `Invalid connection id in clientEntitySpace(<conn>)`).
- `conn_for_entity(id) -> u64` (`id > 0 → 0`; else `(-id - 1) / 65536 + 1`, with truncating division; note `id=0 → 1` quirk; document `INT32_MIN` UB).
- `entity_id_in_space(id, conn) -> bool` inclusive bounds.
- Base entity lifecycle record `WcEnt` (or reuse `EmEntity` + parallel state map): `id`, `ent_type`, `mode: Option<i64>`, `in_world`, `origin_connection: u64`, `client_entity_mode: i64`, `master_only: bool`, `persistent_flag`, `unique_id`, `pos/box` for map.
- Base ops: `wc_ent_init` (exact error order/text: null world, null id, already initialized), `wc_ent_uninit` (clears world/mode/id, retains originConnection/persistent/keepAlive/uniqueId/team), `wc_ent_is_master/slave`, `wc_ent_write_net_state_default` (`("", 0)`), `wc_ent_read_net_state_default` no-op, `wc_ent_client_mode_default`, `wc_ent_master_only_default`, `wc_ent_ephemeral_default`, `wc_ent_persistent` (permission-dependent), `wc_ent_world_error` (`"world() called while uninitialized"`).

**B. Client world model (`WcClient`):**
State fields:
- `in_world: bool`, `current_step: i64`, `current_time: f64`, `client_id: Option<u64>`, `client_rules: NetCompat`, `headless: bool`, `requested_destroy: bool`, `expiry_timer: GameTimer` (if modelling headless expiry).
- `map: EmMap` (client entity space `connectionEntitySpace(client_id)`; cross-space ids accepted by `em_add`), plus `entities: Vec<WcEnt>` or entity callback registry keyed by id.
- `master_net_versions: Vec<(i64, u64)>` (ordered map `EntityId -> version`, analog of `m_masterEntitiesNetVersion`; preserve insertion order or sorted for tests; C++ HashMap order unspecified).
- `interp: InterpM`; `entity_update_timer: GameTimer`.
- `outgoing: Vec<WcPacket>` (model packets as tagged records: `WorldStartAck`, `EntityCreate {type, store, first_state, id}`, `EntityUpdateSet {for_conn, deltas: Vec<(id, Vec<u8>)>}`, `EntityDestroy {id, final_state, death}`, `SpawnEntity {type, store, first_state}`, `StepUpdate {time}`, `WorldClientStateUpdate {delta}`, `Ping {time}`, `EntityMessageResponse {response, uuid}`, `FindUniqueEntity {id}`, `EntityInteract {request, uuid}`, `Damage*`/`Hit*` optional). Packet encoding/decoding via existing `pkt_*` where byte-level tests are wanted.
- `startup_hidden: Vec<i64>` (set), `exceptions_logged: Vec<u64>` (hashes), `timers: Vec<(f64, WcTimerAction)>` where actions are enum tags (`RemoveStartupHidden(id)`, `DelayedDeathRemove {entity_id, death}`, or injected callback index), `requested_drops` optional.
- `client_presence_entities: Vec<i64>`; `client_state: WcClientState` (`window`, `player_id`, `presence_entities`, `net_version`, monitoring borders) if server monitoring vectors are included.
- `world_template_directives: Option<Vec<...>>` for `removeEntity` particle directive test (or boolean/count injection).
- `main_player: Option<WcPlayerRef>` for `mainPlayerDead`/`reviveMainPlayer`/`initWorld` add.

Operations:
- `wc_new(rules, headless)`; `wc_init_world(state, start: WcWorldStart)` (clearWorld, ack packet, choose interp config local/normal, entityUpdateTimer = GameTimer(interp_entity_update_delta), clientId, entitySpace, EmMap; set inWorld; add main player Master if non-headless && !dead; set template/player start/...); `wc_clear_world` (preUninit seam, remove all with andDie=false, uninit seam, reset fields, clear outgoing, reset interp to default, clear master versions, keep quirks: timers/hidden/exceptions not cleared).
- `wc_handle_packets(state, packets)`: dispatch `WorldStart`, `WorldStop`, `EntityCreate`, `EntityUpdateSet`, `EntityDestroy`, `StepUpdate`, `EntityMessage`, `EntityMessageResponse`, `EntityInteract`, `EntityInteractResult`, unknown → error log `"Improper packet type {} received by client"`; not-in-world error log before dispatch.
- `wc_add_entity(state, entity)`: local creation path (ClientSlaveOnly → SpawnEntity; else init Master with `em_reserve_specific(entity_id)` → map add → notifyEntityCreate).
- `wc_notify_entity_create(state, id)`: full state from 0, store version, append EntityCreate.
- `wc_queue_update_packets(state, send_entity_updates)`: StepUpdate, WorldClientStateUpdate cadence, notify all, optional EntityUpdateSet with non-empty deltas and version updates.
- `wc_update(state, dt)`: step/time/interp update, timers tick+run, updateAllEntities sorted by type with per-entity `update` callback result (ok/exception), master exception → return error, slave exception → dedup log; shouldDestroy && Master → remove queue; ClientPresenceMaster collect; set client presence; remove queue with `andDie=true`; queueUpdatePackets with `gtimer_wrap_tick(entity_update_timer, dt)`; ping cadence; optional sector/monitoring seam.
- `wc_remove_entity(state, id, and_die)`: exact order destroy (if andDie, with render callback particle/audio/directive collection) → maybeTake master version → writeNetState → EntityDestroyPacket → `em_remove` → uninit; returns updated state + logs/outgoing/particles/audios.
- `wc_resend_entity`, `wc_revive_main_player`, `wc_main_player_dead`, `wc_entity`, `wc_entity_ids`, `wc_find_unique_entity`, `wc_send_entity_message`, `wc_interact` (optional but useful for role gating vectors).
- `wc_for_all_entities` helper (insertion order; C++ hash order documented divergence) — E220b deferred `forAllEntities` (`StarEntityMap.cpp:209-236`); E220h needs it for update/queue/update-set.

**C. Server world model (`WsvServer` / `WsServer`):**
State:
- `in_world` not needed; `current_step/current_time`, `entity_map: EmMap` (server id space `(1, 2147483647)`), `entities` registry, `clients: Vec<WsClient>` where `WsClient { client_id, rules, state: WcClientState, pending_forward: bool, started: bool, client_slaves_net_version: Vec<(i64, u64)>, interp: InterpM, outgoing: Vec<WcPacket> }`, `net_state_cache: Vec<((NetCompat, i64, u64), (Vec<u8>, u64))>` (or map), `tile_entity_spaces` seam/callback, `entity_update_timer: GameTimer`.
Operations:
- `ws_add_entity_local(state, entity, connection, requested_id)` (reserveEntityId → init Master with originConnection → em_add → tile entity update seam).
- `ws_handle_client_packets(state, client_id, packets)`: WorldStartAck, StepUpdate (`interp_receive`), WorldClientStateUpdate (`readDelta` + monitoring seam), SpawnEntity, EntityCreate, EntityUpdateSet, EntityDestroy, EntityMessage/Response, permissions; exact logs/errors from §1.10.
- `ws_queue_update_packets(state, client_id, send_remote_updates)`: monitoring query seam → out-of-monitored destroys (empty final, death=false, remove version) → update set packets setup → per monitored entity: skip own connection; tracked → cached delta + version update + non-empty delta; untracked && !masterOnly → EntityCreate from 0 + store version; append update sets after creates.
- `ws_remove_entity(state, id, and_die)`: missing → return; TileEntity seam; `destroy(nullptr)` if andDie; per client `maybeTake` version → `writeNetState(*version, rules)` → EntityDestroyPacket(id, final, andDie); `em_remove`; uninit.
- `ws_update(state, dt)`: updateAllEntities sorted by type; `shouldDestroy && Master` → toRemove; after tick removeEntity(id, true); per-client queueUpdatePackets with `gtimer_wrap_tick`; clear cache; reset pendingForward.
- `ws_remove_client`, `ws_add_client` (WorldStartPacket build with clientId, localInterpolationMode, tracker init) if round-trip vectors wanted.
- `ws_entity_message` / `ws_send_entity_message` optional.

**D. Entity adapter seam (`WcEntityOps` / callback table):**
Because Blood is a value-model language without virtual dispatch, model per-entity behavior as injected callbacks or a tagged record:
- Required per entity: `ent_type`, `id`, `mode`, `origin_connection`, `client_entity_mode`, `master_only`, `in_world`, `pos`, `box`, `unique_id`, `persistent`.
- Injected callbacks/results:
  - `net_store(entity, rules) -> Vec<u8>` (for `EntityCreate`/`SpawnEntity`; adapter for Npc can call `npc_net_store`, or synthetic tokens/bytes);
  - `write_net_state(entity, from_version, rules) -> (Vec<u8>, u64)` (full when from=0, delta/empty otherwise; use existing `nettop_write_state`/`NetTop` for synthetic tests; Npc adapter wraps `npc_write_net_state` JSON packet);
  - `read_net_state(entity, bytes, interp_time, rules) -> (entity, err)` (empty → blank; full/delta; Npc adapter `npc_read_net_state`);
  - `enable_interpolation(entity, hint)`, `disable_interpolation(entity)` (Npc existing helpers log events; synthetic test entities track calls);
  - `update(entity, dt, step) -> (entity, err)`;
  - `should_destroy(entity) -> bool`;
  - `destroy(entity, render_callback) -> (entity, particles, audios, err)`;
  - `net_load(type, store, rules) -> entity` (E220c `ef_net_load` or seam);
  - `tile_entity_update(entity, removing)` (server seam; TileEntity spaces/roots from E220d `te_*`);
  - optional `receive_message`, `interact`, `persistent_permission(connection, perm)`.
- Keep entity state storage as an id→entity-state map with an injected `WcEntityOps` per entity id, so tests can assert call order (netLoad → readNetState → init → add; destroy → writeNetState → map remove → uninit) using an event log.

**E. Config/assets to inject (not read from real assets):**
- `/client.config`: `interpolationSettings.local`, `interpolationSettings.normal` (or resolved tracker config), `worldClientStateUpdateDelta`, `itemRequestReset`, `windowMonitoringBorder`, `presenceEntityMonitoringBorder`, `idleSubWorldExpireTime`, `modifiedTilePredictionTimeout`, etc. (only interpolation settings, state update delta, monitoring borders are needed for E220h core).
- `/worldserver.config`: `interpolationSettings.local`, `interpolationSettings.normal`, `entityUpdateDelta`, `playerActiveRegionPad`, etc.
- `WorldClientState` defaults from `/client.config` (window/presence borders).
- Net rules: `NetCompat` (default protocol 21; legacy 0; test both for ping cadence and netStore/rules forwarding).

**F. Explicitly deferred / out of E220h core:**
- Full per-type NetElement delta bodies (Object/Plant/Monster/ItemDrop/Projectile/Player NetElement fields; only Npc has a partial net model in E220g, and it is JSON-token based). E220h should test lifecycle/order/version/packet orchestration with injected byte deltas (e.g., `NetTop`/synthetic full-vs-delta) and adapt Npc optionally.
- Real packet compression/serialization beyond existing `pkt_*` byte models; real socket/thread (`WorldClientThread`), async lighting, render/particles/audio actual data, Lua VM, damage manager update, item pickup, tile array/weather/sky, world storage, assets.
- `EntityMap::forAllEntities` C++ hash iteration order (model uses insertion order; document divergence); `updateAllEntities` equal-type tie order (model stable insertion order; C++ `std::sort` unspecified).
- Exception `printException` stacktrace text and `hashOf` implementation (inject `issue` text/hash; model dedup by provided hash/string).
- `Entity::inWorld` debug asserts (`fatalError`), `starAssert` debug abort (model can expose debug flag or document release behavior; do not abort tests).
- UB edges: `connectionForEntity(INT32_MIN)`, empty `globalDirectives` modulo, `WorldClient::queueUpdatePackets`/`connection()` deref when not in world, `m_entityMap` null deref for packets while not in world.
- `Object::netStore`/`netLoad`/`getNetStates`/`setNetStates` bodies (not read in this recon; deferred from E220e); `Monster`/`ItemDrop` net store/load bodies (not read; deferred from E220f/g); `Player` net fields (not read).
- `DamageManager::isAuthoritative` full matrix (only read lines 210-245; model as seam or note masterOnly rule only).

---

## 5. Candidate test vectors for E220h

All vectors are derived from the original lines cited above. Use synthetic entity callbacks with an event log; where a vector says "byte", a synthetic delta format is fine as long as the full/delta/empty distinction matches `NetElementTop` (`first byte true` = full store; `first byte false` = delta; empty = blank). Prefixes are placeholders (`wcl_`/`wsv_`).

### 5.1 Id space and connection mapping

| # | Input | Expected |
|---|---|---|
| 1 | `connectionEntitySpace(0)` | `(1, 2147483647)` |
| 2 | `connectionEntitySpace(1)` | `(-65536, -1)` |
| 3 | `connectionEntitySpace(2)` | `(-131072, -65537)` |
| 4 | `connectionEntitySpace(16383)` | `(-1073676288, -1073610753)` |
| 5 | `connectionEntitySpace(16384)` (min subworld) | `(-1073741824, -1073676289)` |
| 6 | `connectionEntitySpace(32766)` (max subworld) | `(-2147418112, -2147352577)` |
| 7 | `connectionEntitySpace(32767)` | error `Invalid connection id in clientEntitySpace(32767)` |
| 8 | `connectionForEntity(1)`, `(5)`, `(2147483647)` | `0` (ServerConnectionId) |
| 9 | `connectionForEntity(-1)`, `(-65536)` | `1` |
| 10 | `connectionForEntity(-65537)`, `(-131072)` | `2` |
| 11 | `connectionForEntity(-131073)` | `3` |
| 12 | `connectionForEntity(-2147418112)` | `32766` |
| 13 | `connectionForEntity(0)` (quirk) | `1` (truncating division of `-1/65536`); document not a valid entity id |
| 14 | `entityIdInSpace(-1, 1)` / `(-65536, 1)` / `(-65537, 1)` / `(5, 0)` / `(0, 0)` | true / true / false / true / false |
| 15 | `entityIdInSpace(-1, 2)` / `(-65537, 2)` | false / true |

### 5.2 Base Entity lifecycle

| # | Input | Expected |
|---|---|---|
| 16 | `init` with null world, id 1 | error `Entity::init called with null world pointer`; state unchanged |
| 17 | `init` with world, id 0 | error `Entity::init called with null entity id` |
| 18 | `init` with world, id 1, Master, origin 7 | inWorld true, isMaster true, isSlave false, entityId 1, originConnection 7, mode Some(Master) |
| 19 | second `init` on initialized entity (even with bad world/id) | error `Entity::init called when already initialized` (null-world check still comes first: init with null world on initialized entity reports null world) |
| 20 | `uninit` | inWorld false, mode None, entityId 0, isMaster/isSlave false, originConnection still 7, persistent/keepAlive/uniqueId/team unchanged |
| 21 | `world()` after uninit | error `world() called while uninitialized` |
| 22 | default `writeNetState(0, rules)` | `(empty, 0)`; default `readNetState` no-op; default `enable/disableInterpolation` no-op; default `shouldDestroy` false; default `ephemeral` false; default `masterOnly` false; default `clientEntityMode` = ClientSlaveOnly |
| 23 | `persistent()` with world whose `connectionHasPermission(origin, Build)` is false | false even when `persistent_flag=true`; true when permission true and flag true |
| 24 | `ClientEntityModeNames` lookup | `ClientSlaveOnly`, `ClientMasterAllowed`, `ClientPresenceMaster`; case-insensitive (`clientslaveonly`); unknown → error |

### 5.3 Client initWorld / clearWorld / addEntity

| # | Input | Expected |
|---|---|---|
| 25 | `initWorld` with clientId 1, localInterpolationMode=false, normal config disabled, non-headless, main player alive | outgoing starts with `WorldStartAcknowledgePacket`; `clientId=Some(1)`; map id space `(-65536,-1)`; `inWorld=true`; interpolation disabled; entityUpdateTimer = `GameTimer(3/60)`; main player added as Master with reserved id `-65536` (next `-65535`); no `EntityCreate` yet until `queueUpdatePackets` |
| 26 | same, localInterpolationMode=true, local config enabled with entityUpdateDelta=2, stepLead=1, extrapolationHint=3 | tracker enabled, update_delta=2/60, extrapolation_hint=3; entityUpdateTimer=`GameTimer(2/60)` |
| 27 | `addEntity` while `!inWorld` / null entity | no state change, no packets |
| 28 | `addEntity` entity with clientEntityMode=ClientSlaveOnly, type Monster, netStore "S", writeNetState(0)="F" | no entity in map, entity remains uninitialized; outgoing `SpawnEntityPacket(type=Monster, store="S", first="F")`; returned write version ignored |
| 29 | `addEntity` entity with clientEntityMode=ClientMasterAllowed, requested id 0, netStore "S", writeNetState(0)=("F", 5) | entity initialized Master with id `reserveEntityId(0)` from client space (e.g., -65536 if fresh), originConnection=0; added to map; tracked version=5; outgoing `EntityCreatePacket(type, "S", "F", id)` |
| 30 | `addEntity` ClientMasterAllowed with requested id -70000 (outside own range, free) | accepted (no range check); init Master id -70000; map add succeeds |
| 31 | `addEntity` ClientMasterAllowed with requested id already occupied | `em_reserve_specific` allocates next free id in map range; entity gets that id (C++ `reserveEntityId(id)` on occupied id sets next=id then searches) |
| 32 | `addEntity` ClientMasterAllowed where map add fails (e.g., duplicate unique id) | init already happened; map unchanged; error returned/propagated (document partial init) |
| 33 | `queueUpdatePackets(false)` after adding master with version 5 | outgoing: `StepUpdatePacket(currentTime)`, optional `WorldClientStateUpdatePacket` (step % delta == 0), `EntityCreatePacket` if not yet tracked; no `EntityUpdateSetPacket` |
| 34 | `queueUpdatePackets(true)` with tracked master v5 whose writeNetState(5) returns `("D",6)` and another tracked master v1 returning `("",1)` | one `EntityUpdateSetPacket(forConnection=clientId)` with deltas only for first (`[(id,"D")]`); versions become 6 and 1; untracked slave not included |
| 35 | `notifyEntityCreate` twice for same master | second is no-op (version already tracked); only one EntityCreate |
| 36 | `notifyEntityCreate` when netStore throws | version entry already stored (quirk); error returned; no packet |

### 5.4 Client EntityCreate (Slave) vectors

| # | Input | Expected |
|---|---|---|
| 37 | EntityCreate(id=7, type=Monster, store="S", first="F"), interp disabled | events in order: `netLoad(Monster,"S",rules)`, `readNetState(7,"F",0.0,rules)`, `init(7,Slave,origin=0)`, `map.add(7)`; no `enableInterpolation`, no hidden timer; entity is slave in map |
| 38 | same, interp enabled with hint=4, lead=0.05 | after add: `enableInterpolation(7,4)`, hidden set contains 7; timer 0.05 scheduled; after update dt=0.05 timer fires and removes 7 from hidden |
| 39 | EntityCreate id=7 when slave 7 already exists | error log `WorldClient received entity create packet with duplicate entity id 7, deleting old entity.`; `removeEntity(7,false)`: no destroy, no outgoing destroy (slave not tracked), map remove, uninit; then new entity loaded/read/init/add |
| 40 | EntityCreate id=-65536 when master -65536 tracked at version 3 exists | duplicate log; `removeEntity(-65536,false)`: destroy NOT called; outgoing `EntityDestroyPacket(-65536, finalDeltaFrom3, false)`; version entry removed; map remove; uninit; then new create |
| 41 | EntityCreate with netLoad error | error propagates from `handleIncomingPackets`; no map change; (in UniverseClient) reset + disconnect reason `Exception caught handling incoming server packets, check log` |
| 42 | EntityCreate with readNetState error | same propagation; entity not initialized/added |
| 43 | EntityCreate with init error (e.g., duplicate id somehow or id 0) | same propagation; entity not added |
| 44 | EntityCreate id 0 | `netLoad`/`readNetState` called before `init` throws `Entity::init called with null entity id`; no map add |

### 5.5 Client EntityUpdateSet vectors

Setup: map has positive-id slave 5 (server-master), positive-id slave 9 (server-master), negative-id master -3 (client 1 space), negative-id slave -65537 (client 2 space), clientId=1, interp disabled (lead 0).

| # | Input | Expected |
|---|---|---|
| 45 | EntityUpdateSet(forConnection=0, deltas=[(5,"D5")]) | `readNetState(5,"D5",0.0,rules)` and `readNetState(9,"",0.0,rules)` (empty default → blank); -3 and -65537 untouched |
| 46 | EntityUpdateSet(forConnection=1, deltas=[(-3,"D3")]) | -3 gets `readNetState("D3",0.0,rules)`; 5 and 9 untouched; -65537 (connection 2) untouched |
| 47 | EntityUpdateSet(forConnection=2, deltas=[(-65537,"")]) | -65537 gets `readNetState("",0.0,rules)` (blank); others untouched |
| 48 | interp enabled, stepLead=2/60, last=1.0, predicted=1.0 | lead = 2/60; `readNetState(..., lead, rules)` for matching entities; empty deltas still get `readNetState("", lead, rules)` |
| 49 | interp enabled with pending interpolation times | `readNetState` passes computed lead (f32) to every matching entity; blank delta triggers `blankNetDelta(lead)` in NetElement model |
| 50 | forConnection=0, entity 5 is Master (debug build) | debug assert fails (`starAssert(isSlave)`); release build applies `readNetState` anyway (document release behavior; model may expose debug flag) |
| 51 | forConnection=0, deltas map has entries for ids not in map | ignored (iteration is over map entities, not delta keys) |

### 5.6 Client EntityDestroy vectors

Setup: slave 7 exists; master -65536 tracked at version 3 exists; slave 8 exists; interp disabled unless stated.

| # | Input | Expected |
|---|---|---|
| 52 | EntityDestroy(7, final="F", death=true), interp disabled | events: `readNetState(7,"F",0.0,rules)`, `disableInterpolation(7)`, `removeEntity(7,true)`: `destroy(7,&renderCallback)` called, no outgoing destroy (slave), map remove, uninit |
| 53 | EntityDestroy(8, final="F", death=false), interp disabled | `readNetState(8,"F",0.0,rules)`, `disableInterpolation(8)`, `removeEntity(8,false)`: `destroy` NOT called, map remove, uninit |
| 54 | EntityDestroy(7, final="F", death=true), interp enabled, lead=0.05 | `readNetState(7,"F",0.05,rules)` immediately; entity still in map; timer 0.05 scheduled; before 0.05 update does not remove; at/after 0.05: `disableInterpolation(7)` then `removeEntity(7,true)` (destroy, map remove, uninit) |
| 55 | EntityDestroy(7, final="F", death=false), interp enabled, lead=0.05 | `readNetState(7,"F",0.05,rules)`; `disableInterpolation(7)` immediately; `removeEntity(7,false)` immediately; no timer |
| 56 | EntityDestroy(999, final="F", death=true) | silently ignored; no events, no log |
| 57 | EntityDestroy(-65536, final="F2", death=false), master tracked v3 | `readNetState(-65536,"F2",lead,rules)`; `disableInterpolation`; `removeEntity(-65536,false)` → no destroy; `writeNetState(-65536,3,rules)` → outgoing `EntityDestroyPacket(-65536, final, false)` (echo back to server); version entry removed; map remove; uninit |
| 58 | Delayed death timer after clearWorld + new world with reused id 7 | timer survives `clearWorld` (quirk): on next world's update, `disableInterpolation` called on old captured entity and `removeEntity(7,death)` targets the new map's id 7 (document; test only if modeling timers across worlds) |

### 5.7 Client removeEntity / resendEntity vectors

Setup: world template with globalDirectives list of length 2; particles/audios sinks injected; entity ids signed.

| # | Input | Expected |
|---|---|---|
| 59 | `removeEntity(999, true)` | no-op (no log) |
| 60 | `removeEntity(7, true)` slave, no tracked version | `destroy(7,&cb)` called; renderCallback particles get directive index `unsigned(7)%2 = 1` appended to each particle; particles/audios forwarded; no outgoing packet; map remove; uninit |
| 61 | `removeEntity(-65536, false)` master tracked v3, writeNetState(3)=("F",4) | no destroy; outgoing `EntityDestroyPacket(-65536,"F",false)`; version entry removed; map remove; uninit |
| 62 | `removeEntity(-65536, true)` master tracked v3, writeNetState(3)=("F",4) | destroy first (may change state); then writeNetState(3) → outgoing `EntityDestroyPacket(-65536,"F",true)`; map remove; uninit |
| 63 | `removeEntity(-65536, false)` master NOT tracked | no destroy, no packet; map remove; uninit |
| 64 | `resendEntity(-65536)` master tracked v3, writeNetState(3)=("F",4), writeNetState(0)=("FULL",1) | outgoing order: `EntityDestroyPacket(-65536,"F",false)`, then `EntityCreatePacket(type, store, "FULL", -65536)`; tracked version becomes 1 |
| 65 | `resendEntity(7)` slave or untracked master | no-op |
| 66 | `resendEntity` where writeNetState(0) returns version 1 | tracked version updated to 1; second resend starts from 1 |

### 5.8 Client update loop vectors

Setup: synthetic entities with controllable update/shouldDestroy/clientEntityMode; `entityUpdateTimer` configurable.

| # | Input | Expected |
|---|---|---|
| 67 | `update(dt)` when `!inWorld` | only expiry timer ticks; step/time unchanged; no packets |
| 68 | step 1, non-legacy rules | `currentStep=1`, `currentTime=dt`, `interp_update(interp, currentTime)` called; ping appended because `pingTime` was None; `StepUpdatePacket(currentTime)` appended; `EntityUpdateSetPacket` only if entityUpdateTimer wraps |
| 69 | steps 2..6, non-legacy, entityUpdateTimer delta 3/60, dt 1/60 | ping at steps 3 and 6 (plus step 1 initial); entity update set sent when timer wraps (every 3 steps: steps 3 and 6 if starting timer=3/60 and dt=1/60); `StepUpdatePacket` every step |
| 70 | legacy rules (version 0) | ping only at step 1 (when `pingTime` None); at steps 3,6 no ping |
| 71 | `worldClientStateUpdateDelta=4`, steps 1..8 | `WorldClientStateUpdatePacket` at steps 4 and 8 only |
| 72 | entities types [Monster(7), Object(1), Monster(2)] | update callback order by entityType ascending: Object(1) then Monster(7)/Monster(2) in stable insertion order (document C++ equal-type order unspecified) |
| 73 | entity update throws on slave 7 with issue "E1" twice | first: log `WorldClient: Exception caught in Monster::update (7): E1` (full issue) and hash added; second: log with `e.what()` (short) and no hash add; update continues with next entity |
| 74 | entity update throws on master -3 | exception propagated out of `update`; step aborts (removals/queueUpdatePackets not reached); model returns error |
| 75 | slave 7 `shouldDestroy` true, master -3 `shouldDestroy` true, uninitialized/None mode entity 9 `shouldDestroy` true | toRemove only contains -3; after non-headless block `removeEntity(-3,true)` (destroy + outgoing destroy death=true); 7 and 9 remain in map |
| 76 | master -3 ClientPresenceMaster; master -4 ClientMasterAllowed; slave 5 (even if mode? slave cannot be master) | clientPresenceEntities = [-3] only; `clientState.setClientPresenceEntities([-3])` |
| 77 | master -3 shouldDestroy true with `m_timers` containing a delayed action | timer actions fire before entity update pass; toRemove processed after non-headless block; queueUpdatePackets after removals |
| 78 | headless world, empty map, expiry timer ready | `requestDestroy()` called (`requestedDestroy=true`); non-empty map resets expiry timer instead |

### 5.9 Server contract vectors (mirror of 658-659 and 2633-2646)

Setup: server map id space `(1, 2147483647)`; client 1 (space `-65536..-1`), client 2 (space `-131072..-65537`); per-client rules; interpolation configurable.

| # | Input | Expected |
|---|---|---|
| 79 | client 1 sends EntityCreate(id=-3, type=Npc, store="S", first="F") | `entityIdInSpace(-3,1)` true; netLoad(Npc,"S",rules); `readNetState(-3,"F",0.0,rules)`; `init(-3,Slave,origin=1)`; map add; if client 1 tracker enabled: `enableInterpolation(hint)`; no outgoing packet yet (replication happens in queueUpdatePackets) |
| 80 | client 1 sends EntityCreate(id=5, ...) (server-space id) | throws `WorldServer received entity create packet with illegal entity id 5.` before try/catch; no entity added; exception propagates |
| 81 | client 1 sends EntityCreate(id=-3) when -3 exists | error log `WorldServer received duplicate entity create packet from client, deleting old entity -3`; `removeEntity(-3,false)`: TileEntity tile update if applicable, destroy NOT called, for each client tracking -3 final delta + `EntityDestroyPacket(-3, final, false)`, map remove, uninit; then new entity loaded/read/init/add |
| 82 | client 1 sends EntityCreate with netLoad error "bad" | warn `WorldServer: rejected EntityCreate from client 1: bad`; no entity added |
| 83 | client 1 (!canModify) sends SpawnEntity(type=Object, store="S", first="F") | silently ignored (no packet, no entity, no warn) |
| 84 | client 1 (!canModify) sends SpawnEntity(type=Monster, store="S", first="F") | netLoad → readNetState(first,0,rules) → `addEntity(entity, clientId=1)` → `init(server, reserveEntityId(0), Master, origin=1)`; allocated id is in server space (e.g., 1); on queueUpdatePackets replicated to all clients including client 1 (because `connectionForEntity(1)=0 != 1`) |
| 85 | client 1 (canModify) sends SpawnEntity(type=Object) | allowed as above |
| 86 | client 1 sends SpawnEntity with load error "bad" | warn `WorldServer: rejected SpawnEntity from client 1: bad` |
| 87 | client 1 sends EntityUpdateSet(deltas=[(-3,"D")]) while -3 slave (connection 1) and -65537 slave (connection 2) exist | only -3 gets `readNetState("D", lead, rules)`; -65537 untouched; `pendingForward=true`; server does not use packet `forConnection` |
| 88 | client 1 sends EntityUpdateSet with delta missing for a tracked slave -4 (connection 1) | -4 gets `readNetState("", lead, rules)` (blank delta) |
| 89 | client 1 sends EntityDestroy(id=-3, final="F", death=true), connectionForEntity(-3)=1 | allowed (entityConnection==clientId); `readNetState(-3,"F",lead,rules)`; `disableInterpolation(-3)`; `removeEntity(-3,true)`: tile update, `destroy(nullptr)`, per-client final delta via `maybeTake` (for clients 1,2 if tracking -3) + `EntityDestroyPacket(-3, final, true)`, map remove, uninit |
| 90 | client 1 sends EntityDestroy(id=5, death=true) where connectionForEntity(5)=0, !admin, !canModify, originConnection(-5?)=0 | permission condition false → warn `WorldServer: rejecting EntityDestroy from client 1 of other client entity 5`; entity untouched |
| 91 | client 1 admin sends EntityDestroy(id=5) | allowed; proceeds as vector 89 path for server-master entity |
| 92 | `removeEntity(id, andDie=true)` for entity not in any client's `clientSlavesNetVersion` | destroy(nullptr) still called; no destroy packets sent; map remove; uninit |
| 93 | `removeEntity(id, andDie=true)` where destroy mutates entity state and `writeNetState(v)` returns changed final bytes | final bytes reflect post-destroy state (destroy before writeNetState) |
| 94 | `removeEntity(id, andDie=false)` | tile update if TileEntity; destroy NOT called; final delta + `EntityDestroyPacket(id, final, false)` for tracking clients; map remove; uninit |
| 95 | `removeEntity(id, andDie=true)` with TileEntity | `updateTileEntityTiles(entity, true)` called before destroy; entity removed from map and uninit after final deltas |
| 96 | `queueUpdatePackets(client=1, send=true)`, entity 5 server-master monitored, client 1 has no version for 5, masterOnly=false | `writeNetState(5,0,rules)` full state; client 1 version stored; `EntityCreatePacket(5, netStore, full, 5)` appended |
| 97 | same but entity 5 masterOnly=true | no create packet, no version entry |
| 98 | entity 5 tracked by client 1 at v2; writeNetState(5,2)=("D",3) | `EntityUpdateSetPacket(forConnection=0)` includes (5,"D"); client 1 version updated to 3; cache keyed by rules/5/2 used across clients sharing the same rules (second client with same rules does not recompute writeNetState; different rules recomputes) |
| 99 | entity 5 tracked at v2; writeNetState(5,2)=("",2) | no delta entry in update set; version stays 2 |
| 100 | entity -3 owned by client 2 (connectionForEntity=-3=2), client 1 monitoring it | client 1 gets `EntityUpdateSetPacket(forConnection=2)` only if client 2 had `pendingForward=true`; client 2 (owner) never receives its own entity |
| 101 | tracked entity 7 moves out of client 1 monitoring region | outgoing `EntityDestroyPacket(7, empty, false)` (no writeNetState); version entry removed; next queue no create unless monitored again |
| 102 | same tick: out-of-range destroy + new create + update set | outgoing order: destroy packets (empty, false), then create packets, then update-set packet(s) |
| 103 | `queueUpdatePackets(client=1, send=false)`, local client (`info.local=true`) | update set packet still created for ServerConnectionId; if non-local and send=false, no update set packet |
| 104 | `removeClient(1)` | entities with connectionForEntity == 1 removed with `removeEntity(id,false)`; entities with originConnection==1: if canModify → originConnection set to 0 (disowned, kept), else `removeEntity(id,false)`; outgoing list gets `WorldStopPacket("Removed")` |
| 105 | `addClient(clientId=1, local=false, rules)` | tracker from `interpolationSettings.normal`; `tracker.update(serverTime)`; `clientState.rules=rules`; `WorldStartPacket.clientId=1`, `localInterpolationMode=false`; local=true uses `interpolationSettings.local` and `localInterpolationMode=true` |

### 5.10 Net delta format vectors (reusing `NetTop`/`nettop_*`)

| # | Input | Expected |
|---|---|---|
| 106 | `nettop_write_state(top, from=0, rules)` | bytes = `true` + full store; returned version = 1; `wrote_anything=true` |
| 107 | `nettop_write_state(top, from=1)` with no changes | bytes empty; version stays 1; `wrote_anything=false` |
| 108 | `nettop_write_state(top, from=1)` with change | bytes = `false` + delta; version 2; `wrote_anything=true` |
| 109 | `nettop_read_state(top, empty, lead, rules)` | `blankNetDelta(lead)` (no state change; if interp enabled, registers blank tick) |
| 110 | `nettop_read_state(top, bytes starting true, lead, rules)` | full `netLoad`; interpolation time ignored |
| 111 | `nettop_read_state(top, bytes starting false, lead, rules)` | delta read with interpolation time `lead` |
| 112 | `NetElementGroup` readNetDelta on empty group / out-of-order index | errors `readNetDelta called on empty NetElementGroup` / `group indexes out of order in NetElementGroup::readNetDelta` (if group-level model is exercised) |
| 113 | Interp tracker: enabled=true, entityUpdateDelta=3, stepLead=2, extrapolationHint=4, trackFactor=1.0, maxDistance=0; receive(1.0); update(0.1) | lead = 2/60 ≈ 0.0333333 (f32); extrapolationHint=4; update_delta=0.05 |
| 114 | same with enabled=false | lead 0.0; extrapolationHint 0; update_delta still 3/60 (config read regardless) |
| 115 | `InterpM` default (`Null` config) | enabled=false, update_delta=3/60, time_lead=0, extrap_hint=0, track_factor=1.0, max_distance=0 |
| 116 | `NetCompat` default / legacy / any | version 21, admin false; legacy 0 isLegacy true; equality/hash ignore admin |

---

## 6. Deferred / unverified

- **Not read / unverified in original:** `StarWorldClient.cpp` ranges 331-536, 717-940, 1670-1744, 1825-1916, 1957-2051, 2272-2549; `StarWorldServer.cpp` ranges 236-283, 700-799, 846-959, 1180-1785, 1811-2044, 2115-2389, 2480-2599, 2670-2859, 2901-3029, 3061-3155; full `StarUniverseClient.cpp` beyond read ranges; full `StarClientApplication.cpp` beyond read ranges; `StarEntityMap.cpp` 1-19, 144-199, 290-368; `StarNetPackets.cpp` outside 1015-1094 and constructors; `StarPlayer.cpp`/`StarObject.cpp`/`StarMonster.cpp`/`StarNpc.cpp` net bodies beyond read ranges; `Object::netStore`/`netLoad`/`getNetStates`/`setNetStates`, Monster/ItemDrop/Player net store/load bodies; `StarDamageManager.cpp` full file; `StarWorldClientState` monitoring border config values; real `/client.config` and `/worldserver.config` values (assets not read; only config key names observed).
- **Not verified by execution:** no game run, no server/client session, no packet capture; all behavior above is static reading of the cited lines.
- **Not read in Blood:** full bodies of E220d/e/f/g beyond the listed function ranges; exact line boundaries for some test blocks (only `test` names/line starts grepped); whether any helper names such as `wcl_*`/`wsv_*` are free beyond the prefix list grep (the list showed `wcs_`, `wcsel_`, `ent_` taken; `wc_`, `wcl_`, `wsv_` did not appear in `priv fn` names, but ORC should re-check before adding).
- **Deferred design choices for ORC:** whether E220h models both client and server worlds in one wave or client + minimal server mirror; whether per-entity net state is fully injected byte deltas or adapts Npc JSON model; whether `WorldClientState` monitoring/query is included or stubbed; exact packet record naming; whether to port `EntityMap::forAllEntities` helper (`StarEntityMap.cpp:209-236`) into E220b's `em_*` section or keep local to E220h.
