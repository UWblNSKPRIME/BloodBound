# E119 M19i: LuaTable ops model over LuaKV

## Sources read (original)
- `OpenStarbound/source/core/StarLua.hpp:177-225` LuaTable decl: get/set/contains/remove/length/iterate/iterateWithSignature/getMetatable/setMetatable/rawGet/rawSet/rawLength.
- `OpenStarbound/source/core/StarLua.hpp:1709-1766` impls: get/set/contains/remove route through the non-raw path (tableGet/tableSet with raw=false); rawGet/rawSet use raw=true; contains = get != LuaNil (:1729-1731); remove = set(key, LuaNil) (:1734-1736).
- `OpenStarbound/source/core/StarLua.cpp:802-827` tableGet: raw -> lua_rawget, else lua_gettable (metatable __index consulted); string-key overload via lua_getfield/rawGetField.
- `OpenStarbound/source/core/StarLua.cpp:829-855` tableSet: raw -> lua_rawset, else lua_settable (__newindex consulted).
- `OpenStarbound/source/core/StarLua.cpp:857-869` tableLength: raw -> lua_rawlen, else lua_len (# border).
- `OpenStarbound/source/core/StarLua.cpp:871-894` tableIterate: lua_next walk, iterator false stops early (rest of stack popped).
- `OpenStarbound/source/core/StarLua.cpp:896-916` tableGetMetatable (None when absent) / tableSetMetatable.

## Port
- `ltab_raw_get`/`ltab_raw_set` wrap the existing LuaKV raw ops (M19e).
- `ltab_get` models lua_gettable: own (raw) value first, else the caller-supplied metatable __index table (one level); `ltab_contains` = get != Nil.
- `ltab_set` models lua_settable: when a metatable with a table __newindex is supplied the value semantically goes there (this value-model returns the table unchanged and documents the redirect - see note); otherwise raw-sets into the table.
- `ltab_remove` = raw-set Nil (lookup then reads Nil); `ltab_length`/`ltab_raw_length` count the consecutive integer-key array border from 1.
- `ltab_iterate_prefix` models tableIterate stop-on-false with an injected stop index (iterator predicate stays injected-outcome, no live lua_State).
- `ltab_get_mt`/`ltab_set_mt` over the LuaKV has_mt/typehint fields.

## Honest note
- The __newindex redirect path returns the unmodified table (documented divergence): redirecting through a metatable table value would require a shared-mutable-table model that the single-file value port does not have; the common no-metatable and __index-get paths are exact.

## Test
`test "E119 lua table ops model"` - raw get/set, metatable __index fallback, contains with/without mt, set, remove=Nil, array border length with hole, iterate prefix stop, metatable presence/typehint.

Note hygiene: three stale deferred notes corrected in the same commit (V2 docblock now cites E115, Maybe docblock cites E109/E90, StarAlgorithm docblock cites E108).

Gate: 182/182 tests, blood check, release build, priv-fn audit 0 unreferenced.
