# M12 — rendering math headless (no GPU)

Source: StarMatrix3.hpp, StarWorldCamera.hpp/.cpp, StarGameTypes.hpp:111 TilePixels=8 (REA ses_d531e4adcffelfzyur0JydIvSx).

Matrix3 row-major f64: identity/rotation(pivot)/translation/scaling(pivot), mul, vec2 apply, determinant, transpose, invert adjugate/det (original has NO zero-det guard; Blood returns identity on det==0 — documented divergence), isOrthogonal |det-+1|<tol only, transformAngle. WorldCam: worldToScreen/screenToWorld inverse, screenRect/tileRect floor-ceil, zoom update lerp(exp(-20dt),target,current) snap <0.0125, center snap even/odd dim + y clamp + xwrap. GL/renderer deferred.
