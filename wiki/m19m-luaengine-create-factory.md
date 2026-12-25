# E123 M19m: LuaEngine create-factory model

## Sources read (original)
- `OpenStarbound/source/core/StarLua.cpp:482-501` createString overloads: null-terminated mode pushes via lua_pushstring (truncates at first NUL), otherwise lua_pushlstring (length-known); String overload delegates via utf8().
- `OpenStarbound/source/core/StarLua.cpp:503-515` createTable(narr, nrec) hint wrapper and createThread.
- `OpenStarbound/source/core/StarLua.cpp:542-561` createContext: fresh table, shallowCopy of the default-env registry table into it, then set("loadstring", closure) which names chunks "loadstring" or "loadstring: <name>".
- `OpenStarbound/source/core/StarLua.cpp:563-594` collectGarbage (nils freed handles, LUA_GCSTEP with steps or full LUA_GCCOLLECT), setAutoGarbageCollection (LUA_GCSTOP on/off), tuneAutoGarbageCollection (SETPAUSE round(pause*100), SETSTEPMUL round(step*100)), memoryUsage (COUNT*1024 + COUNTB), nullTerminate/setNullTerminated (m_nullTerminated flag).
- `OpenStarbound/source/core/StarLua.hpp:549-585` create* declarations on LuaEngine; LuaContext duplicates (:369-387).

## Port
- `lec_create_string` mirrors the two push modes: nullterm=true truncates at the first NUL byte (via byte scan + bytes_to_str), nullterm=false keeps the whole string.
- `lec_create_table` (empty LuaKV) and `lec_create_array_table` (1-based integer keys) mirror createTable/createArrayTable value shapes.
- `lec_create_context` mirrors createContext: shallow-copies the default-env LuaKV into a fresh LuaKV, then installs a loadstring marker (int tag stands for the closure handle in this value model).
- `lec_memory_usage_kb`, `lec_gc_pause_pct`, `lec_gc_stepmul_pct` are the exact arithmetic of memoryUsage/tuneAutoGarbageCollection over LuaEngineCfg-adjacent values.
- `lec_nullterm_active`/`lec_collect_steps` model the nullTerminate scope flag and collectGarbage step/full outcome.

## Test
`test "E123 lua engine create factory model"` - createString both modes, empty/array tables, context shallow-copy + loadstring install, memory/GC arithmetic, nullterm flag, collect steps vs full.

Gate: 186/186 tests, blood check, release build, priv-fn audit 0 unreferenced.
