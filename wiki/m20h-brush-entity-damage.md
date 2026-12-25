# E82 M20h: tileAreaBrush + EntityTileDamageStatus

## Sources read (original)
- `OpenStarbound/source/game/StarTileDamage.cpp` — tileAreaBrush 9-33; EntityTileDamageStatus 255-329 (ctor 255-265, damage 285-293, recover 295-308, accessors 310-328).
- `StarTileDamage.hpp` — EntityTileDamageStatus fields (112-135).

## Ported
- `tds_brush` (tileAreaBrush): range 0 -> empty; workingRange = range*(square?1:2)+(square?0:1);
  offset = filled(-wr/2) + centerOffset rounded to Vec2I (round half away from zero — Blood `f64.round()`);
  keep cell when square or |fromCenter| <= range, fromCenter = (x,y) + (0.5,0.5) + offset(unrounded);
  result sorted by (magnitudeSquared, x, y) — the std::tie((ams,a)) comparator of cpp:26-30 —
  via stable insertion sort (brush lists are small). Positions returned as f64 pairs in `Vec<V2>`.
- `EntityTileDamageStatus` as `ETds` over the existing M22n `NegFloat` (fixed-point base 0.001,
  interpolator on) for pct/factor, a plain bool for harvested, and a raw u8 enum for the type;
  damage/recover mirror cpp:285-308 with f64 widening of the f32 params; effect percentage
  = clamp(factor,0,1)*pct (cpp:271-273).

## Deferred / model divergences
- `ETds` does not register NetElementGroup children; the pct/factor floats use the existing
  `NegFloat` wire directly (base 0.001 fixed point) when stored/deltad.
- Brush positions are f64 pairs instead of `Vec2I`; values are integral.

## Test
`test "E82 brush+entity tile damage"` — range 0 empty; square range 1 single centre cell;
circle range 1 = 5 cells (corners excluded, sqrt2 > 1), sorted
(9,10),(10,9),(10,10),(10,11),(11,10) around centre (10,10); entity status lifecycle
(delta 0.125, harvest flag, effect clamp, recovery to 0.115, reset, dead-blocks-recovery).

Gate: 145/145 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
