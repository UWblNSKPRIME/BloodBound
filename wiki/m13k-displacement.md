---
task: E212-T1
module: M13k
title: DisplacementSelector (game/terrain/StarDisplacementSelector.hpp:1-34 + .cpp:1-69)
status: done (E212-T2 r2 ACCEPT, codex-ver-08)
source: OpenStarbound/source/game/terrain/StarDisplacementSelector.hpp:1-34; StarDisplacementSelector.cpp:1-69
blood: main.blood:69488-70128 (код 69488-69753, тесты 69755-70128), 3 теста
---

# E212/M13k — DisplacementSelector

Порт `DisplacementSelector` из OpenStarbound. Два PerlinF смещают координаты, четыре influence-множителя, опциональный yClamp (с сглаживанием), терминальный источник через фабрику selector-типов. Код влит после E211; база песочницы не копировалась — только блок 68870–69510 из sandbox (641 строка), без разошедшихся участков.

## Карта C++ → Blood

| Контракт оригинала | Blood |
|---|---|
| `TerrainSelectorParameters` (Json ctor, `StarTerrainDatabase.cpp:28-33`) | `dsp_params_from_json` 69505: `worldWidth` (u64→u32), `baseHeight`, `seed`, `commonality`; `dsp_params_to_json` 69526 |
| `DisplacementSelector` поля/ctor (`StarDisplacementSelector.hpp:17-31`, `.cpp:9-48`) | `DspSel` 69497, `dsp_build` 69627: x-блок, y-блок, influence, yClamp по наличию ключа, source |
| `getFloat(key)` / `getFloat(key, def)` (`StarJson.cpp:436-438,477-482`) | `dsp_f32_req` 69535; `dsp_f32_def` 69543 (missing/null → default, present wrong type → error) |
| `getString(key)` / `jsonToVec2F` (`StarJson.cpp:452-454`, `StarJsonExtra.cpp:30-35`) | `dsp_str_req` 69559; `dsp_vec2f` 69565 |
| `PerlinF` ctor с float→unsigned octaves (`.cpp:15,22,25,32`) | `dsp_octaves` 69579; `perlin_new_full_f32` (введено ранее) |
| float→int координаты ребёнка (`.cpp:53`) | `dsp_f2i` 69588: truncation toward zero; NaN/вне int32 → INT_MIN (документированное расхождение: C++ UB) |
| `clampY` (`.cpp:56-67`) | `dsp_clamp_y` 69595: hard clamp; при smoothing>0 — среднее 5 проб `v-s, v-s/2, v, v+s/2, v+s`, затем `0.2f32` |
| `createSelectorType` (`StarTerrainDatabase.cpp:124-152`) | `dsp_create` 69615: точный тип `displacement`; типы из `leafs` — терминальный spy; иначе `Unknown terrain selector type '<type>'` |
| `get(int x, int y) const` (`.cpp:50-54`) | `dsp_get` 69708: `x_=x+perlinX(x*xxi,y*xyi)`; `y_=y+clamp(perlinY(x*yxi,y*yyi))`; float→int; возврат `(value, leaf_x, leaf_y, err)` |
| `storeSelector`/`loadSelector` (`StarTerrainDatabase.cpp:107-122`) | `dsp_store_opt` 69727, `dsp_store` 69732, `dsp_load` 69740; null → None |
| `Name = "displacement"` (`.hpp:11`) | строгая проверка `typ == "displacement"` в `dsp_create` |

## Поведение и дефолты (важно)

- **Seed:** `RandomSource(parameters.seed)`, x-PerlinF получает первый `randu64()`, y-PerlinF — второй (`.cpp:12,22,25,32`). При `seed=42`: x seed `16745781535191484885u64`, y seed `12090255336774328538u64`.
- **PerlinF параметры:** xType/yType — строка, `xOctaves/x?` обязательные (`getFloat` без default), `xBias/xAlpha/xBeta` default `0/2/2`; оба Perlin создаются с `base=1`, `persistence=2` (`.cpp:14-32`).
- **Влияния:** `xXInfluence/xYInfluence/yXInfluence/yYInfluence` default `1.0f` (`.cpp:34-37`).
- **yClamp:** `yclamp = config.contains("yClamp")` — наличие ключа, не его значение. При наличии — `jsonToVec2F` и `yClampSmoothing` default `0`; без ключа — clamp отключён (`.cpp:39-43`).
- **source:** `config.get("source")`, тип — `getString("type")`, фабрика получает те же `parameters` (`.cpp:45-47`).

## Проверенные векторы

| Вектор | Ожидание |
|---|---|
| x seed / y seed (42) | 16745781535191484885 / 12090255336774328538 |
| `nx(2,10)` xType=perlin, octaves 2, freq 1, amp 1, seed 42 | 0.1 |
| `ny billow(-4, 2.5)` | 1.7689781 |
| clamped y при s=1 | 0.9537956 |
| mapping A `get(-10,-2)` → leaf `(-8,-2)`, val -10; `get(10,20)` → `(11,19)`, val 30 | влияет x/y смещение + truncation |
| seed-42 fixture `get(4,5)` s=0 → leaf `(4,6)` val 10; s=1 → leaf `(4,5)` val 9 | yClamp smoothing меняет траекторию |
| вложенный displacement `get(10,20)` → leaf `(12,18)` val 30 | оба уровня смещений |
| store/load round-trip; null → None | `dsp_store`/`dsp_load` |
| dsp_f32_def present wrong type | ошибка (не default) |

## Тесты (3)

- `bloodbound.E212 displacement mapping and clamp` (69755): seed, x/y perlin vectors, hard/smooth clamp, двойной displacement mapping, nested displacement.
- `bloodbound.E212 displacement parser errors` (69911): отсутствующие/невалидные x/y-поля, yClamp type, source errors, yClampSmoothing def/default, unknown type.
- `bloodbound.E212 displacement store and load` (70022): JSON serialization round-trip, load fixture, null → None.

## Deferred / расхождения

- Полная `TerrainDatabase` selector-фабрика со всеми типами (не только `displacement` + injected leafs) — отдельная задача; здесь сохранён seam `leafs` и точная ошибка неизвестного типа.
- Реальные дочерние selector'ы вместо spy-leaf — после появления остальных selector-типов.
- `TerrainDatabase` ctor чтение ассетов/реестра — вне блока.
- `baseHeight` в default-конструкторе параметров не инициализирован (как в C++).
- Детерминированный порядок директив/загрузки — вне блока.
- Расхождение `dsp_octaves`: C++ float→unsigned UB на NaN/отрицательных/переполнении; здесь → 0. Расхождение `dsp_f2i`: C++ float→int UB; здесь → INT_MIN (x86 cvttss2si). Оба документированы в коде, не относятся к валидным конфигам.

## Gate

- `blood check main.blood` → ok.
- targeted E212 → 3/3 (каждый picked=1, passed=1).
- `blood test --engine native main.blood` → **310/310** (было 307; +3 E212).
- lint → 0 errors, 21611 warnings (`e212-lint.log`; exit 1 spurious). После r2 полный gate: check ok, E212 3/3, full 319/319.
- `blood build --release --opt 2 -o bloodbound.exe` → ok (`e212-build.log`).
- `.loodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` → `OK 102 sources`, `Loaded /interface/title/starbound.png`, exit 0 (`e212-preview.log`).

## Верификация

- E212-T2 r1 (`23672e0`): **REJECT** — seed bits and int32 octaves. Отчёт: `coord/reports/E212-T2--codex-ver-08--r1.md`.
- Исправления в `6b0a6f6`: `dsp_params_to_json` хранит seed через signed int64 bits; `dsp_octaves` отображает `[2^31,2^32)` через int32 на обеих осях. NaN/negative/`>=2^32` -> 0 остаётся документированным расхождением с UB.
- **E212-T2 r2 ACCEPT** для `6b0a6f6`: `16745781535191484885` хранится как `-1700962538518066731` и возвращается в исходный u64; `UINT64_MAX` -> -1; x=2147483648 -> -2147483648, y=4294967040 -> -256. Независимый C++ probe подтвердил seed, координаты, clamp/leaf; хеши E213/E214/E215 не изменились. Отчёт: `coord/reports/E212-T2--codex-ver-08--r2.md`.
- Проверки merged main: `blood check` ok; E212 3/3; полный native 319/319.
