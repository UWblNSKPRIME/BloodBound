# E112 M19f: LuaEngine limit/config model

## Sources read (original)
- `OpenStarbound/source/core/StarLua.hpp:472-527` LuaEngine: create(safe), setInstructionLimit (0 disables, hpp:486-494), setProfilingEnabled + setInstructionMeasureInterval (default 1000, hpp:496-510), setRecursionLimit (0 disables, hpp:512-516), compile (hpp:518-527).
- `OpenStarbound/source/core/StarLua.hpp:235-250` LuaThread::Status {Dead, Active, Error}.
- `OpenStarbound/source/core/StarLua.hpp:451-466` LuaProfileEntry fields.
- `OpenStarbound/source/core/StarLua.hpp:26-32` LuaInstructionLimitReached / LuaRecursionLimitReached exceptions.

## Port
- `LuaEngineCfg` + setters (safe/instr_limit/measure_interval/recursion_limit/profiling/auto_gc) with original defaults (limit 0, interval 1000).
- `le_invoke_guard`: 0 proceed / 1 instruction-limit / 2 recursion-limit; recursion checked first, strict > comparison, 0 disables each check.
- `le_profile_tick`: sampling every measure_interval instructions when profiling enabled.
- `le_thread_status`: status code normalization (invalid -> Dead). No live lua_State in Blood; Lua execution outcomes remain injected (documented).

## Test
`test "E112 lua engine limit config model"` - defaults, setter preservation, unlimited/instruction/recursion guard boundaries, profile tick cadence, thread status codes.

Gate: 175/175 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
