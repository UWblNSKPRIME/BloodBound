# M09d — scalar (monochrome) cellular lighting array

Источник: `OpenStarbound/source/base/StarCellularLightArray.hpp:140-207`, `.cpp` (scalar :8-78, colored :81-151), `StarCellularLighting.cpp`.

## Что портировано

Настоящая скалярная специализация `LightArrayS` (раньше монохром в M09c переиспользовал цветной массив с серым LV3 — parity-unproven):

- `CellS{light: f32, obstacle}`, `SpreadLightS`, `PointLightS` (value f32), `LightArrayS` с теми же параметрами/worklist, чтo `LightArrayC`.
- Трейты `sc_spread/sc_subtract/sc_multiply/sc_max_intensity/sc_max` подключены к расчётам (были только в тесте): spread — **абсолютный** дроп `max(source-drop, dest)`, subtract `max(c-drop, 0)` (hpp:140-162).
- `set_spread_points_s` — те же 2×2 веса, запись через sc_subtract/sc_max.
- Worklist spread: кандидаты `cell_light - straight/diag` (абсолютный дроп, без деления на maxChannel).
- `point_lighting_s`: **beam > 0.0001f** (cpp:46) вместо colored > 0.0f (cpp:119) — единственное поведенческое различие специализаций в point-пути; аддитивный порог `> 0.0001` в обоих (cpp:69/142).
- `line_attenuation` переиспользован через мост `cells_s_to_c` (общий шаблонный метод в оригинале; читает только obstacles).

## Расхождения с оригиналом

- Мост в line_attenuation копирует клетки в CellC (в оригинале шаблонный метод на своём типе) — численно тождественно, только производительность.
- `LightCalc` mono-ветка по-прежнему пишет в серый LV3 цветного массива (M09c); скалярный массив портирован и покрыт своими тестами, переключение калькулятора — отдельная задача (`brightnessLimit` без дефолта в оригинале cpp:166 тоже не изменён).

## Тесты

`test "M09d scalar lighting"` (сцена 9×9, центр (4.5,4.5)): трейтовые edge-кейсы с отрицательными входами (различают scalar/colored); spread-вектор A (центр 1, крест 0.75, диагональ 0.646447, угол 0.292893); point-вектор B (sqrt5-клетка 0.440983); **вектор C — beam-epsilon**: beam=0.00005 ≤ 0.0001 → ветка пропущена → 0.75 (цветной путь дал бы 0.7499).
