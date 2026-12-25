# E115 M02e: Vector 3D angle helpers

## Sources read (original)
- `OpenStarbound/source/core/StarVector.hpp:725-745` theta()/psi(), `:749-769` thetaEnu()/psiEnu(), `:773-785` eulers(), `:789-799` fromAngles(), `:803-806` fromAnglesEnu(), `:810-812` angle(), `:816-818` nedToEnu().
- `OpenStarbound/source/core/StarVector.hpp:461-478` magnitudeSquared/magnitude/normalize (the only definable normalization), `:246` vnorm declaration, `:872-879` vnorm/vmag definitions.

## Port
- `v3_theta`/`v3_psi`/`v3_theta_enu`/`v3_psi_enu`/`v3_eulers` over `v3_normalized`, preserving the `fabs(z) > 0.99999` pole branch and its dead `tmp > 0.0` sub-branch (always true inside the pole branch).
- `v3_from_angles` (cos/sin composition :789-799), `v3_from_angles_enu` ((y,x,-z) swap :803-806), `v3_ned_to_enu` :816-818.
- `v3_angle_between` mirrors `acos(min(norm(a)*norm(b), 1.0))` literally: the product of magnitudes of the normalized inputs (NOT the dot product - for perpendicular unit vectors this yields acos(1)=0, preserved as the original behaves).

## The undefined `norm()` question (honest note)
The calls `norm(*this)` / `norm(v1)` at StarVector.hpp:726-812 have NO definition anywhere in the OpenStarbound tree (verified by search; only `vnorm`, `normalized`, `magnitude` exist as definitions). This was previously documented as deferred. The port uses `normalized()` (magnitude-based, zero vector passes through unchanged, StarVector.hpp:474-478 semantics) as the only definable reading; the pole branches and formulas are otherwise verbatim.

## Test
`test "E115 vector 3d angle helpers"` - psi/theta on axes + poles, eulers, fromAngles round-trip, ENU variants, angle() product-of-magnitudes semantics, nedToEnu swap.

Gate: 178/178 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
