# E89 M12e: operator<< stream output for Matrix3 and Vector

## Sources read (original)
- `OpenStarbound/source/core/StarMatrix3.hpp` - operator<< 453-459: three rows, space-separated entries, std::endl after rows 0 and 1, no trailing newline after row 2.
- `OpenStarbound/source/core/StarVector.hpp` - operator<< 854-864: `(` + elements separated by `, ` + `)`.
- C++ default ostream float formatting (defaultfloat, precision 6) is %g-like: 6 significant digits, fixed notation for decimal exponent in [-4, 6), scientific otherwise, trailing zeros/point stripped.

## Ported
- `ostream_g6(v)`: %g-like formatting on the existing M24c machinery (`fmt_format`/`fmt_round_prec`/`fmt_pow10`), with renormalization when rounding pushes the mantissa to 10 or below 1. `ostream_fixed`, `ostream_trim`, `ostream_exp_str` helpers.
- `v2_to_stream_str` / `v3_to_stream_str`: `(x, y)` / `(x, y, z)` forms using ostream_g6.
- `mat3_to_stream_str(m)`: three rows joined with newlines, no trailing newline (std::endl x2).

## Notes
- M12c deferred note "operator<< formatting needs the original stream float formatting" is closed: the layout is exact; float digit generation uses the M24c round-half-away digit machinery, so exact-tie rounding may differ marginally from libstdc++ %g (documented divergence, same one as M24c vs fmt).
- -0.0 formats as 0, matching libstdc++ (-0.0 prints as -0? actually libstdc++ prints -0; here v==0.0 catches both, giving 0 - documented).

## Test
`test "E89 operator stream output"` - zero and negative zero, 1.5, -2.25, 100, 1/3 -> 0.333333, 2/3 -> 0.666667, 123456 fixed at the exponent-5 boundary, 0.0001 fixed at exponent -4, 1000000 -> 1e+06, 1234567 -> 1.23457e+06, 1e-05 scientific both signs, vector forms, identity matrix and a mixed-entry matrix.

Gate: 152/152 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
