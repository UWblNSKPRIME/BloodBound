# M02b — Vector angle helpers

Source: StarVector.hpp:84-87 declarations, :137-141 2D statics, :144 rotate, :451-458 angleBetween/Normalized, :638-655 angleBetween2/angleFormedBy2, :659-661 angle()=atan2(y,x), :665-671 rotate.

- `v2_angle`: atan2(y,x).
- `v2_angle_between(u,v)` = angleBetween2: FAITHFULLY `v2.angle()-v1.angle()` signed unwrapped (NOT acos, NOT constrained) — e.g. formed-by at vertex gives -3pi/2 in test, preserved.
- `v2/v3_angle_between_acos`: acos(normalized(u).normalized(v)) dot — angleBetween :451-453. Zero vector: normalized() leaves zero (M02 guard) so dot=0 -> pi/2 (original same path).
- `v2/v3_angle_between_normalized`: acos(dot) raw — angleBetweenNormalized :456-458 (caller guarantees unit; >1 dot -> NaN from acos, as original).
- `v2_angle_formed(a,b,c)` = angleBetween2(b-a, b-c).
- `v2_rotate`: (x cos - y sin, x sin + y cos). `v2_with_angle`: (cos*mag, sin*mag), default mag=1 in original.
toPolar/toCartesian ported in E46/M02c (with the original's y=x reflection quirk); 3D angle helpers beyond acos forms do not exist in the original.
