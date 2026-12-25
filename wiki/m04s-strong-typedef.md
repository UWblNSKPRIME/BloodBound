# E135 M04s: StrongTypedef builtin model

## Sources read (original)
- `OpenStarbound/source/core/StarStrongTypedef.hpp:9-103` (read in full): two macros. `strong_typedef` (:9-45) derives a wrapper from the parent type with explicit construction from base/other wrappers and a static_assert against implicit assignment from derived classes. `strong_typedef_builtin` (:48-102) defines a plain struct holding `Type t`: explicit ctor from Type (:52-53), default ctor Type() (:55-56), copy ctor/assignment (:58-64), assignment from Type (:66-69), implicit conversion to const Type&/Type& (:71-77), and wrapping comparisons ==,!=,<,>,<=,>= (:79-101).

## Port
- The header is a compile-time typing device, so the port is the observable-value model: `StrongId` (i64 wrapper) with explicit `st_from_i64` (the explicit ctor / explicit conversion FROM the base), `st_to_i64` (the implicit conversion TO the base), and wrapping `st_eq/ne/lt/gt/le/ge` comparisons. Blood has no implicit conversions between distinct struct types, so distinctness is structural.
- Only one concrete instantiation is modelled; instantiating another name is a second struct of the same shape (the original macro does exactly this per use site).

## Test
`test "E135 strong typedef model"` - default value, explicit from/to round-trip, all six comparisons on distinct/equal/negative/extreme values.

Gate: 198/198 tests, blood check, release build, priv-fn audit 0 unreferenced.
