# E131 M04o: ParametricTable / ParametricFunction (f64 model)

## Sources read (original)
- `OpenStarbound/source/core/StarParametricFunction.hpp:11-283` ParametricTable: pairs constructor sorts by index and throws on duplicate indexes (:117-135); addPoint inserts at upper_bound position (:138-143); isInvertible is true for empty, else checks values are non-decreasing (:172-182); invert() guard is INVERTED relative to its comment - it THROWS when isInvertible() is true (:185-191); get() uses lower_bound then steps back, below-range returns first value, empty throws (:194-203).
- `OpenStarbound/source/core/StarParametricFunction.hpp:247-278` ParametricFunction: HalfStep -> parametricInterpolate2 with StepWeightOperator, Linear -> LinearWeightOperator, Cubic -> parametricInterpolate4 with Cubic4WeightOperator(true) (linear extrapolate hardcoded), unsupported mode throws.
- `OpenStarbound/source/core/StarInterpolation.hpp:9-19` BoundMode { Clamp, Extrapolate, Wrap }, InterpolationMode { HalfStep, Linear, Cubic }; :87-111 Linear/Step weight operators.

## Port
- `PtblF` + `ptbl_*`: from-pairs stable insertion sort with duplicate detection (None instead of MathException), add-point at upper_bound position returning it, lower_bound-step-back get, is-invertible, and bug-compatible invert (None when invertible is true, swap otherwise).
- `PfnF` + `pfn_*`: kind codes 0=HalfStep (weights2 kind 1 = Step), 1=Linear (weights2 kind 0 = Linear fallback), 2=Cubic via existing `inverse_lower_f64` + `list_interpolate4_f64(..., true, ...)`, empty table -> 0.0, unsupported kind -> None. Bound codes 0=Clamp/1=Extrapolate/2=Wrap match BoundMode declaration order and the existing M03b helpers.

## Test
`test "E131 parametric table function"` - empty table, sorting from unsorted pairs, duplicate rejection, addPoint positions (front/middle/end), get below/inside/above range, empty get None, invert guard in both directions (invertible -> None; non-invertible -> swapped), clear, empty function 0.0, linear halves (5->50, 15->150), HalfStep 4->0 / 6->100, bound setter, unsupported mode None, templated-default constructor.

Gate: 194/194 tests, blood check, release build, priv-fn audit 0 unreferenced.
