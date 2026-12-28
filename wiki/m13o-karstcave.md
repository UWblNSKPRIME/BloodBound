---
task: E214-T1
module: M13o
title: KarstCaveSelector (game/terrain/StarKarstCave.hpp:10-59 + .cpp:10-112)
status: done (E214-T2 r1 ACCEPT, codex-ver-10)
source: OpenStarbound/source/game/terrain/StarKarstCave.hpp:10-59; StarKarstCave.cpp:10-112
blood: main.blood:70516-70865 (код 70516-70727, тесты 70728-70865), 3 теста
---

# E214/M13o — KarstCaveSelector

Порт `StarKarstCave`. Селектор `karstcave` строит карстовые пещеры по горизонтальным слоям. В Blood он использует `TrnSelParams` из E212, лениво разбирает четыре конфигурации PerlinF и хранит два упорядоченных кэша.

## Карта C++ → Blood

| Контракт оригинала | Blood |
|---|---|
| H:10-59, K:10-30: состояние, размеры, кэши | `KcsSel`, `KcsLayer`, `KcsSector` 70518-70524 |
| K:14-29: параметры и defaults | `kcs_build` 70534-70568: sectorSize=64, обязательные layerResolution/layerDensity/bufferHeight/caveTaperPoint, cache sizes=16 |
| K:45-48,103-111: static random и seed слоя | `kcs_gate`, `kcs_seed` 70574-70582: LE64(seed)+LE32(y) и LE32(y)+LE64(seed)+label |
| K:50-78,81-101: вырезание и профиль | `kcs_cell`, `kcs_carve` 70617-70660: окружность, taper, floor/ceiling, dsp_f2i |
| K:32-51: сектора, buffer, допуск | `kcs_sector`, `kcs_get` 70661-70705 |
| K:103-111: слои | `kcs_layer` 70590-70616: seed replacement и строгий PerlinF; публикация слоя только после всех четырёх успешных конструкторов |
| H:57-58, K:28-36: кэши | ordered `Vec<KcsLayer>` и `Vec<KcsSector>`: вытеснение до поиска, hit переносится в конец |

## Поведение

- Начало сектора: `x - pmod(x, size)`. При размере 4 точка (-1,-1) принадлежит сектору (-4,-4). По Y сканируются дополнительные `bufferHeight` с каждой стороны.
- Для высот, кратных шагу, слой допускается при `staticRandomFloat(seed,y) <= layerDensity * layerResolution`; равенство допускается.
- `caveDecision` определяет наличие/сужение, `layerHeightVariation` смещает основу, `caveHeightVariation`/`caveFloorVariation` задают потолок и пол. Пол включён, потолок исключён; при наложении остаётся больший профиль.
- Вне прохода: отрицательный максимум полувысоты по сектору, включая возможность `-0.0`.
- `kcs_get` возвращает значение и обновлённый селектор. Локальные диагностики защищают от `sectorSize<=0`, нулевого шага сканирования и нулевой ширины допущенного слоя.

## Проверенные векторы

База фикстуры: width=64, seed=`0x0102030405060708`, baseHeight=17, commonality=0.125, размер и шаг 4, плотность 1, буфер 0, taper 1.

| Вектор | Результат |
|---|---|
| y=-4 gate | hash `0xa9c5fd0a` -> `0.32635462284088135`; плотность 0.08158865571022034 допускает слой |
| y=-4 layer seeds | decision `e8d285cabe8df2a8`, height variation `dc6c6299180a47b5`, cave height `206a7fb6502089a3`, floor `67d25276dc6f1549` |
| profile y=0..3 | `[1.5, 2.5, 1.5, -2.5]` |
| кэш ёмкости 2, A=(0,0), B=(4,0) | A,B,B,A -> `[A],[A,B],[B],[B,A]` |
| (1,0.75,1.75,-0.75), x=-1, y=-4..-1 | `[-1.5,0.5,1.5,-1.5]` |
| границы (0.5,0,4,-4), y=0,2 | `2.5,-2.5` |

## Тесты (3)

- `bloodbound.E214 karstcave seed and wrapping noise` 70728: gate, layer seeds, PerlinF, потолки и ответы.
- `bloodbound.E214 karstcave sector boundaries and cache` 70768: pmod, buffer, taper, LRU-порядок, лимит слоёв.
- `bloodbound.E214 karstcave parser parameters and errors` 70816: обязательные ключи, null, неверные типы, cache 0 -> 1, ленивые ошибки.

## Deferred / расхождения

- Регистрация, сканирование ассетов, store/load и композиция в общем `TerrainDatabase` отложены (T:57-100,106-152). Точки вызова: `kcs_build(cfg, params)` и `kcs_get(mut sel, x, y)`.
- Вместо двух `HashLruCache` — упорядоченные Vec с линейным поиском и копированием; производительность и многопоточность не оценивались.
- Защитные диагностики являются локальным дополнением. Переполнения int, экстремальные размеры, нечисловые преобразования и побитовая тригонометрия за пределами проверенной области не гарантированы.

## Gate

- Sandbox: `blood check` ok; каждый из трёх targeted native тестов 1/1.
- ORC после слияния: check ok; targeted 3/3; полный набор **319/319**; общий lint 0 errors / 21721 warnings; release ok; preview `OK 102 sources`, `Loaded /interface/title/starbound.png`, exit 0.

## Верификация

- Код `00582f8`. IMP: `coord/reports/E214-T1--codex-imp-02--r1.md`.
- **E214-T2 r1 ACCEPT** (`codex-ver-10`): независимый Python-пересчёт XXH32/64 gate и четырёх layer seed, профилей, taper/перекрытия и LRU; сверены все контракты, ошибки и ленивая публикация слоёв. Отчёт: `coord/reports/E214-T2--codex-ver-10--r1.md`.
- Повторные merged-main проверки верификатора: `blood check` ok; E214 3/3; полный native 319/319.
