# E154 / M04al — MultiArrayInterpolator + MultiTable

Multi-dimensional interpolation over a flat f64 array plus the unevenly-spaced table layer, ported from original OpenStarbound.

## Sources read

- `StarMultiArrayInterpolator.hpp:1-537` (full; generic templates `:8-210`, Rank2/Rank3 specialisations are unrolled equivalents — one generic recursion ported).
- `StarInterpolation.hpp:86-199` (weight operators), `:212-246` (`getBound2`), `:262-327` (`getBound4`), `:366-383`/`:393-410` (inverses), `:417-449` (`parametricInterpolate2/4`).
- `StarMultiTable.hpp:1-167` (full).

## What was ported

- `MultiArrF` (f64 data + `Vec<u64>` shape) with row-major `marrf_storage_index`, `marrf_get`/`marrf_set`, and `marrf_resize` (copy-overlap, zero-fill) mirroring the E144 `MultiArrI` semantics.
- `marrf_interp2` / `marrf_interp2_sub`: generic `MultiArrayInterpolator2` recursion over per-dim `getBound2` bounds with weight-as-kind dispatch (0=Linear, 1=Step(0.5), 2=Sin, 3=Hermite, 4=Quintic via existing `weights2_f64`).
- `marrf_interp4` / `marrf_interp4_sub`: `MultiArrayInterpolator4` recursion with kind 0=Cubic4 / 1=Catmul4 plus the `linearExtrapolate` flag (existing `weights_cubic4_f64`/`weights_catmul4_f64`).
- `marrf_piecewise` + `marrf_piecewise_sort`/`_run`: `MultiArrayPiecewiseInterpolator`. The original `PiecewiseRange::operator<` (`pr.offset < offset`, hpp:160-162) makes `std::sort` order DESCENDING by offset — transcribed as a stable descending insertion sort; accumulation `result += last*(w0-1) + current*w1` (hpp:204) preserved verbatim.
- `MultiTableD` (`mt_*`): per-dim ranges flattened with start offsets; `mt_set_range`/`mt_set_ranges` resize the array through `marrf_resize`; `mt_to_index_space` via `inverse_lower_f64`; mode dispatch HalfStep->Piecewise+Step, Linear->Interpolator2+Linear, Cubic->Interpolator4+Cubic4(true) (StarMultiTable.hpp:93-111); unsupported mode returns code -1 with the original throw text (`mt_unsupported_msg`).
- `mt_eval_values`/`mt_eval_coords`: `eval` with the op injected as flat values in storage order (missing values keep the old element; the original always calls op).

## Model choices (documented)

- Elements are f64 (the port instantiates the double form, cf. `MultiTable2D`/`MultiTable3D`); positions are f64.
- Weight functions are kind codes, not closures (Blood cannot store closures in `let`).
- Out-of-range indices read as 0.0: `getBound4` is UB in the original for extent < 4 (`StarInterpolation.hpp:264` guards only extent <= 1); the model makes it total.
- `mt_set_ranges` re-sets each dim from the flat ranges (each dim sliced from its growing start offset); `setRange` resize copies overlap.

## Test

`bloodbound.E154 multiarray interpolator multitable model` — 2x2 linear centre/edges, step corners (offset 0.5 selects the upper corner), piecewise accumulation order, 4x4 cubic values (1.5,1.5 -> 16.5; 2.5,2.5 -> 27.5 after the bound-shift quirk), resize copy-overlap, uneven-range index mapping, HalfStep/Linear/Cubic dispatch, Wrap bound mode, unsupported-mode code/message, eval value/coordinate enumeration.

