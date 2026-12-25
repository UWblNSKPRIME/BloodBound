# E92 M07o: Color operator<< stream output

## Sources read (original)
- `OpenStarbound/source/core/StarColor.cpp` — operator<< 584-587 (`os << c.toRgbaF()`), toRgbaF 322-324 (`Vec4F(redF(), greenF(), blueF(), alphaF())`).
- `OpenStarbound/source/core/StarVector.hpp` — Vector operator<< 855-864 (paren form with `, ` separators), ported in E89.

## Ported
- `color_to_rgba_f(c)`: the toRgbaF tuple (r, g, b, a) as f32s.
- `color_to_stream_str(c)`: `(r, g, b, a)` via E89 `ostream_g6` with f32->f64 widening, exactly how C++ ostream prints float (promotion to double, defaultfloat precision 6).

## Notes
- M07a deferred note "operator<< stream output" is closed. The fused byte HSV variants listed next to it were already ported in E23/M07g (verified: color_bytes_to_hsv/color_hsv_to_bytes/color_hue_shift_bytes/color_shift_saturation_bytes/color_scale_value_bytes at main.blood:16330-16404) - the M07a note was stale.

## Test
`test "E92 color stream output"` — opaque/alpha/default/negative forms, toRgbaF tuple values for a byte color.

Gate: 155/155 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
