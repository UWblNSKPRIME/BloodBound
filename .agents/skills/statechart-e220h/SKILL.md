---
name: statechart-e220h
description: "Use when asked to re-run or update the TLA+/TLC statechart model of the E220h world server/client entity lifecycle and net deltas (local add, master/slave roles, tracked clients, create/update/remove deltas, reconnection, out-of-order delivery), or to inspect its invariants, shortest bug paths, and Mermaid charts."
---

# Statechart E220h

TLA+ model, TLC configs, views, and Mermaid charts for the E220h world entity lifecycle and net deltas. The model lives in `E220h.tla`; the operator rules are the `INVARIANT`s `NoUpdateWithoutCreate`, `IdsUnique`, `IdSpaceDisjoint`, `RemovedNoTracking`, `AtMostOneMaster`, and `Convergence`. `Next` is a disjunction of named actions (`ServerLocalAdd`, `ServerQueueCreate`, `ServerQueueUpdate`, `ServerRemove`, `ServerOutOfRange`, `DeliverCreate`, `DeliverUpdate`, `DeliverDestroy`, `ClientAddMaster`, `ClientMasterUpdate`, `ClientRemoveMaster`, `ServerRecvCreate`, `ServerRecvUpdate`, `ServerRecvDestroy`, `Reconnect`).

## Rerun

From `BloodBound/.agents/skills/statechart-e220h`:

```sh
sh run-all.sh /tmp/midori/statechart/rerun
```

`run-all.sh` runs six TLC checks and regenerates all charts into a fresh output folder. The ordered
configs exit 0 (all rules hold); the two fault configs (`E220hReorder.cfg`,
`E220hStaleReconnect.cfg`) exit 1 by design because they report the shortest counterexamples for
`NoUpdateWithoutCreate` and `Convergence`.

Toolchain: `mise` is not on PATH on this machine; the pinned TLC jar is at
`D:\Projects\BloodStarBound\.tools\tla\tla2tools.jar`, and the script uses the statechart tool's
`TLA2TOOLS`/`JAVA` overrides with Temurin 17. `run-all.sh` converts a POSIX `/tmp/...` path to a
Windows-resolvable one for Node.

## Files

- `E220h.tla` — spec; `*.cfg` — ordered/fault/chart configs; `view-*.mjs` — `--view` modules.
- `charts/replication.mmd`, `charts/roles.mmd`, `charts/bug-reorder.mmd`, `charts/bug-stale.mmd`.
- `reports/*.md` — tool reports (state counts, counterexample paths).
- `README.md` — model boundary, invariant wording, results table, and single-chart commands.

## Notes

- Correctness holds for ordered delivery per connection; out-of-order delivery and stale packets across
  reconnect break `NoUpdateWithoutCreate` and `Convergence`.
- The Blood E220h WIP still lacks the `removeClient`/`clearWorld` reconnection path; the model shows
  what must be cleared (client map, server tracking, queued packets).
- Integration check (2026-12-31, `main.blood` at HEAD `db25684`, E220h landed in `6d31704`): the
  integrated `wsv_*`/`wcl_*` core still has no `removeClient`/`clearWorld` equivalent (no
  `wsv_remove_client`/`wcl_clear*` function), so the model's `Reconnect` action describes the
  original C++ API, not yet Blood code. `EntDelta` carries only `entity_id` and `delta` (no wire
  version; `StarWorldClient.cpp:981-989` also applies deltas blindly), so nothing in the protocol
  rejects a stale or out-of-order delta; the fault counterexamples remain real risks. The Blood
  client's `wcl_handle_entity_update_set` scans existing entities and silently drops a delta for an
  unknown id, which matches the C++ `forAllEntities` loop and the model's `DeliverUpdate` branch.
