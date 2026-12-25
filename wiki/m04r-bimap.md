# E134 M04r: BiMap model (str<->i64)

## Sources read (original)
- `OpenStarbound/source/core/StarBiMap.hpp:15-417` BiMap<Left,Right> over two maps left->right* and right->left*: leftValues/rightValues are the key lists (:186-201); hasLeftValue/hasRightValue (:204-211); getRight/getLeft dereference Map::get, throwing when absent (:214-221); valueRight/valueLeft use maybe* defaults (:224-231); maybeRight/maybeLeft (:234-247); takeRight/takeLeft throw MapException when absent (:250-261); maybeTake* remove both sides (:264-283); rightPtr/leftPtr return null when absent (:286-293); insert(val) inserts the left, asserts the right insert, links both sides and returns (iterator, inserted) (:306-321); add throws MapException when either side is present (:324-337); overwrite = removeLeft+removeRight+insert (:340-349); removeLeft/removeRight remove both sides (:352-371); size/empty/clear (:384-397); operator== checks size then requires other.rightPtr(left) to equal each pair.second (:400-414). The initializer-list constructor throws on a repeat pair (:178-183).

## Port
- `BiMapSI` (single Vec<BiPairSI> kept consistent on both sides) + `bm_*` mirror the semantics: insert (false on either-side conflict; the original starAsserts on a fresh-left/repeat-right pair - undefined behaviour zone, modelled as false-unchanged), add (None on conflict), from-pairs (None on repeat, matching the throwing init-list ctor), overwrite, removeLeft/removeRight, maybeTake/take (None where the original throws), maybe/value/get/ptr accessors as Option, left/right value lists, pairs, size/empty/clear, and equality reproducing the original asymmetric loop.
- EnumMap (case-insensitive String side, :120-125) not modelled.

## Test
`test "E134 bimap model"` - empty/size, insert success and both-conflict failures, has/maybe/value/get/ptr accessors, add success and both-throw cases, overwrite semantics (both old sides gone), from-pairs success and duplicate rejection, removeLeft/removeRight both-sides removal, maybeTake/take, value lists and pairs order, equality by size+pairs, clear.

Gate: 197/197 tests, blood check, release build, priv-fn audit 0 unreferenced.
