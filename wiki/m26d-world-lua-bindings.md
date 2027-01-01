# M26d — P3a-4 world.* Lua bindings on the lua53x host bridge

Integrated 2027-01-02: `main.blood` 161 719–162 857 (`p3l_*`/`P3l*`/`P3L_*`, 57 definitions, 0 collisions, 4 test blocks `bloodbound.P3l`). Draft `coord/reports/PLAN--midori-imp-p3a4--r1.md`; ORC report `PLAN--orc-p3a4--r1.md`.

- The world context exposes `world.entityQuery`, `world.callScriptedEntity`, `world.setTileProtection`, `world.spawnEntity`, `world.entityExists`, `world.entityPosition`, `world.entityType` over the same host channel the `assets.*` ops use (`_bb.host` → `p3l_host`); an unknown op falls through to `lua53x_host` unchanged. The Lua runtime is the real 5.3; `p3l_run` is the test driver.
- Divergence from the brief, following the original: there is no `world.setTile` or `world.callScripted` — the ported bindings are `world.setTileProtection` (`StarWorldLuaBindings.cpp:433,1328-1333`) and `world.callScriptedEntity` (`:2002-2014`); `world.spawnEntity` is not in the original Lua API (it has spawnMonster/Npc/Item/Stagehand/Projectile/Vehicle) and is bound to `WorldServer::addEntity` (`StarWorldServer.cpp:1144-1153`).

## Deferred / Injected (from the draft)

Injected: entity spec from `p3s_spec_at` plus explicit params (`EntityFactory` deferred), `P3lCtx.scripts` as the entity-script reply seam, `P3lCtx.rng` for `order="random"`, permissions from `WsvClient.admin`/`can_modify`.
Deferred: spawnMonster / spawnNpc / spawnItem / spawnStagehand / spawnProjectile / spawnVehicle and the remaining world ops listed in the draft.

## Gates (blood 0.0.28, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P3l` | 4/4 |
| full suite | 727/727, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
| check-comments / `playable.mjs parts` | 0 findings |
