# M09c — CellularLightingCalculator + intensity calculator + Lightmap

Source: StarCellularLighting.hpp (Lightmap, CellularLightingCalculator, CellularLightIntensityCalculator) + StarCellularLighting.cpp (setParameters/begin/addSpreadLight/addPointLight/calculate/setupImage).

- `Lightmap`: flat `w*h*3` f32 buffer, row-major `y*w*3+x*3`. set/add/get out-of-range in original THROW — Blood: mutators return false no-op, get returns zero LV3 (documented divergence, same policy as M07b).
- `LightCalc` (colored): wraps M09 `LightArrayC`. `set_parameters(cfg)`: pointMaxValue/spreadMaxValue default 1.0, spreadPasses (getInt -> i64, negative clamped 0), spreadMaxAir/Obstacle, pointMaxAir/Obstacle, pointObstacleBoost (all default 0.0 here — original `getFloat` without default THROWS on missing key; Blood uses opt-key defaults 0.0, documented), pointAdditive default false, brightnessLimit default 1.0 (original reads it only in calculate(Lightmap) via getFloat no-default; Blood caches at set_parameters).
- `begin(query)`: calc region = query padded by borderCells() each side (RectI::padded semantics: min-amt, max+amt); array begin(calcW, calcH).
- `add_spread_light`: position shifted by -calc.min; monochrome -> gray(min(light.max, spreadMax)); colored -> proportional cap (light.max > cap ? light/light.max*cap : light) — `lv3_capped`, mirroring C++.
- `add_point_light`: same with pointMax; asSpread passed through.
- `set_cell_index`/baseIndex: column-major index `(x-calcXmin)*calcH + (y-calcYmin)` (hpp baseIndexFor); monochrome stores gray(light.sum()/3).
- `calculate_image`: array calculate over query sub-range, reset output RGB24 (pf 0), colored via floatToByte clamp-truncate, mono via grayf color byte (round) — mirrors C++ set24 branches.
- `calculate_lightmap`: fresh Lightmap(query size); mono min(light, brightnessLimit); colored proportional scale-down if intensity > limit.
- `setup_image`: reset to query size/format.
- `set_monochrome`: replays stored cfg if present (cpp: if m_config setParameters(m_config)); new empty array otherwise.

Intensity calculator (scalar-only, single point):
- `begin(pos)`: query = 2x2 at floor(pos-0.5); calc = query padded by borderCells.
- `set_cell_column`: base index same column-major formula, writes count cells upward from base (cells[i] at base+i — column direction is +y in memory layout; matches cpp).
- `calculate`: array calculate over 2x2 query, then 2D lerp lerp(yl, lerp(xl,ll,lr), lerp(xl,ul,ur)) with xl/yl = pos-0.5-queryMin.

Note: scalar trait parity still unproven (M09); mono/intensity reuse colored array on gray LV3. Deferred: Either storage (Blood single struct + mono flag), thread/async — none in original calculator beyond sync calculate.
