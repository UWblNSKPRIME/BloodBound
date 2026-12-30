# E220-T1 — midori-statechart — r1

**Verdict: informational (not a code wave).** The TLA+ model of the E220h world entity lifecycle
and net deltas holds all five operator rules under ordered per-connection delivery (196 states with
both paths; 4,050 states with `MaxV=2`, `MaxMsgs=2`), and exposes two transport-fault counterexamples
(out-of-order delivery and stale packets across reconnect) with shortest paths of 3–7 steps.

## Read
- Original (read via recon reports, not re-read directly):
  - `game/StarWorldServer.cpp`: `553-564` SpawnEntity, `646-665` EntityCreate/Slave, `666-675`
    EntityUpdateSet, `677-692` EntityDestroy, `2399-2449` queueUpdatePackets, `2625-2647` removeEntity
    final delta before uninit, `371-417` removeClient.
  - `game/StarWorldClient.cpp`: `235-268` removeEntity, `958-979` EntityCreate, `981-989`
    EntityUpdateSet, `991-1009` EntityDestroy/interpolation, `1619-1635` addEntity, `1755-1788`
    queueUpdatePackets, `2161-2190` clearWorld.
  - `game/StarEntityMap.cpp:40-82`; `game/StarGameTypes.cpp:66-88`; `game/interfaces/StarEntity.cpp:29-47`.
- Blood WIP read (working tree, ORC): `main.blood:116395-119300` (`Wsv*`/`Wcl*`, `wsv_*` 116418-117235,
  `wcl_*` 118136-118600, E220h tests 117336-119297).
- Reports: `coord/reports/E220-T1--rcn-e220h-server--r1.md`, `--client--r1.md`, `--blood--r1.md`.
- Skill: `statechart` (`~/.capy/drive/user-hoshino-takanashi/skills/statechart/SKILL.md`).

## Comparison
| Model action | Original / Blood WIP | Notes |
|---|---|---|
| `ServerLocalAdd` | `StarWorldServer.cpp:1141-1153`; `wsv_add_local` 116736 | reserve → init Master → map add |
| `ServerQueueCreate` / `ServerQueueUpdate` | `StarWorldServer.cpp:2420-2445`; `wsv_queue_update_packets` 117029 | tracked version; create only for untracked non-`masterOnly`; out-of-range removes tracking |
| `DeliverCreate` / `DeliverUpdate` / `DeliverDestroy` | `StarWorldClient.cpp:958-1009`; `wcl_handle_*` 118357-118480 | client applies only when the entity exists; `earlyUpdate` records an update that arrives before create |
| `ServerRemove` | `StarWorldServer.cpp:2625-2647`; `wsv_remove_entity` 116768 | per-client final delta after `destroy`, before uninit; tracking taken |
| `ServerOutOfRange` | `StarWorldServer.cpp:2404-2410`; `wsv_queue_update_packets` 117038 | destroy with empty delta, `death=false`, entity stays on server |
| `ClientAddMaster` / `ClientMasterUpdate` / `ClientRemoveMaster` | `StarWorldClient.cpp:1619-1635, 235-268`; `wcl_*` 118288-118355 | client-space id; client master; server stores it as Slave |
| `ServerRecvCreate` / `ServerRecvUpdate` / `ServerRecvDestroy` | `StarWorldServer.cpp:646-692`; `wsv_handle_entity_create` 116867, `wsv_handle_entity_update_set` 116942 | id-space check outside try; duplicate create replaces old |
| `Reconnect` | `StarWorldServer.cpp:371-417`, `StarWorldClient.cpp:2161-2190`; **not present in Blood WIP** | clears client map, server tracking, and (clean mode) queued packets |

### Blood WIP vs model (read-only check)
- WIP implements the ordered contract faithfully at the bookkeeping level: id-space check before the
  Slave create try-block (`116875-116885`), duplicate replacement, `readNetState` before `init`
  (`116901-116913`), final delta after `destroy` and before map remove/uninit (`116794-116821`),
  tracking take on remove and out-of-range, version advance and cache in `wsv_queue_update_packets`.
- **Gap:** there is no reconnection path in the WIP (`grep wsv_remove_client|wcl_clear_world|reconnect`
  returns nothing in `main.blood`). The model's `Reconnect` action shows what must be cleared: client map,
  server tracking (`slaves_net_version`), and the client packet boundary. Without that, stale queued
  deltas after a reconnect break `NoUpdateWithoutCreate` and `Convergence` (shortest paths below).
- WIP client update handler iterates existing entities (`wcl_handle_entity_update_set` 118417), matching
  the model: an update for an entity the client does not have is ignored (recorded as `earlyUpdate` in
  the model), leaving the replica stale when the late create finally arrives.
- Model abstracts away multi-client tracking/cache, exceptions/no-rollback, interpolation timers,
  `masterOnly`, tile hooks, damage routing and packet serialization; the WIP handles those and the
  ordered invariants still hold by inspection.

## Independent recomputations
| Config | TLC states / steps | Invariants checked | Result |
|---|---|---|---|
| `E220hOrdered.cfg` (both paths, ordered, `MaxV=1`, `MaxMsgs=1`) | 196 / 868 | `NoUpdateWithoutCreate`, `IdsUnique`, `IdSpaceDisjoint`, `RemovedNoTracking`, `AtMostOneMaster`, `Convergence`, `NoDeadlock` | all hold |
| `E220hOrderedStrong.cfg` (both paths, ordered, `MaxV=2`, `MaxMsgs=2`) | 4,050 | same 7 | all hold |
| `OrderedReplication.cfg` (chart, server master → client slave) | 28 / 92; 7 chart states, 16 arrows | same 7 | all hold |
| `OrderedRoles.cfg` (chart, client master → server slave) | 7 / 15; 5 chart states, 9 arrows | same 7 | all hold |
| `E220hReorder.cfg` (out-of-order delivery) | 32,065; bug paths 10 states / 9 arrows | same 7 | `Convergence` breaks (4 steps), `NoUpdateWithoutCreate` breaks (5 steps); rest hold |
| `E220hStaleReconnect.cfg` (stale packets kept across reconnect) | 14,782; bug paths 11 states / 10 arrows | same 7 | `Convergence` breaks (3 steps), `NoUpdateWithoutCreate` breaks (7 steps); rest hold |

### Shortest bug paths
1. **Out-of-order, `Convergence` (4 steps):** ClientAddMaster → ClientMasterUpdate → ServerRecvUpdate
   (applied while the Slave is absent → ignored) → ServerRecvCreate (Slave created at v0, client master
   at v1). Both queues empty; master and slave disagree.
2. **Out-of-order, `NoUpdateWithoutCreate` (5 steps):** ServerLocalAdd → ServerQueueCreate →
   ServerMasterUpdate → ServerQueueUpdate → DeliverUpdate (arrives before the create in the channel;
   client has no entity → `earlyUpdate=TRUE`).
3. **Stale reconnect, `Convergence` (3 steps):** ClientAddMaster → Reconnect (client map cleared,
   old create packet kept) → ServerRecvCreate (server holds a Slave with no client master).
4. **Stale reconnect, `NoUpdateWithoutCreate` (7 steps):** ServerLocalAdd → ServerQueueCreate →
   ServerMasterUpdate → ServerQueueUpdate → DeliverCreate → Reconnect (clears client map but keeps the
   queued update) → DeliverUpdate.

### Invariants (operator wording)
- `NoUpdateWithoutCreate` — a client never gets an update for an entity before a create for it.
- `IdsUnique` — no duplicate entity id in the server map, client map, or tracking table.
- `IdSpaceDisjoint` — server-owned ids are Master only on the server and Slave only on the client;
  tracking exists only for the server-owned id.
- `RemovedNoTracking` — a removed entity leaves no tracking entry on the server.
- `AtMostOneMaster` — for each entity id, at most one map holds a Master.
- `Convergence` — after all queued deltas are delivered and none is pending, master and slave
  versions match in both directions (and no ghost remains).
- `NoDeadlock` — every state has a step.

## Commands
Toolchain note: `mise` was not on PATH, so the pinned TLC jar from the skill was downloaded to
`D:\Projects\BloodStarBound\.tools\tla\tla2tools.jar` (sha256
`936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88`, matches the skill's pin) and the
statechart script's `TLA2TOOLS`/`JAVA` overrides were used with Temurin 17. No install on `C:`.

| Command | Result |
|---|---|
| `sh run-all.sh /tmp/midori/statechart/rerun` (in `.agents/skills/statechart-e220h`) | exit 0; all five configs rechecked, charts regenerated |
| `TLA2TOOLS=... JAVA=... node .../statechart.ts E220h.tla --config E220hReorder.cfg --out out-reorder` | exit 1; 32,065 states; 2 broken rules with shortest paths |
| `TLA2TOOLS=... JAVA=... node .../statechart.ts E220h.tla --config E220hStaleReconnect.cfg --out out-stale` | exit 1; 14,782 states; 2 broken rules with shortest paths |
| `TLA2TOOLS=... JAVA=... node .../statechart.ts E220h.tla --config E220hOrderedStrong.cfg --out out-strong` | exit 0; 4,050 states; all rules hold |

Deliverables in `.agents/skills/statechart-e220h/`:
`E220h.tla`, 6 `.cfg` files, `view-replication.mjs`, `view-roles.mjs`, `view-fault.mjs`,
`charts/{replication,roles,bug-reorder,bug-stale}.mmd`, `reports/*.md`, `run-all.sh`, `README.md`.

Mermaid charts (full text in `charts/`):
- `charts/replication.mmd`: server master Add → Create on the way → Replica in sync → Master ahead →
  Update on the way → Replica in sync; remove/out-of-range → Remove on the way → No entity / Master on server;
  reconnect resets the client mirror and tracking.
- `charts/roles.mmd`: client master Add → Create on the way → Master and slave agree → Update on the way →
  agree → Remove on the way → No entity.
- `charts/bug-reorder.mmd`, `charts/bug-stale.mmd`: shortest fault paths.

## Deferred / risks
- The model confirms the protocol correctness depends on FIFO delivery per connection and on dropping
  stale queued packets at reconnect; neither is enforced by sequence numbers in the C++ handlers read
  (they iterate entities and ignore absent ids/deltas). Actual StarBound transport ordering was not
  verified here.
- WIP has no `removeClient`/`clearWorld` reconnection path yet; adding it should clear tracking and
  queued packets (else the stale-reconnect paths apply).
- Single client, two entity ids, version/messages bounded; multi-client cache sharing
  (`m_netStateCache`), per-client net rules divergence, exceptions and no-rollback, `masterOnly`
  and interpolation delays are abstracted.
- Hidden chart steps (omitted by the view because they stay inside one chart label): 29 in the
  replication chart (e.g. master state change while a create/update is already in flight, reconnect
  from an already-empty mirror); 1 in the roles chart.

## Next step
- ORC: review the two ordered charts and the four fault paths; when wiring E220h reconnection, add
  `wsv_remove_client` / `wcl_clear_world` equivalents and a test that clears tracking/packets on
  disconnect. The model files are in `.agents/skills/statechart-e220h/`.
