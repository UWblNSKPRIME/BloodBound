# E94 M04f: comparator sorts (StarAlgorithm.hpp:177-223)

## Sources read (original)
- `OpenStarbound/source/core/StarAlgorithm.hpp` — sort(c,comp) 177-180 (std::sort), stableSort(c,comp) 182-185 (std::stable_sort), sorted(c,comp) 197-202, stableSorted(c,comp) 204-209, no-comparator sorted/stableSorted 211-223 (already ported M04b).

## Ported
- For i64/f64/str: sort_by_*, stable_sort_by_*, sorted_by_*, stable_sorted_by_* with an injected named less(a,b) fn value (Blood has no generics - same pattern as E59/M04d).
- Insertion sort (O(n^2), matches the existing alg helpers style).

## Divergences (documented)
- Original stableSorted(c,comp) BUG-calls plain sort (hpp:207), losing stability. Port does NOT replicate the bug (same policy as the M04b note): stable_sorted_by_* is truly stable.
- Unstable std::sort equal-element order is unspecified; sort_by_* uses insertion sort, which is stable on equals - a deterministic documented divergence there. stable_* equal order matches std::stable_sort exactly.

## Test
`test "E94 algorithm comparator sorts"` - descending i64 via all four entry points, by-abs stability on equal keys (-1 before 1, -2 before 2, 3 before -3), empty/single, f64 desc/asc, str desc.

Gate: 157/157 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
