# M12c Matrix3 tail (E44)

Source: core/StarMatrix3.hpp (header-only template, no .cpp — whole
surface verified against the M12 core and M12b).

## Now ported (missing surface)
- mat3_add / mat3_sub (operator+ / operator-, hpp:384-392); += and -= in
  the original are the same elementwise ops in place — the port is
  value-returning throughout.
- mat3_vec3 (operator*(Vec3), hpp:410-414).
- mat3_row / mat3_col / mat3_set_row / mat3_set_col (hpp:52-58,205-226).
  Out-of-range index falls back to row/col 2 (original is unchecked
  UB/TODO; documented).
- mat3_from_rows (3-row ctor, hpp:157-158) and mat3_flat (ptr() /
  copy(loc), hpp:188-202 — returns the 9 row-major scalars).

## Already present in M12/M12b (verified line-by-line)
identity/rotation/translation/scaling (scalar+vec), 9-scalar ctor via
struct literal, mul, vec2 (affine, hpp:418-421), determinant (expanded
form, hpp:229-233 — algebraically identical), transpose, isOrthogonal
(hpp:281-284), transformAngle (hpp:313-319), trace (diag Vec3, hpp:348),
orthogonalize (Gram-Schmidt, hpp:265-278), rotate/translate/scale as
Op * this (hpp:287-304), ==/!=, scalar mul/div/neg.

## Documented divergence: invert()
Original hpp:242-255 writes the adjugate SEQUENTIALLY INTO m_rows:
a later row reads already-overwritten entries (e.g. row 2 reads the
new row 0), so for a generic matrix the result is NOT the inverse
(verified against the correct adjugate on a test matrix: det=-11,
17 of 27 downstream entries wrong). The port's mat3_invert (M12)
computes the correct inverse from the pristine matrix. Not changed
in E44 — callers get correct math; if bug-compatibility is ever
required, a separate mat3_invert_orig_seq helper can be added.

## Deferred
None for Matrix3 (operator<< formatting needs the original stream
float formatting; ptr()/copy() are exposed as mat3_flat above).
