# E117 M19g: LuaThread/LuaUserData model

## Sources read (original)
- `OpenStarbound/source/core/StarLua.hpp:235-264` LuaThread::Status {Dead, Active, Error}, resume/pushFunction/status declarations, LuaUserData::is/get.
- `OpenStarbound/source/core/StarLua.hpp:306-328` LuaContext class (path ops declared); `:640-700` engine internals (resumeThread/threadStatus/threadPushFunction/userDataIsType/getUserData declarations).
- `OpenStarbound/source/core/StarLua.hpp:1774-1797` resume/pushFunction/status/is/get implementations.
- `OpenStarbound/source/core/StarLua.hpp:2019-2050` resumeThread: throws "cannot resume a dead or errored thread" when status != LUA_YIELD && stack empty (:2026-2028); 0 returns -> empty, 1 -> single, >=2 -> variadic (:2039-2049).
- `OpenStarbound/source/core/StarLua.hpp:2150-2189` userDataIsType (unregistered -> false; missing metatable -> throw) / getUserData (unregistered/missing-metatable/mismatch -> throw).
- `OpenStarbound/source/core/StarLua.cpp:517-540` threadPushFunction guard (throws unless LUA_OK, no stack frame, empty stack) and threadStatus derivation (non-OK/non-YIELD -> Error; YIELD/stack/top -> Active; else Dead).

## Port
- `lt_status_of` mirrors threadStatus (cpp:528-540) over (lua_status, has_stack, stack_top); codes 0=Dead 1=Active 2=Error match the E112 `le_thread_status` mapping.
- `lt_resume_guard` / `lt_resume_shape` / `lt_resume_model` mirror resumeThread: dead/errored+empty resume -> kind 0 (throw outcome), error result -> kind 3 + Error status, finished/yielded-no-values -> kind 1 (nothing), yielded/finished values -> kind 2 with values and post-resume status (YIELD=Active, OK=Dead). Lua execution itself stays injected-outcome (no live lua_State in Blood).
- `lt_push_function` / `lt_push_ok` mirror the threadPushFunction guard (cpp:517-526): None on any guard failure, else pushes the function value onto the thread stack.
- `lud_is` / `lud_get` mirror userDataIsType/getUserData over a type-tag value model: unregistered type -> is=false without throw (get -> fail), missing metatable -> throw outcome, type mismatch -> get fails.
- LuaContext path ops were ALREADY ported in M19e (`lctx_get_path`/`lctx_contains_path`/`lctx_set_path` over LuaKV, StarLua.hpp:319-328); E117 re-exercises them in its test rather than duplicating.

## Test
`test "E117 lua thread userdata model"` - status matrix, resume guard/shape, resume outcomes (dead throw, yield-nothing, finish-value, error, variadic), pushFunction guards, userdata is/get incl. unregistered and missing-metatable, plus lctx path round-trip.

Gate: 180/180 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
