# E220-T1 · ORC impl r8 · E220f common controllers + Monster

- Дата: 2026-12-28/29 (UTC), исполнитель: orchestrator-01 (ORC, deepseek/deepseek-v4.1-flash-1214-ads) с четырьмя параллельными IMP-саб-агентами (Subagent 2–5). Codex CLI по-прежнему 403.
- Слайс: E220f — общие контроллеры актёров и Monster: `StatSet`/`StatCollection`/`StatusEffectDatabase`, `StatusController`, `MovementController`/`ActorMovementController`, `Monster`/`MonsterDatabase`.
- Источник истины: `OpenStarbound/source/game/StarStatSet.hpp/.cpp`, `StarStatCollection.hpp/.cpp`, `StarStatusTypes.hpp/.cpp`, `StarStatusEffectDatabase.hpp/.cpp`, `StarStatusController.hpp/.cpp`, `StarMovementController.hpp/.cpp`, `StarActorMovementController.hpp/.cpp`, `StarPlatformerAStarTypes.hpp`, `StarGameTimers.hpp/.cpp`, `StarForceRegions.hpp/.cpp`, `StarDamage.hpp/.cpp`, `StarDamageTypes.hpp/.cpp`, `StarDamageManager.hpp/.cpp`, `StarMonster.hpp/.cpp`, `StarMonsterDatabase.hpp/.cpp`, `StarObserverStream.hpp`, `scripting/StarStatusControllerLuaBindings.hpp/.cpp`, `scripting/StarMovementControllerLuaBindings.cpp`, `StarLuaActorMovementComponent.hpp:60-330`, `core/StarPeriodic.hpp`, `core/StarIdMap.hpp`, `core/StarJson.cpp`, `core/StarJsonExtra.cpp`.
- Recon: `%TEMP%/opencode/E220f/recon-controllers.md` (71 КБ) и `recon-monster.md` (74 КБ) от другого агента; исходный черновик `impl1.blood` исправлен ORC (2 синтаксические ошибки `while` в одну строку, 3 необработанных `std.Vec.remove` → пересборка Vec).

## Что сделано

- `main.blood:79878-89530` — реализация (9653 строки): impl1 `mo_*` 79878-80890 (1013 строк), impl2 `stcv_*` 80892-83181 (2290), impl3 `mvc_*`/`amc_*` 83183-85287 (2105), impl4 `mon_*` 85289-89530 (4242).
- `main.blood:89532-94219` — 46 тест-блоков `bloodbound.E220f` (impl1 22, impl2 8, impl3 9, impl4 7). Файл **94 219** строк (было 79 876), SHA256 рабочего дерева `0cc31df86406c1e1d524cde05a5ed8d64f70069d629ebc301744b7b9f663c85a`.
- Документы: `wiki/m15f-controllers-monster.md`, строка плана `wiki/00-plan-modules.md:379`.

### Карта функций (main.blood)

- impl1 (`mo_*`, 74 функции): StatSet/StatCollection (`mo_ss_*`, `mo_sc_*`), JSON статус-эффектов (`mo_json_to_stat_modifier/from_stat_modifier`, `mo_json_to_persistent/from_persistent`, `mo_json_to_ephemeral/from_ephemeral`, строгие `mo_get_str_strict`/`mo_opt_f64_strict`), StatusEffectDatabase (`mo_parse_unique_effect`, `mo_db_*`, `mo_unique_cfg_to_json`), `mo_fmt_f64`.
- impl2 (`stcv_*`, 182 функции): JSON-слой, `StcvCtrl`, `stcv_from_config`, `stcv_disk_store`/`stcv_disk_load`, persistent/ephemeral эффекты, `stcv_tick_master`/`stcv_tick_slave`, damage/handoff, scripts/resources/directives.
- impl3 (`mvc_*` 106 + `amc_*` 75): MovementParameters/ActorMovementParameters/ActorJumpProfile/ActorMovementModifiers, `MvcState`/`mvc_*` (операции, `mvc_tick_master`, `mvc_collision_query`/`mvc_collision_response`), `AmcState`/`amc_*` (`control_*`, `apply_mc_parameters`, `amc_tick_master`, anchor, PathController minimal).
- impl4 (`mon_*`, 264 функции): MonsterDatabase load/parse, `monsterTypes`/`monsterConfig`/`skillInfo`/`skillConfigParameter`/`colorSwap`, merge/choose/produce/variant/random, `readCommonParameters`, `mon_new`/`mon_create_monster`, `diskStore`/`diskLoad`/`diskLoadMonster`, init/uninit/update/knockout/callbacks, damage/query/hit/destroy, interact/chat/nametag, enums/colors/damage JSON/actor params, `mon_flat_hash_order`.

### Тест-блоки (main.blood)

- impl1 (22): 89591-90314 — `statset update modifiers and resources`, `statset add remove errors and groups`, `statcollection config and reset`, `json stat modifier roundtrip and errors`, `json persistent ephemeral roundtrip and errors`, `status effect database add duplicate config`, `boundaries zero negative empty missing`, 15 регрессий (`clear resets group id`, `explicit group id keeps next id`, `duplicate explicit group id`, `set all groups next id`, `consume negative amount fmt`, `missing stat key`, `empty object stat key`, `persistent missing stat key`, `missing effect key`, `duration wrong type`, `duration bool wrong type`, `stat wrong type`, `stat modifier non object`, `effect wrong type`, `effect config null`).
- impl2 (8): 90438-91534 — `status controller config`, `disk store load`, `persistent effects`, `ephemeral effects`, `tick master`, `damage`, `scripts`, `resources and directives`.
- impl3 (9): 91585-92609 — `movement parameters json merge`, `movement controller operations`, `movement tickMaster order`, `actor params jump profile modifiers`, `actor controller controls and applyMCParameters`, `actor tickMaster jump and ground sustain`, `actor tickMaster fly ambulation facing states`, `actor tickMaster anchor and errors`, `collision query response and seam helpers`.
- impl4 (7): 92741-94219 — `monster readCommonParameters defaults overrides errors`, `monster database load merge skills produce random`, `monster ctor diskStore diskLoad`, `monster init uninit update knockout callbacks`, `monster damage query hit destroy`, `monster interact chat nametag damageSources`, `monster hash order enums colors damage json actorparams`.

## Ключевые факты (сверено с C++)

- **StatSet/IdMap** (`StarStatSet.cpp:43-101`, `StarIdMap.hpp:70-125`): `clearStatModifiers` сбрасывает `m_nextId` в 0; `addStatModifierGroup(id, mods)` не двигает `m_nextId` и при существующем id бросает `IdMapException`; `setAllStatModifierGroups` присваивает `IdMap` (`m_nextId=0`) и сравнивает map без учёта порядка; `setStatModifierGroup` с несуществующим id бросает `MapException` (в value-модели — `false`).
- **JSON статус-эффектов** (`StarStatusTypes.cpp:55-129`, `StarJson.cpp:181-252,420-545,1028`): `jsonToStatModifier` строго читает `stat` (`getString`), затем `optFloat` по `baseMultiplier` → `amount` → `effectiveMultiplier`; `jsonToEphemeralStatusEffect` строго читает `effect` и `optFloat("duration")`; `effectConfig` present-null сохраняется как Null (`StarStatusEffectDatabase.cpp:39`).
- **StatusController** (`StarStatusController.cpp:17-133,135-411,484-554,708-904`): порядок конструктора и diskStore/diskLoad, обязательные `statusProperties`/`ephemeralEffects`, 10-тиковый env timer (f32 approach 0.15), ObserverStream лимиты, `toolUsageSuppressed` early-return quirk.
- **MovementController** (`StarMovementController.cpp:11-108,170-475,477-696,861-862`): `bounceFactor` отсутствует в `toJson`; `tickMaster` порядок; `dt*60` множители остаются внутри E219 `mv_*`, в seam передаются `dt_steps` и pre-scaled `maximumPlatformCorrection`.
- **ActorMovementController** (`StarActorMovementController.hpp:15-145,147-360`, `.cpp:11-53,83-253,341-421,579-1062`): `collisionPoly` синоним standing/crouching с приоритетом и fallback при null; `control*` используют `timeStep` предыдущего тика; `controlJumpAnyway` не сбрасывается `movementSuppressed`; при `groundMovement=false` running/walking/crouching сохраняют прошлые значения; anchor-ветка эмулирует virtual `position()`/`rotation()`.
- **Monster** (`StarMonster.cpp:26-111,125-183,229-273,353-430,448-491,851-869`, `StarMonsterDatabase.cpp:17-470`): `isInteractive` = `m_interactive` (NetElement default false); `createMonster` повторно вызывает `readCommonParameters`; `applyDamage` гейт `smashable && inWorld && health>0`, veto `shouldDie`, отложенная смерть, `destroy` drop plan; `diskStore` 14 ключей; `FlatHashTable` порядок итерации воспроизведён `mon_flat_hash_order`.

## Отличия / Deferred / Injected

- **Deferred**: Lua VM (колбэки логируются, ответы инжектируются), ассеты (`/default_movement.config`, `/default_actor_movement.config`, statuseffect/liquid/animationConfig, monster type json, `/quests/quests.config:defaultIndicatorOffset`), мир/коллизии/A* (E219 `mv_*`, `gravity_at`, `liquid_at`, `moving_collision_at`, `force_regions` bounds/effect, `anchor_lookup`, `poly_collision`, `PathController::findPath/move/validateEdge/movingCollision/onGround`), сеть/NetElement/интерполяция, рендер/аудио/частицы/аниматоры, `TreasureDatabase`/`ItemDrop`, AI/Behavior, RNG (`MonRand`/`rand_choice`), `DamageManager` world update, `forEachMovingCollision`.
- **Injected**: `MoStatusDb`, liquid/entity/environment/weather-списки, script replies, movement flags, parent entity id; `MvcCollisionQuery`/`MvcCollisionResult`/`collide`, `gravity_at`, `liquid_at`, `moving_collision_at`, `force_regions`, `anchor_lookup`, `poly_collision`; `MonStatusState`/`MonMoveState`/`MonAnimatorState`/`MonAnimSeam`/`MonTreasureReply`/`MonRand`/`MonAsset`/`MonCtorCtx`/`MonCallSeam`/`MonJsonCallSeam`/`MonBoolSeam`/`MonJsonSeam`/`MonMessageSeam`/`MonUpdateSeam`/`MonDamageReply`.
- **Отличия модели**: f64 вместо f32 везде, кроме env timer; `stcv_` вместо занятого `stc_`; insertion order ключей/категорий; лояльные JSON-аксессоры Movement/Actor (неверный тип → Nothing); отсутствующие Maybe → нейтральные дефолты; `setStatModifierGroup` несуществующий id → `false`; `addStatModifierGroup(id)` дубликат → no-op; `jsonFromStatModifier` `MO_MOD_NONE` → Null; `parseUniqueEffect` без обёртки `Error reading StatusEffect config`; `StatCollection(config)` lenient; `getParameter` ошибка парсинга → def; `handleMessage`/`init`/`uninit`/`onExpire` — модельные записи `script_log`; Monster error texts без `(Type) ` префикса, кроме destroy warnings.

## Изменения в ходе работы

- Другой агент оставил в `%TEMP%/opencode/E220f` recon-отчёты и частичный `impl1.blood` с 2 синтаксическими ошибками и 3 необработанными `std.Vec.remove`; ORC исправил их, затем IMP-саб-агент 5 написал 22 теста и нашёл 15 расхождений impl1 с оригиналом (IdMap-семантика групп, fmt отрицательного amount, строгие JSON-тексты, `effectConfig` present-null). ORC исправил impl1 (группы, `mo_fmt_f64`, `mo_get_str_strict`/`mo_opt_f64_strict`, `effectConfig`) — все 22 теста проходят.
- Параллельные IMP-саб-агенты 2–4 реализовали StatusController (`stcv_*`), Movement/Actor (`mvc_*`/`amc_*`), Monster (`mon_*`) со своими тестами (8/9/7 блоков); ORC собрал общий probe (check ok, 46/46), интегрировал в `main.blood`, прогнал полный gate.

## Гейты

- Probe `%TEMP%/opencode/E220f-orc/sub-combined/probe.blood`: check ok; targeted 46/46.
- Реальный `main.blood` (2026-12-29): `blood check main.blood` → `ok: check` (exit 0); targeted `bloodbound.E220f` → picked=46, executed=46, passed=46, failed=0; full → **439/439** (393 + 46), failed=0; lint → 0 строк `: error lint` (25 627 warning, exit 1 из-за warnings); `blood build --release --opt 2 -o bloodbound.exe` → `ok: built bloodbound.main -> bloodbound.exe` (1 255 424 Б; SHA256 `c007d439696266cb716ef43b4fe868d3f00d3fc1b86dd1720d061d4f24215816` — без изменений, DCE); preview `--workshop D:/Steam/steamapps/workshop/content/211820` → exit 0, `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`.
- `main.blood` SHA256 рабочего дерева `0cc31df86406c1e1d524cde05a5ed8d64f70069d629ebc301744b7b9f663c85a`, 94 219 строк.

## Не сделано / дальше

- **Независимого вердикта нет** — запускается отдельный VER-саб-агент по диапазону 79878-94219 и оригиналу; до ACCEPT E220f не закрыт.
- Следующие волны по recon: E220g (Npc, `StarNpcDatabase.cpp:45-69`, `StarNpc.cpp:104-135`), E220h (роли/net deltas, `StarWorldServer.cpp:658-659,2633-2646`).
