# E120 M19j: LuaValue print + reference/string eq

## Sources read (original)
- `OpenStarbound/source/core/StarLua.cpp:8-38` operator<<(ostream, LuaValue): bool true/false, int, float (ostream <<), string ptr(), table as {k: v, ...} via iterate, function/thread/userdata as <function reg:N> / <thread reg:N> / <userdata reg:N>, else nil.
- `OpenStarbound/source/core/StarLua.hpp:1618-1650` LuaReference ctor/operator== (tie of engine + handleIndex)/operator!=/engine()/handleIndex(); LuaString ptr()/length()/toString()/view().
- `OpenStarbound/source/core/StarLua.hpp:1652-1706` LuaString operator==/!= against LuaString, const char*, std::string, String (all compare the byte view; != is the negation).
- `OpenStarbound/source/core/StarLua.hpp:119-120` LuaFunctionReturn = Variant<LuaValue, LuaVariadic<LuaValue>> typedef.
- `OpenStarbound/source/core/StarLua.hpp:1142-1199` FromFunctionReturn: plain T (single->value; variadic->first element; none->Nil, :1144-1150); LuaVariadic<T> (single->{v}; variadic->each; none->{}, :1157-1165); LuaTupleReturn (single: first=converted, rest=Nil; multi: positional, past-end=Nil; none: all Nil, :1182-1198).

## Port
- `lua_value_print` mirrors operator<< branch-for-branch over the LuaVal tag model. Floats use the existing `ostream_g6` (C++ ostream %g-default formatting, as M12e). Table print iterates the LuaKV pairs in insertion order with comma-space separators.
- Thread/userdata LuaVal tags 7/8 (with registry handle in .i) model the <thread reg:N>/<userdata reg:N> branches; function uses the existing lua_function tag 6.
- `lref_eq`/`lref_ne` mirror the (engine, handleIndex) tie comparison; `lstr_eq_s`/`lstr_ne_s`/`lstr_len` mirror the LuaString view comparisons (non-string tag -> false/0).
- `lfr_first`/`lfr_wrap_single`/`lfr_tuple_pad` mirror the three FromFunctionReturn conversion shapes over a Vec<LuaVal> return list.

## Test
`test "E120 lua value print and refs"` - all print branches incl. nested table {a: 1, 2: x}, empty table, function/thread/userdata reg formats; ref eq/ne; string eq/len incl. non-string; return-shape conversions (first/wrap/pad).

Gate: 183/183 tests, blood check, release build, priv-fn audit 0 unreferenced.
