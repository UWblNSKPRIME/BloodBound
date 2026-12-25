# M08 — world geometry core

Source: StarRect.hpp, StarLine.hpp, StarBlocksAlongLine.hpp, StarPoly.hpp, StarWorldGeometry.hpp (REA ses_d532017f2ffeYecYBPu1H46lEH).

RectD/RectI f64: null=(max,lowest), isNull/isNegative/isEmpty, contains edges inclusive default, belongs min-incl/max-excl, combine/limit/makePositive/size/center/area/translate/nearestCoordTo(clamp), integral floor/ceil, round; intersection()->{intersects,overlap,min-penetration vector,glances} StarRect.hpp:691-730 (touching = glances NOT intersects, distinct from intersects(); tests from rect_test.cpp:25-68). normal/eval piecewise.
Line2: diff/eval/center/length/direction, lineProjection unclamped, distanceTo, intersection->{intersects,point,t,coincides,glances} StarLine.hpp:137-207 (cross-parametr form; nearZero=exact 0 here — M01 epsilon nearZero deferred, documented gap; upstream tests in line_test.cpp pass exactly). blocksAlongLine DDA StarBlocksAlongLine.hpp:13-104 with limit-truncation for the callback-early-exit; tests: (-0.5,-0.5)->(0.5,0.5)=[(-1,-1),(0,0)] (blocks_along_line_test.cpp:19-36).
PolyD: windingNumber/contains, distance 0-if-contained else min side, convexArea shoelace from vertex[0] signed CCW+, isConvex, boundBox, normal=rot90(diff).normalized, clip Sutherland-Hodgman insideEdge=(edge.diff ^ (p-edge.min))>0, lineIntersection start-inside->t0.
WorldGeom scalars: xwrap(pfmod), yclamp [0,nextafter(h,0)), limit, pdiff right-only, diff shortest via wrapDiff, midpoint, nearestTo, crossesWrap (StarWorldGeometry.hpp inline; null size=Euclidean).

Deferred: wrap splitting, Rect::subtract quirk, SAT/directionalSat (M14), convexHull, Matrix3 rotate (M12), containsEpsilon.
Gate: test 29/29, check/lint/build ok.
