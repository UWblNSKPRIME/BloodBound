# E220-T1 — ver-e220f-mon — r2

**Вердикт: ACCEPT.** Снимок r9 (`faa9e5e`, HEAD `459fdaf`) не меняет ни строки кода `impl3`/`impl4` и ни одного теста `impl3`/`impl4`, кроме добавленного J2; правки B1/B2 и четыре регрессионных теста соответствуют оригиналу, J2 реален (мутационная проба его роняет), `blood check` — ok, targeted `bloodbound.E220f` — 46/46, full — 439/439; ACCEPT r1 по части B остаётся в силе. Единственное неблокирующее замечание — устаревшая фраза «гейт smashable/health» в сводной строке `wiki/00-plan-modules.md:379` (профильная wiki `m15f` исправлена).

Проверенный снимок: HEAD `459fdaf`, `main.blood` из `faa9e5e`, 94 242 строки, SHA256 рабочего дерева `70fe0e87b8d7ea96c7d9d2b83dac8a3ea775889e5a203d5334dd3dcf7b305dac`; `git diff faa9e5e..HEAD -- main.blood wiki` пуст; в рабочем дереве только чужой неотслеживаемый отчёт `coord/reports/E220-T1--ver-e220f-ctrl--r2.md` (не мой, не трогал).

## Прочитано

- **Оригинал (`OpenStarbound/source`, только чтение)**:
  - `game/StarMonster.hpp:1-215`, `game/StarMonster.cpp:1-886` (включая `applyDamage` `:250-273`, `queryHit` `:233-241`, `destroy` `:381-430`, `update` `:448-491`, `makeMonsterCallbacks` `:562-684`);
  - `game/StarMonsterDatabase.hpp:1-206`, `game/StarMonsterDatabase.cpp:1-545` (load/parse `:14-143`, `randomMonster`/`monsterVariant` `:154-208`, `mergePartParameters` `:290-335`, `mergeFinalParameters` `:337-359`, `readCommonParameters` `:361-409`, `produceMonster`/`chooseSkills` `:411-527`);
  - `game/StarDamage.hpp:1-121`, `game/StarDamage.cpp:1-311` (JSON-ctor `DamageRequest` `:185-193`, `DamageSource` `:11-50`);
  - `game/StarDamageTypes.hpp/.cpp` (полностью), `game/interfaces/StarEntity.hpp` (через r1), `StarAggressiveEntity.hpp`, `StarDamageBarEntity.hpp`, `StarInteractiveEntity.hpp`, `StarChattyEntity.hpp`, `StarNametagEntity.hpp`, `StarPhysicsEntity.hpp`, `StarScriptedEntity.hpp`, `StarActorEntity.hpp`, `StarMobileEntity.hpp` (полностью);
  - `core/StarJson.cpp:180-262,455-554` (`Json::get`/`getX`/`opt`/`toArray`/`arrayPtr`), `core/StarJson.hpp:235-254` (`operator bool` = `!isNull()`), `core/StarJsonExtra.cpp:285-309` (`jsonToStringList`), `core/StarJsonExtra.cpp:25-33` (`jsonToVec2F`);
  - `core/StarMathCommon.hpp:140-164` (`clamp = std::min(std::max(val,min),max)`), `game/StarStatSet.cpp:270-329` (`Resource::setValue` `:300-306`), `game/StarStatCollection.cpp:1-45`, `game/StarStatusController.cpp:1-80`;
  - `game/StarActorMovementController.cpp:625-699,700-1019` (`controlJump` `:633-636`, `clearControls` `:679-696`, `movementSuppressed` `:728-736`, `controlJump` `:883`, `startJump`/`holdJump` `:889-895`, `:917-920`, `:983`, `:992`).
- **Blood (`main.blood`, снимок r9)**:
  - весь diff `e03761d..faa9e5e` по `main.blood` (36+/13−) и `wiki/m15f-controllers-monster.md`, `wiki/00-plan-modules.md`;
  - `main.blood:79973-79982` (`mo_f64_clamp`), `:80062-80070` (`mo_res_set_value`), `:80392-80408` (`mo_ss_set_res_value`), `:80915-81024` (`stcv_conv_err`, `stcv_get_*`), `:81095-81113` (`stcv_get_obj_def`/`stcv_get_arr_def`), `:81130-81146` (`stcv_json_to_string_list`), `:81326-81347` (`stcv_vec2_from_json`), `:81374-81411` (`stcv_dr_from_json`), `:81738-81786` (`stcv_sc_from_config`), `:81793-81843` (`stcv_from_config`), `:84858-84863` (`amc_control_jump`), `:84949-84968` (`amc_clear_controls`), `:85019-85275` (`amc_tick_master`), `:89025-89095` (`mon_apply_damage`/`mon_destroy`);
  - новые тесты/регрессии: `:90181-90190`, `:90517-90529`, `:91530-91549`, `:91559-91561`, `:92207-92212`, `:92324-92458` (J2 `:92418-92425`); хелперы `tests4` `:92634-92763`.
- **Wiki/отчёты**: `wiki/m15f-controllers-monster.md` (полностью, текущая), `wiki/00-plan-modules.md:379`, `coord/reports/E220-T1--orc-impl--r9.md`, `coord/reports/E220-T1--ver-e220f-monster--r1.md`, diff отчёта `ver-e220f-controllers--r1.md` (B1/B2).

## Сверка

| Пункт | Оригинал | Blood (r9) | Результат |
|---|---|---|---|
| Границы r9-диффа `e03761d..faa9e5e` | — | `main.blood` 36+/13−: только `mo_f64_clamp` (`79975-79978`), `stcv_get_def` (`81014-81024`), `stcv_get_obj_def`/`stcv_get_arr_def` (`81097-81113`), `statusEffects` в `stcv_dr_from_json` (`81401-81409`) и 4 тест-блока (`90187-90189`, `90526-90528`, `91540-91548`, `92418-92425`) | Совпадает с r9-отчётом; хуков в диапазоне `impl3`/`impl4` нет |
| `impl3`/`impl4` не изменены | — | старый срез `83183-89530` и новый `83186-89533` побайтно равны: SHA256 `455bef15c80c09a7ae122b78bd8ad2b011ed427e7ab37b862b0c924dae85384e` у обоих; `impl3` = `83186-85291`, `impl4` = `85292-89534` (код до `89533`, `89534` пустая) | Подтверждено |
| Тесты `impl3`/`impl4` не изменены, кроме J2 | — | старый `91585-94219` == новый `91600-92417` + `92426-94242`, SHA256 `886de528b5c140cc8d24cbe2b93c54f3478b20debc96c66821ce95e1acd642c1`; `diff -u` показывает только вставку J2 (`92418-92425`) | Подтверждено |
| Нет косвенной зависимости `impl3`/`impl4` от изменённых хелперов | — | в `83186-89533` нет вхождений `mo_f64_clamp`/`stcv_*`; monster-тесты (`92764-94242`) не вызывают `stcv_*`, используют инжектируемый `MonStatusState` | Регрессия исключена |
| J2: `controlJump(true)` при `movementSuppressed` | `StarActorMovementController.cpp:633-636` (`m_controlJump=true`, `m_controlJumpAnyway|=arg`), `:728-736` (блок suppressed сбрасывает `m_controlJump`, но не `m_controlJumpAnyway`), `:883` (`controlJump = m_controlJump && (!jumpingSuppressed || m_controlJumpAnyway)` → `false`, т.к. `m_controlJump` уже `false`), `:889-895`/`:917-920` (прыжка нет, `m_jumping=false`), `:983` (`m_lastControlJump=false`), `:992` + `:679-696` (`clearControls` сбрасывает оба флага) | `main.blood:84858-84863` (`amc_control_jump`), `:85064-85072` (suppressed-блок: `control_jump=false`, `control_jump_anyway` не трогается), `:85167` (та же формула), `:85171-85176`/`:85199-85202`, `:85264`, `:85274` + `:84949-84968` (`amc_clear_controls`: оба флага `false`) | Совпадает 1:1; тест `92418-92425` проверяет именно это |
| B2: `mo_f64_clamp` = `min(max(v,lo),hi)` | `StarMathCommon.hpp:150-152`, `StarStatSet.cpp:287,300-306` (`clamp(v,0,maxValue)`; при `maxValue=-5`, `v=-1` → `-5`) | `main.blood:79975-79978` (`let a = max(v,lo); min(a,hi)`), `:80062-80070` (`mo_res_set_value` → `mo_f64_clamp(v,0,max_value_now)`), тест `90187-90189` | Совпадает; при `hi<lo` возвращает `hi` (`-5`), а не `0` |
| B1: `Json::get(key, def)` пропускает явный `null` | `StarJson.cpp:464-468`; `getFloat/Bool/Int/UInt/String/Array/Object` проверяют `p && *p` (`:470-524`, `operator bool = !isNull()`, `StarJson.hpp:244-247`) → явный `null` даёт `def` | `stcv_get_def` (`81014-81024`) возвращает присутствующее значение как есть; `stcv_get_*_def` (`81042-81091`) и `stcv_get_obj_def`/`stcv_get_arr_def` (`81097-81113`) дают `def` при `null`; `stcv_dr_from_json` `knockbackMomentum` через `stcv_get_def` (`81389`), `statusEffects` через `stcv_get_arr_def` (`81401`) | Совпадает с C++ |
| B1: `primaryScriptSources: null` | `StarStatusController.cpp:53` `jsonToStringList(config.get("primaryScriptSources", JsonArray()))` → `get` возвращает `Null` → `iterateArray`/`arrayPtr` бросает `Improper conversion to JsonArray from null` (`StarJson.cpp:226-229,244-247`, `StarJsonExtra.cpp:289-294`) | `stcv_from_config` `81822-81825`: `stcv_get_def(..., stcv_empty_list())` → `Null` → `stcv_json_to_string_list` → `stcv_to_array(Null)` → `Improper conversion to JsonArray from null`; тест `91540-91542` | Совпадает (в комментарии теста `:54` вместо `:53` — косметика) |
| B1: `knockbackMomentum: null` | `StarDamage.cpp:189` `jsonToVec2F(v.get("knockbackMomentum", JsonArray{0,0}))` → `Null` → `Json not an array of size 2 in jsonToVec2F` (`StarJsonExtra.cpp:30-33`) | `81389-81394` → `stcv_vec2_from_json(Null)` (`81326-81329`) → точный текст; тест `91543-91545` | Совпадает |
| B1: `statusEffects: null` | `StarDamage.cpp:192` `v.getArray("statusEffects", {})` → `p && *p` ложно → `{}` → 0 эффектов (`StarJson.cpp:512-517`) | `81401-81409` `stcv_get_arr_def(..., Vec.new())` → пусто, `ok=true`; тест `91546-91548` | Совпадает |
| B1: `stats`/`resources`/`statusProperties: null` | `StarStatCollection.cpp:9,12` `config.getObject("stats"/"resources", {})`; `StarStatusController.cpp:21` `getObject("statusProperties", {})`; `null` → `{}` (`StarJson.cpp:519-524`) | `stcv_sc_from_config` `81740-81750`, `stcv_from_config` `81799-81802` (`stcv_get_obj_def` → `{}`); `mo_sc_from_config` `80544-80556` пропускает не-Object; тест `90526-90528` | Совпадает (в комментарии теста `StarJson.cpp:512-517` — это `getArray`, а не `getObject` `:519-524`; косметика) |
| `Monster::applyDamage` гейт только `inWorld()` | `StarMonster.cpp:250-252`: `if (!inWorld()) return {};` — полей `smashable`/`health>0` в гейте нет | `mon_apply_damage` `89031-89033`: `if st.in_world == false { return ... }`; wiki `m15f:70,81` исправлена | Код совпадает; профильная wiki исправлена, но см. «Замечания» |

## Новые тесты/регрессии

- **J2 (`main.blood:92418-92425`)** — не подогнан, проверяет наблюдаемое поведение C++:
  - вход: `e220f_actor_new()` (`91559-91561` defaults: `airJumpProfile.jumpSpeed=10`, `jumpInitialPercentage=0.5`, `groundMovementMaximumSustain=0.2`), `on_ground=true`, `base_modifiers.movement_suppressed=true`, `amc_control_jump(..., true)`, `dt=0.1`, gravity 0, liquid 0, collide pass, без сил/якоря/poly.
  - ожидание по оригиналу: suppressed-блок (`:728-736`) сбрасывает `m_controlJump`; строка `:883` даёт `controlJump=false` (даже при `m_controlJumpAnyway=true`), `startJump=false`, `m_jumping=false`, скорость не меняется (0); в конце `:992` `clearControls` (`:690-691`) сбрасывает оба флага. Если бы `control_jump` не сбрасывался, `startJump` сработал бы (`on_ground` + `groundMovementSustainTimer=0.2` + `reJumpTimer` ready + `lastControlJump=false`) и дал бы `y_velocity = 10*0.5*1.0 = 5.0` — ровно как в тесте A `92222-92223`.
  - проверка чувствительности: мутационная проба (удалена строка `c.control_jump = false` в suppressed-блоке `85069`) роняет именно J2: `assert failed ... main.blood:92425` (в пробе; соответствует оригинальной строке `92424` — первый assert J2, `y_velocity≈0 && jumping==false`).
- **B2-регрессия (`90187-90189`)**: `maxValue=-5`, `setResourceValue(-1)` → `min(max(-1,0),-5) = -5`. Мутация с возвратом старого порядка `clamp` даёт `0.0 != -5.0` на пробе `90190` (оригинал `90189`) — тест реален.
- **B1-регрессии (`91540-91548`, `90526-90528`)**:
  - `primaryScriptSources:null` → `Improper conversion to JsonArray from null`; мутация с возвратом старого `stcv_get_def` (пропуск `null`) даёт `ok=true` и падение на пробе `91543` (оригинал `91542`) — тест реален;
  - `knockbackMomentum:null` → `Json not an array of size 2 in jsonToVec2F`; `statusEffects:null` → `ok`, 0 эффектов; `stats/resources/statusProperties:null` → `{}` (props/resources пусты, `healthMax=0.0`).
  - Замена старого теста «`primaryScriptSources:null` → пусто» на ошибку — корректное исправление теста, закреплявшего баг B1, а не подгонка.
- **Регрессии `impl3`/`impl4`**: код и остальные тесты побайтно идентичны r8 (см. хеши выше); полный прогон 439/439, targeted 46/46.

## Команды

| Команда | Результат |
|---|---|
| `cd BloodBound; BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-cache' blood.exe check main.blood` | `ok: check`, exit 0 |
| `blood.exe test --engine native main.blood -k 'bloodbound.E220f'` | `ok listed=0 picked=46 executed=46 passed=46 failed=0 skipped=0 refused=0`, exit 0 |
| `blood.exe test --engine native main.blood` | `ok listed=0 picked=439 executed=439 passed=439 failed=0 skipped=0 refused=0`, exit 0 |
| Мутационная проба в `C:\Users\freska\.capy\work\ver-e220f-mon-r2` (копия `main.blood` с 3 мутациями: старый `mo_f64_clamp`, старый `stcv_get_def` с пропуском `null`, удалён `c.control_jump=false` в suppressed-блоке; `package.blood`/`workspace.blood` + скопированный `pkg/lua`; в рабочем дереве `.blood`-файлов не создавалось) `blood.exe test --engine native main.blood -k 'bloodbound.E220f'` | `picked=46 executed=46 passed=43 failed=3`: J2 (`probe:92425` = ориг. `92424`), `boundaries zero negative empty missing` (`probe:90190` = ориг. `90189`, `0.0 != -5.0`), `status controller resources and directives` (`probe:91543` = ориг. `91542`, `true != false`); exit 1 |

Примечание: в пробе номера строк сдвинуты на +1 из-за мутаций (clamp +1, `stcv_get_def` +1, удаление `control_jump` −1); в отчёте выше указаны и строки пробы, и соответствующие им строки оригинала.

## Замечания

1. **Неблокирующее (документация)**: `wiki/m15f-controllers-monster.md:70,81` исправлены на «`applyDamage` гейт только `inWorld()` (`StarMonster.cpp:250-252`; полей `smashable`/`health>0` в гейте нет)», но в сводной строке `wiki/00-plan-modules.md:379` в блоке «(4) `mon_*`» осталась старая формулировка «damage/query/hit/destroy (гейт smashable/health, …)». Код, тесты и профильная wiki верны; рекомендуется поправить фразу в следующем документационном проходе.
2. **Косметика (комментарии тестов)**: `main.blood:91540` ссылается на `StarStatusController.cpp:54`, тогда как `primaryScriptSources` — строка `:53` (`:54` — `primaryScriptDelta`); `main.blood:90526` ссылается на `StarJson.cpp:512-517` (`getArray`), тогда как для `getObject` верно `:519-524`. На утверждения не влияет.
3. Граница `impl4` в r9-отчёте/`00-plan-modules.md` указана как `85292-89534`; фактически код заканчивается на `89533`, а `89534` — пустая разделительная строка. На проверку не влияет.
4. Иных расхождений в коде/тестах `impl3`/`impl4` относительно r1-ACCEPT не обнаружено; новых deferred/injected зависимостей в r9 не появилось (изменения только в `mo_f64_clamp`/`stcv_*`, не затрагивающих `impl3`/`impl4`).

## Следующий шаг

- E220f по части B (`impl3`/`impl4`) можно считать подтверждённым на снимке r9 (`faa9e5e`/HEAD `459fdaf`); общий вердикт по E220f — за координатором после r2-отчёта по части A (`ver-e220f-ctrl`).
- ORC: при следующем касании документации заменить «гейт smashable/health» на «гейт только `inWorld()`» в `wiki/00-plan-modules.md:379` (не блокирует закрытие E220f).
