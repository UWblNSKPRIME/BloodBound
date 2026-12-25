# M08b Line intersection epsilon semantics (E56)

Sources: core/StarLine.hpp:137-207 (intersection), core/StarMathCommon.hpp:58-102 (nearEqual/nearZero templates).

## Finding
The M08 header note claimed nearZero/nearEqual were deferred as bit-parity unproven. In fact they were fully ported in M01b as mc_near_equal_f64/mc_near_zero_f64 (and f32 variants), with pinned constants: DBL_EPSILON 2.220446049250313e-16, DBL_MIN 2.2250738585072014e-308, defaults ulp=1 (nearEqual) and ulp=2 (nearZero). The M08 comment was stale.

## Change
line_intersection (StarLine.hpp:137-207) now uses the epsilon versions instead of exact == 0.0 / == 1.0:
- denom/xNumer/yNumer parallelism + coincidence tests -> mc_near_zero_f64_def (cpp:160-161)
- glances endpoint tests (nearZero(ta) || nearEqual(ta,1.0f) || ...) -> mc_near_zero_f64_def / mc_near_equal_f64_def (cpp:203)
Exact-zero cases behave identically (0 passes both tests), so existing M08 tests are unaffected; epsilon-parallel (subnormal-scale) denominators now take the parallel branch as in the original. Note nearZero is extremely strict (DBL_MIN*2 ~ 4.45e-308), so in practice only exact/near-subnormal denominators branch here - preserved verbatim.

## Test
M08b line epsilon nearZero nearEqual: nearZero boundary (4.0e-308 true, 4.6e-308 false vs 2*DBL_MIN), nearEqual ulp-1 near 1e6, parallel distinct lines (t=DBL_MAX), endpoint crossing glances, coincidental overlap point.
