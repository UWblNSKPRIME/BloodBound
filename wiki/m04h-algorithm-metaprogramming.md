# E108 M04h: StarAlgorithm metaprogramming runtime equivalents

## Sources read (original)
- `OpenStarbound/source/core/StarAlgorithm.hpp:483-656` metaprogramming block: IndexSequence/GenIndexSequence (:485-494), tupleUnpackFunction/Indexes (:498-507), tupleApplyFunction/Indexes (:512-521, unspecified order :509-510), tupleCallFunction/Caller/Expander (:527-544, predictable order :523-525), subTuple/trimTuple (:548-561), unpackVariadic (:565-579), callFunctionVariadic (:583-590), VariadicTypedef (:592-602), FunctionTraits specialization lattice (:604-653).

## Port
- Runtime equivalents over Vec<i64>/Vec<f64> (Blood has fixed tuples + Vec, no compile-time packs): `alg_gen_index_seq` ([Min,Max)), `alg_sub_range_i64/f64` (subTuple), `alg_trim_suffix_i64` (trimTuple, drops first Trim), `alg_unpack_variadic_i64/f64` (caller-supplied pack as Vec), `alg_call_in_order_i64` (tupleCallFunction predictable order), `alg_apply_tuple_i64` (tupleApplyFunction; original order unspecified, port uses caller order - documented).
- FunctionTraits / VariadicTypedef remain documented-deferred: no runtime analog (type-level arity/Arg extraction) without inventing APIs.
- Bounds: out-of-range indices are skipped (original would be a compile error); documented divergence.

## Test
`test "E108 algorithm metaprogramming runtime equivalents"` - index seq [2,5), sub-range, trim, unpack, ordered call with reversed order [3,0,2] -> [41,11,31], sum 83.

Gate: 171/171 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
