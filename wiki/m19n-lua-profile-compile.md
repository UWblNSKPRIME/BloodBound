# E124 M19n: profile/compile/loadstring model

## Sources read (original)
- `OpenStarbound/source/core/StarLua.hpp:451-466` LuaProfileEntry (source, sourceLine, Maybe name, Maybe nameScope, selfTime, calls HashMap keyed by (String, unsigned)).
- `OpenStarbound/source/core/StarLua.hpp:416-424, 745-746` LuaNullEnforcer decl and engine m_nullTerminated/m_profileEntries fields.
- `OpenStarbound/source/core/StarLua.cpp:130-135` LuaNullEnforcer ctor (++m_nullTerminated), move (take ptr), dtor (-- if held).
- `OpenStarbound/source/core/StarLua.cpp:423-430` getProfile flattens m_profileEntries values into a List.
- `OpenStarbound/source/core/StarLua.cpp:451-473` compile: luaL_loadbuffer + lua_dump; String/ByteArray overloads pass nullptr name when name is empty.
- `OpenStarbound/source/core/StarLua.cpp:554-557` loadstring closure: functionName = name ? "loadstring: <name>" : "loadstring", then createFunctionFromSource.
- `OpenStarbound/source/core/StarLua.cpp:982-1010` contextEval: try loadstring("return " + lua); on LUA_ERRSYNTAX pop and retry as statement; 0/1/multi return shapes.

## Port
- `LuaProfEntry` + `lpe_new`/`lpe_set_name`/`lpe_add_self_time`/`lpe_add_call`/`lpe_has_call`/`lpe_total_self` over the entry shape; calls deduplicated by (source, line) like the map key.
- `le_nullterm_inc`/`le_nullterm_dec`/`le_nullterm_move` mirror the enforcer counter semantics (move transfers the hold; moved-from dtor is a no-op).
- `le_compile_chunk_name` mirrors the empty-name -> nullptr overload rule; `le_loadstring_name` mirrors the closure naming; `le_eval_try_expr` mirrors the expression-first/statement-retry mode choice.
- No lua bytecode dump exists in Blood: compile outcome modelled as (chunk-name option) only, execution stays injected (as E117/E123).

## Test
`test "E124 lua profile compile loadstring model"` - entry defaults/name/self-time accumulation, call dedupe, total self-time, nullterm inc/dec/move semantics, compile chunk-name empty vs named, loadstring naming both forms, eval mode choice.

Gate: 187/187 tests, blood check, release build, priv-fn audit 0 unreferenced.
