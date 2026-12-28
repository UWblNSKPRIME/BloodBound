---
task: E219-T1
module: M14r
slice: E219a collisionSeparate
status: E219a closed; E219b next (independent ACCEPT)
source: OpenStarbound/source/game/StarMovementController.hpp:217-247; StarMovementController.cpp:849-854,995-1056; source/core/StarPoly.hpp:546-697; source/core/StarVector.hpp:146-148,675-677
blood: main.blood:71027-71302 (code 71027-71230, tests 71232-71302), 2 test blocks / 10 calls; commit 9884893
---

# E219a/M14r — collisionSeparate

Автономный срез `MovementController::collisionSeparate` и `maxOrNullCollision`. Принимает готовые полигоны препятствий в общих мировых координатах, сортирует их по `sortPosition` и последовательно сдвигает тело до выхода из пересечений. Мировой запрос, построение движущихся полигонов и `collisionMove` остаются за границей среза.

## Карта C++ → Blood

| Контракт оригинала | Blood |
|---|---|
| H:217-232 `CollisionResult`/`CollisionSeparation` | `MvSep` 71036: correction, solutionFound, moving, kind + отсортированный список |
| H:234-241 `CollisionPoly` | `MvColPoly` 71035; конструктор `mv_col_poly` 71132-71138 |
| game/interfaces/StarPhysicsEntity.hpp:32-45 `MovingCollisionId` | `MvColId { ent:i64, index:u64 }` 71034; в `Option`, без дополнительной проверки `valid()` |
| M:849-854 `maxOrNullCollision` | `mv_max_or_null` 71067-71070; Null=0 доминирует, иначе `ccol_max` |
| P:546-606 `satIntersection` + P:608-697 directional, направление +Y | `mv_sat` 71072-71131; обычный, directed и chooseSign режимы в f32 |
| M:1002-1007 sortDistance + sort | `mv_sep_sort` 71139-71160; f32 ключ, устойчивая вставка по строгому `<` |
| M:995-1056 основной проход и повторная проверка | `mv_collision_separate` 71161-71215 |
| M:998-1000 начальные kind=None/ID=пусто | `max_kind=1`, `moving=.None`, `correction=0`, `intersects_any=false` |

## Численная граница

Оригинал хранит `PolyF`, `RectF`, `Vec2F` и `float` параметры. Публичный вход Blood — `PolyD` и `RectD`, но при построении `MvColPoly` координаты, `sortPosition`, максимальная платформенная коррекция и допуск приводятся к f32. Внутри SAT, смещения, рамки, сортировки, суммы коррекции и `ε²` используются только f32/LV2. Это соответствует замечанию gap-анализа: одного приведения окончательного результата недостаточно.

Проверки рамок используют существующий `rect_intersects(..., false)` (StarRect strict, касание не пересечение). Для пустого полигона `mv_poly_bounds` возвращает `rect_null`.

## Поведение

- Сортировка: `sortDistance = dx*dx + dy*dy` в f32; `sortPosition` и `sortCenter` сначала приводятся к f32. Компаратор строго `<`. Массив результата совпадает с изменённым `collisionPolys`, включая новые `sortDistance`. Стабильная вставка в равных ключах является детерминированным вариантом, но не обещает конкретную перестановку `std::sort`.
- Пропуск: `ignorePlatforms && kind==Platform`, затем отсутствие строгого пересечения текущей рамки тела с рамкой препятствия.
- Режим: `upward` → направленный +Y без chooseSign; иначе Platform → +Y с chooseSign; остальные → обычный SAT.
- Platform принимается только при `hit && 0 < overlap.y <= maximumPlatformCorrection`, где лимит уже f32. Затем тело сдвигается на `overlap`, рамка перестраивается, correction суммируется, ID заменяется только при `Some`, kind проходит `maxOrNullCollision`.
- После любого принятого контакта выполняется второй проход только по не-платформам. Повторный SAT всегда обычный. При `hit && |overlap|² > ε²` вид сворачивается, `solutionFound=false`; correction и moving ID не меняются. При равенстве условие истинно только для `>`, поэтому решение остаётся найденным.
- `MvColId` не проверяется на `valid()`; наличие `Maybe` повторяет M:1033-1034.

## Проверенные векторы

Тело [0,1]×[0,1], sortCenter=(0.5,0.5), по умолчанию `upward=false`, `ignorePlatforms=false`, L=0.25, ε=1/1024. Все числа двоично точные. Независимый C++ probe (codex-ver-12) подтвердил все 10 вызовов; ключи сортировки: 1/1a/1b/3/4/5/6/6a = 0.5625 (в 5 и 6/6a второй ключ 1.265625 и 1.5625 соответственно), 2 = 0.390625, 6b = 2^48.

| № | Сценарий | Результат |
|---|---|---|
| 1 | Platform [−0.75,0.25], ID (7,2), L=0.25 | correction (0,0.25), solution=true, Platform, ID (7,2), sortDistance 0.5625 |
| 1a | L=0.25000001 → f32 ровно 0.25 | коррекция +0.25 принята; 0.2500000298 — следующий float выше |
| 1b | ignorePlatforms=true | нулевая коррекция, None, ID пусто |
| 2 | Platform [−0.625,0.375], L=0.25 | +0.375 > L, контакт отброшен, None |
| 3 | Platform [0.75,1.75], L=2, обычный режим | chooseSign выбирает −0.25, фильтр платформы отвергает |
| 4 | Тот же полигон, upward=true | разрешён +1.75, Platform, solution=true |
| 5 | Block затем Dynamic, ID (8,0), upward=true | сортировка Dynamic→Block; коррекция (0,2.125), Block, ID (8,0) |
| 6 | Null [−1,0] и Block [0.75,2.75], ID (9,1) | коррекция (−0.25,0), residual 1/16 > ε²: solution=false, Null, ID (9,1) |
| 6a | ε=0.25, равенство | solution=true, Block, ID (9,1) |
| 6b | sortPosition.x=16777217 → f32 16777216 | sortDistance=2^48, проверка границы f32 |

## Тесты (2 блока, 10 вызовов)

- `bloodbound.E219a collisionSeparate platform corrections` 71232-71268: 6 вызовов (1, 1a, 1b, 2, 3, 4): L boundary, f32 округление параметра, ignorePlatforms, выбор знака, upward.
- `bloodbound.E219a collisionSeparate ordering, null and solutionFound` 71270-71302: 4 вызова (5, 6, 6a, 6b): сортировка и ID, последовательный контакт, Null, residual ε, f32 sortPosition.

## Deferred

- M:856-993 `collisionMove` целиком: повторы, возврат к исходному телу, maximumCorrection, groundSlope, surfaceMovingCollisionId.
- M:550-560,1090-1117: расчёт ignorePlatforms/лимитов, centerOfTile и построение moving collision полигонов.
- World/Entity запросы, `updateForceRegions`, актёр, поиск пути и подключение `MvSep` к `MoveTickIn` как законченного движения.
- Неэквивалентность `std::sort` при равных ключах; NaN/переполнения f32; пустые полигоны за пределами безопасного `rect_null` пути.

## Gate (ORC)

- `blood check main.blood` → ok.
- targeted native `-k bloodbound.E219` → 2/2 (независимый `-k bloodbound.E219a` тоже 2/2).
- full native → 321/321 (было 319/319 + 2 блока E219a).
- lint → 0 errors (используется cmd /c и подсчёт `: error lint`; exit 1 spurious).
- release `blood build --release --opt 2` → ok.
- preview `bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` → OK 102 sources, Loaded /interface/title/starbound.png, exit 0.

## Верификация

Gap-анализ: `coord/reports/E219-T1--codex-gap-20--r1.md`. Независимый **ACCEPT** `codex-ver-12` r1: `coord/reports/E219-T2--codex-ver-12--r1.md`. Проверены `blood check`, targeted 2/2, full 321/321 и независимый C++ harness по десяти вызовам; расхождений в задокументированной области нет. Дополнительно подтверждены f32 граница 0.249999999→0.25, Null + Block ID и повторяющиеся вершины. Замечания к этой wiki (число вызовов, округление 0.25000001, ключи сортировки) исправлены. При равных sortDistance выбор ID может отличаться от конкретного `std::sort`; это уже отложенная недетерминированная часть контракта, а не блокер E219a.
