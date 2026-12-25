# E160 / M04ar — Pythonic

The python-style utility templates ported from original OpenStarbound as i64-Vec equivalents: any/all, SliceIndex slicing, the RangeIterator state machine, enumerate pairs, and zip truncation.

## Source read

- `StarPythonic.hpp:1-607` (full).

## What was ported

- `py_any_i64`/`py_all_i64` (hpp:9-61): truthiness overloads — any returns true at the first non-zero, all returns false at the first zero; empty any=false, empty all=true. `py_any_flags`/`py_all_flags` are the functor overloads with the predicate outcome injected as a flat flag Vec consumed in order (missing -> false).
- `PySliceIdx`/`py_slice_nil`/`py_slice_idx` (hpp:65-73) and `py_slice`/`py_slice_start`/`py_slice_end` (hpp:78-138): `j == 0` or empty input -> empty; omitted start/end default by step sign; negative indices count from the end with the `size-1` clamp quirks transcribed verbatim (`-a.index > size-1 -> 0`, start `size - -index`; positive end `> size-1 -> size`); direction mismatches (start<end with j<0, start>end with j>0) -> empty; otherwise steps by j. `py_slice_default` is the whole-container copy (hpp:135-138 same-type overload).
- `PyRange`/`py_range_*` (hpp:287-532): sanity order transcribed — diff 0 -> `"Invalid difference in range function."`; `(end < start) != (diff < 0)` -> negative-diff message `"Start cannot be less than end if diff is negative."` else `"Max cannot be less than min."`; `end == start` sets stop (empty range, values len 0). `stepsBetween = (end-start)/diff` (truncating), `operator[]` clamps rhs to `stepsBetween+1`. `py_range_values` = the begin..end walk. `py_range_inclusive_values` transcribes `rangeInclusive` (max+1 end, hpp:519-532). `py_range_advance` transcribes `operator+=` (hpp:337-348): crossing the end lands on the final step value with stop=true (only when not already stopped); `py_range_retreat` transcribes `operator-=` (hpp:350-360): clears stop, clamps at start. `py_range_sub` transcribes `operator-` with the incompatible-ranges message (hpp:409-414, 483-485) returning steps between currents.
- `py_enumerate` (hpp:536-604): flat `[index, value]` pairs in order. `py_zip2`/`py_zip3` (hpp:140-285): ZipWrapperIterator/ZipTupleIterator atEnd semantics — iteration stops at the shortest input; flattened to interleaved values.

## Test

`bloodbound.E160 pythonic model` — any/all truthiness and flag overloads incl. empty, slice defaults/negative/clamp/step/zero-step/empty/direction-mismatch cases, SliceNil fields, range pair/upto/negative-step values, inclusive range, all three sanity messages, empty-range stop, advance-to-end stop latch, retreat clamps, sameClass/eq, sub steps and incompatible error, enumerate pairs, zip2/zip3 truncation.

