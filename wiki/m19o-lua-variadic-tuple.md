# E125 M19o: LuaVariadic/LuaTupleReturn values

## Sources read (original)
- `OpenStarbound/source/core/StarLua.hpp:54-62` LuaVariadic<T> : List<T>; luaUnpack(container) unpacks each element as a separate argument to a lua function (like lua unpack).
- `OpenStarbound/source/core/StarLua.hpp:68-98` LuaTupleReturn<Types...> tuple ctors/copy/move/assignment; luaTie (std::tie analogue producing LuaTupleReturn<Types&...>); luaTupleReturn (make_tuple analogue with decayed types).
- `OpenStarbound/source/core/StarLua.hpp:1201-1210` toVariadicReturn/toWrappedReturn: per-entry luaFrom conversion of a LuaTupleReturn into LuaVariadic<LuaValue>.
- FromFunctionReturn consumption side ported in E120 (lfr_first/lfr_wrap_single/lfr_tuple_pad).

## Port
- `lv_unpack` mirrors luaUnpack (order-preserving identity over the value list).
- `lv_tie` mirrors luaTie (same entries; in the value model, the same list).
- `lv_tuple` mirrors LuaTupleReturn construction as (values, parallel type-tag list); mismatched tag lists are kept as-is (documented: the C++ type system prevents mismatch; the value model records both lists verbatim).
- `lv_to_variadic` mirrors toWrappedReturn (identity for already-LuaVal entries; per-entry conversion of other C++ types has no Blood analogue and stays with the E120/E121 converters).
- TupleReturn -> variadic -> padded-tuple round trip exercised through `lfr_tuple_pad` from E120.

## Test
`test "E125 lua variadic tuple return values"` - unpack order/types, tie identity, tuple values+tags lockstep, mismatched-tags passthrough, variadic conversion identity, tuple-pad Nil tail, empty unpack.

Gate: 188/188 tests, blood check, release build, priv-fn audit 0 unreferenced.
