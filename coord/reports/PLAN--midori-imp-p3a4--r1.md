# P3a-4 — midori-imp — r1 (world.* Lua bindings over the lua53x host bridge)

**Verdict: IMP patch proposal (sandbox parts + tests).** Wave P3a-4 of `coord/reports/PLAN--orc-p3--r1.md`:
`world.entityQuery`, `world.callScriptedEntity`, `world.setTileProtection`, `world.spawnEntity` and the
nearest read-only `world.entity*` accessors, dispatched through the same `lua53x_*` host the assets use
(new `_bb` ops) and driven by the real Lua 5.3 VM. `blood check` ok, `bloodbound.P3l` 4/4, 0 collisions,
0 comment findings.

## 1. What / where

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/p3a4/parts/impl1.blood` | 880 | prefix `p3l_` / `P3l*` / `P3L_*`, 57 definitions: context `P3lCtx`, query model `P3lQuery`, JSON readers, query/filter/sort, 7 world ops, host dispatcher `p3l_host`, Lua `world` table `p3l_world_lua`, driver `p3l_run` |
| `/tmp/midori/p3a4/parts/tests1.blood` | 259 | 4 tests `bloodbound.P3l …` + 8 `p3l_t_*` helpers |

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood` (probe 161 718 + 880 +
259 = 162 857 lines against `main.blood` SHA256 `b99e5296471d5f8ae432dbf53b789e54eb605819306acbe83daefb32e5e8deb3`).
No manifest change, no new C file, no repo file touched.

Read: `game/scripting/StarWorldLuaBindings.cpp` (`50-201` `entityQueryImpl`, `204-225` `entityQuery`,
`612-617` registration of `entityExists`/`entityType`/`entityPosition`, `1438-1440`, `1516-1518`,
`1545-1558`, `1328-1333` `ServerWorldCallbacks::setTileProtection`, `433` its registration, `2002-2014`
`WorldEntityCallbacks::callScriptedEntity`, `1100-1210` the spawn family for the warn shape);
`game/StarWorldServer.cpp:1144-1153` (`addEntity`), `:2794-2812` (`connectionHasPermission`);
`game/interfaces/StarEntity.cpp:14-25` (`EntityTypeNames`); `core/StarBiMap.hpp:219-221` (getLeft),
`core/StarLuaConverters.hpp:60-165` (Vec2/Rect/Poly/Line table shapes), `core/StarPoly.hpp:236-239`
(`Polygon(Rect)` vertex order), `core/StarAlgorithm.hpp:231-256` (`sortByComputedValue`),
`core/StarRandom.cpp:90-105` and `core/StarRandom.hpp:210-212` (`shuffle`), `core/StarLua.cpp:1159-1161`
(exception → Lua error with location prefix).

Blood read: `main.blood` E216f `lua53x_h*`/`lua53x_script`/`lua53x_patch_run` (135 344–137 6xx),
`lua53x_prelude` `_bb` table (`host/decode/encode/to_string`), E220h `WsvServer`/`wsv_add_local`/
`wsv_client_index`/`wsv_role_origin`, E220a `EmMap`/`em_query_rect`/`em_ids`/`em_entity`/`em_unique_entity`,
`wgeo_*`/`poly_*`/`rect_*`/`wg_point_diff`, E220c `EF_TYPE_*`/`ef_type_name`/`ef_ci_eq`, P3a-3 `P3sSrv`/
`p3s_srv_add_entity`/`p3s_spec_at`, P3a-1 `P3tGrid`.
Wiki/reports: `coord/reports/PLAN--orc-p3--r1.md`, `wiki/m26c-sector-bring-up.md`,
`wiki/m19p-lua53-c-runtime.md`, `coord/reports/E222-T1--midori-imp-e222c--r1.md`.

### Bridge shape

The bindings ride the E216f coroutine host channel unchanged: the Lua prelude appended after
`lua53x_prelude()` defines a global `world` table whose functions JSON-encode their arguments with
`_bb.encode` and call `_bb.host('world.<op>', arg)`; `_bb.host` is the same `_bb_host` the asset ops use
(it yields `(op, arg)` to `lua53_*_patch_step`). Blood's `p3l_host` is a superset dispatcher: ops starting
with `world.` go to `p3l_dispatch`, everything else falls through to `lua53x_host` unchanged
(`assets.*`, `log`, `json.*`, `rng.*`). `p3l_run(source, ctx)` is the world-script driver (state, doc,
path and chunk `=world` as in `lua53x_patch_run`); it returns the script's JSON result and the mutated
`P3lCtx`. `P3lCtx` carries the server world `P3sSrv`, the `WorldCaller` connection, an injected `RandSrc`,
the script-result seam and the warn/call logs.

### world.* functions and their texts

| Function | Original | Behaviour | Errors / nil |
|---|---|---|---|
| `world.entityQuery(pos1, pos2orRadius, options)` | `StarWorldLuaBindings.cpp:50-225` | sets `rect = {x0,y0,x1,y1}` or `center`+`radius` on the options (as the original mutates the options table); `includedTypes` (`mobile` = Player/Monster/Npc/Projectile/ItemDrop/PlantDrop/Vehicle, `creature` = Player/Monster/Npc, else an EntityType name), `withoutEntityId`, `callScript`/`callScriptArgs`/`callScriptResult`, `line`, `poly`, `rect`, `radius`+`center`, `boundMode` (`MetaBoundBox`/`CollisionArea` default/`Position`), `order` (`nearest`/`random`); returns 1-based array of ids | `Cannot call get with key on Json type <T>, must be Object type`; `Error converting LuaValue to type '<EntityId|LuaTable|String|Line2F|PolyF|RectF|float>'`; `(InvalidMaybeAccessException)` for an unknown type name or boundMode; `No such key in Json::get("center")` for radius without centre; `(StarException) Unsupported query order <order>` |
| `world.callScriptedEntity(entityId, function, ...args)` | `:2002-2014` | missing entity → error; non-Master → nil; caller without Interact while the entity origin has it → nil; else the script result from the seam (`P3lCtx.scripts`, keyed by entity+function), recorded in `P3lCtx.calls` | `(StarException) Entity <id> does not exist`; nil when not a Master, denied, or no script result |
| `world.setTileProtection(dungeonId, protected)` | `:1328-1333` + `StarWorldServer.cpp:2794-2812` | no Build permission → silent no-op; else add/remove the dungeon id in `P3sSrv.protected_ids` (sorted set) | `No such key in Json::get("dungeon"|"protect")` only on a malformed request |
| `world.spawnEntity(typeName, position, params)` | `addEntity` `StarWorldServer.cpp:1144-1153` (no such Lua binding in the original; see Divergence) | type name → `EF_TYPE_*` (`ef_ci_eq`), default spec from `p3s_spec_at`, optional params `boundBox`, `uniqueId`, `clientEntityMode`, `masterOnly`, `shouldDestroy`; added with `p3s_srv_add_entity(..., caller, 0)`; returns the id or nil | warn `Could not spawn Entity of type '<t>', exception caught: <(InvalidMaybeAccessException)|(EntityMapException) …>`; nil |
| `world.entityExists(id)` | `:612,1516-1518` | bool | `No such key in Json::get("id")` on a malformed request |
| `world.entityPosition(id)` | `:617,1551-1558` | `{x, y}` or nil | same |
| `world.entityType(id)` | `:616,1545-1549` | `EntityTypeNames` name or nil | same |
| Lua shim argument checks | `LuaConverter<Vector<T,N>>` | position argument must be a 2-number array | `Error converting LuaValue to type 'Vec2F'` |

Host errors surface in Lua through `_bb.host`'s `error(res)`, so the Lua message carries the standard
`world:<line>: ` prefix, the same prefix `printException` produces for C++ callbacks (`StarLua.cpp:1159-1161`).

## 2. Comparison

| Item | Original | Blood (`impl1.blood`) | Result |
|---|---|---|---|
| query geometry | `world->query/lineQuery/forAllEntities` + `geometry().*Intersects*` | `em_query_rect`/`em_ids` candidates, `wgeo_*` filters | equal; candidates are a bounding-box superset, the exact predicate is the original one |
| boundBox | `collisionArea ?? metaBoundBox` | `EmEntity` metaBoundBox (collisionArea absent in E220h) | equal fallback |
| `includedTypes` | Set<EntityType>, `mobile`/`creature` aliases | same sets over `EF_TYPE_*` | equal |
| `callScript` filter | `scriptedEntity && isMaster()`, result == `callScriptResult` (default true) | `wsv_ent_is_master` + script seam equality (`star_json_equal`) | equal over the seam |
| `order="nearest"` | `sortByComputedValue(geometry().diff(pos, nearest).magnitude())` | stable insertion sort on `v2_mag(wg_point_diff(g, pos, target))`; target line.mn / poly centre / rect centre / radius centre / (0,0) | equal keys, ties keep discovery order |
| `order="random"` | `Random::shuffle` (std::shuffle over `randu64`) | Fisher–Yates over the injected `RandSrc` | Divergence |
| `callScriptedEntity` | `as<ScriptedEntity>` → `isMaster` → Interact vs origin Interact → `callScript` | entity lookup → master → permission pair → seam result, call logged | equal |
| `setTileProtection` | Build permission, `Set<DungeonId>` | permission + sorted `protected_ids` | equal |
| spawn | `spawnMonster/Npc/Item/Stagehand/Projectile/Vehicle` → `addEntity(entity, callerConnection)` | generic `world.spawnEntity` → `p3s_srv_add_entity(spec, caller, 0)` | Divergence (name) + Injected spec seam |
| permissions | `connectionHasPermission` (server/unknown → true; admin/build → true) | same rule over `WsvClient.admin/can_modify` | equal for the P3a-3 permission record |

## 3. Independent vectors (`parts/tests1.blood`)

World: 64×64, boat start (16,16), entities 1 monster (5,5), 2 npc (9,5), 3 monster (20,5), 4 player (2,2)
(spec boxes from `p3s_spec_at`: −0.4,0 .. 0.4,1.8).

| Test | Input | Expected | Blood actual |
|---|---|---|---|
| `P3l entityQuery options` | radius 100 at (0,0); radius 2.5 at (5,5); rect {4,4}-{10,6}; `includedTypes` monster/creature/mobile; `withoutEntityId=1`; `order=nearest`; `boundMode=Position` radius 4.5; `boundMode=MetaBoundBox` radius 0.5; `callScript=isActive` (result true/false) | all [1,2,3,4]; near [1]; rect [1,2]; monster [1,3]; creature and mobile [1,2,3,4]; without [2,3,4]; nearest [4,1,2,3]; posnear [1,2,4]; meta [1]; callScript [1] and result=false [3]; exists true/false; position [5,5] / nil; type "monster" / nil; bad order/boundMode/type texts; `order="random"` is a permutation of [1,2,3,4] | matches |
| `P3l spawn entity and tile protection` | caller client 1 (build), spawn monster (10,20), npc (12,20) with uniqueId/boundBox/masterOnly, unknown type `blob`, `setTileProtection(7,true)`, `(3,true)`, `(7,false)`; then caller client 2 (no build) `setTileProtection(9,true)` | ids 1 and 2; `blob` nil with warn `Could not spawn Entity of type 'blob', exception caught: (InvalidMaybeAccessException)`; type "monster"; position [10,20]; protected [3]; 2 entities, origin of id 1 = connection 1; unique "npc-a" box (−1,−1,1,2) masterOnly; second run leaves protected [3] and entityExists(1) true | matches |
| `P3l callScriptedEntity and permissions` | entities 1 (origin server), 2 (origin client 1, build), 3 (origin client 2, no build), slave −65536 (origin client 1); scripts `greet` = "hello"/1/2; caller 1 then caller 2 | caller 1: `greet(1,'hi',2)` = "hello", unknown function nil, slave nil, id 42 error `(StarException) Entity 42 does not exist`; calls `1:greet:["hi",2]`, `1:other:[]`; caller 2: ids 1 and 2 denied (origin has Interact) → nil, id 3 = 2, one recorded call `3:greet:[]` | matches |
| `P3l world bindings share the lua53x host bridge` | one script mixing `assets.exists`, `sb.jsonMerge/jsonEqual/logInfo`, `world.entityQuery`, `world.spawnEntity('object')` | `assets.exists('/missing.config')` false, merge `{a:1,b:2}` equal true, log ok, query [1] then after spawn [1,2], id 2, 0 warns | matches |

## 4. Commands (probe `/tmp/midori/p3a4/probe/`, lock wrapper, compiler 0.0.28)

Probe: `probe.blood` = `main.blood` (161 718 lines) + `impl1.blood` + `tests1.blood`; `package.blood`,
`workspace.blood`, `pkg/`, `vendor/` copied from the repo, one `.blood` at the probe root.

```bash
cd /tmp/midori/p3a4/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe"
bash $B "$C" check probe.blood                                    # ok: check
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy \
  bash $B "$C" test --engine native probe.blood -k 'bloodbound.P3l'  # 4/4
bun D:/Projects/BloodStarBound/BloodBound/scripts/check-comments.mjs <impl1> <tests1>  # 0 findings
bun D:/Projects/BloodStarBound/BloodBound/scripts/playable.mjs parts <impl1> <tests1>  # ok / ok
grep -cE "p3l_|P3l|P3L_" main.blood                                # 0
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` |
| targeted `bloodbound.P3l` | 4/4 passed, failed=0 |
| collisions `p3l_|P3l|P3L_` in `main.blood` | 0 (impl 57 defs, tests 6 defs, no impl/tests overlap) |
| `check-comments.mjs` on both parts | 0 findings |
| `playable.mjs parts` | ok / ok |

No full suite, no lint, no release build (ORC runs them on integration). Tests are silent: no window, no
audio, the Lua runtime is in-process and the world is value/queue based.

Parts SHA256: impl `07fe4b20a80b0be77b774ec935ebaad62bfb99d37129d819acffbd7656c2cf9a` (880 lines),
tests `36de1c6cc6ad41d12a0021aa0adeb57740ea0d1283cc41c545489e9bad049e07` (259 lines).

## 5. Deferred / Injected / Divergence

- **Naming vs the brief** (Divergence): the original has no `world.setTile` and no `world.callScripted`;
  the bindings ported under the original names are `world.setTileProtection` (`StarWorldLuaBindings.cpp:433,
  1328-1333`) and `world.callScriptedEntity` (`:2002-2014`). `world.spawnEntity` does not exist in the
  original Lua surface at all (it exposes `spawnMonster/Npc/Item/Stagehand/Projectile/Vehicle`); it is
  bound here to the server spawn path (`StarWorldServer.cpp:1144-1153`) named by the P3a plan.
- **Injected**: the entity spec for `spawnEntity` comes from P3a-3's `p3s_spec_at` plus explicit params
  (EntityFactory and the species/item databases are deferred); `P3lCtx.scripts` is the entity script seam
  (`callScript` answers are supplied by the caller, no per-entity Lua VM); `P3lCtx.rng` seeds `order="random"`;
  `P3lCtx.caller` is the `WorldCaller` connection; the permission model reads `WsvClient.admin/can_modify`
  (one build flag for all permissions, as P3a-3 sets the WorldStart flags).
- **Deferred**: `world.spawnMonster/spawnNpc/spawnItem/spawnTreasure/spawnStagehand/spawnVehicle/spawnProjectile`
  Lua names (databases/EntityFactory), the `monsterQuery/npcQuery/objectQuery/itemDropQuery/playerQuery/
  loungeableQuery/*LineQuery` variants and their object/orientation filters, `world.entity*` beyond
  exists/position/type (`entityHealth`, `entityDamageTeam`, `entityHandItem`, container and lounge calls,
  `sendEntityMessage`, `findUniqueEntity`), `Entity::collisionArea` (bound mode falls back to the meta box
  for every entity), the real Lua 5.3 `std::shuffle` distribution, `world.properties`/`getProperty`/
  `setProperty` and area/terrain functions, and running these bindings from an actual entity script
  context (P3a-4 drives the bridge directly with `p3l_run`).
- **Risks**: `p3l_run` is a driver (it builds an empty `LiveAssets`); production wiring must pass the real
  assets to `p3l_host`. `entityQuery` candidate order follows `EmMap.entries`, so unordered results depend
  on insertion order where the original uses the sector hash.

## 6. Next step

ORC (BLOO-2): append `parts/impl1.blood` then `parts/tests1.blood` to `main.blood` (append-only, zero
`p3l_/P3l/P3L_` collisions on snapshot `b99e5296…`, 161 718 lines), run `check`, `test -k 'bloodbound.P3l'`,
full `test`, `lint`, release build/preview. After that the scripts of the world context can be pointed at
the world's own Lua VM and the entity-script seam replaced by the real per-entity script context.
