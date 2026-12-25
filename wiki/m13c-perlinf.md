# M13c — true f32 PerlinF

Источник: `OpenStarbound/source/core/StarPerlin.hpp` (шаблон `Perlin<Float>`, `typedef Perlin<float> PerlinF` :102), `StarPerlin.cpp` (только имена типов; реализация в заголовке).

PerlinF — основной рабочий путь оригинала (террейн, `StarWorldLayout`, селекторы, Lua `makePerlinSource`); PerlinD используется один раз (тип звёздной системы). M13/M13b покрывали только f64 + f32-обёртку через f64; здесь — настоящий f32-путь.

## Что портировано

- `PerlinF` — параметры f32, таблицы `p: Vec<i64>`, `g1: Vec<f32>`, `g2: Vec<LV2>`, `g3: Vec<LV3>` (1026).
- `perlin_new_f32` — тот же целочисленный поток RandomSource (перестановка `p` и `g1` побитово совпадают с f64-версией — тест), но `g2/g3` нормализуются **во f32** (`perlin_normalize2_f32/3_f32`, sqrtf + f32-деления; ноль → (1,0)/(1,0,0)).
- `perlin_setup_f32` (floor во f32, `iv & 511`), `perlin_scurve_f32`, `perlinf_noise1/2/3` (lerp-цепочки во f32), `perlin_combo_f32`, рекурсивные октавные циклы `perlin_loop*_go_f32`, `perlinf_get1/2/3`.
- `perlin_from_json_f32` — поля читаются как f64 и сужаются `.to_f32()` при присваивании (как getDouble→Float в оригинале, :191-198).

## Расхождения (задокументированы)

- В оригинале `s_curve`, billow-трансформ и finals billow/ridged считаются в double (литералы `3.0`/`2.0`/`1.25`/`0.5` — usual arithmetic conversions) с округлением только на return/присваивании. Здесь чистый f32: расхождение ≤1–2 ulp в этих местах. Остальное (setup/at/lerp/noise/октавные накопления) — настоящий f32 и в оригинале.
- `get` на uninitialized (typ 0) возвращает bias — зеркалит поведение нашего PerlinD-порта (оригинал бросает).

## Тесты

`test "M13c perlinf"`: setup(-0.5) точно; normalize нуля; noise в нуле = 0 (1D/2D/3D); perlin(0)=bias; billow oct1(0)=-0.5; ridged oct1(0)=0.25; octaves=0 → bias; детерминизм; близость к f64 (<0.001 в общей точке, равенство не утверждается); JSON-сужение 0.1→f32; нормы g2 ≈ 1; p/g1 элементарно равны f64-версиям того же seed.
