---
task: E220-T1
module: M15b
slice: E220b EntityMap spatial index (splitRect + 16-unit sector hash semantics), updateAllEntities, queries, world-step Master death queue
status: implemented by ORC, ORC gates green; native subagent + opencode oracle reviews done; independent Codex verification pending (2026-12-28)
source: OpenStarbound/source/game/StarEntityMap.cpp:8,11-16,51-90,92-143,159-175,186-195,209-257,274-300; game/StarEntityMap.hpp; core/StarSpatialHash2D.hpp:186-224,278-301; base/StarWorldGeometry.cpp:53-76; core/StarRect.hpp (isNull/intersects/boundBoxOf/withCenter); game/StarWorldServer.cpp:985-1002,1069-1070,2625-2647
blood: main.blood:72678-72810 (patched E220a block: EmEntity/EmMap/em_new/em_entity_new/em_add), 73114-73467 (E220b impl), 73470-73556 (test helpers), 73558-74016 (6 test blocks)
---

# E220b/M15b — пространственный индекс EntityMap, updateAllEntities, запросы, очередь смерти Master

Продолжение [E220a](m15a-entity-map.md): реестр `EmMap` получил геометрию мира (`geom: WorldGeom`), у записи `EmEntity` появились `rects: Vec<RectD>` (разбитые `splitRect` прямоугольники `SpatialHash2D`, вычисляются в `em_add`), `destroy: bool` и `mode: Option<i64>` (режим сущности; `Some(0)` = Master, `None` — «не инициализирован»). Реализованы `updateAllEntities` с сортировкой по типу и добавлениями из колбэка, `updateEntityInfo` (проверка бокса, `splitRect`, сравнение rects, unique id с ошибкой `Duplicate entity unique id on entity ids (...) and (...)`), `entityQuery`, `findEntity`, `entitiesAt`, `forEachEntity`, `forEachEntityLine`, `findEntityLine`, `entityLineQuery`, `closestEntity` и шаг мира `em_world_step` (сбор `destroy && mode == Master` после прохода, отложенное удаление). Комментарий в шапке блока фиксирует семантику секторов и квирки границ.

## Публичный контракт (priv-уровень файла)

| Функция | Назначение |
|---|---|
| `em_new_world(world_w, world_h, begin_id, end_id) -> EmMap` | конструктор с геометрией мира (для null-геометрии `em_new` даёт `w = h = 0`) |
| `EmAdd { from_id: i64, entity: EmEntity }` | добавление из колбэка: применить после колбэка сущности `from_id` |
| `em_query_rect(m, rect) -> Vec<i64>` | `SpatialHash2D` по прямоугольнику: непустой секторный диапазон запроса, у записи есть непустой rect в пересекающемся секторе и rect пересекает запрос (края включительно); порядок вставки |
| `em_find_entity(m, rect) -> Option<i64>` | первый id из `em_query_rect` |
| `em_entities_at(m, pos) -> Vec<i64>` | нулевой бокс в `pos`, стабильная сортировка по квадрату расстояния между позициями (без wrap); порядок вставки при равенстве |
| `em_query_line(m, begin, end) -> Vec<i64>` | кандидаты `em_query_rect` по `boundBoxOf(begin,end)`, фильтр `lineIntersectsRect(geom, Line2, rect_translate(metaBox, pos))` |
| `em_find_entity_line(m, begin, end) -> Option<i64>` | первый id из `em_query_line` |
| `em_closest_entity(m, center, radius) -> Option<i64>` | бокс `center ± radius`, `wg_point_diff(geom, center, pos)` (обёрнутый X), `v2_mag2`; строгое `best > d2`, `best = radius²`, ничьи — первая запись |
| `em_set_entity_info(m, idx) -> (EmMap, str)` | `updateEntityInfo`: (1) отрицательный/слишком большой бокс → ошибка с суффиксом `in EntityMap::addEntity`, (2) null id → `Null entity id in EntityMap::setEntityInfo`, (3) split/сравнение/замена rects, (4) unique id: занят другим → `Duplicate entity unique id on entity ids (<existing>) and (<id>)` (rects уже заменены), `0` → снять свою привязку и занять, тот же id → no-op, `None` → снять |
| `em_sort_ids_by_type(ids, types) -> Vec<i64>` | стабильная сортировка id по типу (возрастание) |
| `em_update_all(m, cb, adds, sort_mode) -> (EmMap, Vec<i64>, str)` | снимок id/типов до колбэков; `sort_mode == 1` — сортировка по типу; для каждой записи: `cb(before)`, восстановление `id`, запись, `visited.push(id)`, затем `adds` с `from_id == before.id` через `em_add`, затем `em_set_entity_info`; ошибка возвращает карту на момент отказа и `visited` |
| `em_world_step(m, cb, adds) -> (EmMap, Vec<i64>, Vec<i64>, str)` | `em_update_all` с сортировкой по типу; при ошибке — ничего не удаляется; иначе очередь из `visited`, где `destroy && mode == Some(0)` (Master), затем `em_remove` по очереди; возвращает `(карта, visited, removed, err)` |

Ошибки — как в E220a: `""` означает успех. Текст дубликата unique — `"Duplicate entity unique id on entity ids (${existing}) and (${id})"` (сначала существующий владелец, затем текущий id).

## Карта C++ → Blood

| Оригинал | Blood |
|---|---|
| `StarEntityMap.cpp:8,11-16` (sector size 16, `m_entityMap(16.0f)`, `m_entitySpatialMap(16.0f)`) | 73132 `EM_SECTOR_SIZE = 16.0`; `EmEntity.rects` — rects записи (замена `SpatialHash2D::Entry`) |
| `StarEntityMap.cpp:51-74` (`addEntity`, `:68` — `splitRect` в rects) | 72785-72810 `em_add`: после проверок `ne.rects = wgeo_split_rect_pos(out.geom, RectD{box}, V2{pos})`, затем `push` |
| `StarEntityMap.cpp:76-82` (`removeEntity`) | `em_remove` (E220a, 72812) — без побочных эффектов `WorldServer::removeEntity` (см. отличия) |
| `StarEntityMap.cpp:92-124` (`updateEntityInfo`), `126-143` (`updateAllEntities`) | 73337-73368 `em_set_entity_info`, 73369-73396 `em_sort_ids_by_type`, 73397-73439 `em_update_all` (порядок: бокс → null id → rects → unique) |
| `StarEntityMap.cpp:159-167` (`entityQuery`), `168-175` (`entitiesAt`) | 73215-73235 `em_query_rect`/`em_find_entity`; 73236-73267 `em_entities_at` |
| `StarEntityMap.cpp:186-188` (`forEachEntity`), `190-195` (`forEachEntityLine`) | 73165-73198 `em_entry_hits` + `em_sector_range` (73154-73164); 73274-73297 `em_query_line`/`em_find_entity_line` |
| `StarEntityMap.cpp:238-247` (`findEntity`), `249-257` (`findEntityLine`) | `em_find_entity` 73227-73235, `em_find_entity_line` 73290-73297 |
| `StarEntityMap.cpp:274-281` (`entityLineQuery`), `283-300` (`closestEntity`) | 73268-73273 `em_bound_box_of`, 73274-73289 `em_query_line`; 73298-73319 `em_closest_entity` |
| `StarSpatialHash2D.hpp:186-224` (`forEach`/`queryValues`), `278-293` (`getSectors`), `287-301` (`addSpatial`) | 73154-73197: `em_sector_range(r) = (floor(mn.x/16), floor(mn.y/16), ceil(mx.x/16), ceil(mx.y/16))`; `em_entry_hits(rects, queries)` — секторный тест + `rect_intersects(..., true)` |
| `StarWorldGeometry.cpp:53-76` (`splitRect`) | 73143-73153 `em_split_rect` (null → `{r}`, иначе `wgeo_split_rect_f`); `em_add` использует `wgeo_split_rect_pos` (позиция как смещение) |
| `StarRect.hpp` (`isNull`, `intersects` с включёнными краями, `boundBoxOf`, `withCenter`) | 73136-73137 `em_rect_null`/`em_rect_is_null` (`±FLT_MAX` в f64), 73199-73214 `em_rects_equal`, 73268-73273 `em_bound_box_of`, 73236-73267 `em_entities_at` |
| `StarWorldServer.cpp:985-1002` (пасс `updateAllEntities`), `1069-1070` (`destroy` раз в тик мира?), `2625-2647` (`queue entity destruction`/Master queue) | 73440-73467 `em_world_step` |

Примечание: точные строки `StarWorldServer.cpp:2625-2647` — очередь уничтожения Master-сущностей (Mode == Master, `EntityMode::Master = 0` из `StarGameTypes.hpp:128-131`, константа 73131 `EM_MODE_MASTER`).

## Модель секторного хеша (наблюдаемая семантика)

16×16 секторы (`IntT = int`): `getSectors` считает `floor(min/16) .. ceil(max/16)` по обеим осям, циклы идут `x0 <= x < x1`, `y0 <= y < y1`, поэтому пустой диапазон (`floor == ceil`) не покрывает ни одного сектора; `addSpatial` пропускает null-rect. Запись находится через прямоугольник запроса, только если (а) у запроса непустой секторный диапазон, (б) хотя бы один не-null rect записи зарегистрирован в непустом секторе, пересекающем диапазон запроса, и (в) хотя бы один не-null rect записи пересекает запрос (`intersects` с включёнными краями). Отсюда сохранены наблюдаемые квирки оригинала:

- касание краем, когда секторный диапазон записи начинается на `ceil`-границе запроса, — промах (например, rect `(16..17, 0..2)` не находится запросом `(15..16, 0..2)`);
- вырожденный запрос или rect записи на кратном 16 (`floor == ceil`) не покрывает секторов: `entitiesAt((16, 5))`, `entitiesAt((32, 5))` для rect `(16..17, …)`/нулевого rect в `(32, 5)` ничего не находят; `closestEntity((16,5), 0)` → `None`, радиус `0.1` → находит;
- линия на `y = 0` (`boundBox` `(0..20, 0..0)`) даёт пустой y-диапазон → кандидатов нет; линия `y = 1` находит `e1`.

## Отличия (документированы)

- Порядок запросов/обхода — порядок вставки записей; в C++ `forEach` возвращает порядок hash-бакетов/указателей, а компараторы `updateAllEntities` нестабильны. Совпадения внутри одного ключа в `entitiesAt` сохраняют порядок обнаружения.
- Секторный хеш — модель по наблюдаемому секторному тесту (без реальных бакетов); вышеописанные квирки сохранены намеренно.
- Арифметика rect/расстояний в f64 поверх f32-полей (`LV2`); в C++ `vmagSquared`/`magnitudeSquared` — f32. Округление монотонно, влияет только на порядок при равных расстояниях (не специфицирован).
- Колбэки — обычные значения `fn(EmEntity) -> EmEntity` без захвата окружения; добавления из колбэка передаются списком `adds` с `from_id` (в `StarWorldServer.cpp` их нет). Колбэк не может изменить id (восстанавливается).
- Ветка null id в `em_set_entity_info` недостижима через `em_update_all` (снимок не содержит null id) — только прямой вызов.
- `EmEntity.mode = None` изображает неинициализированный режим; `em_world_step` проверяет `destroy`/`mode` по состоянию карты после пасса (эквивалентно, т.к. колбэк трогает только свою сущность).
- Привязки unique id выводятся сканированием `unique_id` записей в порядке вставки (нет отдельного `BiHashMap`). Расхождение с C++ только после ошибки дубликата: в C++ старая привязка `oldUnique → id` остаётся (исключение бросается до `removeRight`), и повторный захват старого unique отклоняется; модель же считает его свободным. В E220b-тесте после дубликата у записи `1` unique остаётся `Some("a")`, а `em_unique_id(m4, "a") == 3` (привязка выводится по первому носителю `"a"`).
- `em_remove`/`em_world_step` не воспроизводят побочные эффекты `WorldServer::removeEntity` (обновление тайловых сущностей, `destroy()`, пакеты destroy, `uninit()`) — отложено.
- `forAllEntities` (`StarEntityMap.cpp:209-236`) не портирован: шагу мира он не нужен; отмечено как отложенное.
- Запросы по фильтрам (`entityQuery` с фильтром/сортировкой) не моделируются.

## Тесты (6 блоков, main.blood:73558-74016)

- `bloodbound.E220b spatial index on add and wrap seam` 73558-73642: null-геометрия (`em_new`) хранит несмещённый rect; `splitRect` на шве X (позиция 1022, бокс 0..4 → `(1022..1024)` и `(0..2)`), запросы обеих половин, у записи 2 части; отрицательный X (`-2` → `(0..2)`); сравнение rects в `em_set_entity_info` (shift позиции → пересчёт); запись, чей rect пересекает шов, находится с обеих сторон; исключение null rect из кандидатов; `em_rects_equal`.
- `bloodbound.E220b updateAllEntities sort moves key change` 73643-73737: сортировка по типу (стабильная), `sort_mode == 0` — порядок вставки; смена типа и позиции колбэком; колбэк возвращает изменённые поля; `visited` в порядке обхода; ошибка бокса (позиция/box — новые значения колбэка, rects — старые), `width 10000.5` > 10000 отклонён; колбэк не может изменить id (восстанавливается); `em_sort_ids_by_type`.
- `bloodbound.E220b updateAllEntities add during traversal` 73738-73802: `adds` применяются после колбэка своей сущности и до `updateEntityInfo`; добавленная сущность не обходится в этом пассе; ошибка `em_add` в `adds` возвращает карту с более ранними успешными добавлениями; ошибка unique в `updateEntityInfo`; повторный `em_add` в следующем пассе.
- `bloodbound.E220b queries at line closest find` 73803-73900: фикстура из 4 записей (`e1` `(10..12,0..2)`, `e2` `(10..12,5..7)`, `e3` `(10..12,2..6)`, `e4` `(50..52,10..12)`); линии `(0,0)-(20,0)` → `[]` (секторный квирк), `(0,1)-(20,1)` → `[1]`, `(0,2)-(20,2)` → `[1,3]` (край включительно), `(10,3)-(10,4)` → `[3]`, `(0,6)-(20,6)` → `[2,3]`, `(45,11)-(55,11)` → `[4]`, `(0,11)-(40,11)` → `[]`; `e5 (200..202,0..2)` у шва: `(197,1)-(199,1)` → `[]`, `(198,1)-(200,1)` → `[5]`; `findEntity`; `closestEntity`: обёрнутый X (`center (0,5) r20` → `e3` на 1021, расстояние 3), `(4,5) r10` → `1`, ничья `(7.5,5) r5` → `1`, граница `(15,5) r5` → `None` (25 не `< 25`), `r5.01` → `2`, позиция vs бокс `(95,0) r3` → `None`, `r6` → `4`, пусто `(60,60) r3` → `None`.
- `bloodbound.E220b world step master death queue` 73901-73968: `destroy && mode == Some(0)` попадает в очередь только среди посещённых; `mode 1`/`None` не удаляются; удаление отложено до конца пасса (колбэк видит все записи); порядок `removed` = порядок обхода; ошибка на пассе → ничего не удалено; `visited` содержит посещённых; `em_unique_id` после удаления освобождён; ошибочный колбэк на второй записи.
- `bloodbound.E220b sector hash boundaries` 73969-74016: запись в секторе x=1 не находится запросом `(15..16)`, находится `(15.5..16.5)`; `(0..16)` находит только запись сектора 0; `entitiesAt((16,5))` → `[]`, `(16.5,5)` → `[3]`; нулевой rect в `(32,5)` не находится никогда; нулевой rect в `(32.5,5)` находится запросом `(31..33,4..6)` и `entitiesAt((32.5,5))`; `closestEntity((16,5), 0)` → `None`, `0.1` → `Some(3)`.

## Ревью

- Нативный саб-агент (read-only, `ses_d42e8c40effeEvJ4EGAYhImFpa`, Codex-модель через freecode): **CRITICAL нет**; MINOR: (1) `em_add` обязан заполнять `rects` (учтено в интеграции — `ne.rects = wgeo_split_rect_pos(...)`), (2) `forAllEntities` не портирован (отложено), (3) квирки секторного хеша надо сохранить и не писать C++-паритетные ожидания на краях (сделано: секторный тест + комментарий), (4) остаточная привязка unique после дубликата непредставима в value-модели (задокументировано), (5) f64-ключи сортировки (задокументировано). Проверено OK: порядок проверок и тексты `em_set_entity_info`, снимок и сортировка `em_update_all`, `adds` до `updateEntityInfo`, `em_world_step` (Master = 0, отложенное удаление, ошибка → без удалений), все запросы (`splitRect`, null, инклюзивные края, обёрнутый `diff` в `closestEntity`, строгое `>`).
- Oracle из opencode (`ext_f7e8ab87-29c5-4fac-843b-ac1a3e0c5a63`, `opencode/big-pickle`, вопросы A–J по оригиналу): подтверждены результаты `splitRect`, порядок аргументов дубликата (существующий, текущий), замена rects до ошибки дубликата, порядок ошибок бокс → null id и их тексты, `closestEntity` через `WorldGeometry::diff` (обёрнутый) + позиция + строгое `>` + `radius²` (e3 на 1021 выигрывает с расстоянием 3), линия по `boundBox` `(0..20, 0..0)` в C++ даёт **пусто** из-за пустого y-диапазона секторов, детали шага мира, `Some("")` привязывается штатно.

## Отложено

- `forAllEntities` (`StarEntityMap.cpp:209-236`), фильтры запросов.
- Побочные эффекты `WorldServer::removeEntity` (тайловые сущности, `destroy()`, пакеты destroy, `uninit()`).
- Запросы, зависящие от TileEntity/InteractiveEntity (`forEachEntityAtTile`, `entitiesAtTile`, `findEntityAtTile`, `tileIsOccupied`, `interactiveEntityNear`, `spaceIsOccupied`) — E220d/E220e.
- E220c–h: `EntityFactory`, TileEntity/Plant, Object/Wire, Monster, Npc, master/slave world wiring; живой мир.

## Верификация

- План/волны: `coord/reports/E220-T1--codex-rcn-15--r1.md`; E220a — `wiki/m15a-entity-map.md`, `coord/reports/E220-T1--orc-impl--r1.md`.
- Sandbox-проба вне репозитория (`%TEMP%\opencode\E220b\full\probe.blood` = `main.blood` + E220b impl + tests; `workspace.blood`/`package.blood`/`pkg\lua` скопированы из `E220a\full`): `blood check` ok; targeted `-k 'bloodbound.E220b'` 6/6; full **350/350**. В ходе пробы исправлены: `em_sort_ids_by_type` — параметры-заимствования read-only (клонирование в локальные `ids/types`); ожидания тестов (после ошибки бокса поля сущности остаются значениями колбэка, pos 400, box 1..0, а rects старые; линия на `y=0` даёт `[]`).
- Интеграция в `main.blood`: 4 точечные замены в E220a-блоке (каждая ровно 1 вхождение): `EmEntity` (+`rects`, `destroy`, `mode`) и `EmMap` (+`geom`) 72678-72690; `em_new` (+`geom`) + `em_new_world` 72691-72695; `em_entity_new` (+пустые `rects`, `destroy: false`, `mode: None`) 72697-72707; `em_add` (+`ne.rects = wgeo_split_rect_pos(...)`) 72785-72810. E220b impl добавлен после E220a-тестов (73111) с пустыми строками-разделителями: шапка 73114-73129, код 73130-73467, helpers 73470-73556, тесты 73558-74016; файл 74 017 строк.
- ORC-гейты после интеграции (2026-12-28, `BLOOD_NO_VERDICT_CACHE=1`):
  - `blood check main.blood` → `ok: check`;
  - `blood test --engine native main.blood -k 'bloodbound.E220b'` → picked=6, executed=6, passed=6, failed=0;
  - `blood test --engine native main.blood` → **350/350** passed, failed=0 (344 + 6 E220b);
  - `blood lint main.blood` → 0 строк `: error lint` (exit 1 из-за pre-existing warnings/advice);
  - `blood build --release --opt 2 -o bloodbound.exe` → `ok: built bloodbound.main -> bloodbound.exe` (1 255 424 байта; SHA256 `c007d439696266cb716ef43b4fe868d3f00d3fc1b86dd1720d061d4f24215816` — совпадает с E220a, т.к. `em_*` не вызывается из main и вырезается DCE);
  - `main.blood` SHA256 `777762811dcab1fb50032ebf28d6ccb568b5be401f87115aadc9546e3b0df8fe`;
  - `.\bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` → `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`, exit 0.
- Независимой проверки Codex (вердикт верификатора) нет: Codex CLI заблокирован шлюзом `api.keyruo.com` (403). Есть только ревью нативного саб-агента и oracle из opencode (выше).