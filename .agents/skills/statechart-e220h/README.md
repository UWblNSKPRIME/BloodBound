# E220h — TLA+ model of the world server/client entity lifecycle and net deltas

Model of the E220h contract derived from `coord/reports/E220-T1--rcn-e220h-server--r1.md`,
`--client--r1.md`, `--blood--r1.md`, and the Blood WIP `main.blood:116395-119300`.

## Files

| File | Purpose |
|---|---|
| `E220h.tla` | The model: one server-owned entity id `1` (server master, replicated to the one client as a slave) and one client-owned entity id `-1` (client master, stored on the server as a slave). |
| `OrderedReplication.cfg` | Server-owned path, ordered delivery; chart config (28 states). |
| `OrderedRoles.cfg` | Client-owned path, ordered delivery; chart config (7 states). |
| `E220hOrdered.cfg` | Both paths, bounded (`MaxV=1`, `MaxMsgs=1`, ordered). |
| `E220hOrderedStrong.cfg` | Both paths, larger bound (`MaxV=2`, `MaxMsgs=2`, ordered); 4,050 states. |
| `E220hReorder.cfg` | Both paths with out-of-order channel delivery (`Reorder=TRUE`). |
| `E220hStaleReconnect.cfg` | Both paths with packets kept across reconnect (`StaleReconnect=TRUE`). |
| `view-replication.mjs`, `view-roles.mjs`, `view-fault.mjs` | `--view` modules for the Mermaid charts. |
| `charts/*.mmd` | Generated Mermaid charts. |
| `reports/*.md` | Generated statechart reports (state counts, counterexample paths). |
| `run-all.sh` | Reruns every check and chart into a fresh folder. |

## Operator rules (INVARIANTs)

- `NoUpdateWithoutCreate` — a client never gets an update for an entity it was never sent (and has not yet received) a create for.
- `IdsUnique` — entity ids are unique in each map (`srv`, `cli`, `track`).
- `IdSpaceDisjoint` — server ids are only held as Master on the server and only as Slave on the client; tracking exists only for the server-owned id.
- `RemovedNoTracking` — a removed entity leaves no client tracking entry.
- `AtMostOneMaster` — for each entity id, at most one map (server or client) holds a Master.
- `Convergence` — once all queued deltas are delivered and no current delta is pending, master and slave state (version) match in both directions.
- The tool also checks `NoDeadlock`.

`Next` is a disjunction of named actions: `ServerLocalAdd`, `ServerMasterUpdate`,
`ServerQueueCreate`, `ServerQueueUpdate`, `ServerRemove`, `ServerOutOfRange`,
`DeliverCreate`, `DeliverUpdate`, `DeliverDestroy`, `ClientAddMaster`,
`ClientMasterUpdate`, `ClientRemoveMaster`, `ServerRecvCreate`, `ServerRecvUpdate`,
`ServerRecvDestroy`, `Reconnect`.

## Rerun (one command)

```sh
sh "D:/Projects/BloodStarBound/BloodBound/.agents/skills/statechart-e220h/run-all.sh" /tmp/midori/statechart/rerun
```

Single chart:

```sh
cd "D:/Projects/BloodStarBound/BloodBound/.agents/skills/statechart-e220h"
TLA2TOOLS='D:\Projects\BloodStarBound\.tools\tla\tla2tools.jar' \
JAVA='C:\Program Files\Eclipse Adoptium\jdk-17.0.20.101-hotspot\bin\java.exe' \
node --disable-warning=ExperimentalWarning \
  'C:/Users/freska/.capy/drive/user-hoshino-takanashi/skills/statechart/scripts/statechart.ts' \
  E220h.tla --config OrderedReplication.cfg --view view-replication.mjs --out out-replication
```

`--out` must be new or empty. Toolchain note: `mise` is not on PATH on this machine, so
the pinned TLC jar from the skill (`sha256:936a262061...`) was placed at
`D:\Projects\BloodStarBound\.tools\tla\tla2tools.jar` and the statechart script's
`TLA2TOOLS`/`JAVA` overrides were used with Temurin 17. Nothing was installed on `C:`.

## Results

| Config | States | Rules | Result |
|---|---|---|---|
| `E220hOrdered.cfg` | 196 | all 6 + deadlock | all hold |
| `E220hOrderedStrong.cfg` | 4,050 | all 6 + deadlock | all hold |
| `OrderedReplication.cfg` | 28 | all 6 + deadlock | all hold; 7 chart states, 16 arrows |
| `OrderedRoles.cfg` | 7 | all 6 + deadlock | all hold; 5 chart states, 9 arrows |
| `E220hReorder.cfg` | 32,065 | `Convergence`, `NoUpdateWithoutCreate` break; rest hold | shortest paths 4 and 5 steps |
| `E220hStaleReconnect.cfg` | 14,782 | `Convergence`, `NoUpdateWithoutCreate` break; rest hold | shortest paths 3 and 7 steps |

The ordered run confirms the five operator rules under FIFO delivery per connection.
The two fault configs show the protocol relies on ordered delivery and a clean packet
boundary at reconnect: with reordering, an update delta can arrive before its create
(and an update can arrive before the server has seen the client's create); with packets
kept across reconnect, a fresh session receives stale deltas.

## Model boundary

- One client (`connection 1`) and two entities (server id `1`, client id `-1`); no
  multi-client tracking/caching (`m_netStateCache`) or per-client version divergence.
- Deltas carry the target version; the client applies them blindly when it has the
  entity and records `earlyUpdate` when it does not (matching the client's `forAllEntities`
  loop in `StarWorldClient.cpp:983-989`).
- Exceptions, interpolation delays, tile-entity hooks, `masterOnly`, damage routing,
  packet serialization, and the empty-delta-still-advances-version detail are abstracted
  to the version model.
- `Reconnect` clears the client map, server tracking and (when `StaleReconnect=FALSE`)
  queued packets, modelling `WorldServer::removeClient` / `WorldClient::clearWorld`.
- Hidden chart steps: steps inside one chart label are omitted by the tool (29 in the
  replication chart, 1 in the roles chart): e.g. a master state change while a create
  or update is already in flight, or reconnect from `No entity`.

## Charts

`charts/replication.mmd` (server-owned master replicated to the client):

```mermaid
---
title: "E220h server-owned entity: master replicated to a client"
---
stateDiagram-v2
  state "Legend" as legend {
    lg0: gone
    lg1: server
    lg2: wire
    lg3: replica
  }
  class lg0 tan
  class lg1 blue
  class lg2 orange
  class lg3 teal
  s0: No entity
  s1: Master on server
  s2: Create on the way
  s3: Replica in sync
  s4: Remove on the way
  s5: Master ahead
  s6: Update on the way
  [*] --> s0
  s0 --> s1: server adds a master entity
  s1 --> s0: server removes the entity
  s1 --> s2: server queues a create
  s2 --> s1: client reconnects
  s2 --> s3: client receives the create
  s3 --> s1: client reconnects
  s3 --> s4: entity leaves the client's view or server removes the entity
  s3 --> s5: the master changes state
  s2 --> s5: client receives the create
  s4 --> s1: client drops its copy or client reconnects
  s5 --> s1: client reconnects
  s5 --> s4: entity leaves the client's view or server removes the entity
  s5 --> s6: server queues the update delta
  s4 --> s0: client drops its copy or client reconnects
  s6 --> s1: client reconnects
  s6 --> s3: client applies the delta
  class s0 tan
  class s1 blue
  class s2 orange
  class s3 teal
  class s4 orange
  class s5 teal
  class s6 orange
```

`charts/roles.mmd` (client-owned master stored as a server slave):

```mermaid
---
title: "E220h client-owned entity: local master stored as a server slave"
---
stateDiagram-v2
  state "Legend" as legend {
    lg0: gone
    lg1: wire
    lg2: agree
  }
  class lg0 tan
  class lg1 orange
  class lg2 teal
  s0: No entity
  s1: Create on the way
  s2: Master and slave agree
  s3: Update on the way
  s4: Remove on the way
  [*] --> s0
  s0 --> s1: client adds a local master
  s1 --> s0: client reconnects
  s1 --> s2: server accepts it as a slave
  s2 --> s0: client reconnects
  s2 --> s3: the master changes state
  s2 --> s4: client removes its master
  s3 --> s0: client reconnects
  s3 --> s2: server applies the delta
  s4 --> s0: client reconnects or server removes the slave
  class s0 tan
  class s1 orange
  class s2 teal
  class s3 orange
  class s4 orange
```

`charts/bug-reorder.mmd` and `charts/bug-stale.mmd` show only the shortest fault paths
(out-of-order delivery and stale reconnect) and are in `charts/`.
