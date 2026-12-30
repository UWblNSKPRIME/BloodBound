---
task: E219-T1
module: M14r
slice: E219c collision candidates (mv_query_plan + mv_query_collisions)
status: implemented, ORC gates green; independent verification codex-ver-14 pending (2026-12-28)
source: OpenStarbound/source/game/StarMovementController.cpp:545-560,718-739,856-869,995-1014,1073-1117; StarMovementController.hpp:234-247; source/core/StarWorldGeometry.hpp:210-215,245-258; source/core/StarMathCommon.hpp:209-214,237-248; source/core/StarPoly.hpp:474-476,492-497; source/core/StarVector.hpp:601-606; source/core/StarRect.hpp:283-285,368-371,462-472,570-582,732-743; source/game/StarCollisionBlock.hpp:9-18,72-80; source/game/StarGameTypes.hpp:164-166; source/game/interfaces/StarPhysicsEntity.hpp:14-26,32-44; source/game/interfaces/StarWorld.hpp:223-231; source/game/StarForceRegions.cpp:18-24
blood: main.blood:71565-71878 (code 71565-71651, fixture helpers 71653-71692, tests 71694-71878), 7 test blocks / 15 derived vectors
---

# E219c/M14r3 — collision candidates

Два чистых seam-а для построения списка препятствий одного подшага из **поданных снаружи** снимков: `mv_query_plan(body: PolyD, movement: V2, cap: f64) -> MvQueryPlan { r#region: RectD, tiles: RectI, sort_center: V2 }` и `mv_query_collisions(r#region: RectD, width: i64, blocks: Vec<CollisionBlockM>, moving: Vec<MvMovingSnapshot>, ignored: Vec<i64>, categories: StrSet) -> Vec<MvColPoly>`. Вход — мировые координаты тела (PolyD/V2/RectD, f64), выход — несортированный свежий `Vec<MvColPoly>` с `sortDistance=0`, который затем потребляют существующие `mv_sep_sort` / `mv_collision_separate` / `mv_collision_move` без дублирования SAT/сортировки. Живых запросов к миру, кэша, CollisionGenerator и привязки к tick-циклу здесь нет (E219d).

`r#region`: Blood 0.0.23 резервирует слово `region` как ключевое, поэтому поле и параметр называются `r#region` (доступ `p.r#region`, как в `MvQueryPlan` 71566 и `mv_query_collisions` 71608).

## Карта C++ → Blood

| Контракт оригинала | Blood |
|---|---|
| MC:545-560, H:234-247, PhysicsEntity:14-26,32-44 | `MvQueryPlan` 71566, `MvMovingSnapshot { id: MvColId, position: V2, local: PolyD, kind: i64, filter: PfrPcf }` 71568 — план тела в мировых координатах и присутствующие moving-слоты с исходным entity и индексом |
| Poly:474-476,492-497; Vector:601-606 | `mv_poly_mean` 71570-71580: сумма вершин слева направо в f32, деление каждой компоненты на f32-кол-во вершин; используется для оригинала тела (plan.sort_center) и для транслированного moving-полигона |
| MC:556-559,1089; Rect:283-285,368-371,462-472,570-582 | `mv_rect_pad` 71581-71584, `mv_rect_translate` 71585-71588, `mv_query_plan` 71590-71596: тело/движение/cap сужаются до f32; B = bounds(body) с паддингом C; Q = combine(B, B + m); tiles = integral(Q с паддингом 1) через floor/ceil (лишняя единица — только для запроса тайлов) |
| WG:210-215,245-258; Math:209-214,237-248 | `mv_nearest_x` 71599-71605: только X; `width == 0` → сразу `t`; ранний выход при `|t-s| < f32(W/2)` (целочисленное `W/2` в guard); иначе `d = pfmod_f32(t,W) - pfmod_f32(s,W)`, вычитание `W` при `d > W/2.f` и прибавление `W` при `d < -W/2.f` (строгие сравнения, ничьи на половине ширины сохраняют знак разности по модулю); результат `s + d`. Y не оборачивается никогда |
| MC:1073-1106; CB:9-18,72-80; GT:164-166; Rect:732-743 | `mv_query_collisions`, ветка террейна 71614-71635: пустой регион (до и после сужения) → пустой vec; `kind == 1` (None) и блоки с 0 вершин пропускаются; `anchor = Q.mn.x`; `d.x = mv_nearest_x(anchor, vertex0.x, width) - vertex0.x`, `d.y = 0`; поданные `block.bounds` сдвигаются на `d` и проверяются инклюзивно (`rect_intersects(..., true)`); затем `poly_x`/`poly_y` (равной длины, `assert`) в исходном порядке переводятся в f32 и сдвигаются на `d`; `sort_pos = (f32(sx)+.5, f32(sy)+.5)` в координатах callback'а БЕЗ `d`; `moving = None`, kind сохраняется, `sort_distance = 0` |
| MC:718-739,1108-1117; World:223-231; ForceRegions:18-24 | ветка moving 71636-71649: слоты в поданном порядке, после всех блоков; пропуск при `lst_contains(ignored, id.ent)` или провале `pfr_pcf_check(filter, categories)` (whitelist требует пересечения, blacklist — пустого); `pos = (mv_nearest_x(anchor, position.x, width), position.y)`; локальный полигон транслируется на сам `pos` (не на дельту и не к ближайшей вершине); bounds пересчитываются `mv_poly_bounds`; инклюзивное пересечение с Q (пустой локальный полигон даёт пустые bounds и промах); `sort_pos = mv_poly_mean(translated)` в f32; `moving = Some(id.clone())`, kind сохраняется даже None, `sort_distance = 0` |
| MC:558-560,856-869,995-1014 | передача списка без изменений в существующие `mv_sep_sort` 71139 / `mv_collision_separate` 71161 / `mv_collision_move` 71371; порядок равных ключей после сортировки не обещается |

## Детали

- f32-граница: публичные входы f64; план считает в f32 (сужение `mv_narrow`, расширение `mv_widen`); коллектор повторно сужает регион. `mv_poly_mean` — f32-среднее, затем расширяется в `V2` (f64).
- Отличие D1 от C++ (осознанное, task-specified; подтверждено ORC 2026-12-30 по ver-e219c r1): при `width == 0` возвращается прямо `t`, тогда как C++ считает `(t - s) + s`, что может округлить (например, `s = -2.25`, `t = 1e-8f`: контракт сохраняет `t`, C++ даёт 0). Поведение закреплено регрессионным тестом в `nearest image`.
- Отличие D2 от C++ (осознанное, task-specified; подтверждено ORC 2026-12-30 по ver-e219c r1): `mv_query_collisions` возвращает пустой результат раньше, если регион (или его f32-сужение) имеет `max <= min`; в оригинале проверки пустоты нет, и тайлы `region.padded(1)` с инклюзивным пересечением могли бы дать касание края. Закреплено тестом `zero-width region` в блоке `order and reset`.
- `blocks` — фикстура колбэка `CollisionBlockM { kind, sx, sy, poly_x, poly_y, bounds }` в поданном порядке; фильтра `ccol_is_solid` нет, `Null=0`, `Platform=2`, `Dynamic=3`, `Slippery=4`, `Block=5` сохраняются; пропускается только `None=1`. Никакого добавления tile-origin, клиппинга/разрезания/смены обхода/SAT/дедупликации; `block.space` остаётся в системе координат callback'а.
- Формула wrap: `anchor = Q.mn.x` (f32), X-обёртка применяется и к вершинам террейна (через сдвиг `d`), и к позиции moving-слота (`position.x`); `width` — неотрицательная ширина мира в мировых единицах, 0 = без обёртки.
- Никаких velocity/sweep/экстраполяции у moving-слотов: позиция берётся как подана (после X-обёртки).

## Тесты (7 блоков, main.blood:71694-71878)

- `bloodbound.E219c sweep and integral` 71694-71715: векторы 1-2 — движение/лимиты вызывающего, паддинг неподвижного тела, swept Q, integral I, нулевой и `2^-24` паддинг.
- `bloodbound.E219c blocks and edges` 71717-71750: векторы 3-5 — упорядоченные вершины кейса 15, строгий и инклюзивный контакт, последовательность kind, пустой блок; синтетический несогласованный кэш сохраняет сдвинутые bounds, даже если геометрия лежит вне Q.
- `bloodbound.E219c nearest image` 71752-71784: векторы 6-8, 15 — оба направления обёртки, все вершины, отсутствие Y-обёртки и клиппинга, ничьи на половине ширины, нечётный guard, нулевая ширина, «сырой» отрицательный space и позиция moving-слота; существующая сортировка даёт 90.25 для вектора 6.
- `bloodbound.E219c moving slots` 71786-71814: векторы 9-11 — обёрнутый треугольник, игнорируемая сущность, отсутствующий слот, whitelist/blacklist pass/fail, сохранённые ID 7:3 и 7:4, corner None, зазор и пустой локальный полигон.
- `bloodbound.E219c float centers` 71816-71826: вектор 14 — большие X после сдвига и точное среднее 8388609 для moving- и body-центров.
- `bloodbound.E219c order and reset` 71828-71845: вектор 13 — дубликаты террейна, порядок запроса 9:2 затем 3:0, свежий результат, null- и zero-width регионы.
- `bloodbound.E219c solver handoff` 71847-71878: вектор 12 — два платформенных сегмента переживают сбор; подъём и явный ignore дают нулевую коррекцию; в покое коррекция .25 сохраняет 5:1; пустые снимки через `mv_collision_move` дают нулевые movement/correction, плоский slope, kind 1, без ID, не на земле и не застрял.

## Отложено

- Живые запросы к миру/сущностям, свежесть кэша `CollisionGenerator`/`StarTileSectorArray`, выборка слотов реальных сущностей.
- Разрешение выбранного moving ID обратно в surface-позицию и перенос surface velocity — E219d (gap-отчёт `coord/reports/E219-T1--codex-gap-25--r1.md`).
- Персистентность ID, проводка в `move_tick_master` / `MoveTickIn`, игровой цикл.

## Верификация

- Контракт: `coord/reports/E219-T1--codex-gap-23--r1.md` (codex-gap-23): 15 независимых векторов, 7 предлагаемых тест-блоков.
- Sandbox-реализация: `codex-impl-24` r1, отчёт `coord/reports/E219-T1--codex-impl-24--r1.md`: sandbox вне репозитория (`%TEMP%\\opencode\\E219c`), probe = неизменённый `main.blood` + LF + snippet; full `blood check` ok, targeted 16/16 (9 прежних + 7 новых), full `335/335`, isolated 16/16, lint — 0 новых диагностик, ошибок 0. Все 15 векторов gap совпали; независимого C++-прогона не было.
- Код закоммичен: `cc25ebb` (`main.blood:71565-71878`; вставка после `main.blood:71563` пустой строкой-разделителем, текст побайтно равен проверенному probe, SHA256 `F3FD0AE9F451411E1538C04106943F60EA24895598282E8D4329D7D471127E44`).
- ORC-гейты после интеграции (Blood 0.0.23, `BLOOD_NO_VERDICT_CACHE=1`, 2026-12-28):
  - `blood check main.blood` → `ok: check`;
  - `blood test --engine native main.blood -k 'bloodbound.E219'` → picked=16, executed=16, passed=16, failed=0 (2 блока E219a + 7 блоков E219b + 7 блоков E219c);
  - `blood test --engine native main.blood` → **335/335** passed, failed=0;
  - `blood lint main.blood` → 0 строк `: error lint` (21760 warnings, 18075 advice; в диапазоне сниппета 71565+ диагностик 0);
  - `blood build --release --opt 2 -o bloodbound.exe` → `ok: built bloodbound.main -> bloodbound.exe` (6.6 с);
  - `.\bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` → `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`, exit 0.
- Независимая проверка E219c: `coord/reports/E219-T1--ver-e219c--r1.md` (BLOO-5, 2026-12-29): **ACCEPT** — все 15 контрактных векторов совпали, гейты зелёные; расхождения D1 (width 0 -> прямое t) и D2 (ранний выход для пустого региона) подтверждены ORC 2026-12-30 как task-specified и записаны в раздел «Детали». E219c закрыт.
