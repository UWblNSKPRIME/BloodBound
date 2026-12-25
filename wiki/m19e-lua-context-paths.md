# M19e LuaContext path ops (E75)

Sources: core/StarLua.hpp:306-388 (LuaContext), 1832-1852 (getPath/setPath/invokePath templates); core/StarLua.cpp:87-89 (containsPath), 107-116 (setCallbacks), 1016-1045 (contextGetPath), 1047-1081 (contextSetPath).

## Ported (lctx_* over the M19c LuaKV storage; nested tables are LuaVal tables with alternating key/value entries in t[])
- lctx_get_path (cpp:1016-1045): dot-split scan; any non-table intermediate returns Nil; final segment returned as-is.
- lctx_contains_path (cpp:87-89): getPath != Nil.
- lctx_set_path (cpp:1047-1081): missing/nil intermediates create new tables; non-nil non-table intermediate fails (original throws LuaException - modelled as (unchanged, false), documented).
- invokePath guard (hpp:1847-1852): lctx_is_function_at/lctx_invoke_path_guard check tag 6 (LuaFunction); the call itself is an injected outcome (documented).

## Deferred (documented)
The LuaEngine itself (lua_State handles, contextLoad/contextEval execution, instruction/recursion limits, LuaThread/LuaUserData semantics) needs a real Lua runtime model - not ported. setCallbacks naming modelled in M19d; here only path resolution over the value tables.

## Test
M19e lua context paths: deep setPath creation, getPath/containsPath, non-table intermediate nil + set failure, single segment, sibling preservation, invoke guard, empty-segment split.