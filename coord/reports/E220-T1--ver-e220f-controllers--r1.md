# E220-T1 — ver-e220f-controllers — r1

**Вердикт: BLOCKERS (B2).** По части A (`impl1` `mo_*` + `impl2` `stcv_*` + 30 тест-блоков `89591-91534`) найдено 2 реальных расхождения поведения с OpenStarbound: `stcv_get_def` ошибочно подменяет явный JSON `null` на `def` (ломает `primaryScriptSources: null` и `knockbackMomentum: null`; тест `91531-91533` закрепляет баг) и `mo_f64_clamp` расходится с `Star::clamp` при инвертированных границах (`maxValue < 0`). Остальные заявленные отклонения (IdMap/lenient/f64/`stcv_`) соответствуют `wiki/m15f-controllers-monster.md` и `coord/reports/E220-T1--orc-impl--r8.md`.

Проверенный снимок: HEAD `e03761d251764efbb86d75198b8bbe88cdd8378f`, рабочее дерево чистое, 94 219 строк (по `Get-Content`), SHA256 рабочего дерева `0cc31df86406c1e1d524cde05a5ed8d64f70069d629ebc301744b7b9f663c85a`. Проверенные диапазоны `main.blood`: `impl1` `79878-80890`, `impl2` `80892-83181`, тесты `89532-91534` (30 тест-блоков: 22 `impl1` в `89591-90314`, 8 `impl2` в `90438-91534`). Команды `blood.exe`/сборки/тестов/линта не запускались.

## Прочитано

- Оригинал C++ (`D:\Projects\BloodStarBound\OpenStarbound\source`):
  - `game/StarStatSet.hpp:1-150`, `game/StarStatSet.cpp:1-339`;
  - `game/StarStatCollection.hpp:1-67`, `game/StarStatCollection.cpp:1-189`;
  - `game/StarStatusTypes.hpp:1-89`, `game/StarStatusTypes.cpp:1-131`;
  - `game/StarStatusEffectDatabase.hpp:1-45`, `game/StarStatusEffectDatabase.cpp:1-70`;
  - `game/StarStatusController.hpp:1-244`, `game/StarStatusController.cpp:1-906`;
  - `core/StarObserverStream.hpp:1-95`;
  - `game/StarDamage.hpp:1-121`, `game/StarDamage.cpp:1-311`;
  - `game/StarDamageManager.hpp:1-96`, `game/StarDamageManager.cpp:1-264`;
  - `game/StarDamageTypes.hpp:1-58`, `game/StarDamageTypes.cpp:1-100`;
  - `game/StarGameTimers.hpp:1-74`, `game/StarGameTimers.cpp:1-162`;
  - `game/StarGameTypes.hpp:1-160`, `game/StarGameTypes.cpp:1-100`;
  - `core/StarPeriodic.hpp:1-95`;
  - `core/StarJson.hpp:244-247`, `core/StarJson.cpp:170-260,420-660,1005-1040`;
  - `core/StarJsonExtra.cpp:280-330`;
  - `core/StarIdMap.hpp:55-135`;
  - `core/StarMathCommon.hpp:145-170,279-287`;
  - `core/StarDirectives.cpp:330-375`;
  - `game/scripting/StarLuaComponents.hpp:310-425`;
  - `game/scripting/StarStatusControllerLuaBindings.cpp:1-271`;
  - `game/StarMonster.cpp:245-280`, `game/StarPlayer.cpp:580-615`, `game/StarNpc.cpp:335-370`.
- Blood: `main.blood:79878-80890` (`impl1` `mo_*`), `80892-83181` (`impl2` `stcv_*`), `89532-91534` (тесты `impl1` + `impl2`); вспомогательные функции `3425-3470` (`team_can_damage`, `damage_type_name`, `hit_type_name`), `7608-7665` (`star_json_type_name`, `star_json_opt_*`), `8425-8495` (`jp_parse_query`, `jp_find`), `74120-74150` (`ef_ci_eq`), `76660-76745` (`oj_get*`, `oj_asset_relative`).
- Документация/шаблон: `coord/reports/E220-T1--ver-e220e--r2.md`, `wiki/m15f-controllers-monster.md`, `coord/reports/E220-T1--orc-impl--r8.md`.

## Сверка

| Блок | Оригинал C++ | Blood | Результат |
|---|---|---|---|
| **1. StatSet** (`add/remove/base/update/groups/resources`) | `StarStatSet.cpp:6-339`, `StarIdMap.hpp:55-135`, `StarMathCommon.hpp:150-152` | `main.blood:79975-80541` | Порядок проходов `update`, `consumeResource` (вкл. `fmt` `-1` и опечатку `setResourcePersentage`), `clearStatModifiers`/`add(id)`/`setAllStatModifierGroups` совпадают; **B2**: `mo_f64_clamp` при `hi < lo`. Задокументированные отличия: `setStatModifierGroup` несуществующего id → `false`, `addStatModifierGroup(id)` дубликат → no-op, f64 вместо f32 |
| **1. StatCollection** (`config/reset`) | `StarStatCollection.cpp:8-189` | `main.blood:80543-80666` (`mo_sc_*`), `81735-81782` (`stcv_sc_from_config`) | `mo_sc_from_config` — задокументированный lenient-вариант (примечание: при `initialPercentage` без max всё равно кладёт `is_pct: true` в `defaults`, поэтому последующий `resetResource` вернёт ошибку `setResourcePersentage`); `stcv_sc_from_config` валидирует строго и совпадает с C++ |
| **1. StatusTypes JSON** | `StarStatusTypes.cpp:55-129`, `StarJson.cpp:170-260,426-430,534-540,1025-1033` | `main.blood:80667-80775` (`mo_json_*`), `81170-81240` (`stcv_json_*`) | Порядок `stat` → `baseMultiplier` → `amount` → `effectiveMultiplier`, тексты ошибок verbatim, `effect` + `optFloat("duration")`, `duration: null` в `jsonFromEphemeral` совпадают. Задокументированное отличие: `mo_json_from_stat_modifier` для `MO_MOD_NONE` → `Null` |
| **1. StatusEffectDatabase** | `StarStatusEffectDatabase.cpp:8-68` | `main.blood:80776-80890` | Дубликаты/missing тексты verbatim, `effectConfig` present-null сохраняется как `Null`, `mo_unique_cfg_to_json` совпадает (10 ключей, без `includeBack`). `mo_parse_unique_effect` lenient (без обязательного `name`, `scripts: null` → `[]`, без обёртки `Error reading StatusEffect config` — обёртка задокументирована; детали `name`/`scripts: null` стоит уточнить в wiki) |
| **2. JSON-слой `stcv_*`** | `StarJson.cpp:170-260,426-600,1016-1033`, `StarJsonExtra.cpp:289-294` | `main.blood:80910-81170` | **B1**: `stcv_get_def` (`81016-81024`) ошибочно подменяет явный `Null` на `def` вопреки `StarJson.cpp:464-468`. Остальные `stcv_get_*_def` (`float/bool/uint/int/str/obj`) и `stcv_opt*` корректны |
| **2. Damage / Team / ObserverStream** | `StarDamage.cpp:185-281`, `StarDamageTypes.cpp:5-98`, `StarObserverStream.hpp:46-93` | `main.blood:81241-81630` | Матрица `team_can_damage` (`3427-3442`), `DamageNotification` (8 обязательных ключей), `ObserverStream` (`limit=0` немедленно отбрасывает — соответствует коду C++, не комментарию) совпадают. **B1** затрагивает `knockbackMomentum: null` в `stcv_dr_from_json` (`81384-81387`) |
| **2. StatusController ctor / props / diskStore / diskLoad** | `StarStatusController.cpp:17-143` | `main.blood:81790-81900,82985-83106` | Порядок чтения, дефолты (`0.15`, `1`, `120`), `primaryAnimationIncludeBack` только при наличии `primaryAnimationConfig`, ключи и порядок `diskStore`/`diskLoad`, `isResource`-гейт в `diskLoad` совпадают. **B1** затрагивает `primaryScriptSources: null` в `stcv_from_config` (`81819-81822`) |
| **2. Persistent / Ephemeral / Unique effects** | `StarStatusController.cpp:234-363,708-790` | `main.blood:81955-82265` | Ленивая группа, дедуп uniques, переопределение ephemeral персистентным (сброс `duration`), удаление неизвестных с warning, refresh/source/maxDuration, eager `defaultUniqueEffectDuration`, `blockingStat`/`statusImmunity` совпадают. Задокументировано: `removeUniqueEffect` отсутствующего — no-op; `addUniqueEffect` на существующем заменяет запись (недостижимо через обычные обёртки) |
| **2. tickMaster / tickSlave / Periodic / GameTimer / Directives** | `StarStatusController.cpp:484-554`, `StarGameTimers.cpp:7-46`, `StarGameTypes.cpp:6`, `StarPeriodic.hpp:9-48`, `StarLuaComponents.hpp:316-411`, `StarDirectives.cpp:359-367` | `main.blood:82700-82984` | Порядок тика (stats → streams → strict liquid → 10-тиковый `f32` env timer `0.15f` → entities/env/weather → primary/unique update + decay → expire/immunity/blocking → parentDirectives), `tickSlave` = `update(0)`, `Periodic` до `init`, `DirectivesGroup` `?`-склейка совпадают |
| **2. Урон / handoff / DamageManager / скрипты / Lua-контракт** | `StarStatusController.cpp:373-442,616-621,792-904`, `StarMonster.cpp:250-273`, `StarPlayer.cpp:582-587`, `StarNpc.cpp:341-362`, `StarDamageManager.cpp:118-149`, `StarStatusControllerLuaBindings.cpp:8-90` | `main.blood:82274-82775,83107-83181` | `applySelfDamageRequest` задваивает `recentDamageTaken`; `sourceEntity` (`None`→parent, `0`→`None`); `toolUsageSuppressed` early-return quirk; `notifyResourceConsumed` только при `consumed`; handoff Monster/Player/Npc и `DamageManager` plan/route совпадают; списки имён колбэков 39 (`status`) и 12 (`effect`) совпадают 1:1 по именам и порядку |
| **3. Тесты `89532-91534` (30 блоков)** | — | `main.blood:89591-91534` | Тесты не тавтологичны, проверяют точные тексты ошибок и контрпримеры (вкл. 15 регрессий `impl1` и квирки `ObserverStream limit=0`, `applySelfDamageRequest`, `toolUsageSuppressed`). **Но**: тест `91531-91533` закрепляет баг **B1** (`primaryScriptSources: null`), а `90178-90183` (`maxValue = -5`) не тестирует `setResourceValue(-1)` (**B2**) |

## Независимые пересчёты

| № | Вход (тест/сценарий) | Ожидание C++ (ручной пересчёт) | Факт Blood (по коду) | Статус |
|---|---|---|---|---|
| 1 | `power` base=200; mods: `base*1.1`, `+50`, `eff*1.1`, `eff*1.2` (`89592-89601`) | `bm = 200 + (1.1-1)*200 + 50 = 270`; `eff = 270 * 1.1 * 1.2 = 356.4` (`StarStatSet.cpp:228-261`) | `356.4` (тест `t1_near(..., 356.4)`) | Совпало |
| 2 | `hp` base=200; `base*0.0`, `base*2.0`, затем `eff*0.0` (`89603-89608`) | `bm = 200 + (-200) + 200 = 200`; с `eff*0.0` → `0.0` (`StarStatSet.cpp:237-259`) | `200.0`, затем `0.0` | Совпало |
| 3 | `ghost` без base; `base*2.0`, `+7.0`, `eff*3.0` (`89610-89616`) | `base=0`; `bm = 0 + 1*0 + 7 = 7`; `eff = 7 * 3 = 21.0` (`StarStatSet.cpp:237-259`) | `21.0` | Совпало |
| 4 | `healthMax=100`, `health=40`; `healthMax`→`150`; `health=150`; `healthMax`→`200` (`89620-89635`) | `40 * 150 / 100 = 60`; `150 >= 150` → `200.0` (`StarStatSet.cpp:278-283`) | `60.0`, затем `200.0` | Совпало |
| 5 | `add_group` → `0`, `clear_modifiers`, `add_group`; `add_group_with_id(5)`, `add_group` (`90215-90231`) | `clear` сбрасывает `m_nextId=0` → `0`; `add(5)` не двигает `m_nextId` → `0` (`StarIdMap.hpp:90-118`) | `0`, `0` | Совпало |
| 6 | `setAllStatModifierGroups({0,1})` после 5 групп (`nextId=5`), затем `add_group` (`90243-90258`) | Новый `IdMap` с `m_nextId=0`, пропускает занятые `0,1` → `2` (`StarStatCollection.cpp:166-170`, `StarIdMap.hpp:95-99`) | `2` | Совпало |
| 7 | `consumeResource("r", -1.0)` (`90260-90264`) | `"StatSet, consumeResource called with negative amount 'r' -1"` (`StarStatSet.cpp:322`) | То же (`mo_fmt_f64(-1.0) == "-1"`) | Совпало |
| 8 | `GameTimer(0.15f)` при `dt = 1.0f/60.0f` (`90865-90892,90935-90944`) | IEEE 754 binary32: тики 1..8 → `0.13333334 .. 0.0166666787`; тик 9 → `1.11758709E-08 > 0` (`false`); тик 10 → `0.0` (`true`, reset `0.15f`) | `stcv_timer_wrap_tick` (`82822-82827`) использует `f32`; на тике 10 возвращает `(period, true)` | Совпало |
| 9 | `applySelfDamageRequest` с 1 нотификацией `health_lost=5.0` (`91053-91059`) | `applyDamageRequest` пишет 1 раз + цикл в `applySelfDamageRequest` пишет 2-й раз → `len=2, next_step=2`, `pending_self len=1` (`StarStatusController.cpp:375-376,395-401`) | `dmg_taken.values.len()==2`, `next_step==2`, `pending_self.len()==1` | Совпало |
| 10 | `keepDamageNotificationSteps=0`, 1 нотификация (`91090-91097`) | `removeBefore = 1 - min(1,0) = 1`; `step 0 < 1` → удаляется, `len=0, next_step=1` (`StarObserverStream.hpp:66-72`) | `values.len()==0`, `next_step==1` | Совпало |
| 11 | `stcv_from_config` с `"primaryScriptSources": null` (`91531-91533`) | `config.get("primaryScriptSources", JsonArray())` → `Null` → `jsonToStringList(Null)` → `"Improper conversion to JsonArray from null"` (`StarStatusController.cpp:54`, `StarJson.cpp:464-468`) | `ok == true`, `primary_scripts.len() == 0` | **Блокер B1** |
| 12 | `stcv_dr_from_json({"damage":1,"knockbackMomentum":null})` (`81384-81387`) | `v.get("knockbackMomentum", JsonArray{0,0})` → `Null` → `"Json not an array of size 2 in jsonToVec2F"` (`StarDamage.cpp:189`, `StarJson.cpp:464-468`) | `ok == true`, `kb=(0.0, 0.0)` | **Блокер B1** |
| 13 | `maxValue=-5.0`, `setResourceValue("negmax", -1.0)` (расширение `90178-90183`) | `clamp(-1.0f, 0.0f, -5.0f) = min(max(-1.0f, 0.0f), -5.0f) = -5.0f` (`StarStatSet.cpp:302`, `StarMathCommon.hpp:150-152`) | `mo_f64_clamp(-1.0, 0.0, -5.0)`: `-1.0 < 0.0` → возвращает `0.0` | **Блокер B2** |

## Блокеры

### B1. `stcv_get_def` ошибочно подменяет явный JSON `null` на `def`
- **C++**: `core/StarJson.cpp:464-468` (`Json::get(key, def)` возвращает `*p` даже при `Null`), `game/StarStatusController.cpp:54` (`config.get("primaryScriptSources", JsonArray())`), `game/StarDamage.cpp:189` (`v.get("knockbackMomentum", JsonArray{0, 0})`), `core/StarJsonExtra.cpp:289-294`, `core/StarJson.cpp:226-230,256-258`. (Контраст: `v.getArray("statusEffects", {})` в `StarDamage.cpp:192` использует `if (p && *p)` — `core/StarJson.cpp:512-517`.)
- **Blood**: `main.blood:81016-81024` (`stcv_get_def`), вызовы `81819-81822` (`stcv_from_config` `primaryScriptSources`) и `81384-81387` (`stcv_dr_from_json` `knockbackMomentum`), ошибочный тест `91531-91533`.
- **Вход / ожидание / факт**:
  - `{"minimumLiquidStatusEffectPercentage":0.0,"appliesEnvironmentStatusEffects":false,"appliesWeatherStatusEffects":false,"primaryScriptSources":null}` → C++: ошибка `"Improper conversion to JsonArray from null"`; Blood: `ok == true, primary_scripts == []`.
  - `{"damage":1,"knockbackMomentum":null}` → C++: ошибка `"Json not an array of size 2 in jsonToVec2F"`; Blood: `ok == true, kb == (0.0, 0.0)`.
- **Минимальное исправление**: в `stcv_get_def` (`81016-81024`) убрать ветку `if x is .Null { return (true, "".clone(), def.clone()) }` (и поправить комментарий); для `statusEffects` (`81396`) переключиться на `stcv_get_arr_def` (или явную проверку `Null -> []`); для `stcv_get_*_def` (`81045,81056,81067,81073,81089,81100`) поведение `Null -> def` сохраняется, т.к. туда передаётся `Null` (кроме `stcv_get_obj_def`, где нужно явно заменить `Null` на `def`). В тесте `91531-91533` проверить `ok == false && text == "Improper conversion to JsonArray from null"`.

### B2. `mo_f64_clamp` расходится с `Star::clamp` при `hi < lo` (ресурс с `maxValue < 0`)
- **C++**: `core/StarMathCommon.hpp:150-152` (`std::min(std::max(val, min), max)`), `game/StarStatSet.cpp:287,302`.
- **Blood**: `main.blood:79975-79979` (`mo_f64_clamp`), используется в `mo_res_set_value` (`80063`) и `mo_ss_update` (`80157`).
- **Вход / ожидание / факт**: ресурс с `maxValue = -5.0`, вызов `mo_ss_set_res_value(rn, "negmax", -1.0)` → C++: `min(max(-1.0f, 0.0f), -5.0f) = -5.0f`; Blood: условие `v < lo` (`-1.0 < 0.0`) возвращает `0.0`.
- **Минимальное исправление**: заменить тело `mo_f64_clamp` на `mo_f64_min(mo_f64_max(v, lo), hi)` и добавить проверку `mo_ss_set_res_value(rn, "negmax", -1.0) == -5.0` в тест `90178-90183`.

## Deferred / замечания (не блокеры)

- **Честность deferred/injected**: Lua VM, RNG, ассеты, мир, сеть/`NetElement*`, рендер/аудио/частицы/аниматоры не выданы за реализованные; всё реализуемое без внешних зависимостей (ObserverStream, GameTimer, Periodic, DirectivesGroup, strict JSON, team matrix, DamageRequest/Notification JSON, 39/12 списки колбэков, DamageManager plan/route) присутствует.
- **Уточнения к документации (`wiki/m15f-controllers-monster.md`, `r8`)**:
  - `mo_parse_unique_effect` (`80818-80844`): помимо отсутствующей обёртки `"Error reading StatusEffect config"`, также не требует поле `name` и тихо превращает `scripts: null` в `[]` (в C++ `config.get("scripts", JsonArray{})` → `Null` → `Improper conversion to JsonArray from null`).
  - `mo_sc_from_config` (`80605-80608`): при `initialPercentage` без `max` молча оставляет ресурс на `0`, но добавляет `MoResDefault{is_pct: true}` в `defaults`, поэтому последующий `mo_sc_reset_resource` вернёт ошибку `setResourcePersentage`.
  - `stcv_add_unique_effect` (`82114-82169`): при прямом вызове на существующем эффекте перезаписывает `modifier_groups` без удаления старых групп из `col.stats` (из `addEphemeralEffects`/`updatePersistentUniqueEffects` недостижимо).
  - `stcv_receive_message` (`82750-82775`): инжектируемый `effect_resps[k]` не проверяется на `script_active`.

## Не проверено

- Запуск `blood.exe`, `blood check`, `blood test`, `blood lint` и release-сборка (запрещено правилами верификации; статус 46/46 и 439/439 из `r8` не перепроверялся).
- Часть B E220f: `impl3` (`mvc_*`/`amc_*`, `83183-85287`), `impl4` (`mon_*`, `85289-89530`) и их тесты (`91535-94219`).
- Взаимодействие с `E219` `mv_*` и реальными `.statuseffect`/`.monster` ассетами Starbound.
- Поведение `mo_fmt_f64` / `stcv_fmt_f64` для субнормальных, очень больших (`>= 1e15`) и отрицательного нуля (`-0.0`) значений.
