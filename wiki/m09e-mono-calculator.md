# M09e — LightCalc monochrome on true scalar array + brightnessLimit parity

Источники: `OpenStarbound/source/base/StarCellularLighting.cpp` (ctor/setMonochrome/setParameters :44-97, addSpread/addPoint :114-131, calculate image :133-159, calculate lightmap/brightnessLimit :159-181), `StarCellularLightArray` скалярная специализация (M09d).

## Что изменено

Раньше монохром в `LightCalc` (M09c) писался в серый LV3 цветного массива `LightArrayC` — spread там пропорциональный (colored traits), beam-эпсилон 0.0, parity не доказана. Теперь:

- `LightCalc` несёт оба массива: `arr: LightArrayC` и `sarr: LightArrayS`; `set_parameters` настраивает оба одинаковыми параметрами (оригинал настраивает выбранный Variant-член; настройки одинаковы).
- `set_monochrome` создаёт свежий массив нужного типа и переигрывает сохранённый конфиг (как оригинал: новый `Scalar/Colored...` + `setParameters(m_config)`).
- `begin` — borderCells выбранного массива (добавлен `LightArrayS.border_cells`, та же формула: `ceil_to_u64(max(spreadMaxAir*spreadMaxValue, pointMaxAir*pointMaxValue))`).
- `set_cell_index` mono → `CellS{light:(r+g+b)/3, obstacle}` в скалярный массив.
- `add_spread_light`/`add_point_light` mono → скалярные источники со значением `min(max(light), cap)` (cpp:119,127 — оригинальный `light.max()`).
- `calculate_image`/`calculate_lightmap` вызывают `calculate` выбранного массива; mono-чтение — скаляр `get_light`.
- `calculate_lightmap`: `brightnessLimit` читается из сохранённого конфига при каждом расчёте (`getFloat("brightnessLimit")` без дефолта в оригинале cpp:166; здесь фолбэк на кэшированное значение — расхождение задокументировано в коде, т.к. оригинал бросает при отсутствии ключа).

Цветной путь не изменён (по-прежнему `LightArrayC`, byte-parity из бенча).

## Тесты

`test "M09e mono calculator"`:
- spread mono с brightnessLimit=0.4: центр зажат в 0.4, каналы равны (серый);
- переключение `set_monochrome(true)` после setParameters (конфиг переигран), point-свет с beam=0.00005 (≤ скалярного eps 0.0001 → ветка пропущена): соседняя клетка 0.25 = 0.5 − 0.25 (аттенюация distance 1 × 1/pointMaxAir 1/4). Цветной путь дал бы пропорционально другое значение.
