# E220-T1 · ORC impl r9 · E220f fix B1/B2 по вердиктам ver-e220f-controllers r1 и ver-e220f-monster r1

- Дата: 2026-12-29 (UTC), исполнитель: orchestrator-01 (ORC, deepseek/deepseek-v4.1-flash-1214-ads).
- Основание: два отчёта независимых верификаторов других агентов по снимку `e03761d` (main.blood 94 219 строк, SHA256 `0cc31df8…`):
  - `coord/reports/E220-T1--ver-e220f-controllers--r1.md` — **BLOCKERS (B1, B2)** по части A (`impl1` `mo_*` + `impl2` `stcv_*`, тесты 89591-91534);
  - `coord/reports/E220-T1--ver-e220f-monster--r1.md` — **ACCEPT** по части B (`impl3` `mvc_*`/`amc_*` + `impl4` `mon_*`, тесты 91585-94219), неблокирующие замечания: неточность про `smashable` в wiki/r8, пробелы покрытия.
- Все находки B1/B2 перепроверены ORC по оригиналу (`core/StarJson.cpp:464-545`, `core/StarJson.hpp:244-247`, `game/StarStatusController.cpp:54`, `game/StarDamage.cpp:189,192`, `core/StarMathCommon.hpp:150-152`, `game/StarStatSet.cpp:287,302`) и коду Blood до исправления — подтверждены.

## Исправления

### B1. `stcv_get_def` пропускал явный JSON `null`

C++: `Json::get(key, def)` (`core/StarJson.cpp:464-468`) при наличии ключа возвращает значение как есть, включая `Null`; `getFloat/getBool/getInt/getUInt/getString/getArray/getObject(key, def)` (`:474-517`) проверяют `p && *p`, где `operator bool` = `!isNull()` (`core/StarJson.hpp:244-247`), т.е. явный `null` → `def`.

- `main.blood:81014-81024` — `stcv_get_def`: убрана ветка `if x is .Null { return (..., def) }`; теперь отсутствие ключа → `def`, присутствующее значение (включая `Null`) → как есть.
- `main.blood:81097-81102` — `stcv_get_obj_def`: `getObject(key, def)`-семантика — при `Null`/отсутствии возвращает `def` (через `stcv_to_object(def)`), иначе конвертирует значение (ошибка `Improper conversion to JsonObject from <t>` сохраняется).
- `main.blood:81108-81113` — добавлен `stcv_get_arr_def` (`getArray(key, def)`-семантика: отсутствие или `Null` → `def`, иначе `stcv_to_array`).
- `main.blood:81401-81405` — `stcv_dr_from_json`, ключ `statusEffects` переведён на `stcv_get_arr_def(..., Vec.new())` (в C++ `v.getArray("statusEffects", {})`, `StarDamage.cpp:192`).
- Без изменений (теперь корректны): `stcv_dr_from_json` `knockbackMomentum` через `stcv_get_def(..., zero_vec2)` — `null` даёт `Json not an array of size 2 in jsonToVec2F` (`StarDamage.cpp:189`); `stcv_from_config` `primaryScriptSources` через `stcv_get_def(..., [])` — `null` даёт `Improper conversion to JsonArray from null` (`StarStatusController.cpp:54`); `stcv_get_float/bool/uint/int/str_def` сохраняют `Null → def`.

### B2. `mo_f64_clamp` расходился с `Star::clamp` при `hi < lo`

C++: `clamp(val, min, max) = std::min(std::max(val, min), max)` (`core/StarMathCommon.hpp:150-152`), используется в `Resource::setValue` и `StatSet::update` (`game/StarStatSet.cpp:287,302`).

- `main.blood:79975-79978` — `mo_f64_clamp` теперь `let a = if v < lo { lo } else { v }; if hi < a { hi } else { a }` — точный порядок `std::min(std::max(v, lo), hi)`: при `maxValue = -5.0` и `setResourceValue(-1.0)` результат `-5.0` (было `0.0`).

### Регрессии (main.blood)

- `90187-90189` (`boundaries zero negative empty missing`): `mo_ss_set_res_value(rn, "negmax", -1.0)` → `-5.0` (B2).
- `90526-90528` (`status controller config`): `stats/resources/statusProperties: null` → `{}` (проверка `stcv_get_obj_def`).
- `91540-91549` (`status controller resources and directives`): `primaryScriptSources: null` → ошибка `Improper conversion to JsonArray from null` (бывший тест `91531-91533` закреплял баг); `knockbackMomentum: null` → ошибка `Json not an array of size 2 in jsonToVec2F`; `statusEffects: null` → `ok`, 0 эффектов.
- `92418-92425` (`actor tickMaster fly ambulation facing states`, кейс J2): `controlJump(true)` при `movementSuppressed = true` → прыжка нет (`y_velocity = 0`, `jumping = false`), после тика `control_jump`/`control_jump_anyway` сброшены `clearControls()` (`StarActorMovementController.cpp:728-736,883-891,995`).

### Документация

- `wiki/m15f-controllers-monster.md`: семантика `stcv_get_def/obj_def/arr_def` в §2; исправлена формулировка гейта `Monster::applyDamage` (только `inWorld()`, `StarMonster.cpp:250-252`, полей `smashable`/`health>0` в гейте нет) в §4 и «Ключевых фактах»; уточнены отличия (`mo_parse_unique_effect`: нет обёртки, не требует `name`, `scripts: null → []`; `mo_sc_from_config`: `initialPercentage` без максимума кладёт `is_pct` в defaults; `stcv_add_unique_effect` при прямом вызове; `stcv_receive_message` не проверяет `script_active` у `effect_resps`); добавлены воспроизведённые квирки `mo_f64_clamp` и `stcv_get_def`; обновлены диапазоны строк и раздел верификации.
- `wiki/00-plan-modules.md:379` — строка E220f дополнена статусом r9.
- `coord/reports/E220-T1--orc-impl--r8.md` — исторический отчёт не редактировался; неточность про `smashable` исправлена в wiki и настоящем отчёте.

## Карта строк (main.blood 94 242 строки, SHA256 `70fe0e87b8d7ea96c7d9d2b83dac8a3ea775889e5a203d5334dd3dcf7b305dac`)

- impl1 `mo_*`: 79878-80890; impl2 `stcv_*`: 80891-83184; impl3 `mvc_*`/`amc_*`: 83186-85291; impl4 `mon_*`: 85292-89534.
- Тесты `bloodbound.E220f`: 89535-94242 (46 блоков: impl1 22 — 89594-90317, impl2 8 — 90444-91549, impl3 9 — 91600-92633, impl4 7 — 92764-94242).
- Diff относительно `e03761d`: `main.blood` 36 вставок / 13 удалений (только `mo_f64_clamp`, `stcv_get_def`, `stcv_get_obj_def`, `stcv_get_arr_def`, `statusEffects` в `stcv_dr_from_json`, 4 тест-блока).

## ORC-гейты r9 (2026-12-29)

| Гейт | Команда | Результат |
|---|---|---|
| check | `blood check main.blood` | `ok: check` (exit 0) |
| targeted | `blood test --engine native main.blood -k 'bloodbound.E220f'` | listed=0 picked=46 executed=46 passed=46 failed=0 skipped=0 refused=0 |
| full | `blood test --engine native main.blood` | picked=439 executed=439 passed=439 failed=0 skipped=0 refused=0 |
| lint | `blood lint main.blood` | 0 строк `: error lint`, 25 634 warning (exit 1 из-за warnings) |
| release | `blood build --release --opt 2 -o bloodbound.exe` | `ok: built bloodbound.main -> bloodbound.exe`, 1 255 424 Б, SHA256 `c007d439696266cb716ef43b4fe868d3f00d3fc1b86dd1720d061d4f24215816` (без изменений — DCE) |
| preview | `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png` |

Логи: `%TEMP%/opencode/E220f-orc/lint-r9.log`, `%TEMP%/opencode/E220f-orc/preview-r9.log`.

## Статус и следующий шаг

- Часть B (`impl3`/`impl4`) — **ACCEPT** по ver-e220f-monster r1; часть A (`impl1`/`impl2`) — блокеры B1/B2 исправлены в r9, добавлены регрессии; замечания по покрытию (`controlJump(true)+movementSuppressed`) закрыты, `bounceFactor` при нулевой скорости задокументирован как квирк C++ (деление на 0).
- E220f **не закрыт**: ожидается повторная независимая проверка r2 (ver-e220f-controllers r2 и/или собственные VER-саб-агенты на снимке r9).
- E220-T1 остаётся `in_progress` для E220g (Npc) и E220h (world master/slave/net deltas).
