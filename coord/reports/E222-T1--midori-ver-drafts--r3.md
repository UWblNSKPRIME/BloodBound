# E222-T1 (E222c) — midori-ver-drafts — r3

**Verdict: ACCEPT.** E222c (`896f0bd`, lines `147294..148340`) is integrated code-identical to the reported draft, its 6 tests pass on the wave-5 snapshot, and the spawn callback and server packet handlers match the original control flow and error texts.

## State verified

- Commit `896f0bd`; LF blob 148,340 lines, SHA-256 `6f9ce759…1430`.
- E222c block `147294..148340` (1,047 lines: impl `147294..147970`, tests `147972..148340`); draft `/tmp/midori/e222c/parts/impl1.blood` (677 lines, `5a9c93c7…f06e`) + `tests1.blood` (369 lines, `821b25db…a7`). Non-comment code lines 922 = 922 identical.

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| `world.spawnProjectile` | `StarWorldLuaBindings.cpp:1181-1201`: `createProjectile(type, params ?: {})`, `setInitialPosition`, `setInitialDirection(direction.value())` (throws when Nothing), `setSourceEntity(source.value(NullEntityId), track)`, `addEntity(projectile, callerConnection)`, return id if `inWorld`; any `StarException` → warn `Could not spawn Projectile of type '{}', exception caught: {}` with `outputException(exception, false)` and `{}` | `prjm_world_spawn_projectile` | Match, including the `InvalidMaybeAccessException` path when the direction is `Nothing` (warn text `(InvalidMaybeAccessException)`) and the Null default for the source id. |
| Incoming `EntityCreatePacket` | `StarWorldServer.cpp:646-665`: id-space check fatal before the try; duplicate → drop + remove(andDie=false); netLoadProjectile → `readNetState(first, 0)` → `init(Slave, clientId)` → add → enableInterp; failures warn `WorldServer: rejected EntityCreate from client {}: {}` | `prjm_handle_entity_create` | Match (statement order and warning channel). |
| Incoming `SpawnEntityPacket` | `:553-564`: `canModify || !(Object || Plant)` gate (a projectile is not tile-gated), load + read(0.0) + `addEntity(entity, clientId)`; errors warn `WorldServer: rejected SpawnEntity from client {}: {}` | `prjm_handle_spawn_entity` | Match. |
| Manager add/remove | `:1144-1153` reserve → init Master → add; `:2625-2647` removeEntity ordering | `prjm_mgr_add`, `prjm_mgr_remove`, `prjm_mgr_drop` | Match; a failing destroy action leaves the instance in the map (destroy throws before the removal in C++). |
| Update pass / timers | `:967-1070`, `:2752-2754`; `StarProjectile.cpp:587-590,734` delayed add | `prjm_mgr_step`, `prjm_mgr_tick_timers`, `prjm_mgr_add_spawn` | Match for the modelled phases (world script/damage phases Deferred). |
| Net state | `StarProjectile.cpp:152-166,985-997` | `prjm_write_net_state`, `prjm_read_net_state`, `prjm_net_states` | Match on the net-group order and JSON net-state form. |

## Commands

| Command | Result |
|---|---|
| `check probe.blood` (`probe_w5`) | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E217c' -k 'bloodbound.E222c'` | `picked=11 executed=11 passed=11 failed=0` (E222c 6/6) |
| block diff vs draft | code lines 922 = 922 identical |

## Deferred (unchanged)

Real entity factory store/load bodies for projectiles beyond the E222b codec, world tile/entity interactions, damage manager, full `WorldServer::update` phases.

## Next step

No change requested for E222c.
