---
task: E220-T1
module: M15a
slice: E220a minimal EntityMap registry (id allocation, unique ids, add/remove/lookup)
status: implemented by ORC, ORC gates green; independent verification pending (2026-12-28)
source: OpenStarbound/source/game/StarEntityMap.cpp:8-16,18-48,51-90,145-157; StarEntityMap.hpp:22-59; StarGameTypes.hpp:120-123; core/StarMathCommon.hpp:316-323; core/StarRect.hpp:350-356,433-435; game/interfaces/StarEntity.hpp:34-45
blood: main.blood:72670-73100 (code 72670-72815, test helpers 72816-72844, tests 72845-73100), 3 test blocks
---

# E220a/M15a — минимальный реестр EntityMap

Чистая value-модель реестра сущностей: `EmEntity { id, ent_type, pos: LV2, box_mn: LV2, box_mx: LV2, unique_id: Option<str> }` (позиция и `metaBoundBox` — f32, как `Vec2F`/`RectF` в оригинале) и `EmMap { entries: Vec<EmEntity>, next_id, begin_id, end_id }`. Записи хранятся в порядке вставки. Реализованы выделение id (циклическое, с квирком ёмкости), `maybeReserve`/`reserve(id)`, добавление с точным порядком отказов и точными текстами ошибок, удаление с освобождением обоих ключей (id и unique id), поиск по id/unique id и перепривязка. Пространственный индекс, `geometry.splitRect`, `updateAllEntities` и запросы — E220b.

## Публичный контракт (priv-уровень файла)

| Функция | Назначение |
|---|---|
| `em_new(begin_id, end_id) -> EmMap` | конструктор: `next_id = begin_id`, пустые `entries` |
| `em_entity_new(id, ent_type, pos: V2, box_mn: V2, box_mx: V2, unique: Option<str>) -> EmEntity` | граница f64 → f32: поля сужаются один раз (`to_f32`) |
| `em_size(m) -> i64` | число записей |
| `em_index(m, id) -> i64` | позиция записи или -1 |
| `em_contains(m, id) -> bool` | занят ли id |
| `em_entity(m, id) -> Option<EmEntity>` | поиск по id |
| `em_ids(m) -> Vec<i64>` | id в порядке вставки |
| `em_unique_id(m, unique) -> i64` | id владельца unique или 0 (`NullEntityId`) |
| `em_unique_entity(m, unique) -> Option<EmEntity>` | поиск по unique (через `em_unique_id` + `em_entity`) |
| `em_full(m) -> bool` | `size >= (end - begin)`; отрицательная разница — никогда не полон; нулевая — всегда полон |
| `em_reserve_id(m) -> (EmMap, i64, str)` | `reserveEntityId()`: ошибка при полном, пропуск занятых от `next`, сдвиг `next = cycle_increment(id)`; выданные id в карту не пишутся |
| `em_maybe_reserve_id(m, id) -> (Option<i64>, str)` | сначала проверка полнаты (ошибка даже для 0/занятого), затем `None` для 0/занятого; `next` не меняется; свободный id принимается без проверки диапазона |
| `em_reserve_specific(m, id) -> (EmMap, i64, str)` | 0 → `em_reserve_id`; свободный → он же; занятый → `next = id`, затем `em_reserve_id` (пропуск занятых) |
| `em_add(m, e) -> (EmMap, str)` | порядок отказов: (1) занятый id, (2) прямоугольник отрицательный хотя бы по одной оси или ширина/высота > 10000 (f32), (3) id = 0, (4) занятый unique id (включая пустую строку) |
| `em_remove(m, id) -> (EmMap, Option<EmEntity>)` | удаляет запись и обе привязки; неизвестный id → `None` |

Ошибки — соглашение репозитория: кортеж с `str`-ошибкой, `""` означает успех. Тексты совпадают с оригиналом посимвольно: `No more entity id space in EntityMap::reserveEntityId`; `Duplicate entity id '<id>' in EntityMap::addEntity`; `Entity id: <id> type: <type> bound box is negative or beyond the maximum entity bound box size in EntityMap::addEntity`; `Null entity id in EntityMap::addEntity`; `Duplicate entity unique id (<unique>) on entity id (<id>) in EntityMap::addEntity`.

## Карта C++ → Blood

| Оригинал | Blood |
|---|---|
| `EntityMap.cpp:8-16` (константы, конструктор) | 72676-72689: `EM_MAX_BOUND_BOX = 10000.0f32`, `EM_NO_SPACE_ERR`, `EmEntity`, `EmMap`, `em_new` |
| `StarEntity.hpp:34-45` (`EntityType` 0..9), `StarGameTypes.hpp:120-123` (`EntityId = int32_t`, `NullEntityId = 0`) | `ent_type: i64` (0..9 без изменений; enum-обёртки нет), null id = `0i64` |
| `Rect.hpp:350-356` (`isNegative`: `max[i] < min[i]` по любой оси), `Rect.hpp:433-435` (`size = max - min`) | `em_add` 72776-72800: `box_mx.x < box_mn.x || box_mx.y < box_mn.y || w > 10000.0f32 || h > 10000.0f32`, где `w`/`h` — f32-разности |
| `StarEntityMap.cpp:18-28` (`reserveEntityId()`) | `em_full` 72741-72746 + `em_reserve_id` 72748-72755 |
| `StarEntityMap.cpp:30-38` (`maybeReserveEntityId`) | `em_maybe_reserve_id` 72757-72762 |
| `StarEntityMap.cpp:40-48` (`reserveEntityId(id)`) | `em_reserve_specific` 72764-72774 |
| `StarEntityMap.cpp:51-74` (`addEntity`) | `em_add` 72776-72800 (порядок и тексты ошибок сохранены) |
| `StarEntityMap.cpp:76-82` (`removeEntity`) | `em_remove` 72801-72815 (удаление записи снимает и id, и unique) |
| `StarEntityMap.cpp:84-90` (`size`, `entityIds`) | `em_size` 72700, `em_ids` 72716-72721 |
| `StarEntityMap.cpp:145-157` (`uniqueEntityId`, `entity`, `uniqueEntity`) | `em_unique_id` 72722-72732, `em_entity` 72711-72715, `em_unique_entity` 72733-72740 |
| `StarMathCommon.hpp:316-323` (`cycleIncrement`) | `cycle_increment_i64` 118-120 (`if val < lo || val >= hi { lo } else { val + 1 }`) |

## Отличия (документированы)

- Записи в порядке вставки; порядок `SpatialHash2D` в оригинале не специфицирован (тесты проверяют порядок вставки как контракт модели и сортируют при необходимости).
- Нет `SpatialHash2D`, `m_uniqueMap` (`BiHashMap`) и `geometry.splitRect`: поиск по unique линейный, `add`/`remove` не обновляют никакой индекс.
- Value-модель: мутации возвращают новый `EmMap` (копия `Vec`), оригинал мутирует на месте; исключения заменены `str`-ошибкой в кортеже.
- Позиция и `metaBoundBox` хранятся как f32 (`LV2`); входные f64 сужаются один раз в `em_entity_new`. Граница `10000` закреплена регрессией: `10000.0004` → `10000.0f32` (принимается), `10000.001` → `> 10000` (отклоняется); ширина `-5000..5000.001` переполняет в f32.
- Ёмкость — `(size_t)(end - begin)`: при `begin = 1, end = 3` она равна 2 (id 3 входит в инклюзивный диапазон, но не учитывается); при `end < begin` карта никогда не полна, а `reserve` при занятом `next` в таком диапазоне зациклился бы, как и в C++ (не тестируется); при `begin == end` карта полна всегда.
- `reserve(id)` для занятого id выставляет `next = id` и затем ищет свободный; при ошибке полнаты `next` не меняется (в C++ полный `maybeReserve` бросает до присваивания `m_nextId`).

## Тесты (3 блока, main.blood:72845-73100)

- `bloodbound.E220a reserve ids` 72845-72933: свежая карта (reserve двигает `next`, выданный id не в карте); `add` не двигает `next`, reserve пропускает занятый; инклюзивный конец и переход `cycle_increment(4,1,4)=1`; квирк ёмкости (`cap = end - begin`, id 2 свободен, но карта полна); полный текст ошибки; проверка полнаты раньше `None` в `maybeReserve` (id 0 и свободный id 2); `maybeReserve` не двигает `next`; свободный запрос, в т.ч. вне диапазона (99); `reserve(0)`; свободный запрос не двигает `next`; занятый запрос (`next = id`, затем пропуск); `begin == end` (ёмкость 0) для всех четырёх точек входа; `end < begin` (никогда не полон).
- `bloodbound.E220a add errors` 72934-73002: порядок отказов (дубликат id с плохим box и занятым unique → ошибка id; id 0 с отрицательным box → ошибка box с типом; id 0 с хорошим box и занятым unique → ошибка null id; id 0 с пустым unique → null id); отрицательный box по X и по Y; `width`/`height > 10000`; нулевой box и ровно `10000 x 10000` принимаются; f32-граница `10000.0004`/`10000.001`; ширина через f32-разность `-5000..5000` и `..5000.001`; конфликт unique с текстом; пустая строка как занятый unique (`()`); несколько `None`-unique допустимы; неудачный `add` не вставляет запись и не занимает unique (повтор с исправленным box проходит).
- `bloodbound.E220a remove lookups rebind` 73003-73100: три записи (включая `None` и `""` unique), поля f32-сущности, поиск по id (включая 0, -1, отсутствующие), `em_unique_id` (включая регистрозависимость `NPC-A`), `em_unique_entity`; `remove` освобождает оба ключа, возвращает сущность, двойное удаление/0/999 → `None`; удаление `None`-unique не задевает привязку `""`; повторное добавление освобождённых id и unique; `replace = remove + add`, старый unique достаётся другому id; после конфликта unique освобождение владельца делает повтор успешным; переиспользование освобождённого id через `reserve` (пропуск занятого 1 → удалённый 2) и исчерпание ёмкости на четвёртой записи при свободном id 5.

## Отложено

- Пространственный индекс (`SpatialHash2D`, `splitRect`), `updateAllEntities` и сортировка обновления, `entityQuery`, `entitiesAt`, `forEachEntity` и фильтры, ошибка `Duplicate entity unique id on entity ids ({}) and ({})` (`StarEntityMap.cpp:92-143`).
- `Entity` lifecycle (`init`/`uninit`, режимы master/slave, ephemeral), `EntityFactory`, проводка в `WorldServer`/`WorldClient`, живые сущности мира и игровой цикл.

## Верификация

- Reconn: `coord/reports/E220-T1--codex-rcn-15--r1.md` (codex-rcn-15, §2 и волны E220a–h). Gap-отчёт `codex-gap-26` не написан: Codex CLI заблокирован шлюзом `api.keyruo.com` (403), поэтому контракт и реализация выполнены ORC (`orchestrator-01`, freecode) напрямую по исходникам `StarEntityMap.cpp/.hpp`.
- Sandbox-проба вне репозитория: `%TEMP%\opencode\E220a\full\probe.blood` = `main.blood` + LF + `impl.blood`; `blood check` ok, targeted 3/3, full 344/344. В ходе пробы исправлены: `+` для `str` запрещён (переход на интерполяцию `"${...}"`), переменные паттерна `is .Some(x)` ограничены выражением (переписано на `if`), ожидания теста `next` для свободного запроса и ёмкости 4.
- Интеграция: `main.blood:72670-73100` (код 72670-72815, helper'ы 72816-72844, тесты 72845-73100), вставлено после E219d (72669) с пустой строкой-разделителем; E219d не изменён.
- ORC-гейты после интеграции (2026-12-28, `BLOOD_NO_VERDICT_CACHE=1`):
  - `blood check main.blood` → `ok: check`;
  - `blood test --engine native main.blood -k 'bloodbound.E220a'` → picked=3, executed=3, passed=3, failed=0;
  - `blood test --engine native main.blood` → **344/344** passed, failed=0 (341 E198–E219d + 3 E220a);
  - `blood lint main.blood` → 0 строк `: error lint` (в диапазоне E220a только `needless_clone` advice/warnings; exit 1 из-за предупреждений);
  - `blood build --release --opt 2 -o bloodbound.exe` → `ok: built bloodbound.main -> bloodbound.exe` (1 255 424 байта; SHA256 совпадает с E219d, т.к. `em_*` не вызывается из main и вырезается DCE);
  - `.\bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` → `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`, exit 0.
- Независимая проверка E220a: ожидается (`codex-gap-26` + верификатор, например `codex-ver-16`), пока Codex CLI недоступен — не проводилась.