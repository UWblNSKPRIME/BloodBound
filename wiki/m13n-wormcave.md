---
task: E213-T1
module: M13n
title: WormCaveSector / WormCaveSelector (game/terrain/StarWormCave.hpp:8-37 + .cpp:1-157)
status: done (E213-T2 r1 ACCEPT, codex-ver-09)
source: OpenStarbound/source/game/terrain/StarWormCave.hpp:8-37; StarWormCave.cpp:1-157
blood: main.blood:70185-70515 (код 70185-70418, тесты 70419-70515), 3 теста
---

# E213/M13n — WormCaveSector / WormCaveSelector

Порт `StarWormCave`. Селектор `wormcave` генерирует сектора детерминированно по seed: соседние начала секторов порождают червей, черви оставляют круговые отпечатки в плоской сетке, сектора кэшируются LRU. Возвращает глубину (положительную) или `-wormSizeRange[1]/2` вне червя.

## Карта C++ → Blood

| Контракт оригинала | Blood |
|---|---|
| `WormCaveSector` поля/плоская сетка (H:9-20, W:75-88) | `WcsSector` 70130: `size, x, y, values: Vec<f32>, max_value`; `wcs_inside` 70244, `wcs_index` 70247, `wcs_get` 70250 |
| `WormCaveSelector` (H:22-37, W:8,144-155) | `WcselSelector` 70131, `wcsel_new` 70320, `wcsel_world_to_sector` 70331, `wcsel_get` 70335 |
| parser (W:22-37) | `wcs_parse` 70146: `numberOfWormsPerSectorRange`, `wormSizeRange`, `wormLengthRange`, `wormTaperDistance` (required), `wormAngleRange`, `wormTurnChance`, `wormTurnRate`, `wormSpeed` default 1.0, `sectorRadius` (int) |
| spawn (W:40-55) | `wcs_spawn` 70180: `RandomSource` из XXH64-подобного sector seed (x low32 | y low32<<32), два слова на число, X затем Y при неоднозначном W:47 |
| taper/move/turn (W:67-73,90-115) | `wcs_taper` 70207 (sin f64), `wcs_turn_hash` 70214 (XXH32 seeded 2938728349, lanes x,y,seedLo,seedHi + salt), `wcs_move` 70219 (min speed 0.75, turn chance*speed, ±turn rate, pfmod 2π) |
| stamp (W:75-88) | `wcs_stamp` 70256: квадрат `[-ceil(r), ceil(r)]`, круг `m <= radius`, запись `max(old, radius-m)` по индексу |
| build (W:10-11,34-64,117-120) | `wcs_build` 70280: перебор соседних начал X снаружи, Y внутри, затем по одному шагу каждого активного червя за проход до `length >= goal_length` |
| factory/params | `TrnSelParams` из E212 (69496, 69505-69524) |

## Детерминизм и конфиг

- Сектор: начало `x - pmod(x, S)`, `y - pmod(y, S)` (`wcsel_world_to_sector` 70331). При `S=4` клетка `(-1,9)` → сектор `[-4,0) × [8,12)`.
- `wcsel_new` читает только `sectorSize` (default 64) и `lruCacheSize` (default 16, минимум 1). Остальные поля — при первом промахе в `wcs_build`.
- `wcs_get`: если сохранённое значение `> 0` — оно, иначе `-max_value`, где `max_value = wormSizeRange[1]/2` (`wcs_build` 70287). Поправки на commonality в выдаче нет (W:122-128).
- LRU: `wcsel_get` возвращает `(значение, обновлённый селектор, ошибка)`; вызывающий код сохраняет селектор. Перед поиском кэш обрезается до `capacity-1`, найденный сектор перемещается в конец, при capacity=1 даже повторный запрос пересоздаёт сектор (`StarLruCache` touch semantics).

## Проверенные векторы

Независимый расчёт IMP (JavaScript BigInt, Math.imul, Math.fround), без Blood:

| Вектор | Ожидание |
|---|---|
| sector (0,0) seed 42 | hash `277d47e7a2163682`; слова `afea3208 6c856a20 1c396ce7 ae912ff1 ...`; offsets `(0.8820099235, 1.4552230835)` |
| (0,1) при count=1, size=2, length=0.5, radius 0 | `+1` в (0,1), `-1` в остальных 15 клетках |
| seed 0, count=0.5, angle/taper=0, wormSpeed по умолчанию 1, radius 0 | hash `ce024fcd669b1c5c`, `0.152744099` → +1 в (3,2) |
| sector (−1,9) S=4 | начало `(−4,8)`, hash `e6026a23dc579e73`, offsets `(2.4025812,2.6241276)`, значение `-1`, `+1` в (−2,10) |
| кэш A=(0,0), B=(4,0), S=4, capacity=2 | A,B,B,B,A,B → `[A],[A,B],[B],[B],[B,A],[A,B]` |
| capacity=1 | повторный запрос пересоздаёт сектор |
| length 2, radius 1, начало (−4,0) | hash `13de699e171cad7e`, offsets `(3.81685376,0.05163702)`, второй шаг рисует в (0,0) |
| length 2, taper 2, speed 0, шаг 0.75 | sin(3π/16), sin(3π/8) в (1,1),(2,1), допуск 1e-6 |
| turn salts 1/2 при позиции (1.25,−0.5) | `355becee`, `170d5a58`; chance 0.5, цель `0.180095002`, угол `0.125` |
| parser | 64/16 defaults, string вместо unsigned, неверная пара, отложенная ошибка `[2,1]`, `commonality 0` → `-0.5` без ошибки; `commonality 2` → 2,1,-1 |

## Тесты (3)

- `bloodbound.E213 wormcave seed and sector boundary` (70362): hashes, offsets, границы 4x4, 16 клеток, длинный червь/taper, turn salts.
- `bloodbound.E213 wormcave mapping get and cache` (70404): (−1,9) mapping, LRU последовательность, подмена cfg, capacity 0→1.
- `bloodbound.E213 wormcave parser errors and parameters` (70435): defaults, ошибки типов/формы, deferred parse, commonality.

## Deferred / расхождения

- W:47 не задаёт порядок вычисления аргументов; принят X раньше Y (x64). При обратном порядке первая метка окажется в (1,0). Сравнения с бинарником OpenStarbound не было; /fp:fast побитовая тригонометрия и 32-битный ABI не проверялись.
- `wcsel_get` возвращает обновлённый селектор + текст ошибки без исключений; линейный поиск LRU и копирование отличаются по стоимости от C++ (не по порядку).
- Добавлена локальная защита `size <= 0` → ошибка (в C++ при size=0 возникает деление/остаток на ноль, W:151 и StarMathCommon.hpp:202-205). Переполнение int, прямые некорректные индексы, нехватка памяти, потеря прогресса float вне проверенной области — не моделируются.
- Отложены регистрация/Root/Assets/фабрика и загрузка через `TerrainDatabase`, применение в `WorldTemplate` (W:768-792). Фактически `WormCave` не использует Perlin или дочерний селектор (W:10-120).

## Gate

- Sandbox (до слияния): `blood check` ok; `blood test --engine native -k 'bloodbound.E213'` → 3/3.
- ORC после слияния: check ok; targeted 3/3; полный набор **319/319** после E212 r2/E214/E215. Последующий общий gate: lint 0 errors / 21721 warnings, release ok, preview `OK 102 sources`, `Loaded /interface/title/starbound.png`, exit 0.

## Верификация

- **E213-T2 r1 (codex-ver-09): ACCEPT. E213-T1 закрыт.** Блокеров не найдено (`coord/reports/E213-T2--codex-ver-09--r1.md`). Независимо пересчитаны XXH64-сектора, XXH32 turn salts, taper/движение и LRU; JS-модель очереди дала 468750 совпадений порядка. Уточнены прежние неточности этой страницы: count=1, seed 0 использует count=0.5 и скорость по умолчанию 1, деление на ноль относится к size=0. Неблокирующие заметки: нет прямых assert на поток слов/ненулевую старшую половину seed/поворот через 2π, неоднозначность W:47 остаётся договорённостью x64.
