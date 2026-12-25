# M04d StarAlgorithm function-as-value tail (E59)

Sources: core/StarAlgorithm.hpp:74-83 (fold), :143-175 (filter/filtered/eraseWhere), :230-263 (sortByComputedValue), :291-321 (transform/zipWith), :52-72 (compose).

## Ported
Originals are templates over callables; Blood port passes concrete named functions (fn types) for f64/i64 specializations:
- fold_i64/fold_f64: left fold, init carried (cpp:74-83).
- filtered_i64/f64: keep elements satisfying pred, order preserved (cpp:154-164 filtered).
- erase_where_i64: drop elements satisfying cond, order preserved (cpp:166-175; in-place erase rebuilt as fresh Vec - same final contents).
- transform_i64/f64: elementwise map into new container (cpp:291-306).
- zip_with_i64: pairwise f(a,b), stops at shorter input (cpp:308-321).
- compose2_f64(f,g,x) = f(g(x)) (cpp:53-72 FunctionComposer/compose, binary case applied eagerly).
- sort_by_computed_i64(xs,key,stable): key computed once per element (cpp:241-243), (key,idx) pairs insertion-sorted, container rebuilt from indices (cpp:253-257). NOTE: original unstable path std::sorts pairs by key only, so equal keys may reorder nondeterministically; port uses insertion sort which is stable in both modes (stable flag accepted, documented divergence - deterministic result, equal-key order = original index order).
Named helpers: alg_add/mul/is_even/is_neg/double/square/half/abs.

## Still deferred
In-place filter (143-152), comparator sorts (177-229), iterator adapters and FinallyGuard, tuple/variadic metaprogramming block (342-656) - no drop-in Blood analog without inventing APIs.

## Test
Extended test "algorithm subset": fold sum/product, filtered evens, eraseWhere negatives, transform double, zipWith shorter-stop, compose square(half(6))=9, sortByComputed abs order (both stable flags).