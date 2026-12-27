# E216-T1: Lua VM and StarLua core

Source baseline: local OpenStarbound commit `0644f066`. Source findings are from inspection; the native probe ran vendored Lua, not the OpenStarbound C++ wrapper.

## 1. Core files and public API

| Source | API and responsibility |
| --- | --- |
| OpenStarbound/source/core/StarLua.hpp:19–74, 101–264 | Exception hierarchy, nine-way `LuaValue` (nil, bool, integer, float, string, table, function, thread, userdata), tuple/variadic return types, engine-owned references. Strings expose access and length; tables offer get/set/remove/contains, raw operations, iteration, length and metatables; functions expose invoke; threads expose resume/status/pushFunction; userdata offers typed is/get. |
| OpenStarbound/source/core/StarLua.hpp:268–388 | Callback and method registries; context get/set/remove/contains, dotted paths, load/eval/invokePath, require and callback hooks, typed conversions, and value factories. |
| OpenStarbound/source/core/StarLua.hpp:391–615; OpenStarbound/source/core/StarLua.cpp:209–606 | Engine factory, compilation/debug info, string/table/function/thread/userdata/context factories, global access, conversion, profiling/limits, GC/memory use, and scoped NUL handling. |
| OpenStarbound/source/core/StarLua.hpp:753–1099; OpenStarbound/source/core/StarLua.cpp:137–207, 1350 onward | Scalar, optional, reference, container/map and JSON converters. JSON containers have special table handling. |
| OpenStarbound/source/core/StarLuaConverters.hpp:15–309; OpenStarbound/source/core/StarLuaConverters.cpp:6–59 | NUL wrapper, pair, vector, matrix, rect, polygon, line, variants, Color, callback tables and RPC userdata converters. No separate StarLuaMath file or namespace found; distinguish these math converters from Lua's math library. |

Build inventory: OpenStarbound/source/core/CMakeLists.txt:66–67,173–174 lists the four core StarLua files. OpenStarbound/source/extern/lua.h:18–24 identifies **Lua 5.3.6** (ABI 503), regardless of the legacy FindLua52 filename. OpenStarbound/source/extern/CMakeLists.txt:33–37,54–86,100 lists bundled headers and C sources under `star_extern`, an object library, not a separate Lua static library target. Client/server consume its objects (OpenStarbound/source/client/CMakeLists.txt:31; OpenStarbound/source/server/CMakeLists.txt:30). No ready-made Lua library was found in the OpenStarbound checkout.

## 2. State, environment, stack, and exceptions

- The ref-counted engine creates its main state with `lua_newstate(allocate, nullptr)`. Allocation failure throws `Failed to initialize Lua`. The allocator calls `Star::free(ptr, oldSize)` and returns null for zero size; otherwise it calls `Star::realloc(ptr, newSize)`. The engine pointer lives in Lua extra space. A registry-rooted Lua thread holds handle slots. References retain the engine, copy into a new slot, and release their slots to a free list. Slots can be reused or cleared by explicit GC. The engine asserts a zero main-stack top before `lua_close` (OpenStarbound/source/core/StarLua.cpp:209–244,394–398,563–585,676–683,1083–1112; OpenStarbound/source/core/StarLua.hpp:1101–1118,2196–2203).
- Both modes open base (registered as `_ENV`), os, coroutine, math, string, table and utf8. Unsafe mode also opens io, package and debug. There is no separate bit32 open here. Safe mode prunes base to assert, error, getmetatable, ipairs, next, pairs, pcall, print, rawequal, rawget, rawlen, rawset, select, setmetatable, tonumber, tostring, type, unpack, _VERSION and xpcall; os retains clock, difftime, time and date. Vendored table init publishes global unpack. The factory protects metatables for the libraries opened through its helper and replaces coroutine.resume. It snapshots defaults and registers jarray, jobject, jremove, jsize, jresize and shared on the default environment. Contexts shallow-copy defaults, so top-level assignments are separate but shared table objects are not deep-copied. Context creation adds a text-only loadstring; custom require is opt-in (OpenStarbound/source/core/StarLua.cpp:285–391,542–561,918–979,1182–1190; OpenStarbound/source/core/StarLua.hpp:2127–2150; OpenStarbound/source/extern/lua/ltablib.c:433–446). Game configuration selects safeScripts (OpenStarbound/source/game/scripting/StarLuaRoot.cpp:41).
- Context load uses luaL_loadbuffer, assigns upvalue 1 (_ENV), and executes with zero results. Eval tries a return-prefixed expression first, pops a syntax error, retries as a statement, then calls with LUA_MULTRET. It measures the stack delta and pops results in reverse to preserve order. A protected call inserts the registry traceback handler below the function and removes it after the call; the error translator consumes the error. Reference transfers use lua_xmove within the same VM; foreign-engine references are rejected. Not every lua_checkstack return is checked; do not infer universal stack recovery after every host or Lua failure (OpenStarbound/source/core/StarLua.cpp:685–723,965–1013,1083–1112,1193–1280; OpenStarbound/source/core/StarLua.hpp:1993–2050).
- Lua-to-host errors have payload prefix `Error code <status>, `, or the exact fallback form `Error code <status>, <unknown error>` when the remaining error object is not string-convertible. A payload ending in `<eof>` becomes LuaIncompleteStatementException. Normal protected errors can acquire `stack traceback:`; do not expect an unknown-error fallback for every non-string thrown value because the handler can replace it with a traceback string. Instruction/recursion errors use distinct lightuserdata sentinels and become LuaInstructionLimitReached or LuaRecursionLimitReached, without the generic status prefix. Statuses include runtime 2, syntax 3, memory 4, GC metamethod 5 and handler 6 (OpenStarbound/source/core/StarLua.cpp:245–259,685–767; OpenStarbound/source/extern/lua.h:48–52; OpenStarbound/source/extern/lua/lauxlib.c:134).
- Wrapped callbacks and custom require translate limit exceptions to those sentinels. For other std::exception values they prepend luaL_where and concatenate printException(e, true), then call lua_error. Windows StarException formatting is `(TypeName)` followed by an optional space and message; plain C++ exceptions use `std::exception: `. what() omits the full stack. Callback merge uses outputException(e, true) inside `Failed to merge LuaCallbacks: <formatted exception>`. Source locations and full stack text are not stable test literals (OpenStarbound/source/core/StarLua.cpp:72–80,930–955,1124–1167; OpenStarbound/source/core/StarException.hpp:77–92; OpenStarbound/source/core/StarException_windows.cpp:170–236; OpenStarbound/source/extern/lua/lauxlib.c:205–213).

## 3. Blood probes and recommended scope

All probe artifacts were confined to `C:/Users/freska/AppData/Local/Temp/opencode/e216-spike`. No packages were installed. Selected output below is verbatim; exit labels come from the probe shell.

~~~text
blood 0.0.23 (#5451f8f8, store vintage #ce5d0f30)
usage: blood [options] <verb> [args]
- `lua` (early): sandboxed Lua 5.1 interpreter
pkg: package 'lua' not found in package.lock or workspace
pkg: package 'pkg/lua' not found in package.lock or workspace
error: package.blood: dependency 'lua' at 'D:/Projects/RobloxExternal App/blood/pkg/lua' does not resolve to a workspace member; declare both packages in a workspace at their common ancestor
gcc Lua DLL exit=0
C probe build exit=0
Lua ABI 503: integer=42
C probe run exit=0
llvm-dlltool exit=0
ok: check
Blood FFI extended check exit=0
lua new/load/pcall/int/stack/close OK: 42
Blood FFI extended run exit=0
C++ lexical build exit=0
whole consumed=2; float consumed=4; integer result=-4
C++ lexical run exit=0
~~~

The package exists in the local Blood source checkout (D:/Projects/RobloxExternal App/blood/pkg/lua/README.md:3–24,80–105; pkg/lua/types.blood:72–75). It is pure Blood, exposes eval, compile, Vm and a host interface, and uses Num(f64). The source documents gaps including coroutines and userdata. The failed .Path probe is a workspace resolution failure, not proof the package cannot run. Package execution was not verified. It is not a drop-in 5.3 backend.

Native reproduction: compile the vendored Lua C files with GCC `-O2 -shared -DLUA_BUILD_AS_DLL` and the extern include directory. Produce e216lua.dll and a GCC import archive; use `llvm-dlltool -m i386:x86-64 -d e216lua.def -l e216lua.lib` for Blood's MSVC linker. The Blood manifest declares exact symbols and `windows: Link { libs: ["e216lua"], lib_dirs: ["."] }`. Set BLOOD_CC to D:/Apps/LLVM/bin/clang.exe, put its directory and the probe DLL directory on PATH, and set LIB to the Windows SDK x64 ucrt/um directories and the x64 OneCore CRT libraries extracted into the probe from the existing D:/vs_layout/onecore.vsix. With these settings `blood --db .blood/probe-db run` passed. The default environment could not start clang.exe; the first LLVM link lacked e216lua.lib and CRT libraries. The final pass used a nullable opaque state pointer, luaL_newstate, luaL_loadstring, lua_pcallk with null continuation, lua_tointegerx, lua_gettop/lua_settop, and lua_close. It asserted 0 → 1 → 0 stack depth and a result of 42. A separate C run verified the integer tag and numeric ABI version. Static linking was not tested.

**Recommendation:** Use real vendored Lua 5.3.6 via extern for runtime parity. Start with a narrow C wrapper that owns state lifetime, keeps Lua's C longjmp within protected C calls, restores stack depth on success/failure, and returns explicit statuses and owned/copied error text. Add safe library initialization and one context load/eval round trip next. Keep existing BloodBound M19 models as toolchain-independent contract tests rather than writing another model or treating Lua 5.1 as a parity backend. Existing starting points: BloodBound/main.blood:3582–3621,23975–24031,32855–32871. Lua's build-dependent unwind mechanism is defined in OpenStarbound/source/extern/lua/ldo.c:48–79.

## 4. Deferred items

- Production FFI packaging, static archive linkage, non-Windows toolchains, and automatic CRT discovery. The probe did not exercise the Star allocator, Lua panic/OOM, callback ABI or C-to-Blood unwinding.
- Full require/cache and bytecode behavior, instruction/recursion hooks and profiling, coroutine fidelity, userdata/metatables/finalization, JSON nil-hole metadata, game/entity/UI bindings, and RPC promises. Original test entry points include OpenStarbound/source/test/lua_test.cpp:549,571,684,733,764,801 and OpenStarbound/source/test/lua_json_test.cpp:167,247,391. Those suites were not run.
- Verify stack restoration on failure, exact sandbox behavior, and string/numeric edge cases before claiming parity. The source calls LUA_GCSTOP for both values of setAutoGarbageCollection; vendored Lua has a distinct LUA_GCRESTART case. Do not assume the boolean restarts GC (OpenStarbound/source/core/StarLua.cpp:575–577; OpenStarbound/source/extern/lua/lapi.c:1046–1054).

## 5. Minimal model tests and expected values

| Input | Expected result and source |
| --- | --- |
| bool conversion of nil, false, true, zero and empty string | false, false, true, true, true. BloodBound currently treats every non-nil value as true; fix or document that divergence (OpenStarbound/source/core/StarLua.hpp:753–765; BloodBound/main.blood:3597). |
| Convert Float(-4.5), String("-4.5"), String("17"), String("17junk") to integer | -4, -4, 17, failure. String path tries integer then float, with whole-input parse and representable fractional values truncated toward zero. The standalone parser probe exercised -4.5. Current BloodBound integer string path is strict integer only (OpenStarbound/source/core/StarLua.hpp:768–785; OpenStarbound/source/core/StarLexicalCast.hpp:16–45; BloodBound/main.blood:3598–3602). Do not assume overflow or NaN behavior. |
| Convert Int(17) and String("4.5") to float; Int(17) and Bool(false) to string | 17.0, 4.5, "17", failure. Float parsing tries float then integer; string conversion accepts strings and numbers only (OpenStarbound/source/core/StarLua.hpp:819–871). |
| Convert nil vs invalid non-nil to Maybe<Int> | Successful empty optional vs conversion failure. luaMaybeTo returns failure; luaTo throws with prefix `(LuaConversionException) Error converting LuaValue to type '`. The type name is compiler-dependent (OpenStarbound/source/core/StarLua.hpp:952–987,1939–1959). |
| Read Vector<2> from [1,2,3] and [1] | [1,2] and failure for numeric components. Reads only the first N 1-based entries; extra entries are ignored (OpenStarbound/source/core/StarLuaConverters.hpp:60–78). |
| Store a length-aware string containing a NUL | Preserve bytes by default; with NUL enforcement, creation/read uses C-string semantics and truncates at NUL. C-string overload is always terminated (OpenStarbound/source/core/StarLua.cpp:482–501,768–799). |
| Read or set a.b when a is a number; invoke missing fn; move foreign reference | Read returns nil. Write throws `(LuaException) Sub-path in setPath is not nil and is not a table`; missing invoke throws `(LuaException) invokePath called on path 'fn' which is not function type`; cross-engine push throws `(LuaException) lua reference values cannot be shared between engines` (OpenStarbound/source/core/StarLua.cpp:1016–1079,1216–1219; OpenStarbound/source/core/StarLua.hpp:1845–1852). |
| Syntax status 3 with payload ending in <eof>; runtime status 2 with known message; instruction/recursion sentinel | Prefixes `(LuaIncompleteStatementException) Error code 3, ` and `(LuaException) Error code 2, `; sentinels render as `(LuaInstructionLimitReached)` and `(LuaRecursionLimitReached)`. Test payload/type separately from traceback. Existing source test evaluates `while true do` and checks the incomplete-statement type (OpenStarbound/source/core/StarLua.cpp:685–723; OpenStarbound/source/core/StarLua.hpp:19–36; OpenStarbound/source/test/lua_test.cpp:733–761). |
