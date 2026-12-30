# E222-T1 — midori-ver-drafts — r1

**Verdict: ACCEPT (E222a slice).** The Projectile value core reproduces its hashes, passes `check` and its 15 targeted tests here, and my independent config vector (render layer arithmetic, `animationLoops:false` time-to-live default, damage-poly 1/8 scaling, periodic default, client entity mode, light type) passes against the original formulas.

Verified draft: `/tmp/midori/e222a/parts/impl1.blood` (1,703 lines, SHA-256 `8a7f3c54…11ec`) + `tests1.blood` (1,186 lines, SHA-256 `7637ec17…293a`); probe 119,426 lines = `main.blood` snapshot `85b66d6c…3c9e` (116,537 lines) + parts (probe SHA-256 `ea2befb2…8699`). Hashes and line counts confirmed.

## Read
- Original: `game/StarProjectileDatabase.cpp:75-175`; `game/StarProjectile.cpp:79-140,140-166,404-480,917-967`; `game/StarEntityRenderingTypes.hpp:14-38`, `.cpp:7-45`; `game/StarGameTypes.hpp:111`; `game/interfaces/StarEntity.hpp:14-29`, `.cpp:8-12`.
- Blood (probe): `impl1.blood` `:343-1702` (`prj_read_config` `:535-787`, `prj_new` `:976-1115`, `prj_damage_sources` `:1365-1426`, `prj_update` `:1568-1671`).
- Wiki/reports: `coord/reports/E222-T1--midori-imp-e222--r1.md`, `E222-T1--codex-rcn-17--r1.md`.

## Comparison
| Item | Original | Blood draft | Result |
|---|---|---|---|
| `readConfig` defaults | `StarProjectileDatabase.cpp:75-175` | `prj_read_config` `:535-787` | Match on review: TTL default `animationLoops ? 5.0 : animationCycle` (`:142-146`), `damagePoly.scale(1/8)` (`:95-97`, `TilePixels=8` at `StarGameTypes.hpp:111`), `renderLayer` default `"Projectile"`, `clientEntityMode` default `"ClientMasterAllowed"`, `lightType` default from `pointLight` bool, `scripts` relative to path, `damageKindImage` relative to directory. |
| `parseRenderLayer` | `StarEntityRenderingTypes.cpp:7-45`, `.hpp:14-38` | `prj_parse_render_layer` `:522-529` | Match: `RenderLayerLowerBits = 27`; names CI; `+N`/`-N` offsets; `Projectile` = 11<<27 = 1476395008, `Monster-2` = 12<<27−2 = 1610612734. |
| `ClientEntityMode` map | `StarEntity.cpp:8-12`, `StarEntity.hpp:20-29` | `prj_state` client mode parse | Match: `ClientSlaveOnly`=0, `ClientMasterAllowed`=1, `ClientPresenceMaster`=2. |
| Setup / init / uninit / damageSources / hitOther / update / frames / force regions | `StarProjectile.cpp:79-359,404-514,555-577,878-913,917-967` | `prj_new` `:976-1115`; `prj_init` `:1218-1302`; `prj_damage_sources` `:1365-1426`; `prj_update` `:1568-1671`; `prj_get_frame` `:1469-1487` | Match on the 15 worker tests (f32 widening of `dt` and script `update` argument, sorted `all_types`, periodic repeat/timer, collision branches, frames). |
| Result of test-driven corrections | report §"Test-driven corrections" | `:1513-1671` | Consistent with the original float widths (`dt` f32, `LuaUpdatableComponent::updateDt`). |

## Independent recomputations

My own test `/tmp/midori/ver-drafts/e222a/probe/probe.blood` → `bloodbound.E222a independent config vectors`, derived from `StarProjectileDatabase.cpp:75-175`, `StarEntityRenderingTypes.hpp/.cpp`, `StarGameTypes.hpp:111`, `StarEntity.cpp:8-12`:

| Input | Expected (derived from C++) | Blood actual | Method |
|---|---|---|---|
| config `{projectileName:"vv", image:"i.png", renderLayer:"Monster-2", animationLoops:false, animationCycle:2.5, damagePoly:[[0,0],[8,0],[0,8]], periodicActions:[{time:1.5}], clientEntityMode:"ClientSlaveOnly", lightType:"PointAsSpread", speed:7, bounces:-1, piercing:true}` at `/projectiles/ver/v.projectile` | dir `/projectiles/ver/`, image `/projectiles/ver/i.png`, layer `1610612734`, ttl `2.5`, poly `(0,0),(1,0),(0,1)`, periodic `repeat=true, time=1.5`, client mode `0`, light type `2`, speed `7`, bounces `-1`, piercing `true` | all equal | pass |
| minimal config | layer `1476395008`, ttl `5.0`, client mode `1` | equal | pass |
| `renderLayer:"Projectile+3"` | `1476395011` | equal | pass |

## Commands

All via the lock wrapper; probe `/tmp/midori/ver-drafts/e222a/probe` (worker probe + my independent test).

| Command | Result |
|---|---|
| `check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E222a'` | `listed=0 picked=16 executed=16 passed=16 failed=0 skipped=0 refused=0`, exit 0 (15 worker + 1 independent test) |
| symbol scan of the 148 draft names vs current `main.blood` | 0 collisions; 0 duplicate test titles |

## Deferred / risks
- Non-blocking: the report's own "Divergences worth a VER check" are as stated (query parse cannot hit `Cannot parse '{}' as index`; `color_from_hex` delegates to the existing helper; DB log text approximates `outputException`). None changes behaviour on the 16 tests.
- Worker-deferred items unchanged: E222b (`processAction` dispatch, factory, net), E222c wiring, E222d world/damage-manager integration; callbacks logged via `st.script_log`; assets injected as JSON arguments.

## Next step
ORC may append `parts/impl1.blood` + `parts/tests1.blood` to `main.blood`, run `check`, `-k 'bloodbound.E222a'` (expect 15/15) and the full suite, then schedule E222b.
