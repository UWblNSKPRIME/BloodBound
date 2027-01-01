# P3a-4 — midori-ver-drafts — r1 (world.* Lua bindings on the lua53x host bridge)

**Verdict: ACCEPT.** The P3l block appended at `d001864` is code-identical to the author draft, append-only in `main.blood`, the 4 `bloodbound.P3l` tests pass on a probe of the committed blob, and the full suite is 727/727 headless. The binding set follows the original `StarWorldLuaBindings.cpp` (with the brief's `world.setTile`/`world.callScripted` correctly replaced by the real `setTileProtection`/`callScriptedEntity`), and the `world.*` ops share the `lua53x` host channel without disturbing the `assets.*` path.

## State verified

- Commit `d001864`; LF blob `ba4e31b39c1ef97692a026738ad310ebdaf1b0800a785efb0af6d9251351362a`, 162,857 lines (ORC's LF hash `ba4e31b3…`; `d7c2e99a…` is the CRLF copy).
- Block `161719..162857` (1,139 lines; 1,078 non-comment code lines: impl `161719..162598`, tests `162599..162857`) equals `/tmp/midori/p3a4/parts/impl1.blood` + `tests1.blood`; `git diff 33b8365 d001864 -- main.blood` = 1,139 insertions, 0 deletions; `package.blood` / `vendor/` untouched.
- 63 declarations, each defined once, 0 collisions with the preceding text.
- 4 tests: entityQuery options; spawn entity and tile protection; callScriptedEntity and permissions; world bindings share the lua53x host bridge.

## Commands (all `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe of the committed blob)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P3l'` | `ok listed=0 picked=4 executed=4 passed=4 failed=0 skipped=0 refused=0` |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=727 executed=727 passed=727 failed=0 skipped=0 refused=0` |

**Environment note for ORC / the Captain:** the default slot cache on `D:` could not be used during this pass — `D:` was reported 100% full (`No space left on device` opening `D:\Projects\BloodStarBound\.blood-cache-slots\slot1\...\*.lock`). All three runs above used `BLOOD_CACHE_DIR=C:\Users\freska\AppData\Local\Temp\midori\blood-cache-ver` through the same lock wrapper (the wrapper respects a pre-set `BLOOD_CACHE_DIR`). Freeing space on `D:` is needed for the next waves.

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| `world.setTileProtection(dungeon, protect)` | `StarWorldLuaBindings.cpp:433,1328-1333`: requires `WorldPermissionType::Build`, otherwise silently returns; sets the dungeon protection | `p3l_set_tile_protection` → `p3l_protect_ids` | Match (quiet no-op without Build; missing `dungeon`/`protect` keys produce the `Json::get` message). |
| `world.callScriptedEntity(id, func, args…)` | `:2002-2014`: `as<ScriptedEntity>` else `StarException` `Entity <id> does not exist`; non-Master → null; caller without Interact cannot call an Interact entity → null | `p3l_call_scripted` | Match; the script answer comes from the injected `P3lCtx.scripts` seam. |
| `world.entityQuery` | `:50-225` entity callback (`entityQuery` options: type filters, area shapes, without, callScript, order) | `p3l_parse_query`, `p3l_query_keep`, `p3l_order_ids`, `p3l_entity_query` | Match for the modelled options; test 1 covers the option set. |
| `world.entityExists` / `entityPosition` / `entityType` | entity callbacks in the same file | `p3l_entity_exists`, `p3l_entity_position`, `p3l_entity_type` | Match. |
| `world.spawnEntity` | not in the original Lua API; mapped to `WorldServer::addEntity` `StarWorldServer.cpp:1144-1153` and `StarEntity.cpp:14-25` | `p3l_spawn_entity` → `p3s_srv_add_entity` | Match as a documented binding choice; spec from `p3s_spec_at` plus explicit params. |
| Host channel | — | `p3l_host`: any `world.*` op → `p3l_dispatch`; everything else falls through to `lua53x_host` unchanged; `p3l_world_lua` / `p3l_run` drive a real Lua 5.3 context | Match; test 4 exercises `assets.*` and `world.*` through the same bridge. |

## Injected / Deferred (as reported, confirmed in the block header)

- Injected: entity spec from `p3s_spec_at` + explicit params (`EntityFactory` deferred), `P3lCtx.scripts` as the entity-script answer seam, `P3lCtx.rng` for `order="random"`, permissions from `WsvClient.admin`/`can_modify`.
- Deferred: `spawnMonster`/`Npc`/`Item`/`Stagehand`/`Projectile`/`Vehicle` and the remaining `world.*` ops listed in the author report.

## Notes (non-blocking)

- The Lua runtime is a real 5.3 via the existing FFI shim; no window, device or file is touched; tests ran under the dummy drivers.
- Not re-run by me: lint, release build, preview, `check-comments`.

## Next step

No change requested for P3a-4.
