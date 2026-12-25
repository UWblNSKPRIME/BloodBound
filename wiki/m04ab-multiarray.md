# M04ab - MultiArray model (E144)

Source: `OpenStarbound/source/core/StarMultiArray.hpp` (511 lines), read in full before porting.

## Model

`MultiArray<ElementT, RankN>` wraps a contiguous storage vector where the highest dimension has stride 0 and the lowest the largest stride (:10-12). The model stores i64 elements (Element() = 0) and the shape as a Vec of u64 whose length is the rank, so one concrete type covers every rank shape-wise.

## Ported surface

- Constructors (:31-35,:156-174): default shape filled 0; shape constructors call setSize, which multiplies the shape into the storage size starting from 1 and resizes the data (:240-265).
- size()/size(dim) (:176-184), clear = setSize filled 0 (:186-189), fill (:235-238), count/atIndex/data (:399-422).
- resize (:191-227): empty data delegates to setSize; equal shape is a no-op; otherwise a new array of the new shape is copy-filled with the overlap and swapped in. The fill overload initialises new cells with the given element.
- Checked access: at/set throw MultiArrayException out of bounds (:289-329), modelled as Option / ok flag. get returns the default out of bounds (:331-339), direct.
- setResize (:341-349) grows the shape to max(shape[i], index[i]+1) per dimension, then sets.
- copy (:351-365) takes the per-dimension minimum of both shapes and runs subCopy (:481-499): all but the last dimension recurse, the last dimension copies a contiguous run. The ranged overload copies an explicit source rectangle to a target offset.
- forEach (:367-391,:453-479) is modelled as index enumeration (marr_indices) over the requested rectangle; closures cannot be stored, so the walk is materialised.
- print (:393-397,:435-451): last-dimension rows emit a space after each element and endl at the end; outer dimensions recurse and add their own endl. Reproduced in marr_print.
- storageIndex (:424-433): loc = index[0], then loc = loc*shape[i] + index[i]; modelled as Option since the unchecked operator() has no safe analogue in the model.

## Tests

`bloodbound.E144 multiarray model`: default shape/count, storage size 2x3, storageIndex row-major computation, out-of-bounds at/get/set, fill, setResize growth in both dimensions with preserved values, copy overlap (full and smaller target), resize shrink / same-shape no-op / fill overload, clear, index enumeration count, print non-empty (2D and 1D), and atIndex/data raw access.

Gate at commit: 207/207 tests, check ok, release build ok, 46 block fns with no unreferenced priv helpers.
