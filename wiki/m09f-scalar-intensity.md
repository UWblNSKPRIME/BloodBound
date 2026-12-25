# M09f — LightIntensityCalc на истинном скалярном массиве

Источник: base/StarCellularLighting.hpp:161-187, StarCellularLighting.cpp:195-261.

## Что изменено
- LightIntensityCalc.arr: LightArrayC -> LightArrayS (оригинал: ScalarCellularLightArray m_lightArray, StarCellularLighting.hpp:183). begin/set_parameters/calculate переведены на скалярный путь; set_cell/set_cell_column принимают CellS; add_spread/point пушат SpreadLightS/PointLightS напрямую с клампом min(light,max).
- set_parameters: pointAdditive захардкожен false (как в оригинале, cpp:195-209), раньше читался из конфига.
- Поведенческий эффект: порог луча point-light теперь скалярный beam > 0.0001f (StarCellularLightArray.cpp:46), а не цветной > 0.0f (:119) — прежний серый-прокси ошибочно применял цветной порог.
- Результат calculate() = lerp(yl, lerp(xl,ll,lr), lerp(xl,ul,ur)) без изменений (cpp:244-261).

## Тесты
test "M09f scalar intensity": три точных f32 вектора интерполяции 0.25 / 0.296875 (19/64) / 0.640625 (41/64) при spreadPasses=0.
