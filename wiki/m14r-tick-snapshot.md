---
task: E219-T1
module: M14r
slice: E219d real collision substeps in the master tick (move_tick_master_snapshot + mv_tick_step)
status: implemented by ORC, ORC gates green; ver-e219d r1 REJECT (B1 yclamp bound) fixed 2026-12-30, re-verification pending
source: OpenStarbound/source/game/StarMovementController.cpp:245-247,281-286,342-351,365-376,477-696,718-739,856-993,1073-1117; StarMovementController.hpp:18-70,280-292; source/base/StarWorldGeometry.hpp:164-169,179-185,210-232; source/core/StarMathCommon.hpp:209-214,237-248; source/core/StarVector.hpp:474-478,665-671; source/core/StarPoly.hpp:262-264,374-377
blood: main.blood:71879-72669 (code 71879-72177, test helpers 72180-72232, tests 72234-72669), 6 test blocks / 21 derived vectors
---

# E219d/M14r4 — collision substeps in the master tick

Чистый seam `move_tick_master_snapshot(p: MoveParamsX, st_in: MoveState, frame: MvTickFrame, scene: MvTickScene, previous_id: Option<MvColId>) -> MvTickOut { state, selected_id, relative_position }` (72022-72178) и выделенный шаг `mv_tick_step(scene, pos, rel, zero_g, dt_steps) -> MvTickStep { body, plan, count, out, speed, vdir, ignore_platforms }` (72005-72020). На каждом включённом, непустом и реально исполненном подшаге делается свежий план → сбор кандидатов (`mv_query_plan` / `mv_query_collisions` из E219c) → один вызов `mv_collision_move` (E219b) → коммит состояния в порядке оригинала. Сцена (`MvTickScene`: локальный полигон, поворот, width/height, C, Pbase/Pfactor, флаги, ignored, категории, blocks, moving) и кадр (`MvTickFrame { dt, world_g, liquid_pct }`) подаются снаружи неизменяемыми снимками; живых запросов к миру/сущностям, кэша и игрового цикла здесь нет. Legacy `move_tick_master` не тронут.

## Карта C++ → Blood

| Контракт оригинала | Blood |
|---|---|
| MC:477-499 (старт кадра) | 72038-72058: входящий ID ищется в `scene.moving` через `mv_find_slot` (точные `ent`+`index`, `assert count <= 1`, слот может быть вне запроса); `delta = (mv_diff_f32(surf_raw.x, s.surf_pos.x, width), surf_raw.y - s.surf_pos.y)`; `mv_translate` (лимит + wake); `nsv = delta/dt`; `nv = vel - surf_vel + nsv` через `mv_set_vel` (клэмп + wake); `surf_vel = nsv`. Если слота нет — обнуляются только `surf_pos`/`surf_vel`, скорость не трогается |
| MC:281-286,342-351,365-376; WG:164-169,179-185,210-232; Math:209-214,237-248 | `mv_limit_f32` 71911-71915 (X `pfmod` при `width != 0`, Y `clamp [0, (float)nextafter((double)height, 0)]`: для целых высот граница равна самой высоте, `m_size[1]` — unsigned, поэтому `std::nextafter` выбирает double-перегрузку; исправлено в r13 по ver-e219d B1), `mv_diff_f32` 71917-71923 (X wrap, Y вычитание), `mv_clamp_speed_f32` 71924-71931 (только `speed_limit`, направление сохраняется, ноль остаётся нулём), `mv_set_pos` 71933-71937 (сначала лимит, wake при изменении любой компоненты), `mv_translate` 71938-71940, `mv_set_vel` 71942-71946 (сначала клэмп, wake при `|old-new| > .0001`, счётчик rest не сбрасывает) |
| MC:501-531 (расписание) | 72059-72073: отсчёт rest (wake только ниже нуля); `rel = zero` если resting, иначе `vel`; `original_movement = rel*dt` до вычитания `surf_vel`; при surface `rel -= surf_vel`; сброс correction в 0, slope в (1,0), selected в None; `steps = floor(|rel|*dt/maxStep) + 1` при `maxStep > 0`, иначе 1; rest → 0 |
| MC:245-247,533-543 (bypass) | 72079-72088: при `!collision_enabled || local.verts.len() == 0` — `translate` на `movement`, slope flat, `surf_vel = 0`, очистка colliding/stuck/null_colliding/sticking/on_ground; ни плана, ни солвера, ни обновления ID |
| MC:281-286,545-560; Poly:374-377 | `mv_tick_body` 71974-71985: f32-вершины локального полигона поворачиваются вокруг начала координат `(x*c - y*s, x*s + y*c)` и сдвигаются на текущую лимитированную позицию; `mv_tick_step` 72005-72020: `speed = |rel|`, `vdir = rel/speed` (ноль при `speed == 0`), `ignore = scene.ignore_platform || rel.y > 0`, `zero_g = !gravity_enabled || gravity_mult == 0 || world_g == 0`; `C = max_correction`, `P = Pbase + Pfactor*speed` в f32; `m = rel*dt_steps`; `mv_query_plan` → `mv_query_collisions` → `mv_collision_move(..., slope_enable && !zero_g, C, P, sort_center, dt_steps)` (E219b сам масштабирует P на `60h` и ε, C не масштабируется) |
| MC:562-621 (коммит и отклик) | 72090-72114: сначала `translate` на `out.movement`; kind 0 → `null_colliding = true` и `break` до записи ID/slope/correction (остаются записи прошлых шагов и нетронутые входящие флаги); иначе `null_colliding = false`, замена slope и selected (включая None), накопление correction, `colliding = nonzero || stuck`, `on_ground = !zero_g && out.on_ground`, `stuck`; при nonzero — `mv_step_response` 71954-71972 |
| MC:581-621 (sticky/bounce/axis-cancel) | `mv_step_response`: sticky и `kind != 4` → `rel = -unit(corr)*force/mass*dt_steps`, `sticking = true`, stop; иначе при `bounce_factor != 0` → `cdir = unit(corr)`, `dot = cdir·(-vdir)`, `adj = cdir*(speed*dot)`, `rel += adj*(1+bounce)`, stop = `stop_on_first_bounce`; иначе покомпонентное гашение с полным `dt`: при `rel < 0 && corr > 0` → `min(0, rel + corr/dt)`, при `rel > 0 && corr < 0` → `max(0, rel + corr/dt)` |
| MC:625-628,634-646 | 72115-72135: `if !colliding { sticking = false }`; `new_velocity = rel + surf_vel`; финальный локальный слот: старт от входящего resolved-слота, перекрытие найденным selected; `relative = (diff(pos.x, local_raw.x, width), pos.y - local_raw.y)`, `surf_pos = local_raw`; иначе `surf_pos = surf_vel = 0`, `relative = None` |
| MC:648-693 (хвост) | 72137-72170: `buoy = liquid_buoy*lq + air_buoy*(1-lq)`, `g_eff = wg*mult*(1-buoy)`; при `!zero_g && !sticking` env `(0, -g_eff*dt)`, скольжение по склону при `on_ground && slope_sliding_factor != 0 && slope.y != 0`: `k = slope.x*slope.y`, `t = (-slope.x, -slope.y)*k`, `env += t*ssf` (без dt); rest-тест по сохранённому `original_movement`: `!resting && !sticking && |orig.x| < .0001 && orig.y*g_eff <= 0 && |orig.y + corr.y| < .0001` → `resting = true`, `rest_ticks = rest_duration`; трение при `friction_enabled`: `fric = lq*liquid_fric + (1-lq)*air_fric`, на земле `max(fric, ground_fric)` и `refv = surf_vel`, иначе 0; `factor = clamp(fric/mass*dt, 0, 1)`; lerp `new_velocity` к `refv`; финальный `mv_set_vel` (может разбудить, сохранив rest_ticks); возврат расширенного state + selected + relative |

## Отличия (документированы)

- Нулевая скорость при bounce: в C++ `normalize(zero)` даёт NaN; здесь `vdir` — нулевой вектор, `adj` нулевой, скорость не меняется, stop не срабатывает.
- `sticking` — bool (в оригинале накопление угла не портировано; важны только sticky-break и очистка).
- Плоский список только присутствующих слотов не отличает отсутствующую сущность от отсутствующего индекса: оба случая трактуются как «локального слота нет, сохранить входящий local» (при наличии входящего resolved-слота).
- `frame.world_g` используется и для zeroG, и для хвостовой гравитации/rest-теста вместо живого `world()->gravity(position())`.
- `width == 0` в `mv_diff_f32` возвращает прямое вычитание (отличие E219c, закреплённое регрессией).
- `mv_limit_f32`: граница Y — f32-значение `nextafter((double)(unsigned)height, 0)` (для целых высот сама высота; 0 остаётся 0). До r13 стояла nextafter-down f32-высота (31.9999981f при height 32), это был блокер B1 ver-e219d r1; регрессии в блоке `bloodbound.E219d limit top boundary`.
- `mv_find_slot` отвергает дубликаты ID (`assert count <= 1`); разрежённые индексы сохраняются; слот для входящего ID ищется по всему снимку, включая слоты вне запроса.
- `blocks`/`moving` — фикстуры колбэка/снимка; кэша, CollisionGenerator и живых запросов нет.

## Тесты (6 блоков, main.blood:72234-72669)

- `bloodbound.E219d body and fresh sweep` 72234-72314: вектор 1 (F: план, центр, регион, тайлы, тело, принятая коррекция .25 вверх, флаги состояния), 12 (2 шага по расписанию, 2 свежих запроса, сначала нет кандидатов, затем стена), 19 (повёрнутый треугольник, f32-вершины, центр-среднее, регион).
- `bloodbound.E219d bypass rest wake` 72315-72390: 3 (bypass по выключенной коллизии и по пустому телу, все контактные флаги сброшены), 10 (rest-отсчёт 1→0 без запроса, затем пробуждение и rest_ticks 3), 17 (rest выставлен в хвосте и разбужен финальным сеттером, ticks остаются 3), 18 (обёрнутый перенос будит до отсчёта, ticks 2, relative (.25, 1)).
- `bloodbound.E219d flags limits and slope` 72391-72488: 2 (треугольник, подъём ровно C=.5 на 45°, slope (0.70710677, 0.70710677)), 7 (явный ignore платформы: 1 кандидат, нет попадания; ignored entity/фильтр: 0 кандидатов; авто-ignore при `rel.y > 0` с перекрытием), 8 (zero_g отключает upward/slope, обычный проход всё равно поднимает .25; ground тика false; slope_enable=false), 15 (P на шаг зависит от скорости, 2 шага с пересчётом P).
- `bloodbound.E219d null stuck and stops` 72489-72559: 4 (Null прерывает после первого из 2 шагов: null_colliding=true, остальные флаги false, correction 0), 9 (коррекция сверх C: провал upward/ordinary/fallback → stuck+ground, correction (-.125, .25), vEnd (0,-2), не resting, т.к. v.x=1), 16 (sticky-break: vEnd (0,-.5); bounce + stop_on_first_bounce: vEnd (1,0); заранее выставленный sticking снимается на Slippery kind=4 при включённом sticky), плюс проверки флагов.
- `bloodbound.E219d carrier lifecycle` 72560-72622: 5 (первая посадка на A), 6 (следующий тик: перенос один раз, свежий solve), 13 (игнорируемая сущность-носитель всё равно переносится по ID; ID None, но сохранены raw (5,3), sv (4,0), relative (-0.375, 0.75); следующий тик с None очищает), 14 (входящий (17,9) отсутствует; (17,3) присутствует, но вне запроса).
- `bloodbound.E219d substep response` 72623-72669: 11 (2 подшага: перенос один раз, гашение по полному dt, свежий A на каждом шаге, c=(0,.375), vEnd (4,-3)), 20 (bounce, второй шаг вверх игнорирует платформу, флаги только последнего шага), 21 (первый шаг приземляется на A, второй попадает в Null: сохраняются прежние ID/флаги, коррекция не накапливается).

## Отложено

- Живые запросы к миру/сущностям, кэш `CollisionGenerator`/`StarTileSectorArray`, история скоростей moving-сущностей, выборка `gravity(position)`/`liquidLevel`, персистентность выбранного ID между кадрами движка, проводка в игровой цикл/EntityFactory; реальный клиент окна.

## Верификация

- Контракт: `coord/reports/E219-T1--codex-gap-25--r1.md` (codex-gap-25): 21 независимый вектор, 6 групп тестов, таблица разрешения ID.
- Реализация и тесты: ORC (`orchestrator-01`, freecode), т.к. Codex CLI был заблокирован шлюзом `api.keyruo.com` (403). Sandbox-проба вне репозитория: `%TEMP%\opencode\E219d\full\probe.blood` = неизменённый `main.blood` + LF + сниппет + 3 файла тестов; `blood check` ok, targeted 6/6, full 341/341. В ходе пробы исправлены: 16× `let mut` (загрузчик Blood отвергает `let mut`), формула carry-delta (теперь `mv_diff_f32(surf_raw.x, s.surf_pos.x, width)` по M:490), выделен `mv_tick_step`, уточнены ожидания тестов 9/13/14.
- Интеграция: `main.blood:71879-72669` (код 71879-72177, тестовые helper'ы 72180-72232, тесты 72234-72669); реализация вставлена после E219c (71878) с разделителем; legacy `move_tick_master` не изменён.
- ORC-гейты после интеграции (Blood 0.0.23, `BLOOD_NO_VERDICT_CACHE=1`, 2026-12-28):
  - `blood check main.blood` → `ok: check`;
  - `blood test --engine native main.blood -k 'bloodbound.E219'` → picked=22, executed=22, passed=22, failed=0 (2 блока E219a + 7 E219b + 7 E219c + 6 E219d);
  - `blood test --engine native main.blood` → **341/341** passed, failed=0;
  - `blood lint main.blood` → 0 строк `: error lint` (только pre-existing warnings/advice; exit 1 из-за предупреждений);
  - `blood build --release --opt 2 -o bloodbound.exe` → `ok: built bloodbound.main -> bloodbound.exe` (1 255 424 байта);
  - `.\bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` → `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`, exit 0.
- Независимая проверка E219d: `coord/reports/E219-T1--ver-e219d--r1.md` (BLOO-5, 2026-12-29): 21 вектор совпал, но **REJECT** по B1 — `mv_limit_f32` брал nextafter-down f32-высоту вместо `(float)nextafter((double)(unsigned)height, 0)`.
- B1 исправлено ORC 2026-12-30 (отчёт `coord/reports/E219-T1--orc-impl--r2.md`): `mv_limit_f32` 72500-72508, новый блок `bloodbound.E219d limit top boundary` 73263-73295 (битовая граница 32.0f, выход за верх, height 0, два контрастных тик-вектора). Гейты: check ok, E219d 7/7, full 517/517, lint 0 ошибок (32 745 warning), release ok (exe SHA без изменений), preview OK 102 sources; снимок 119 337 строк SHA256 7a1c298b…. Ждёт перепроверки BLOO-5.