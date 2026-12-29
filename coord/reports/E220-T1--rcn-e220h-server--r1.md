# E220-T1 — rcn-e220h-server — r1

Date: 29 December 2026
Project: BloodBound — `D:/Projects/BloodStarBound/BloodBound` (HEAD `3f474dc`, branch `main`)
Original (read-only): `D:/Projects/BloodStarBound/OpenStarbound/source`
Blood snapshot read: `main.blood` 116 393 lines, SHA256 `c6232bee206a5388788694e843dc46d2e28be9115fa930060249886733b1aa28`

Scope: E220h recon — server-side entity lifecycle, Master/Slave roles, tracked clients, net delta contract, and the server/client entity contract. This is static read-only reconstruction; no builds or tests were run and no tracked file was modified.

## Read

- Original:
  - `game/StarWorldServer.cpp`: 1-260, 260-910, 910-1160, 1279-1415, 1786-1905, 2040-2155, 2320-2480, 2535-2565, 2615-2665, 2780-2900, 3030-3085, 3125-3156.
  - `game/StarWorldServer.hpp`: 1-476.
  - `game/StarWorldClient.cpp`: 1-280, 560-640, 940-1300, 1315-1575, 1610-1660, 1750-1795, 2050-2260, 2648-2725.
  - `game/StarWorldClient.hpp`: 1-438.
  - `game/interfaces/StarEntity.hpp`: 1-235; `game/interfaces/StarEntity.cpp`: 1-213.
  - `game/StarEntityMap.cpp`: 1-367; `game/StarEntityMap.hpp`: 1-190.
  - `game/StarEntityFactory.cpp`: 1-173; `game/StarEntityFactory.hpp`: 1-52.
  - `game/StarDamageManager.cpp`: 1-264; `game/StarDamageManager.hpp`: 1-96.
  - `game/StarWorldClientState.cpp`: 1-102; `game/StarWorldClientState.hpp`: 1-62.
  - `game/StarGameTypes.hpp`: 105-219; `game/StarGameTypes.cpp`: 50-108.
  - `game/StarNetPackets.hpp`: 680-914; `game/StarNetPackets.cpp`: 860-1173.
  - `core/StarNetCompatibility.hpp`: 1-68; `core/StarNetCompatibility.cpp`: 1-6.
  - `game/StarInterpolationTracker.cpp`: 1-65; `game/StarInterpolationTracker.hpp`: 1-39.
  - `game/StarWorldStorage.cpp`: 285-399, 690-799; `game/StarWorldGeneration.cpp`: 688-737.
  - `game/StarWorldServerThread.cpp`: 1-323.
  - `game/scripting/StarWorldLuaBindings.cpp`: 1000-1229; `game/scripting/StarLuaEntityContext.hpp`: 1-35.
  - `game/interfaces/StarWorld.hpp`: 1-300; `game/interfaces/StarWorld.cpp`: 1-40.
  - Entity role/net excerpts: `StarNpc.cpp` 155-329, 345-409, 470-519; `StarMonster.cpp` 105-249, 345-491; `StarObject.cpp` 120-354, 380-435, 480-500; `StarPlant.cpp` 405-609, 640-680, 720-745, 900-950; `StarProjectile.cpp` 60-189, 560-585; `StarPlayer.cpp` 335-416, 615-640; `StarItemDrop.cpp` 130-230, 275-300, 323-325; `StarStagehand.cpp` 37-40, 93, 104-106, 190-200; `StarVehicle.cpp` 155-170, 187-195, 360-371.
- Blood:
  - `main.blood`: 73260-73420 (`EmEntity`/`EmMap`, `em_*`), 73728-74084 (`em_update_all`/`em_world_step` and E220b helpers), 74668-74870 (`EfEntity`/`EfRes`, `ef_*`), 75540-75610 (`PlState`, `pl_*`), 75850-76000 (`pl_init/update/should_destroy`), 77174-78450 (`OjState`, `oj_init/uninit/update/destroy/should_destroy`), 81481-83210 (`StcvCtrl`, `stcv_*`, damage handoff), 85292-89900 (`MonState`, `mon_*`), 100500-100600 (`npc_*` item/drop glue), 108080-110320 (`NpcState`, `NpcWorld`, `npc_*`), 28700-28750 (`pkt_entity_create_*`, `pkt_entity_update_set_*`).
- Wiki/reports:
  - `coord/reports/E220-T1--codex-rcn-15--r1.md` (wave plan §5, E220h line 90; entity/role/net summary).
  - `wiki/m15a-entity-map.md`, `wiki/m15b-entity-map-spatial.md`, `wiki/m15f-controllers-monster.md`, `wiki/m15g-npc-humanoid-items.md` (existing model boundaries; line numbers in older wiki pages are stale against current `main.blood`).
- Not read / unverified:
  - Full bodies of Stagehand/Vehicle/PlantDrop/Player and all Lua binding files; only role/net excerpts listed above.
  - External asset values (`/worldserver.config`, `/client.config`, `/worldstorage.config`) and actual byte-level `NetElement` delta layouts; treated as Deferred/injected.
  - Runtime behavior of exceptions, threading/mutexes, real packet transport, and actual Lua/treasure/item creation; all statements below are static code readings unless marked verified.

## 1. Verified lifecycle sequences

All paths are in `OpenStarbound/source/game/` unless prefixed with `../core/`.

### 1.1 Local add (server-owned Master)

`WorldServer::addEntity(entity)` forwards to the connection overload with `ServerConnectionId`:

- `StarWorldServer.cpp:1141-1143`: `addEntity(entity, ServerConnectionId, entityId)`.
- `StarWorldServer.cpp:1144-1153`:

```cpp
if (!entity)
  return;

entity->init(this, m_entityMap->reserveEntityId(entityId), EntityMode::Master, connection);
m_entityMap->addEntity(entity);

if (auto tileEntity = as<TileEntity>(entity))
  updateTileEntityTiles(tileEntity);
```

Exact order: **reserve id → `init(this, id, Master, connection)` → map add → tile-entity registration**. `reserveEntityId(entityId)` is `StarEntityMap.cpp:40-48`: `0` → next free id; free requested id → that id; occupied requested id → sets `next = id` and reserves the next free id. Thus an explicit occupied local id does **not** fail with a duplicate-id error; it is remapped. `Entity::init` validates in order: null world (`"Entity::init called with null world pointer"`), null id (`"Entity::init called with null entity id"`), already initialized (`"Entity::init called when already initialized"`) (`interfaces/StarEntity.cpp:29-41`).

`Entity::init` stores `m_world`, `m_entityMode`, `m_entityId`, `m_originConnection` (`interfaces/StarEntity.cpp:37-40`). `Entity::uninit` clears only `m_world`, `m_entityMode`, `m_entityId`; it leaves `m_originConnection`, `m_persistent`, `m_keepAlive`, `m_uniqueId`, and `m_team` untouched (`interfaces/StarEntity.cpp:43-47`). `Entity::init` does not reset `m_persistent`, `m_keepAlive`, `m_uniqueId`, or `m_team` either; those are set by constructors/configuration or `set*` calls (`interfaces/StarEntity.cpp:190-211`).

Server call sites that use local add include central-structure objects (`StarWorldServer.cpp:221-225`), weather projectiles (`1031-1036`), item drops from block/object/plant/player paths (`1297`, `2501`, `2523`), and Lua spawn/place callbacks (`scripting/StarWorldLuaBindings.cpp:1019-1047,1049-1103,1105-1213`, passing `callerConnection(caller)`; `callerConnection` returns caller entity's `originConnection()` or `ServerConnectionId` when no caller, `scripting/StarLuaEntityContext.hpp:10-15`).

Tile entities: `WorldServer::addEntity` calls `updateTileEntityTiles(tileEntity)` with defaults `removing=false, checkBreaks=true` (`StarWorldServer.cpp:2045,1151-1152`), so local add can register spaces/roots and immediately call `checkEntityBreaks` over the entity's bound box (`StarWorldServer.cpp:2137-2139`). The disk-load path explicitly suppresses this break check (`StarWorldGeneration.cpp:700-704`, `checkBreaks=false`).

Error behavior: there is **no try/catch** in `WorldServer::addEntity`. If reserve, `init`, map add, or `updateTileEntityTiles` throws, the exception propagates to the caller. If `m_entityMap->addEntity` throws after `init` (for example duplicate unique id, invalid bound box, or null id), the entity has already been initialized and is not rolled back or `uninit`-ed. Map add failure order and texts are in `StarEntityMap.cpp:51-74` and modeled in `main.blood:73378-73404`: duplicate id, bound-box error, null id, duplicate unique id.

### 1.2 Incoming `SpawnEntityPacket` (client asks server to spawn; server assigns id)

`StarWorldServer.cpp:553-564`:

```cpp
if (canModify || !(sepacket->entityType == EntityType::Object || sepacket->entityType == EntityType::Plant)) {
  try {
    auto netRules = clientInfo->clientState.netCompatibilityRules();
    auto entity = entityFactory->netLoadEntity(sepacket->entityType, std::move(sepacket->storeData), netRules);
    entity->readNetState(std::move(sepacket->firstNetState), 0.0f, netRules);
    addEntity(std::move(entity), clientId);
  } catch (std::exception const& e) {
    Logger::warn("WorldServer: rejected SpawnEntity from client {}: {}", clientId, e.what());
  }
}
```

- Permission gate: clients without `Build` may not spawn `Object` or `Plant`; all other entity types are allowed (`553-555`). `canModify`/`canInteract` are computed per packet batch from `connectionHasPermission` (`459-462`).
- `SpawnEntityPacket` carries no entity id: `entityType`, `storeData`, `firstNetState` only (`StarNetPackets.hpp:701-711`, `StarNetPackets.cpp:866-881`).
- `addEntity(entity, clientId)` selects the `(EntityPtr, ConnectionId, EntityId = NullEntityId)` overload, so the server reserves a fresh **server-space positive id**, initializes `EntityMode::Master`, and sets `originConnection = clientId` (`StarWorldServer.cpp:1144-1149`).
- `readNetState(firstNetState, 0.0f, netRules)` happens before `init`; `netLoadEntity` dispatches through `EntityFactory` (`StarEntityFactory.cpp:71-97`).
- On any exception from net load, `readNetState`, or `addEntity`, the server logs the warning above and drops the packet. There is no rollback of an entity already initialized inside `addEntity`.
- The handler does not check `clientEntityMode()` or `masterOnly()`.

Because the resulting entity has a positive server-space id, it is replicated back to the sending client as a Slave on a later `queueUpdatePackets` pass (`connectionForEntity(id) == ServerConnectionId != clientId`), and to other monitoring clients.

### 1.3 Incoming `EntityCreatePacket` (client-created Master replicated to server as Slave)

`StarWorldServer.cpp:646-665`:

```cpp
if (!entityIdInSpace(entityCreate->entityId, clientInfo->clientId)) {
  throw WorldServerException::format("WorldServer received entity create packet with illegal entity id {}.", entityCreate->entityId);
} else {
  try {
    if (m_entityMap->entity(entityCreate->entityId)) {
      Logger::error("WorldServer received duplicate entity create packet from client, deleting old entity {}", entityCreate->entityId);
      removeEntity(entityCreate->entityId, false);
    }
    auto netRules = clientInfo->clientState.netCompatibilityRules();
    auto entity = entityFactory->netLoadEntity(entityCreate->entityType, entityCreate->storeData, netRules);
    entity->readNetState(entityCreate->firstNetState, 0.0f, netRules);
    entity->init(this, entityCreate->entityId, EntityMode::Slave, clientId);
    m_entityMap->addEntity(entity);
    if (clientInfo->interpolationTracker.interpolationEnabled())
      entity->enableInterpolation(clientInfo->interpolationTracker.extrapolationHint());
  } catch (std::exception const& e) {
    Logger::warn("WorldServer: rejected EntityCreate from client {}: {}", clientId, e.what());
  }
}
```

Exact sequence and differences from local add:

1. **Id-space validation before the try block**: `entityIdInSpace(entityId, clientInfo->clientId)`. For a normal connection `c` in `1..16383`, the allowed inclusive range is `[-65536*c, -65536*c + 65535]`; for a subworld connection in `16384..32766` the same formula applies (`StarGameTypes.cpp:66-81`). `connectionForEntity` is the inverse: positive id → `ServerConnectionId (0)`, negative id → `(-id - 1) / 65536 + 1` (`StarGameTypes.cpp:83-88`). Server map range is `MinServerEntityId=1..MaxServerEntityId=INT32_MAX` (`StarWorldStorage.cpp:55,76,92`; `StarGameTypes.hpp:120-123`). An illegal id (zero, positive/server, or another client's space) throws `WorldServerException` **outside** the inner catch; this propagates to `WorldServerThread::update`, which catches it, logs, removes the client, and appends its outgoing packets (`StarWorldServerThread.cpp:267-283`).
2. If an entity already exists at that id, log the duplicate error and call `removeEntity(id, false)` first. This removes the old entity, broadcasts a final delta with `death=false` to clients tracking it, and uninitializes it (`StarWorldServer.cpp:2625-2647`). If loading the replacement then fails, the old entity is **not** restored.
3. `netLoadEntity` → `readNetState(firstNetState, 0.0f, netRules)` **before** `init` (entity is not in a world during first-state read).
4. `entity->init(this, id, EntityMode::Slave, clientId)`: role is always `Slave`; `originConnection` is the sending client id.
5. `m_entityMap->addEntity(entity)` directly — **not** `WorldServer::addEntity`. Therefore no reserve call, no `Master` role, no immediate `updateTileEntityTiles` call, and no immediate tile-break check. Creation itself does not register a Slave TileEntity in `m_tileEntitySpaces`; however, the next `WorldServer::update` entity pass calls `updateTileEntityTiles(tileEntity)` for every TileEntity including Slaves (`StarWorldServer.cpp:989-996`), which registers non-empty spaces/roots and runs `checkEntityBreaks` with default `checkBreaks=true`. Removal still calls `updateTileEntityTiles(..., true)` unconditionally for any TileEntity (`StarWorldServer.cpp:2630-2631`).
6. If client interpolation is enabled, call `enableInterpolation(extrapolationHint())` after map insertion (`660-661`).
7. Any exception inside the try block is only logged (`"WorldServer: rejected EntityCreate from client {}: {}"`); there is no rollback or `uninit` of a partially created entity, and no map cleanup if add failed after init.

Packet fields: `entityType`, `storeData`, `firstNetState`, `entityId` (`StarNetPackets.hpp:772-783`); serialization order is type, store, first state, signed-VLQ id (`StarNetPackets.cpp:1023-1038`). The client sends this packet only for local Master entities (`notifyEntityCreate`, `StarWorldClient.cpp:2244-2253`).

### 1.4 Incoming `EntityUpdateSetPacket`

`StarWorldServer.cpp:666-675`:

```cpp
float interpolationLeadTime = clientInfo->interpolationTracker.interpolationLeadTime();
m_entityMap->forAllEntities([&](EntityPtr const& entity) {
    EntityId entityId = entity->entityId();
    if (connectionForEntity(entityId) == clientId) {
      starAssert(entity->isSlave());
      entity->readNetState(entityUpdateSet->deltas.value(entityId), interpolationLeadTime, clientInfo->clientState.netCompatibilityRules());
    }
  });
clientInfo->pendingForward = true;
```

- The server ignores the packet's `forConnection` field on receive and filters by `connectionForEntity(entityId) == clientId` (the sender). `forConnection` exists in the packet (`StarNetPackets.hpp:788-796`) and is used by clients on receive.
- Only entities whose id lies in the sender's space are updated; other entities in the map are untouched.
- A missing entry in `deltas` yields a default-constructed empty `ByteArray` and is still passed to `readNetState`; `starAssert(entity->isSlave())` guards role in debug/assert builds.
- `pendingForward = true` causes the server to forward that client's entity deltas to other clients on the next `queueUpdatePackets` pass (see §1.8). It is cleared after the per-tick queueing loop (`StarWorldServer.cpp:1095-1096`).
- No try/catch here; an exception from `readNetState` propagates to the server thread, which treats it as an incoming-packet failure for that client (`StarWorldServerThread.cpp:274-282`).

### 1.5 Incoming `EntityDestroyPacket`

`StarWorldServer.cpp:677-692`:

```cpp
auto entityConnection = connectionForEntity(entityDestroy->entityId);
if (clientInfo->info->admin || entityConnection == clientInfo->clientId || entityConnection == ServerConnectionId) {
  if (auto entity = m_entityMap->entity(entityDestroy->entityId)) {
    if (entityConnection != ServerConnectionId || (canModify || entity->originConnection() == clientInfo->clientId)) {
      entity->readNetState(entityDestroy->finalNetState, clientInfo->interpolationTracker.interpolationLeadTime(), clientInfo->clientState.netCompatibilityRules());
      entity->disableInterpolation();
      removeEntity(entityDestroy->entityId, entityDestroy->death);
    }
  }
} else {
  Logger::warn("WorldServer: rejecting EntityDestroy from client {} of other client entity {}", clientId, entityDestroy->entityId);
}
```

- Allowed outer: admin, owner of a client-space id, or any server-space id. Otherwise warn and ignore; the outer `else` runs regardless of whether the entity exists in the map.
- Allowed inner for server-space ids: `canModify` (Build permission) or `entity->originConnection() == clientInfo->clientId`. If false, the packet is silently ignored (no warning). For client-space ids owned by the sender, allowed without Build permission. An admin can remove another client's entity because the outer condition passes and the inner `entityConnection != ServerConnectionId` is true.
- If the entity does not exist, both branches do nothing silently.
- Final state is applied and interpolation is disabled before `removeEntity(id, death)`. The `death` flag is forwarded as `andDie`; server-side `removeEntity` then calls `destroy(nullptr)` if `death` is true, sends final deltas with that flag, removes from the map, and uninitializes.
- No try/catch in the branch; an exception propagates to the server thread.

Packet fields: `entityId`, `finalNetState`, `death` (`StarNetPackets.hpp:798-810`); serialization is signed-VLQ id, bytes, bool (`StarNetPackets.cpp:1059-1077`).

### 1.6 World update pass and deferred destruction

`WorldServer::update(float dt)` (`StarWorldServer.cpp:944-1104`) exact entity-relevant order:

1. Advance time/step: `m_currentTime += dt; ++m_currentStep;` (`945-946`).
2. Update client interpolation trackers and (for protocol `<20`) tile-protection sync (`947-966`).
3. Run world timers (`968-977`).
4. `m_spawner.update(dt)` (`979`).
5. Compute `doBreakChecks` from `m_tileEntityBreakCheckTimer.wrapTick(m_currentTime) && m_needsGlobalBreakCheck` (`981-983`).
6. `m_entityMap->updateAllEntities(...)` sorted by ascending `entityType` only (`985-1002`):
   - `entity->update(dt, m_currentStep)` (`987`).
   - If TileEntity: conditional `checkBroken()` when `doBreakChecks` and the padded bound-box region is active (`989-994`), then `updateTileEntityTiles(tileEntity)` (`995`).
   - `if (entity->shouldDestroy() && entity->entityMode() == EntityMode::Master) toRemove.append(entity->entityId());` (`998-999`).
   - Comparator is only `a->entityType() < b->entityType()` (`1000-1002`); order within a type is not specified in C++ (`EntityMap::updateAllEntities` uses a snapshot and sort, `StarEntityMap.cpp:126-142`).
7. Script contexts update (`1004-1005`).
8. `updateDamage(dt)` → `DamageManager::update` plus routing (`1007`, definition `2451-2471`).
9. Wiring process if scheduled (`1008-1009`).
10. Sky update (`1011`); weather-domain updates may add new projectiles via `addEntity` (`1031-1036`); liquid/falling-block/block-damage/world-storage updates (`1038-1067`).
11. Deferred removal: `for (EntityId entityId : toRemove) removeEntity(entityId, true);` (`1069-1070`). Removal happens after entity updates, scripts, damage, wiring, weather, and storage work.
12. Entity message promises completed/failed and removed (`1072-1085`).
13. `bool sendRemoteUpdates = m_entityUpdateTimer.wrapTick(dt);` then for each client signal monitored regions and call `queueUpdatePackets(pair.first, sendRemoteUpdates)` (`1087-1092`).
14. `m_netStateCache.clear();` (`1093`); `pendingForward = false` for every client (`1095-1096`).
15. Expiry timer and logging (`1098-1103`).

`m_entityUpdateTimer` is initialized from `m_serverConfig.query("interpolationSettings.normal").getFloat("entityUpdateDelta") / 60.f` (`StarWorldServer.cpp:1820`). `GameTimer::wrapTick` decrements `timer` by `dt`, returns true at zero, and resets to `time` (`StarGameTimers.cpp:22-28`).

`shouldDestroy()` is evaluated for both roles, but **only Master entities are queued**; Slave entities remain in the map until removed by a client `EntityDestroyPacket`, owner disconnect, duplicate create, or storage path. `destroy()` is not called during the update pass; it is called later by `removeEntity(id, true)`.

### 1.7 `WorldServer::removeEntity` and the final delta

`StarWorldServer.cpp:2625-2647`:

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

Exact order (critical for E220h):

1. Lookup by id; unknown id is a no-op.
2. If TileEntity, call `updateTileEntityTiles(tileEntity, true)` **before** `destroy` and before final deltas. Defaults are `removing=true, checkBreaks=true`, so it clears material spaces/roots, updates tiles/collision/liquid/falling-block state, and calls `checkEntityBreaks` while the entity is still in the map (`StarWorldServer.cpp:2045-2140`). It also removes `m_tileEntitySpaces[entityId]`.
3. If `andDie` (the `death` flag), call `entity->destroy(nullptr)`. Server passes a null render callback. Role-gated work inside each entity's `destroy` decides whether drops/scripts execute; e.g. `Monster::destroy` invokes `"die"` then drops only if `isMaster()` (`StarMonster.cpp:381-430`), `Npc::destroy` similarly (`StarNpc.cpp:377-389`), `Object::destroy` gates drops/scripts on `isMaster()` (`StarObject.cpp:489-500`), `Player::destroy` gates death drops on `isMaster()` (`StarPlayer.cpp:619-640`). `destroy` may add new entities to the world (drops), which mutate the map before the old id is removed.
4. For every client in `m_clientInfo` (not only clients currently monitoring the entity): take and remove the tracked version with `clientSlavesNetVersion.maybeTake(entity->entityId())`. If present, compute `entity->writeNetState(*version, netRules).first` using that client's own last version and net rules, and append `EntityDestroyPacket(entity->entityId(), finalDelta, andDie)` to that client's outgoing queue. The final delta is therefore **after `destroy`**, **before map removal**, and **before `uninit`**; each client gets a delta from its own version, not a shared cached delta. The `death` flag is exactly `andDie`.
5. `m_entityMap->removeEntity(entityId)` frees the id and unique-id binding; it does not destroy or uninit (`StarEntityMap.cpp:76-82`).
6. `entity->uninit()` clears world/mode/id. Subclass `uninit` runs its role-specific cleanup; base `Entity::uninit` leaves `originConnection` and other base fields as noted in §1.1.

Error behavior (static inference from no catch): if `updateTileEntityTiles`, `destroy`, or any `writeNetState` throws, the exception propagates out of `removeEntity`. The entity remains in the map and `uninit` is not called; because `maybeTake` already removed the version for the client whose `writeNetState` failed, that client's tracking entry is lost, while earlier clients may already have a destroy packet queued. If `destroy` throws, no final delta is computed for any client. Callers include update deferred removal (`1070`), `removeClient` (`380,386`), `removeCentralStructure` (`244`), duplicate `EntityCreate` (`653`), and incoming `EntityDestroy` (`687`).

### 1.8 Server tracking and `queueUpdatePackets` (what the server sends)

Client tracking state lives in `WorldServer::ClientWorldInfo` (`StarWorldServer.hpp:313-347`):

- `clientSlavesNetVersion: HashMap<EntityId, uint64_t>` — entities this client has been sent (`EntityCreatePacket`) and their last sent version (`336-337`).
- `clientState` — window, player id, presence entities, net rules (`325`).
- `pendingForward` — set by incoming `EntityUpdateSetPacket` (`675`), cleared after one queue pass (`1095-1096`).
- `info` — shared main/subworld `local`, `admin`, permissions (`307-311,330`).
- `outgoingPackets` (`334`), `interpolationTracker` (`346`).

`ClientWorldInfo::monitoringRegions` delegates to `WorldClientState::monitoringRegions`, resolving each entity id to `RectI::integral(metaBoundBox().translated(position))` (`StarWorldServer.cpp:3043-3049`). `WorldClientState::monitoringRegions` returns: padded window region (`windowMonitoringBorder`) when window non-empty; a window-sized region centered on player bounds; and each `clientPresenceEntities` bounds padded by `presenceEntityMonitoringBorder` (`StarWorldClientState.cpp:58-78`).

`queueUpdatePackets(clientId, sendRemoteUpdates)` (`StarWorldServer.cpp:2328-2449`), entity portion:

1. Append `StepUpdatePacket(m_currentTime)` (`2330`), environment/weather updates (`2332-2354`), and tile/sector updates (`2356-2397`).
2. Build `monitoredEntities` as the union of `m_entityMap->entityQuery(RectF(monitoredRegion))` over all monitoring regions (`2399-2401`).
3. **Out-of-range removal:** start with all keys in `clientSlavesNetVersion`, remove ids still in `monitoredEntities`; for each remaining id append `EntityDestroyPacket(entityId, ByteArray(), false)` and erase the tracking entry (`2404-2410`). This path has an empty final delta, `death=false`, no `destroy()`, no `uninit()`, and the entity remains in the server map.
4. Build `updateSetPackets` (`2412-2418`):
   - Add a `ServerConnectionId` set if `sendRemoteUpdates || clientInfo->info->local`.
   - For every other client `p.first != clientId` with `p.second->pendingForward`, add a set keyed by that other connection.
5. For each `monitoredEntity` (`2420-2445`):
   - `connectionId = connectionForEntity(entityId)`.
   - If `connectionId == clientId` (the recipient owns this entity): do not send create or update to it.
   - Else if `clientSlavesNetVersion` has a version for the entity:
     - Only if `updateSetPackets` contains `connectionId`, compute/cache the delta: cache key is `(entityId, *version)` inside `m_netStateCache[netRules]`; on miss call `monitoredEntity->writeNetState(*version, netRules)`; if the returned bytes are non-empty put them in `updateSetPacket->deltas[entityId]`; always assign `*version = netState.second`.
     - If no update-set packet exists for that connection (for example a remote client's server-owned entity when `sendRemoteUpdates` is false), no write occurs and the version does not advance.
   - Else if `!monitoredEntity->masterOnly()`:
     - First send: `firstUpdate = monitoredEntity->writeNetState(0, netRules)`, add `clientSlavesNetVersion[entityId] = firstUpdate.second`, append `EntityCreatePacket(monitoredEntity->entityType(), entityFactory->netStoreEntity(monitoredEntity, netRules), firstUpdate.first, entityId)` (`2437-2443`).
     - `masterOnly()` entities are never created/tracked for that client (`2437`). Creates are emitted regardless of `sendRemoteUpdates` and regardless of whether an update-set packet exists for the entity's connection.
6. Append every built update-set packet to the client's outgoing packets (`2447-2448`).

`m_netStateCache` is declared as `HashMap<NetCompatibilityRules, HashMap<pair<EntityId, uint64_t>, pair<ByteArray, uint64_t>>>` (`StarWorldServer.hpp:437`) and cleared at the end of every world update (`StarWorldServer.cpp:1093`). `NetCompatibilityRules` compares/hashes only `version()` (default `OpenProtocolVersion = 21`, legacy `0`; `core/StarNetCompatibility.cpp:5`, `core/StarNetCompatibility.hpp:33-65`), so clients with the same protocol version share cached delta bytes even if `isAdmin` differs.

Net rules usage in server/client entity paths: `clientState.netCompatibilityRules()` is stored in `addClient` (`StarWorldServer.cpp:329`) and passed to `netLoadEntity`, `readNetState`, `writeNetState`, `netStoreEntity` (`558-559,656-657,672,683,2431,2439,2442,2640`). The only explicit `version() >= 20` entity-adjacent checks are tile-protection packet visibility and permission updates (`353,1708,1734,2845`), not entity packet selection. `EntityFactory` forwards the rules to entity net methods (`StarEntityFactory.cpp:43-97`). Base `Entity::writeNetState` returns `{ByteArray(), 0}` and `readNetState` is a no-op (`interfaces/StarEntity.cpp:49-53`).

`clientSlavesNetVersion` also affects damage notifications: `needsDamageNotification` returns true if the client owns the source or target, if the target id is in `clientSlavesNetVersion`, or if the damage position lies in the client window (`StarWorldServer.cpp:3051-3062`).

### 1.9 Client mirror in `StarWorldClient.cpp` (server contract counterpart)

- **World setup:** `initWorld` builds the client entity map with `connectionEntitySpace(startPacket.clientId)` (`StarWorldClient.cpp:2064-2069`), so client-space ids are negative and owned by that connection. `clearWorld` removes every entity with `removeEntity(id, false)` until empty, then clears `m_masterEntitiesNetVersion` (`2161-2190`).
- **Local add (`addEntity`)** (`StarWorldClient.cpp:1619-1635`):
  - If `entity->clientEntityMode() == ClientSlaveOnly`: do not add locally; append `SpawnEntityPacket(entityType, netStoreEntity(entity, netRules), entity->writeNetState(0, netRules).first)` (`1631-1633`). The server assigns an id and later replicates it back as a Slave.
  - Else (`ClientMasterAllowed` or `ClientPresenceMaster`): `init(this, reserveEntityId(entityId), Master)`, map add, `notifyEntityCreate(entity)` (`1626-1629`). `notifyEntityCreate` sends `EntityCreatePacket(type, store, firstState, id)` once per untracked Master and records `m_masterEntitiesNetVersion[id] = firstState.second` (`2244-2253`).
- **Incoming `EntityCreatePacket`** (`958-979`): duplicate existing id → log error and `removeEntity(id, false)`; `netLoadEntity`, `readNetState(firstNetState, 0.0f, netRules)`, `init(this, id, EntityMode::Slave)` (origin connection defaults to `ServerConnectionId`), map add. If interpolation enabled, `enableInterpolation(extrapolationHint())` and add to `m_startupHiddenEntities` until `interpolationLeadTime()` expires (`970-979`). No catch here.
- **Incoming `EntityUpdateSetPacket`** (`981-989`): iterate all entities; if `connectionForEntity(entityId) == entityUpdateSet->forConnection`, `starAssert(entity->isSlave())` and `readNetState(deltas.value(entityId), interpolationLeadTime, netRules)`. Unlike the server receive path, the client uses the packet's `forConnection`.
- **Incoming `EntityDestroyPacket`** (`991-1009`): if entity exists, immediately `readNetState(finalNetState, interpolationLeadTime, netRules)`. If interpolation enabled and `death` true, schedule a timer for `interpolationLeadTime()` that disables interpolation and calls `removeEntity(id, true)`; otherwise disable interpolation and call `removeEntity(id, death)` immediately. If entity does not exist, ignore silently.
- **Client update pass** (`1370-1395`): sorted by `entityType`; `entity->update(dt, step)` catches `StarException`: rethrows for Master, logs deduplicated error and continues for Slave (`1372-1387`). `shouldDestroy()` queues only Master (`1389-1390`); Master entities with `ClientPresenceMaster` are collected into `clientPresenceEntities` and published to server via `WorldClientState` (`1391-1392,1436`). Deferred `removeEntity(id, true)` runs at `1520-1521`, after scripts/damage/sky/weather, mirroring server ordering.
- **Client `removeEntity`** (`235-268`): if `andDie`, call `entity->destroy(&renderCallback)` with a real `ClientRenderCallback`, apply world directives to particles, add particles/audios; if the entity is tracked in `m_masterEntitiesNetVersion`, take its version, compute `writeNetState(*version, netRules).first`, and append `EntityDestroyPacket(id, finalDelta, andDie)` to the server. Then remove from map and `uninit()`. Server-owned Slaves are not in `m_masterEntitiesNetVersion`, so their removal sends no destroy packet back to the server.
- **Client `queueUpdatePackets`** (`1755-1788`): sends `StepUpdatePacket`, periodic `WorldClientStateUpdatePacket` (`worldClientStateUpdateDelta`), `notifyEntityCreate` for all untracked Masters, and if `sendEntityUpdates` a single `EntityUpdateSetPacket` with `forConnection = *m_clientId` containing non-empty deltas for tracked Master entities (updating each version). Then remote hit/damage/notification packets.
- **Client `addEntity`/mode summary:** Player returns `ClientPresenceMaster` (`StarPlayer.cpp:343-345`); default Entity returns `ClientSlaveOnly` and `masterOnly=false` (`interfaces/StarEntity.cpp:67-73`); Monster uses variant `clientEntityMode` default `"ClientSlaveOnly"` (`StarMonster.cpp:121-123`, `StarMonsterDatabase.cpp:385`); Npc uses overrides `clientEntityMode` default `"ClientSlaveOnly"` (`StarNpc.cpp:55,170-172`); Object/ItemDrop/Stagehand/Vehicle read config default `"ClientSlaveOnly"` (`StarObject.cpp:133,152-154`, `StarItemDrop.cpp:85,101,116,166-168`, `StarStagehand.cpp:140,194-196`, `StarVehicle.cpp:22,161-163`); Projectile database defaults `"ClientMasterAllowed"` and has config `masterOnly` (`StarProjectileDatabase.cpp:160`, `StarProjectile.cpp:568-574`); Plant and PlantDrop do not override the base default (`ClientSlaveOnly`).
- **Client/server `clientEntityMode` contract:** the server never reads `clientEntityMode()` in `StarWorldServer.cpp`; it only reads `masterOnly()` in the unaware-entity branch (`StarWorldServer.cpp:2437`) and role via `isMaster/isSlave/entityMode`/connection id. `clientEntityMode` is a client-side local-add decision (`StarWorldClient.cpp:1626,1391`). Consequently: `ClientSlaveOnly` local adds become `SpawnEntityPacket` (server Master with server id); `ClientMasterAllowed`/`ClientPresenceMaster` local adds become local Master + `EntityCreatePacket` (server Slave with client-space id); `ClientPresenceMaster` additionally expands that client's server monitoring regions via `clientPresenceEntities` (`StarWorldClientState.cpp:72-75`). The server does not enforce that an incoming `EntityCreatePacket` type/mode matches `clientEntityMode` or `masterOnly`.

### 1.10 Disk load/unload lifecycle (distinct from `WorldServer::removeEntity`)

- `WorldStorage` constructs the server entity map with range `MinServerEntityId..MaxServerEntityId` (`StarWorldStorage.cpp:55,76,92`). On sector entity load: `loadVersionedEntity` → `m_generatorFacade->initEntity(this, m_entityMap->reserveEntityId(), entity)` → `m_entityMap->addEntity(entity)` (`715-720`). `WorldGenerator::initEntity` calls `entity->init(m_worldServer, entityId, EntityMode::Master)` (origin defaults to `ServerConnectionId`) and, for TileEntity, `updateTileEntityTiles(tileEntity, false, false)` (no break check) (`StarWorldGeneration.cpp:700-704`). This is Master, server origin, no client tracking, so no initial net delta.
- On sector unload/zombie cleanup: `m_entityMap->removeEntity(entity->entityId())` then `m_generatorFacade->destructEntity(this, entity)` (`StarWorldStorage.cpp:330-343,766-769,783-785`). `WorldGenerator::destructEntity` throws `"Cannot destruct slave entity in WorldStorage, something has gone wrong!"` if `entity->isSlave()`, removes TileEntity tiles with `checkBreaks=false` (`updateTileEntityTiles(tileEntity, true, false)`), then calls `entity->uninit()` (`StarWorldGeneration.cpp:706-712`). This path **bypasses `WorldServer::removeEntity`**: no `destroy()`, no final delta, no `EntityDestroyPacket`. It is used by sector unload/tick and by `WorldServer::~WorldServer` via `m_worldStorage->unloadAll(true)` (`StarWorldServer.cpp:76-84`; `StarWorldStorage.cpp:364-391`).
- `WorldStorage::tick` and `unloadAll` wrap exceptions as `WorldStorageException("WorldStorage exception during tick", e)` / `("WorldStorage exception during unload", e)` (`StarWorldStorage.cpp:357-361,387-391`). `WorldServer::init` wraps initialization failures as `WorldServerException("Exception encountered initializing world", e)` after `unloadAll(true)` (`StarWorldServer.cpp:1888-1891`).

### 1.11 Error propagation at the server thread boundary

- `WorldServerThread::update` wraps `m_worldServer->handleIncomingPackets(clientId, ...)` per client in try/catch; on exception it logs `"WorldServerThread exception caught handling incoming packets for client {}: {}"`, calls `m_worldServer->removeClient(clientId)`, appends returned packets, and removes the client from the update loop (`StarWorldServerThread.cpp:267-283`). This is the path for illegal `EntityCreatePacket` ids and exceptions escaping handlers.
- `m_worldServer->update(dt)` is **not** wrapped inside `update`; an exception from entity update, map update, `queueUpdatePackets`, or deferred `removeEntity` escapes to `WorldServerThread::run` catch, which logs `"WorldServerThread exception caught: {}"` and sets `m_errorOccurred = true`, stopping the server thread loop (`StarWorldServerThread.cpp:228-264`).
- `removeClient` itself has no try/catch in `WorldServer`; `WorldServerThread::removeClient` wraps the call and sets `m_errorOccurred` on failure (`StarWorldServerThread.cpp:75-100`).

## 2. Master vs Slave role differences

### 2.1 Base entity role and identity

- `EntityMode` is `Master`/`Slave` (`StarGameTypes.hpp:125-131`). `Entity` stores `Maybe<EntityMode> m_entityMode`; `isMaster()`/`isSlave()` compare exact mode, and both are false when uninitialized (`interfaces/StarEntity.cpp:170-180`; `interfaces/StarEntity.hpp:185-189`). `Entity::entityMode()` is `None` when not in world, `Some(Master)`/`Some(Slave)` otherwise.
- `Entity::init` rejects null world/id and double init, then assigns mode and origin connection (`interfaces/StarEntity.cpp:29-41`). `Entity::uninit` clears world/mode/id only (`43-47`). `inWorld()` asserts the world/id/mode invariant (`135-143`); `world()` throws `"world() called while uninitialized"` when uninitialized (`145-150`).
- `originConnection()` defaults to `ServerConnectionId` and is preserved through `uninit()`; `setOriginConnection` is public (`interfaces/StarEntity.cpp:182-188`; `StarEntity.hpp:191-193`). Server local add passes the spawner connection; client `EntityCreatePacket` passes the sending client id; disk load leaves default `ServerConnectionId`.
- `persistent()` returns false when the entity is in a world and `originConnection` lacks `Build` permission; otherwise returns the stored flag (`interfaces/StarEntity.cpp:156-160`). `keepAlive()` returns the stored flag (`162-164`). `uniqueId()` is `Maybe<String>` (`166-168`). `ephemeral()` defaults false; `clientEntityMode()` defaults `ClientSlaveOnly`; `masterOnly()` defaults false (`63-73`).
- `World::isServer()` is `connection() == ServerConnectionId`; `isClient()` is `!isServer()` (`interfaces/StarWorld.cpp:6-11`). `WorldServer::connection()` returns `ServerConnectionId` (`StarWorldServer.cpp:2142-2144`). Entity subclass `init`/`uninit` use `world->isClient()` in addition to `isMaster()`; on a server Slave, `isMaster()` is false and `isClient()` is false, so server-side Slaves generally skip both Master script setup and client animator setup.

### 2.2 Server role assignment and removal

| Path | Role | Id | Origin connection | Map insertion | Tile registration | `destroy` on removal |
|---|---|---|---|---|---|---|
| Local `WorldServer::addEntity` (Lua, drops, weather, central structure) | Master | reserve (fresh or explicit) | passed connection (default 0) | `m_entityMap->addEntity` | `updateTileEntityTiles(..., false, true)` | yes if removed with `andDie=true` |
| Incoming `SpawnEntityPacket` | Master | fresh reserve | sender client | `WorldServer::addEntity` | yes (same as local) | yes if removed with `andDie=true` |
| Incoming `EntityCreatePacket` | Slave | client-provided id in sender space | sender client | direct `m_entityMap->addEntity` | no immediate registration; next update pass calls `updateTileEntityTiles` for any TileEntity | yes if server later calls `removeEntity(..., true)` (e.g. client death packet) |
| Disk load (`WorldGenerator::initEntity`) | Master | reserve | default 0 | `m_entityMap->addEntity` | `updateTileEntityTiles(..., false, false)` | no (storage `destructEntity` path) |
| Client-side add (`ClientSlaveOnly`) | not local | server assigns later | server on receive | server later sends create | client Slave | client `removeEntity` from server packet |
| Client-side add (`ClientMasterAllowed`/`PresenceMaster`) | Master locally; server stores Slave | client-space reserve | server default on client; sender client on server | client map + `EntityCreatePacket`; server direct map add | client; server no immediate registration (next update pass for TileEntity) | client local removal sends `EntityDestroyPacket`; server removes |

- Server `update` queues destruction only for `EntityMode::Master` (`StarWorldServer.cpp:998-999`). Slaves are never auto-destroyed by `shouldDestroy()`; they are removed by incoming `EntityDestroyPacket`, duplicate create, owner disconnect, or storage unload.
- Server `removeEntity` calls `destroy(nullptr)` for any role when `andDie` is true (`2633-2634`). Individual `destroy` implementations decide role-gated effects. Examples: `Npc::destroy` invokes `"die"` unconditionally then drops only if `isMaster()` (`StarNpc.cpp:377-389`); `Monster::destroy` same (`StarMonster.cpp:381-430`); `Object::destroy` gates die/drops on `isMaster()` (`StarObject.cpp:489-500`); `Projectile::destroy` invokes actions/script unconditionally (`StarProjectile.cpp:174-189`); `Player::destroy` gates death count/drops on `isMaster()` (`StarPlayer.cpp:619-640`). On a server Slave, Master-only script components are usually not initialized (see below), so `"die"`/`"destroy"` invocations may be no-ops depending on the script component implementation (not read here).
- Server `removeClient` (`StarWorldServer.cpp:371-417`) loops all map ids: if `connectionForEntity(entityId) == clientId` (owned client-space entity), `removeEntity(id, false)`; else if `entity->originConnection() == clientId` (server Master spawned by that client), if `canModify` then `setOriginConnection(ServerConnectionId)` (disown, keep), else `removeEntity(id, false)`. All other entities stay. It then resolves pending entity-message responses with `"Client disconnected"`, removes client info, appends `WorldStopPacket("Removed")`, and returns queued packets (or wraps in `ClientSubWorldPackets` for subworlds) (`391-416`). `removeEntity(..., false)` still sends final deltas with `death=false` to other clients tracking those entities.

### 2.3 Entity subclass role branches (verified excerpts)

- **Npc** (`StarNpc.cpp:174-235,282-302,368-409,402-504`): `init` always initializes movement/status/tools/armor; `isMaster()` adds anchor reset, items, script callbacks and script init; `world->isClient()` adds scripted animator. `uninit` mirrors those branches. `update` Master path: script update, lounge anchor/emote/dance/status effects, armor/tool effects, `movement->tickMaster`, `status->tickMaster`, shared tick; Slave path: `netGroup.tickNetInterpolation`, `movement->tickSlave`, `status->tickSlave`, shared tick. `shouldDestroy` checks `"shouldDie"` script, then `!healthPositive || scriptError`. `destroy` invokes `"die"` unconditionally, drops only if `isMaster()`. `writeNetState` has an `overrideNetPoly` hack only when `mode == Master && connectionForEntity(entityId) != ServerConnectionId` (`282-298`), i.e. client-owned Master NPCs, not server Slaves.
- **Monster** (`StarMonster.cpp:125-183,209-223,377-430,448-491`): `init` always initializes movement/status; Master adds health multiplier/innate effect and script callbacks/init; client adds scripted animator. `update` Master path: flipped animator, knockout timer or script update + `shouldDie`→`knockout`, `movement->tickMaster`, `status->tickMaster`; Slave path: `netGroup.tickNetInterpolation`, `status->tickSlave`, `movement->tickSlave`. `shouldDestroy` is `m_knockedOut && m_knockoutTimer <= 0`; `destroy` invokes `"die"` then Master-only drop pool handling. Server branch updates animator with `nullptr`; client updates with dynamic target and scripted animator (`481-490`).
- **Object** (`StarObject.cpp:156-278,318-324,391-429,485-500`): `init` always orientation/affinity/animator finish; Master sets color/imageKeys/scripts/scriptDelta, script init, keepAlive; client sets scripted animator. `update` Master: tile damage recover, liquid check, frame/animator update, script tick; Slave: networked animator dynamic target only (plus shared light/emission/client animator). `shouldDestroy` is `broken || health <= 0`; `destroy` computes smash flag and only Master invokes `"die"` and drop creation.
- **Plant** (`StarPlant.cpp:585-608,650-666,723-740,900-950`): `init` calls base init, validates pieces, wraps tile x. `update`: wind time/level always; Master recovers tile damage; Slave applies damage visual wind boost and ticks net interpolation. `shouldDestroy` is `broken || pieces.empty()`; `checkBroken` handles roots/spaces/falling; `damageTiles` is role-agnostic and sets broken/break state. No `isMaster` check in `Plant::init/uninit`; client/server differences are via `world()->isClient()` in script/animator code not in the excerpt. Plant inherits default `ClientSlaveOnly`.
- **Projectile** (`StarProjectile.cpp:69-126,152-189,560-574`): `init` always movement controller, time-to-live, source entity, periodic actions; Master initializes scripts if any; client initializes persistent audio. `uninit` stops audio, movement uninit, Master script uninit. `shouldDestroy` checks script `"shouldDestroy"` then `timeToLive <= 0`; `destroy` runs reap/hit/timeout actions and `"destroy"` script. `clientEntityMode` comes from config; `masterOnly` comes from config (`568-574`).
- **Player** (`StarPlayer.cpp:343-399,401-416,615-640`): `clientEntityMode()` is always `ClientPresenceMaster`. `init` always tools/movement/status/tech; `mode == Master` initializes scripts/quests/companions/deployment/species effects/net armor; client initializes scripted animator. `uninit` gates quest/companion/deployment/script cleanup on `isMaster()`. `shouldDestroy` is `isDead()`; `destroy` gates death count/drops on `isMaster()`.
- **ItemDrop/Stagehand/Vehicle/PlantDrop** (excerpts): `ItemDrop::init` always movement controller, Master-only scripts (`StarItemDrop.cpp:147-164`); `clientEntityMode` from config; `enableInterpolation` also disables net interpolation for mode/owningEntity (`203-207`). `Stagehand::init` Master-only script init (`StarStagehand.cpp:37-40`); `clientEntityMode` config default ClientSlaveOnly; `shouldDestroy` is `m_dead` (`104-106`). `Vehicle::init` Master-only setup (`StarVehicle.cpp:187-195`); `shouldDestroy` is `m_shouldDestroy` (`360-362`); `destroy` only renderCallback audio/particles (`364-371`). PlantDrop `shouldDestroy` is `time <= 0` (`StarPlantDrop.cpp:382-384`).

### 2.4 Role-dependent server operations (messages, interactions, damage)

- **Entity messages:** incoming `EntityMessagePacket` resolves id or unique id; unknown → response left `"Unknown entity"` (`StarWorldServer.cpp:813-821`). For a Master entity, allowed if `canInteract || !connectionHasPermission(entity->originConnection(), Interact)`; calls `entity->receiveMessage(clientId, ...)`; JSON response sent directly, promise stored in `m_entityMessagePromises`; unhandled → `"Message not handled by entity"`; permission denied → `"No interact permissions."` (`822-834`). For a Slave entity, the packet is forwarded to the owning client (`connectionForEntity(entityId)`), with `fromConnection = clientId`, and `m_entityMessageResponses[uuid] = {ownerClientId, senderClientId}` so the owner's response is forwarded back (`835-840,842-856`). Unknown response context warns `"EntityMessageResponse received for unknown context [{}]!"`.
- **Server `sendEntityMessage`** (`2862-2887`): unknown entity → failed `"Unknown entity"`; Master → `receiveMessage(ServerConnectionId, ...)`, unhandled → `"Message not handled by entity"`; Slave → create promise pair, queue `EntityMessagePacket` to owning client, store response entry keyed by owner client id, return promise.
- **Interaction:** incoming `EntityInteractPacket` routes by `connectionForEntity(targetId)`: server target → permission-gated `interact(request)`, sends `EntityInteractResultPacket` back; other client target → forwards packet to owning client (`StarWorldServer.cpp:621-644`). Client `interact` executes locally if target is Master, otherwise sends `EntityInteractPacket` and awaits result (`StarWorldClient.cpp:1929-1947`).
- **Damage authority (`DamageManager::isAuthoritative`)** (`StarDamageManager.cpp:217-243`): if either causing or target entity is `masterOnly()` → true. Else if both are server-side (`causingClient == ServerConnectionId && targetClient == ServerConnectionId`) → true only when manager connection is `ServerConnectionId`. Else if both are different clients → true only on server manager. Else if target is server-side → true only when `causingClient == m_connectionId` (causing entity's owner decides PvE). Else (target is client-side) → true only when `targetClient == m_connectionId` (target owner decides EvP). Server `DamageManager` is constructed with `ServerConnectionId` (`StarWorldServer.cpp:1803`); client with its client id (`StarWorldClient.cpp:2088`).
- **Damage routing:** `pushRemoteHitRequest` asserts causing entity is Master and calls `hitOther` (`StarDamageManager.cpp:130-138`); `pushRemoteDamageRequest` asserts target is Master and calls `applyDamage`, collecting notifications (`140-149`); `pushRemoteDamageNotification` calls `damagedOther` only if source is Master and source id != target id, then queues pending notification (`151-159`). Wrong manager connection throws `"RemoteDamageRequest routed to wrong DamageManager"` for both hit and damage requests (`132,142`; note hit request uses the same text). `DamageManager::update` walks all entities' damage sources, translates tracked source positions, queries hits, applies authority/repeat-timeout rules, creates `DamageRequest`s (hit request always; damage request only if `damageType != NoDamage`), and collects self-damage notifications (`61-128`). Repeat suppression uses default timeout 1.0 and either `damageRepeatGroup` or causing entity id; an event also expires when its optional entity timeout group disappears from the world (`64-77,95-112`).
- **Server damage update:** `WorldServer::updateDamage` calls `DamageManager::update`, discards `pullPendingNotifications()` (comment `"Do nothing with damage notifications at the moment."`), routes pending remote hit/damage requests to `m_clientInfo.get(destinationConnection)->outgoingPackets`, and broadcasts pending remote damage notifications to every client where `needsDamageNotification` is true (`StarWorldServer.cpp:2451-2471`). Incoming `HitRequestPacket`/`DamageRequestPacket` on server check destination `ServerConnectionId`; permission logic allows `canModify`, or non-tile target, or non-persistent target / interact permission; otherwise forward to destination client (`572-613`). Incoming `DamageNotificationPacket` is pushed to `DamageManager` and broadcast to other clients needing it (`614-619`).

## 3. Net delta contract for add / update / remove / destroy

### 3.1 Packet shapes

| Packet | Direction / sender | Fields | Wire order | Source |
|---|---|---|---|---|
| `SpawnEntityPacket` | client → server (local `ClientSlaveOnly` add) | `entityType`, `storeData`, `firstNetState` (no id) | `u8 type`, bytes, bytes | `StarNetPackets.hpp:701-711`; `.cpp:866-881` |
| `EntityCreatePacket` | server → client; client → server (local Master) | `entityType`, `storeData`, `firstNetState`, `entityId` | `u8 type`, bytes, bytes, signed-VLQ id | `StarNetPackets.hpp:772-783`; `.cpp:1023-1038` |
| `EntityUpdateSetPacket` | both directions | `forConnection`, `HashMap<EntityId, ByteArray> deltas` | unsigned-VLQ connection, map of signed-VLQ id → bytes | `StarNetPackets.hpp:788-796`; `.cpp:1040-1057` |
| `EntityDestroyPacket` | both directions | `entityId`, `finalNetState`, `death` | signed-VLQ id, bytes, bool | `StarNetPackets.hpp:798-810`; `.cpp:1059-1077` |

Defaults: `EntityCreatePacket::entityId = NullEntityId`; `EntityDestroyPacket::entityId = NullEntityId`, `death = false`; `EntityUpdateSetPacket` default `forConnection = ServerConnectionId` (`StarNetPackets.hpp:772-800`). `EntityCreatePacket`/`EntityDestroyPacket` have no `forConnection` field; ownership is derived from `entityId` via `connectionForEntity`.

### 3.2 Add/update/remove/destroy semantics

- **Server → client add:** when a monitored entity is not owned by the recipient and has no entry in `clientSlavesNetVersion`, and `!masterOnly()`: send `EntityCreatePacket(type, netStoreEntity(entity, netRules), writeNetState(0, netRules).first, id)` and store returned version (`StarWorldServer.cpp:2437-2443`). The first delta is computed from version 0. If `writeNetState(0)` returns empty, the packet still carries an empty first state and the returned version (possibly 0). `masterOnly()` suppresses add entirely for unaware clients.
- **Server → client update:** only for already tracked entities and only when an `EntityUpdateSetPacket` exists for the entity's owning connection: compute/cache `writeNetState(lastVersion, netRules)`; include the delta only if non-empty; advance stored version even when empty (`StarWorldServer.cpp:2425-2436`). Server-owned entities get a set when `sendRemoteUpdates` (timer tick) or recipient is local; other clients' entities get a set when that other client's `pendingForward` is true from the prior tick (`2412-2418`). Missing delta on receive is treated as empty bytes (`672`, client `987`).
- **Server → client out-of-range remove:** for tracked ids no longer in `monitoredEntities`, send `EntityDestroyPacket(id, ByteArray(), false)` and erase tracking (`StarWorldServer.cpp:2404-2410`). No final state, no death, no `destroy()`/`uninit()` on server; entity remains in map.
- **Server → client destroy on world removal:** `removeEntity(id, andDie)` computes per-client final delta from that client's last version and net rules after `destroy(nullptr)` and before map remove/uninit, then sends `EntityDestroyPacket(id, finalDelta, andDie)` (`2633-2646`). The `death` flag is `andDie`: true for update-queued death removal and incoming client `EntityDestroyPacket` with death=true; false for disconnect cleanup, central-structure removal, duplicate-create replacement, and any other `removeEntity(..., false)`. If the client had no tracking entry, no packet is sent.
- **Client → server add/update/remove:** `ClientSlaveOnly` local add sends `SpawnEntityPacket` (no id; server becomes Master with new server id, then replicates create back); non-`ClientSlaveOnly` local add sends `EntityCreatePacket` (client-space id, server becomes Slave with origin=sender). Client updates send one `EntityUpdateSetPacket(forConnection = own client id)` with non-empty deltas for tracked Master entities (`StarWorldClient.cpp:1767-1779`). Client removal of a tracked Master sends `EntityDestroyPacket(id, finalDelta, andDie)` (`260-264`); removal of a server Slave sends nothing. Client `resendEntity` sends a `EntityDestroyPacket(id, finalDelta, false)` followed by `notifyEntityCreate(entity)` to force re-creation (`223-233`).
- **Death flag on client receive:** client always applies `finalNetState` immediately; if interpolation enabled and `death=true`, delays actual removal by `interpolationLeadTime()` then disables interpolation and calls `removeEntity(id, true)`; if `death=false`, disables interpolation and calls `removeEntity(id, false)` immediately (`StarWorldClient.cpp:991-1009`). Client `removeEntity(id,true)` calls `destroy(&renderCallback)` (particles/audio) before map removal/uninit; `removeEntity(id,false)` skips `destroy` (`235-268`).
- **Final-delta invariant to reproduce:** on server, `finalDelta = writeNetState(version_before, netRules)` must be evaluated **after** `destroy` (which may mutate state or add entities) and **before** `uninit` (which clears world/mode/id). It is evaluated separately per tracking client with that client's version and rules. This is the core E220h acceptance point (`StarWorldServer.cpp:2633-2646`; wave plan `coord/reports/E220-T1--codex-rcn-15--r1.md:90`).

### 3.3 Tracking/caching invariants

- Tracking map is keyed by recipient client and entity id; version is the return value (`second`) of the last `writeNetState` sent to that client. It is added on create (`StarWorldServer.cpp:2440`), updated on delta (`2435`), removed on out-of-range destroy (`2409`), taken on `removeEntity` (`2638`), and consulted by damage notifications (`3055`).
- `m_netStateCache` is per world-update, per `NetCompatibilityRules` (version only), keyed by `(entityId, fromVersion)`, and stores `(delta, newVersion)` (`StarWorldServer.hpp:437`; `StarWorldServer.cpp:2428-2435,1093`). Because it is shared across clients in one tick, two clients with the same protocol version and same tracked version get identical delta bytes from one `writeNetState` call; clients with different versions/rules get separate calls. The cache is cleared only after all clients have queued packets for the tick (`1088-1093`).
- `EntityUpdateSetPacket` comment states all deltas for a connection are sent at the same time, and entities whose master is from that connection can be assumed to have produced a blank delta if absent (`StarNetPackets.hpp:785-796`). The client still calls `readNetState(empty)` for every entity of that `forConnection` (`StarWorldClient.cpp:983-988`).
- `pendingForward` is a one-tick latch: server sets it when receiving a client `EntityUpdateSetPacket` (`675`), forwards that client's deltas to other clients on the next `queueUpdatePackets` pass if the entity is monitored and tracked, then clears it for all clients after the loop (`1095-1096`).

## 4. Required seams/state for a Blood value-core model

Existing E220a–g models are independent value structs, not a unified entity interface. Current relevant pieces (line numbers from current `main.blood`):

- `EmEntity`/`EmMap` (`73268-73281`): id, `ent_type`, f32 pos/box, `unique_id`, `bound_unique_id`, rects, `destroy: bool`, `mode: Option<i64>`. `em_reserve_specific` `73366-73375`, `em_add` `73378-73404`, `em_remove` `73406-73420`, `em_update_all` `74013-74051`, `em_world_step` `74057-74084` (`mode == Some(0)` Master queue). Missing base role fields: `origin_connection`, `persistent`, `keep_alive`, `ephemeral`, `client_entity_mode`, `master_only`, `in_world`, and lifecycle method seams; `destroy` is only a flag, not a callable.
- `EfEntity`/`EfRes` and `ef_*` (`74701-74869`): pure dispatcher/token stubs; `ef_net_store`/`ef_net_load` return callee tokens rather than real bytes (`74769-74831`). Real factory bodies remain Deferred.
- `OjState`/`oj_*` (`77371-78450`): `entity_id`, `is_master`, `in_world`, tile fields, health, scripts, `oj_init` `78049-78083`, `oj_uninit` `78084-78094`, `oj_update` `78432`, `oj_destroy` `78375-78430`, `oj_should_destroy` `78264`. Missing `origin_connection`, base persistent/keepAlive/team, net delta state (m_netImageKeys etc. deferred), and base role field (uses `is_master: bool`).
- `PlState`/`pl_*` (`75561-76000`): tile/plant state; `pl_init` `75874-75881` takes only world width + metas; `pl_update` `75955-75978` takes `is_master: bool` externally; `pl_should_destroy` `75981`. No entity id/mode/origin/in-world role field beyond `in_world`; net interpolation deferred.
- `MonState`/`MonWorld`/`mon_*` (`88705-89900`): full base-like fields (`in_world`, `entity_id`, `entity_mode`, `origin_connection`, `persistent`, `keep_alive`, `unique_id`, `team`), `mon_init` `89303-89408`, `mon_uninit` `89409-89452`, `mon_update` `89548-89650`, `mon_should_destroy` `89546`, `mon_destroy` `89651-...`, `mon_client_entity_mode` `89874`, `mon_receive_message` `89831`. `MonWorld` has `is_client/is_server/connection` (`88705-88708`). Net delta is currently a JSON packet/token (`mon_*` net helpers; not a byte stream).
- `NpcState`/`NpcWorld`/`npc_*` (`108086-110320`): full base-like fields plus `client_entity_mode`; `npc_init` `108755-108814`, `npc_uninit` `108815-108853`, `npc_update` `109166-109314`, `npc_should_destroy` `109015-109030`, `npc_destroy` `109316-...`, `npc_receive_message` `109410`, `npc_write_net_state` `110277-110297` (JSON packet `{fromVersion, states}`, includes `overrideNetPoly` Master/client-connection hack), `npc_read_net_state` `110298-...`. `NpcWorld` has `is_client/is_server/connection/build_permission` (`108086-108095`).
- `StcvCtrl`/`stcv_*` (`81481-83210`): damage request handoff (`stcv_apply_damage_request` `82952`), damage-manager plan/route stubs (`stcv_damage_manager_plan` `83116-83118`, `stcv_damage_manager_route_ok` `83119-83122`), init/uninit (`83190-83220`). Full `DamageManager` (authority matrix, recent-damage map, pending queues, routing) is **not yet modeled**; only plan/route error stubs exist.

A server world value core for E220h should expose or inject at least:

1. **Entity adapter/vtable seam** (per entity kind, because prior waves are separate structs): `entity_type`, `position`, `meta_bound_box`, `unique_id`, `ephemeral`, `master_only`, `client_entity_mode`, `persistent`, `keep_alive`, `origin_connection`/`set_origin_connection`, `entity_id`, `entity_mode`, `is_master`, `is_slave`, `in_world`; lifecycle `init(world, id, mode, origin)`, `uninit()`, `update(dt, step)`, `should_destroy()`, `destroy(render_callback=false)`, `write_net_state(from_version, net_rules)`, `read_net_state(delta, interpolation_time, net_rules)`, `enable_interpolation(hint)`, `disable_interpolation()`, `net_store(net_rules)`, and optional `receive_message`/`apply_damage`/`damage_sources`/`tile_entity` capabilities. The adapter must allow `destroy` to add new entities to the world.
2. **Entity map + role state:** reuse/extend `EmMap`/`EmEntity` with `origin_connection`, `persistent`, `keep_alive`, `ephemeral`, `client_entity_mode`, `master_only`, `in_world`, and `destroy` as an action/queue flag; preserve `reserveEntityId` semantics (explicit occupied local id remaps, client-space ids are negative), `add` failure order/texts, unique binding, spatial query, type-sorted update, deferred Master-only removal, and uninit clearing only base world/mode/id (keep origin/persistent/etc. per C++ unless entity-specific uninit changes them). Model server id space `1..INT32_MAX` and client spaces per connection; expose `connection_entity_space`, `entity_id_in_space`, `connection_for_entity` (`StarGameTypes.cpp:66-88`).
3. **Client/session state:** ordered map connection id → `ClientWorldInfo`-like record: `clientId`, `subWorldId`, `local`, `admin`, permissions (`build`/`interact`/`containers`), `clientState` (`window`, `playerId`, `clientPresenceEntities`, `netRules`, monitoring borders), `clientSlavesNetVersion`, `pendingForward`, `outgoingPackets`, `interpolationTracker` (or injected lead/extrapolation values). Include `monitoringRegions` computation (`StarWorldClientState.cpp:58-78`) and `connectionHasPermission` exact fallback (`StarWorldServer.cpp:2794-2812`: server/unknown connection true; admin/build true; `!interact` false; Containers checks containers; otherwise only Interact).
4. **Server clock/update state:** `currentTime`, `currentStep`, `entityUpdateTimer` (wrapTick semantics; config `interpolationSettings.normal.entityUpdateDelta`), `netStateCache` per net rules/entity/version, and a deterministic order for packet emission/iteration (Blood models use insertion order; C++ uses hash/sort where unspecified). `netRules` as version integer (default 21, legacy 0, equality/hash by version only) passed through all entity net calls.
5. **Packet output/input seams:** per-client outgoing packet list or tagged packet records for `SpawnEntityPacket`, `EntityCreatePacket`, `EntityUpdateSetPacket`, `EntityDestroyPacket`; incoming packet dispatch with exact handlers and error behavior. For value-core tests, delta bytes may be opaque tokens/byte arrays supplied by the entity seam; serialization itself is already modeled in `main.blood:28714-28746` and `StarNetPackets.cpp` ranges cited above.
6. **Entity factory seam:** `net_store`, `net_load`, `disk_load`/`disk_store` dispatch (reuse `ef_*` but inject real token/bytes producers); `netLoadEntity` failures caught and logged in packet handlers; illegal `EntityCreatePacket` id throws outside try. For disk path, inject `WorldStorage`/`WorldGenerator` callbacks: load as Master with default origin and `checkBreaks=false`; destruct as Slave error `"Cannot destruct slave entity in WorldStorage, something has gone wrong!"`, Tile cleanup `checkBreaks=false`, then `uninit`.
7. **Tile-entity seam:** `materialSpaces`, `roots`, `tilePosition`, `ephemeral`, `checkBroken`, `damageTiles`; server `updateTileEntityTiles(entity, removing, checkBreaks)` state: `m_tileEntitySpaces` map, tile mutation/collision/liquid/falling-block/dirty/queue seams, and `checkEntityBreaks` query. Needed to reproduce add/update/remove side effects and to avoid registering server Slaves on create while still running removal cleanup.
8. **Damage manager seam/state:** connection id, recent damage map (`target id -> list of {timeoutGroup, timeout}`), pending remote hit/damage requests/notifications, pending local notifications, `isAuthoritative` matrix, repeat suppression, `NoDamage` hit-only rule, wrong-manager error text, and `WorldServer::updateDamage` routing/discard behavior. Can reuse existing `stcv_apply_damage_request` for entity handoff, but full manager is new for E220h.
9. **Script/message/interaction seams:** script context update/invoke (`addClient`/`removeClient` optional), entity `receiveMessage` and async response tables (`m_entityMessageResponses`, `m_entityMessagePromises`), interact routing by `connectionForEntity`, and permission checks. Real Lua/asset/treasure/item creation are Deferred/injected.
10. **World identity/role seam:** `connection() == ServerConnectionId` for server; `isServer()`/`isClient()`; `threatLevel`, `windLevel`, `epochTime`, `disableDeathDrops`, `connectionHasPermission`, `addEntity`/`removeEntity`, and storage/tile callbacks for entity `init/update/destroy` implementations. Existing `MonWorld`/`NpcWorld` show the minimal pattern (`is_client`, `is_server`, `connection`, threat/permission).

Suggested new prefix: `wsv_` is currently unused in `main.blood` (checked with `grep`; `ws_` is already used by the WorldStorage model and `wc_`/`srv_` are free but `wsv_` is unambiguous). This is only a naming suggestion; ORC should verify no collision before integration.

## 5. Candidate test vectors for E220h

All vectors are static expectations from the cited C++ and are **not executed**. Inputs use `ConnectionId` 0 = server, client ids per `StarGameTypes.hpp:133-139`.

### 5.1 Local add and role assignment

| # | Setup / input | Expected |
|---|---|---|
| L1 | Empty map `next=5`, local `addEntity(e, NullEntityId)` (server connection default) | `e.id=5`, `mode=Master`, `origin=0`, map contains 5, `next=6`; tile entity registration called with `removing=false, checkBreaks=true` |
| L2 | Empty map `next=5`, local `addEntity(e, connection=7, entityId=42)` where 42 is free | `e.id=42`, `mode=Master`, `origin=7`, `next=5` unchanged (`em_reserve_specific` free branch) |
| L3 | Map has id 42 occupied, `next=5`, local `addEntity(e, 42)` | `em_reserve_specific` sets `next=42`, skips occupied 42, returns 43 (if free), sets `next=44`; `e.id=43`; no duplicate-id error |
| L4 | Local add with invalid null entity pointer | No-op, no map change (`StarWorldServer.cpp:1145-1146`) |
| L5 | Local add where `em_add` fails (e.g. duplicate unique id) after `init` | Error text from `em_add` propagates; entity remains initialized (`in_world=true`, mode Master, id assigned) but absent from map; no rollback/uninit (static behavior of no-catch path) |
| L6 | Local add where reserve fails (full server id space) | Error `"No more entity id space in EntityMap::reserveEntityId"`; `init` not called; map unchanged |

### 5.2 Incoming `SpawnEntityPacket`

| # | Setup / input | Expected |
|---|---|---|
| S1 | Client 7 with `Build=false`, packet `entityType=Object` | Guard false: no net load, no add, no warning; map unchanged |
| S2 | Client 7 with `Build=false`, packet `entityType=Plant` | Guard false: no net load/add |
| S3 | Client 7 with `Build=false`, packet `entityType=Monster` | Allowed: net load → read first state → local Master add with fresh positive id, `origin=7`; later replicated back to client 7 as `EntityCreatePacket` |
| S4 | Client 7 with `Build=true`, packet `entityType=Object` | Allowed; same Master add with `origin=7` |
| S5 | Client 7 `SpawnEntityPacket` whose `netLoadEntity`/`readNetState`/add throws `StarException("boom")` | Log `"WorldServer: rejected SpawnEntity from client 7: boom"`; no map entry (unless add partially initialized entity, which remains initialized but unregistered per no-rollback) |
| S6 | `SpawnEntityPacket` has no id; map `next=100`, `next` advances | Assigned server-space id `100`, `origin=7`, `mode=Master`; `SpawnEntityPacket` itself carries no id field |

### 5.3 Incoming `EntityCreatePacket` (Slave creation)

| # | Setup / input | Expected |
|---|---|---|
| C1 | Client 1, packet id `-1`, valid type/store/first state | `entityIdInSpace(-1,1)` true; net load, `readNetState(first,0,rules)` before `init`, `init(server,-1,Slave,1)`, direct map add; map `nextId` unchanged; `isSlave=true`, `origin=1`; interpolation enabled iff client tracker enabled |
| C2 | Client 1, packet id `0` | Throws `"WorldServer received entity create packet with illegal entity id 0."` outside inner try; propagates to server thread, client removed; map unchanged |
| C3 | Client 2, packet id `-1` | Illegal (belongs to client 1; client 2 space `[-131072,-65537]`); same illegal-id exception |
| C4 | Client 2, packet id `-65537` | Legal boundary for client 2 (`connectionForEntity(-65537)=2`); creates Slave id `-65537`, origin 2 |
| C5 | Subworld connection 16384, packet id `-1073741824` (begin) and `-1073741769` (end) | Both legal; `connectionForEntity` maps both back to 16384; id `-1073741825` illegal |
| C6 | Existing entity at id `-1` tracked by client 2 with version `v=3`, then client 1 sends `EntityCreatePacket` id `-1` valid replacement | Log `"WorldServer received duplicate entity create packet from client 1, deleting old entity -1"`; old removed with `removeEntity(-1,false)` → client 2 gets `EntityDestroyPacket(-1, finalDeltaFrom3, false)` and tracking erased, old uninit; new Slave id `-1` origin 1 added; no create echoed to owner 1 |
| C7 | Existing entity at id `-1` tracked by client 2, replacement packet has invalid store/netLoad failure | Old already removed (and final delta queued with death=false); log `"WorldServer: rejected EntityCreate from client 1: <err>"`; id `-1` absent from map |
| C8 | New packet where `init` succeeds but `em_add` fails (e.g. duplicate unique id) | Catch logs `"WorldServer: rejected EntityCreate from client 1: Duplicate entity unique id ..."`; entity is not in map and not uninit-ed (static no-rollback) |
| C9 | `EntityCreatePacket` from client with `masterOnly` entity type or `clientEntityMode=ClientSlaveOnly` | Server still creates Slave: no check of `masterOnly`/`clientEntityMode` in handler; only id space and load/init/add checked |

### 5.4 Incoming `EntityUpdateSetPacket` and forwarding

| # | Setup / input | Expected |
|---|---|---|
| U1 | Server map has client 1 Slave `-1`, client 2 Slave `-2`, server Master `5`; packet from client 1 with `forConnection=2`, deltas for `-1` and `-2` | Only `-1` receives `readNetState` (filter is sender `clientId==1`); `-2` and `5` untouched; `forConnection=2` ignored on server; `pendingForward=true` for client 1 |
| U2 | Same packet omits delta for `-1` | `readNetState(empty ByteArray, leadTime, rules)` still called for `-1`; no error |
| U3 | Two ticks: after U1, run `queueUpdatePackets(client2, sendRemoteUpdates=false)` | Client 2 gets `EntityUpdateSetPacket(forConnection=1)` containing `-1`'s delta if client 1 pendingForward and entity monitored/tracked; server-owned `5` is not in any update set because `sendRemoteUpdates=false` and client 2 is not local; after loop client 1 `pendingForward=false` |
| U4 | Same as U3 but client 2 is `local=true` and `sendRemoteUpdates=false` | `updateSetPackets` includes `ServerConnectionId` set; server-owned `5` delta is written/sent even without timer tick; other client's pendingForward set also included |
| U5 | Entity `-1` tracked by client 2 with version `v`; `writeNetState(v)` returns empty bytes and version `v+1` | No entry for `-1` in `EntityUpdateSetPacket.deltas`; stored version becomes `v+1`; next delta starts from `v+1` |
| U6 | Client 2 owns entity `-2`; server queues packets for client 2 | `connectionForEntity(-2)==2`, so server sends neither create nor update for `-2` to client 2; other clients can receive it |

### 5.5 Server `queueUpdatePackets` add/remove/cache

| # | Setup / input | Expected |
|---|---|---|
| Q1 | Monitored entity `7` (server-owned), untracked, `masterOnly=false`, `writeNetState(0)` returns `(b"first", 4)` | Client gets `EntityCreatePacket(type, netStore, b"first", 7)`; tracking `7→4`; no update set required for create |
| Q2 | Same entity, `masterOnly=true` | No create, no tracking entry, no update; entity remains in map |
| Q3 | Entity `7` tracked with version 4, `writeNetState(4,rules)` returns `(b"d",9)`, update set exists | Update set `forConnection=0` has `7→b"d"`; tracking becomes 9 |
| Q4 | Entity `7` tracked, then moves outside all monitoring regions | `EntityDestroyPacket(7, empty, false)` queued; tracking removed; entity stays in map; no `destroy`/`uninit`; if it re-enters later, new create from `writeNetState(0)` |
| Q5 | Two clients A/B same `netRules` and same tracked version for entity 7; both have update set packets in same tick | `writeNetState` called once (cache hit for B); both get same delta bytes; cache cleared after tick; next tick calls again |
| Q6 | Clients A/B different netRules versions (e.g. 21 vs 20) | Separate `m_netStateCache[netRules]` entries; `writeNetState` called per rules; `NetCompatibilityRules::operator==` ignores `isAdmin` |
| Q7 | Entity `7` tracked by client A; client A disconnects via `removeClient` | `removeEntity` called for owned client-space entities (`connectionForEntity==A`) and for non-build origin-owned server entities; build-permitted origin-owned server entities are disowned (`origin=0`) and kept; `EntityDestroyPacket` with death=false queued for tracked entities of removed owners; returned packets include `WorldStopPacket("Removed")` |
| Q8 | Entity `7` is a TileEntity and is removed with `andDie=true` while tracked by A/B | Order observed: tile cleanup (`updateTileEntityTiles(true)` incl. `checkEntityBreaks`) → `destroy(nullptr)` → per-client final `writeNetState(version, rules)` → `EntityDestroyPacket(..., true)` → map remove → `uninit`; A/B deltas independent |

### 5.6 Final delta before uninit / destroy

| # | Setup / input | Expected |
|---|---|---|
| D1 | Tracked Master id 7, client A version 2, client B version 5; `removeEntity(7, true)`; fake entity's `destroy` sets `destroyed=true`; `writeNetState(v)` returns marker including `destroyed` and requires `in_world=true` | `destroy(nullptr)` called once before any `writeNetState`; A gets `writeNetState(2,rA)` containing `destroyed=true`, B gets `writeNetState(5,rB)`; both `EntityDestroyPacket.death=true`; after both, map lacks 7 and entity has `in_world=false`, `mode=None`, `id=0`; `originConnection` unchanged |
| D2 | Same but `removeEntity(7, false)` | `destroy` not called; final deltas still computed and sent with `death=false`; map remove/uninit |
| D3 | Tracked Master with `destroy` adding a new drop entity via world `addEntity` | New entity receives an id during `destroy`; old final delta computed after drop creation; after removal map has drop and lacks old; drop is replicated on later queue pass |
| D4 | Tracked entity, `writeNetState` throws on client B | Exception propagates; map still contains entity; `uninit` not called; B tracking entry already taken/lost; A may already have destroy packet queued |
| D5 | Tracked entity, `destroy` throws | No final deltas sent; map still contains entity; `uninit` not called |
| D6 | `removeEntity(999, true)` unknown id | No-op; no packets, no destroy/uninit |
| D7 | Entity is Slave id `-1`, server receives client death destroy packet; client 2 tracked it with version 3 | Server applies final state, disables interpolation, calls `removeEntity(-1,true)` → `destroy(nullptr)` on Slave (role-gated effects only), then client 2 gets final delta computed from Slave version 3 with `death=true`; owner client 1 gets no echo (not tracked in own map) |

### 5.7 Client mirror / mode vectors

| # | Setup / input | Expected |
|---|---|---|
| M1 | Client `addEntity` with `clientEntityMode=ClientSlaveOnly` | No local map add; outgoing `SpawnEntityPacket(type, netStore, writeNetState(0).first)`; no id |
| M2 | Client `addEntity` with `ClientMasterAllowed` or `ClientPresenceMaster` | Local `init(Master)` with reserved client-space id; map add; `EntityCreatePacket(type, store, firstState, id)` sent once; `m_masterEntitiesNetVersion[id]=firstState.second` |
| M3 | Client update pass with one Master `ClientPresenceMaster` and one Master `ClientMasterAllowed` | Only PresenceMaster id appears in `clientPresenceEntities`; both are local Masters; server monitoring regions include presence entity bounds padded by `presenceEntityMonitoringBorder` |
| M4 | Client receives `EntityCreatePacket` duplicate id | Log `"WorldClient received entity create packet with duplicate entity id ..., deleting old entity."`; old `removeEntity(id,false)` (no destroy); new `readNetState(first,0)`, `init(Slave)`, map add |
| M5 | Client receives `EntityDestroyPacket(death=true)` with interpolation enabled and lead `L>0` | `readNetState(final, L)` immediately; entity remains in map until timer `L`; then `disableInterpolation`, `removeEntity(id,true)` (destroy with render callback); death=false removes immediately without destroy |
| M6 | Client removes own tracked Master locally with `andDie=true` | `destroy(&renderCallback)` then `writeNetState(lastVersion)` then `EntityDestroyPacket(id, final, true)` sent; map remove/uninit |
| M7 | Client removes server-owned Slave locally (`andDie=false`) | No `EntityDestroyPacket` (not in `m_masterEntitiesNetVersion`); map remove/uninit |

### 5.8 Damage / permissions / messages / storage

| # | Setup / input | Expected |
|---|---|---|
| A1 | `isAuthoritative`: causing/target both server, manager=server vs manager=client | Server manager true; client manager false |
| A2 | causing client 1, target server, manager=client 1 vs client 2 vs server | True for manager 1, false for manager 2, false for server (target server branch requires causingClient==manager) |
| A3 | causing server, target client 1, manager=client 1 vs client 2 vs server | True for manager 1, false for manager 2, false for server |
| A4 | causing client 1, target client 2, manager=server vs client 1/2 | Server true; client managers false |
| A5 | Either entity `masterOnly=true`, any manager | True |
| A6 | `DamageManager` repeat: same causing entity hits twice within 1.0s, then timeout expires or causing entity removed | Second hit suppressed; after timeout/entity removal new event allowed; `damageRepeatGroup` suppresses across different causing entities sharing group; `NoDamage` adds hit request only, no damage request |
| A7 | `WorldServer::updateDamage` pending notifications vs remote notifications | Local `pullPendingNotifications()` discarded; remote hit/damage requests routed to destination client's outgoing packets; remote notification sent to clients where `needsDamageNotification` (source/target owner, target tracked, or target position in window) |
| A8 | `connectionHasPermission`: server 0; unknown 99; client admin; build=true; interact=false; interact=true/containers=false; interact=true/containers=true | Server/unknown/admin/build true; interact=false false for all; interact=true/containers=false: Containers false, Interact true, Build false; containers=true: Containers true, Interact true, Build false |
| A9 | Incoming `EntityMessagePacket` to Master with `canInteract=false`, origin connection lacking Interact | Response left `"No interact permissions."`; if origin has Interact (or canInteract true), call `receiveMessage(clientId,...)`; unhandled → `"Message not handled by entity"`; unknown id/unique → `"Unknown entity"` |
| A10 | Incoming `EntityMessagePacket` to Slave | Forwarded to owning client with `fromConnection=sender`; owner response forwarded back via `m_entityMessageResponses`; unknown context warns `"EntityMessageResponse received for unknown context [{}]!"` |
| A11 | `WorldServer::sendEntityMessage` to Master vs Slave vs unknown | Master `receiveMessage(ServerConnectionId,...)`; Slave queues `EntityMessagePacket` to owner and returns pending promise; unknown failed `"Unknown entity"`; unhandled `"Message not handled by entity"` |
| A12 | Disk load in `WorldStorage` and unload/destruct | Loaded entity `Master`, origin default 0, tile registration `checkBreaks=false`; destruct of Slave throws `"Cannot destruct slave entity in WorldStorage, something has gone wrong!"`; destruct of Master runs tile cleanup `checkBreaks=false` then `uninit`, without `destroy`/final delta/`EntityDestroyPacket` |
| A13 | Illegal `EntityCreatePacket` id from client | `WorldServerThread::update` catches exception, logs `"WorldServerThread exception caught handling incoming packets for client {}: {}"`, removes client and appends its outgoing packets; server thread remains running |
| A14 | Exception inside `WorldServer::update` (entity update / queueUpdatePackets / deferred removeEntity) | Escapes to `WorldServerThread::run` catch, logs `"WorldServerThread exception caught: {}"`, sets `m_errorOccurred=true`, loop stops; deferred removal list not processed if exception occurred before line 1069 |

## 6. Deferred / unverified / notes for implementation

- **Static only:** no runtime verification; all exception/no-rollback statements are inferred from missing catch blocks in the cited paths. Exact C++ behavior of `Entity::destroy`/`uninit` when partially initialized (e.g. Slave with uninitialized script component) depends on script component internals not read here.
- **Deferred bodies:** `EntityFactory` real `netStoreEntity`/`netLoadEntity`/disk bodies are not executed in E220c; current Blood `ef_*` are token dispatchers (`main.blood:74769-74831`). E220h should inject real byte/token producers rather than assume `ef_*` returns encoded entity data.
- **Deferred net layouts:** prior waves model net state as JSON/token packets (for example `Npc` `npc_write_net_state` returns `{fromVersion, states}` at `main.blood:110270-110297`; `Monster` uses `m_netGroup` state tokens). Actual `NetElement`/`NetGroup` byte deltas and interpolation are Deferred; E220h should treat deltas as opaque `Vec<u8>`/token values at the server-world boundary and verify version handoff, cache behavior, and final-delta timing independently of byte encoding.
- **Deferred assets/config:** `interpolationSettings.normal.entityUpdateDelta`, `windowMonitoringBorder`, `presenceEntityMonitoringBorder`, `playerActiveRegionPad`, `forceUnloadTries`, `worldstorage.config`, `client.config` values were not read; use injected numeric parameters/defaults.
- **Deferred subsystems:** actual Lua VM/script execution, TreasureDatabase/ItemDrop creation, world tile array/collision/liquid/falling-block behavior, rendering/audio/particles, thread safety/RecursiveMutex, real network sockets, and actual `WorldStorage` sector persistence. Existing E220e–g models inject these via seams; E220h should follow the same pattern.
- **Original quirks to preserve:** illegal `EntityCreatePacket` id throws outside the inner try; duplicate create removes old before loading replacement; server `EntityUpdateSetPacket` ignores `forConnection` and filters by sender connection; server `queueUpdatePackets` creates unaware entities regardless of timer/pendingForward; in server entity replication (`queueUpdatePackets`), `masterOnly` only suppresses the unaware create branch (damage authority separately checks `masterOnly` in `StarDamageManager.cpp:233`); out-of-range destroy has empty final delta and `death=false`; server `removeEntity` computes final delta after `destroy` and before map remove/uninit; `Entity::uninit` does not clear `originConnection`; `removeClient` disowns build-permitted origin entities and removes non-build origin entities; `WorldStorage` destruct path bypasses `WorldServer::removeEntity`; `EntityUpdateSetPacket` default/missing delta is empty bytes; `NetCompatibilityRules` equality/hash ignores `isAdmin`; `WorldServerThread` catches incoming packet errors per client but not world update errors.
- **Existing model mismatch to reconcile:** `EmEntity.mode` uses `Some(0)` Master/`Some(1)` Slave; `OjState.is_master` is bool; `PlState` has no role/id; `MonState`/`NpcState` carry `entity_mode` and `in_world`; `EfEntity` only identifies class/type. E220h should define one adapter contract rather than duplicating role logic in each prior model, and should not silently change prior wave field semantics without regression tests.

## Next step

E220h implementation can now define the `wsv_*` value core around the verified sequences above: role-aware map/add/remove, packet handlers for `SpawnEntity`/`EntityCreate`/`EntityUpdateSet`/`EntityDestroy`, `queueUpdatePackets` tracking/caching, final-delta-before-uninit, and a `DamageManager` seam. Independent verifier should recompute the vectors in §5, especially C1/C2/C6, D1/D4/D5, Q1/Q4/Q5, M1/M2/M5, and A1–A5 against the cited original lines.
