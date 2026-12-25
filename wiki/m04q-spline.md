# E133 M04q: Spline (CSplineF model)

## Sources read (original)
- `OpenStarbound/source/core/StarSpline.hpp:28-164` Spline<DataT,Dimension,Order,PointT> over Array<PointT,Order+1>: pointAt clamps t to [0,1] (warns if clamped) then de Casteljau iterated lerp (:38-48); tangentAt builds the hodograph (p[i+1]-p[i])*Order and evaluates pointAt (:58-63); length validates the range (warn+0 on invalid) and sums subdivided chords, with the point argument i/subdivisions*(end-begin) NOT offset by begin (:66-88); arcLenPara bisects on length(0,t) (:91-115); origin/dest/operator[] clear the caches (:118-146); CSplineF = Spline<float,2,3,Vec2F> (:153).

## Port
- `CSplineModel` (Vec<V2> control points, order = len-1) + `cspline_*`/`spl_*` mirror pointAt (de Casteljau), tangentAt (hodograph), length (including the begin-offset quirk and invalid-range 0), arcLenPara (bisection with the same tolerance exit), origin/dest/point/set-point, and the filled constructor.
- The LruCache point/length caches (maxSize 1000) are not modelled: they do not affect results, only speed. Logger::warn paths return the clamped/zero result silently.

## Test
`test "E133 spline model"` - cubic endpoints, midpoint (0.5 -> (5, 7.5)), clamp beyond 1, tangent endpoints (30/-30), straight-line length ~10, invalid-range length 0, filled constant spline, set-point, arcLenPara 0/1 endpoints and ~0.5 midpoint, empty spline guard.

Gate: 196/196 tests, blood check, release build, priv-fn audit 0 unreferenced.
