# M02c Polar helpers (E46)

Source: core/StarVector.hpp:681-689 (2D-only Enable2D).

## Ported
- v2_to_polar(a) = (angle(), magnitude()) = (atan2(y,x), |a|).
- v2_to_cartesian(p) = vec2d(sin(p[0])*p[1], cos(p[0])*p[1]) — verbatim.

## Documented quirk
toCartesian measures its angle from +Y (sin/cos swapped vs withAngle
:632-635 and angle()=atan2(y,x) :659-661), so toCartesian(toPolar(v)) is
NOT identity: it reflects across y=x (components swap; tested
explicitly on (3,4): polar (0.9273,5) -> cartesian (4,3)). Preserved
faithfully — callers in the original rely on exactly this.

## Deferred (final)
3D angle helpers beyond the acos forms (M02b) do not exist in the
original — Enable2D restricts angle/rotate/toPolar/toCartesian to 2D,
and there is no angleBetween3/angleFormedBy3. Nothing to port.
toPolar/toCartesian deferred note in M02b is now closed.
