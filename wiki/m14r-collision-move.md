---
task: E219-T1
module: M14r
slice: E219b collisionMove
status: closed; ACCEPT by codex-ver-13 r1 (2026-12-28)
source: OpenStarbound/source/game/StarMovementController.cpp:856-993; StarMovementController.hpp:217-247; source/core/StarPoly.hpp:474-476,546-697; source/core/StarLine.hpp:213-219; source/core/StarRect.hpp:164,452-455,681-688,879-880
blood: main.blood:71304-71563 (code 71304-71452, tests 71454-71563), 7 test blocks / 13 derived vectors + 2 extra checks
---

# E219b/M14r — collisionMove

Автономный подшаг `MovementController::collisionMove` по готовым полигонам препятствий в общих мировых координатах. Принимает список, тело, перемещение, флаги, лимиты (C — `maximumCorrection` без масштаба, P — `maximumPlatformCorrection` без масштаба), центр сортировки и `dtStep`. Мировых запросов, нового tick-цикла, A* и ForceRegions здесь нет. Возвращает `MvColMove` = `{res: MoveCollRes, moving: Option<MvColId>, polys: Vec<MvColPoly>}`: последнее поле отдаёт списку обновлённые `sortDistance`, как после `std::sort` в оригинале. Построение кандидатов и интеграция в tick остаются в E219c.

## Карта C++ → Blood

| Контракт оригинала | Blood |
|---|---|
| `StarMovementController.hpp:217-247` `CollisionResult`/`CollisionSeparation` | `MvColMove` 71305 поверх `MoveCollRes` 15971; `moving: Option<MvColId>` |
| `cpp:858-862` scale/eps/P | `mv_collision_move` 71371-71386: `scale = dtStep.to_f32() * 60.0f32`, `eps = 0.001f32 * scale`, `platform_limit = P.to_f32() * scale`, `cap = C.to_f32()` |
| `cpp:864-865` Null body | 71384-71388: возврат до сортировки: `movement`, нулевая коррекция, kind None (1), не на земле, не застрял, slope (1,0), ID нет; список не тронут |
| `cpp:876-899` upward-проход | 71397-71426: при `enable_surface_slope_correction` один вызов `mv_collision_separate(..., upward=true)` с лимитом P*scale; принять, только если `solutionFound`, `mv_slide_allowed(m+correction)` (71363-71368) и `|total| <= C`; ID захватывается только у принятого upward-прохода |
| `cpp:901-920` ordinary | 71397-71427: при отклонённом/выключенном upward — сброс текущего тела к `translated` и `total=0`, kind НЕ сбрасывается; до 3 проходов с caller `ignorePlatforms`; сначала проверка `|total|>C`, затем `solutionFound`; ID не экспортируется |
| `cpp:922-941` fallback | 71397-71427: если не решено и `m != 0`, старт с оригинального тела, `total=-m`, платформы игнорируются безусловно, до 3 проходов, тот же порядок проверок; ID не появляется |
| `cpp:943-952` успех | 71434-71439: `movement=m+total`, `correction=total`, `onGround = total.y > eps`, `isStuck=false`, накопленный kind и ID; slope считается на финальном `checkBody` |
| `cpp:951-987` ground slope | `mv_ground_slope` 71317-71361: f32-границы тела, пад параметром eps, edge-inclusive пересечение, ширина строго `> best`, f32-проекция вершины, `q.y > sortPosition.y`, `dist² <= eps²`, нормализация, разворот при x<0; скан всех отсортированных полигонов, включая платформы |
| `cpp:990-993` провал | 71428-71432: нулевое `movement`, `correction=-m`, kind, `onGround=true`, `isStuck=true`, slope (1,0), ID нет |
| `cpp:954-987` вспомогательные типы | 71307-71314 `mv_widen`/`mv_narrow`/`mv_poly_widen` (f32 ↔ f64 без арифметики) |

## f32-граница

- Вход и выход публичного seam — f64 (`V2`, `PolyD`), внутренние операции — f32 (`LV2`). `movement` сужается один раз; тело сужается `mv_poly_from_v2`; `sep.correction` сужается перед сложением с `total`; расширение — только на границах `V2`/`PolyD`/`RectD` и скалярных параметров E219a.
- `total` и `checkBody` обновляются инкрементально (тело транслируется на каждую коррекцию), а не пересобираются из суммы — округление как в оригинале. Оригинал, `translated` и `current` — отдельные списки вершин.
- `mv_slide_allowed`: при `mag < 0.2f32` истина без деления; иначе `x = u.x / mag`, `min(acos(x), acos(-x)) < 1.0471975511965976f32` (f32-округление pi/3).
- Индексный размер `sortCenter` — f64-параметр, сужается в `mv_sep_sort` внутри E219a. Равные `sortDistance` разрешаются устойчивой вставкой E219a; конкретный порядок `std::sort` при равенстве не обещается.
- E219a вызывается без дублирования SAT/сортировки: `mv_collision_separate` 71161-71215 переиспользуется из E219b.

## Детерминированные векторы

Общие параметры: `B=(0,0,1,1)`, центр `(.5,.5)`, `dtStep=1/60` (scale=1), `C=1`, `P=.25`, `ignore=false`, upward выключен, если не указано. Исключения: вектор 1 передаёт центр явно `(0,0)` (71457), векторы 4-5 используют `C=.25` (71477-71481), векторы 12-13 — изменённые центры тела `(.5,1.5)` и `(-.5,.5)` (71513, 71528). `F=(-2,-1,3,0)` с sortPosition `(.5,-.5)`, ID `(8,0)`, kind Block=5, если не указано. G/S — onGround/isStuck.

| № | Случай | movement | correction | kind | G/S | ID |
|---|---|---|---|---|---|---|
| 1 | Пустое тело, m=(.5,-.25) | (.5,-.25) | 0 | 1 | F/F | – |
| 2 | F, m=(0,-.25), upward on, C=.25 | 0 | (0,.25) | 5 | T/F | (8,0) |
| 3 | То же, upward off | 0 | (0,.25) | 5 | T/F | – |
| 4 | F как Platform=2, m=(0,-.25), upward on, P=.125, C=.25, dtStep=1/30 (P*scale=.25) | 0 | (0,.25) | 2 | T/F | (8,0) |
| 5 | То же при 1/60 (P*scale=.125) и отдельно при 1/30 с ignore=true (C=.25) | (0,-.25) | 0 | 1 | F/F | – |
| 6 | F, m=(0,-1/1024) | 0 | (0,1/1024) | 5 | F/F (1/1024<eps) | – |
| 7 | То же, dtStep=1/120 (eps=.0005) | 0 | (0,1/1024) | 5 | T/F | – |
| 8 | F, m=(0,-.25), C=.125 (обе фазы превышают лимит) | 0 | (0,.25) | 5 | T/T | – |
| 9 | F сдвинут вверх на .25 (sort Y=-.25), m=0, upward on: вертикаль отклонена углом, ordinary решает | (0,.25) | (0,.25) | 5 | T/F | – |
| 10 | Тот же сдвинутый F, m=(-.5,0), upward on | (-.5,.25) | (0,.25) | 5 | T/F | (8,0) |
| 11 | Сжатие S: Null (-1,0,0,1) + Block (.75,0,2.75,1), Block подан первым, m=0; 3 прохода ordinary, fallback не запускается | 0 | 0 | 0 | T/T | – |
| 12 | S, тело (0,1,1,2) с центром сортировки (.5,1.5), m=(0,-1), платформа H (-2,1,3,1.125); ordinary провален, fallback от оригинала игнорирует H и укладывается ровно в C=1 | 0 | (0,1) | 0 | T/F | – |
| 13 | Ramp R (-2,-2),(2,-2),(2,2), тело (-1,0,0,1) с центром сортировки (-.5,.5), m=(0,-.125), upward on; при sort Y=-2/3 slope ≈(.70710677,.70710677), при sort Y=0 — строго (1,0) | ≈0 (|y|<1e-6) | ≈(0,.125) | 5 | T/F | (8,0) |

Примечание: в gap-отчёте (E219-T1--codex-gap-21--r1.md) для вектора 9 указано movement 0 — это ошибка отчёта; C++ StarMovementController.cpp:945 возвращает movement = m + total = (0,.25), что и проверяет тест.

Дополнительные проверки:

- Только caller: velocity (3,-4), `P=0.125+0.025*|v|` даёт 0.25f32 до dt-масштабирования; положительный Y включает ignore (условие `explicitIgnore || vel.y>0`). Внутри solver P масштабируется ровно один раз.
- Отклонённый upward не экспортирует ID: стена x∈[1.375,2.375], тело [0,1]², m=(.5,0), upward on, C=.125 → upward-коррекция (0,.5) проходит угол (45°<60°), но `|total|=.5>C`, поэтому ordinary даёт correction (-.125,0), movement (.375,0), kind 5 без ID. Для пола с upward-коррекцией .25 при C=.125 — провал, ID также отсутствует.

## Тесты (7 блоков, main.blood:71454-71563)

- `bloodbound.E219b collisionMove empty, upward and ordinary` 71454-71472: пустое тело без сортировки, upward с ID, ordinary без ID, превышение C.
- `bloodbound.E219b collisionMove platform and tolerance scaling` 71473-71489: платформенный лимит при 1/30 и 1/60, ignore, eps на границе onGround при 1/60 и 1/120.
- `bloodbound.E219b collisionMove slide angle` 71490-71499: вертикальный upward отклонён углом → ordinary; отрицательное горизонтальное направление принято с ID.
- `bloodbound.E219b collisionMove squeeze and original-body fallback` 71500-71519: сжатие, исчерпание 3 циклов, fallback от оригинала с H и успех ровно на C.
- `bloodbound.E219b collisionMove ramp closing edge and strict height` 71520-71540: slope по закрывающему ребру и строгое `q.y > sortY`.
- `bloodbound.E219b caller platform limit before dt scaling` 71541-71550: P до масштабирования и ignore при положительном Y.
- `bloodbound.E219b rejected upward IDs never escape` 71551-71563: ID отклонённого upward не протекает в ordinary и failure.

## Отложено (E219c и далее)

- Построение кандидатов: union bounds+translated, регионы, wrapped-сдвиг и пересечение тайлов (cpp:556-558, 1073-1106); движущиеся платформы из сущностей (cpp:718-739, 1108-1117).
- Живой мир/сущности, lookup ID к позиции, surface persistence, tickMaster wiring, интеграция в `main.blood:16028-16087`: решение о вызове solver на каждом подшаге и сохранение инъекции результата.
- Проверка на реальном клиенте (окно/рендер) — вне этого среза.

## Верификация

- Код закоммичен: `c29bc13` (main.blood:71304-71563).
- Gap-анализ: `coord/reports/E219-T1--codex-gap-21--r1.md` (13 векторов; движение вектора 9 исправлено по C++:945).
- Sandbox-реализация: `codex-impl-22` r1, отчёт `coord/reports/E219-T1--codex-impl-22--r1.md`: полный sandbox `blood check` exit 0, E219b 7/7, изолированный срез 9/9 native и release, новых lint-диагностик E219b нет.
- ORC-гейты после интеграции (`main.blood:71304-71563`, Blood 0.0.23, `BLOOD_NO_VERDICT_CACHE=1`):
  - `blood check main.blood` → `ok: check`;
  - `blood test --engine native main.blood -k 'bloodbound.E219'` → picked=9, executed=9, passed=9, failed=0 (2 блока E219a + 7 блоков E219b);
  - `blood test --engine native main.blood` → **328/328** passed, failed=0;
  - `blood lint main.blood` → 0 строк `: error lint`, диагностик E219b нет (21760 warning — прежние);
  - `blood build --release --opt 2 -o bloodbound.exe` → `ok: built bloodbound.main -> bloodbound.exe`;
  - `.\bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` → `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`, exit 0.
- Замечание по окружению: пока в дереве лежали временные sandbox-файлы `coord/sandbox/**/*.blood`, запуск `blood check` из корня репозитория зависал (член workspace `"."` подхватывает их как модули: `rejected unbound_name`). Временники вынесены из репозитория, корневой ws-кэш пересобран с нуля — check снова проходит за ~1–2 минуты.
- Независимая проверка E219b: `codex-ver-13` r1, отчёт `coord/reports/E219-T2--codex-ver-13--r1.md` — **ACCEPT** (2026-12-28): `blood check` ok, targeted 9/9, full 328/328, 18/18 независимых C++-проб (оригинальные StarPoly/geometry-заголовки, без подмены геометрии/солвера).
- Некритичные замечания верификатора учтены: номера строк пустого возврата (71384-71388), явный центр `(0,0)` в векторе 1, `C=.25` в векторах 4-5, изменённые центры тел в векторах 12-13, убрана не относящаяся к построению кандидатов ссылка `cpp:1058-1071`. E219b закрыт; интеграция в живой мир остаётся за E219c и последующими срезами (решение по интеграции этим отчётом не выносится).

