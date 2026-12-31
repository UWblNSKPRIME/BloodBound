# E217-T1 — midori-imp-e217c — r1

**Patch proposal: ACCEPT-ready sandbox draft for wave E217c.** `LuaEngine` factory/state, `createContext`, wrapped-function values and the context `load`/`eval`/`require` seams are appended-only parts (`luae_*`/`Luae*`) on top of the integrated E217a (`luab_*`) and E217b (`luac_*`) layers. `blood check probe.blood` is ok and 5/5 targeted tests pass on the probe built from main.blood `1766a66` (144030 lines) + parts.

## Read
- Original: `core/StarLua.cpp:209-398` (`LuaEngine::create`, destructor), `:400-449` (limit/profile/recursion setters), `:542-561` (`createContext`), `:563-604` (`collectGarbage`/auto-GC/`tuneAutoGarbageCollection`/`memoryUsage`/`nullTerminate`/`setNullTerminated`/`addImGui`), `:610-683` (`countHook`), `:685-713` (`handleError`), `:716-734` (`pcallWithTraceback`), `:918-963` (`setContextRequire`), `:965-1014` (`contextLoad`/`contextEval`), `:1115-1191` (`createWrappedFunction`/`createRawFunction`/`createFunctionFromSource`), `:1285-1301` (`incrementRecursionLevel`/`decrementRecursionLevel`); `core/StarLua.hpp:100-149` (`LuaFunctionReturn`/`LuaWrappedFunction`/`LuaReference`), `:472-616` (engine API), `:1141-1219` (`FromFunctionReturn`/return wrappers), `:1225-1412` (`ArgGet`/`FunctionWrapper`/`MethodWrapper`), `:1620-1634` (`LuaReference::operator==`), `:1981-2016` (`createFunction`/`callFunction`).
- Blood: main.blood snapshot `1766a66` (144030 lines) — reuses only E217a `luab_*` helpers (`LuabVal`, `luab_table_get/raw_set/set/new`, `luab_ref`, `luab_userdata`, `luab_str/bool/int/nil/val_eq/bytes_str`, `luab_to_*_checked`, `luab_conv_error`) and E217b `luac_context_new`. No existing range touched.
- Wiki/reports: `wiki/m19-lua.md`, `wiki/m19a-lua-runtime.md`, `wiki/m19m-luaengine-create-factory.md`, `wiki/m19q-lua-bindings-entity.md`, `coord/reports/E217-T1--midori-imp-e217b--r1.md`, recon `coord/reports/E217-T1--codex-rcn-12--r1.md` (§2 engine rows, §5 rows 17–21).

## Parts (appended-only, no existing range changed)

| File | Lines | SHA-256 (24) | Content |
|---|---|---|---|
| `/tmp/midori/e217c/parts/impl1.blood` | 769 | `e479f755f7eed3235b6b27b4` | `LuaeEngine` state + env factory, handle allocator/GC, `createContext`, `createFunctionFromSource`/loadstring, wrapped-function create/invoke/call with limit guards, context `load`/`eval`/`require` |
| `/tmp/midori/e217c/parts/tests1.blood` | 320 | `fa7c82ffd62ec17edfa99b6c` | 5 tests, prefix `bloodbound.E217c` |

Section order of `impl1.blood`: value/record types (`LuaeArgSpec`, `LuaeSig`, `LuaeFnRec`, `LuaeEngine`, `LuaeCompile`, `LuaeRun`, `LuaeCallRes`, `LuaeHost`, `LuaeInvoke`, `LuaeGc`, `LuaeChunk`); library name universes/whitelists; table/copy helpers; `luae_engine_create`; handle/GC/settings/null-term methods; `create_function`/`create_context`; `handleError` + `create_function_from_source` + `loadstring_call`; argument conversion + `invoke_wrapped` + `call_function`; `run_guarded` + `context_load`/`context_eval`; `set_require_function` + `invoke_require`; `luae_global`/`luae_lib_loaded`.

Probe: `/tmp/midori/e217c/probe/` = main.blood `1766a66` + both parts = 145119 lines (`probe.blood` left only after build; `package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from BloodBound).

Name uniqueness: 67 new top-level names vs 11143 top-level names in main.blood → 0 collisions; `luae_`/`Luae` grep count in main.blood = 0.

## Comparison

| Item | Original | Blood (`luae_*`) | Result |
|---|---|---|---|
| Engine create state | `m_instructionLimit=0`, `m_profilingEnabled=false`, `m_instructionMeasureInterval=1000`, `m_instructionCount=0`, `m_recursionLevel=0`, `m_recursionLimit=0`, `m_nullTerminated=0`, stack size `LUA_MINSTACK-1=19`, max 0 (`StarLua.cpp:211-246`) | `LuaeEngine` fields initialised to the same values, `handle_stack_size=19`, `next_handle=0` before globals | match |
| Base env safe prune | `_ENV` whitelist of 20 names (`StarLua.cpp:289-309`) pruned by deleting every other global (`:311-321`) | `luae_base_names()` (Lua 5.3 set) filtered through `luae_base_whitelist()`; safe keeps whitelist only, unsafe keeps all | match |
| `os` safe prune | whitelist `clock,difftime,time,date` (`:327`) | `luae_os_whitelist()` filter | match |
| Libraries | `coroutine,math,string,table,utf8` always, `io,package,debug` only unsafe; each gets `__metatable=false` metatable; `coroutine.resume` replaced by `coresumeWithTraceback` (`:344-374`) | `libs` list (5 / 8) and globals tables; coroutine `resume` is the distinct `luae_coresume_marker()`; protected metatable presence modeled by membership in `libs` | match (payload Deferred) |
| `_VERSION` | string `"Lua 5.3"` from `luaopen_base` | `"Lua 5.3"` string value | match |
| Default env snapshot | shallow copy taken after libs, before `jarray..jresize`/`shared` (`:376-382`) | `default_env = luae_shallow_copy(globals)` before the 5 `create_function` globals and `shared` | match |
| Globals added after snapshot | `jarray,jobject,jremove,jsize,jresize` via `createFunction` (handle each), `shared=createTable()` (handle) (`:384-390`) | handles 1..5 = wrapped functions (fn ids 1..5), handle 6 = `shared` table; absent from `default_env` | match |
| `createContext` | fresh table, shallow-copy env, `popHandle` context, `set("loadstring", createFunction(...))` (`:542-561`) | `luae_shallow_copy(default_env)`, context handle slot then loadstring handle slot, `loadstring` ordinary-set with kind-3 closure record | match |
| loadstring naming | `"loadstring: <name>"` when name present else `"loadstring"`; env defaults to context (`:554-556`) | `loadstring_call`: same names; `env_slot` = env table slot or context slot; chunk record kind 2 | match |
| `createFunctionFromSource` | `luaL_loadbufferx(mode "t")`, handleError, `_ENV` upvalue set, returns function handle (`:1182-1191`) | compile status injected via `LuaeCompile`; error classification via `luae_handle_error`; on success allocates handle, records name + `env_slot` | match (compiler injected) |
| `handleError` | `"Error code <res>, <msg>"` / `"Error code <res>, <unknown error>"`; `<eof>` suffix → `LuaIncompleteStatementException` (`:685-713`) | `luae_handle_error` exact texts; err kinds 1 LuaException / 2 Incomplete | match |
| `createWrappedFunction` | userdata with wrapped mt (`__gc`, `__metatable=false`) + C closure; returns handle (`:1115-1173`, mt `:254-262`) | `create_function(sig, fn_id)` allocates handle, records kind 1 + sig + fn_id; engine `wrapped_mt`/`require_mt` true | match (mt payload flag) |
| invoke arg rules | all args popped; missing fixed args → nil then `luaTo`; extras ignored; trailing `LuaVariadic` consumes tail; leading `LuaEngine&` injected; method receiver argv[0] else `No object argument passed to wrapped method` (`StarLua.hpp:1225-1412`, `StarLua.cpp:1124-1155`) | `invoke_wrapped`: nil-padding then per-spec conversion, extras ignored, variadic tail converted, receiver offset, exact method error | match |
| invoke returns | default `LuaFunctionReturn` = scalar nil → push 1 nil; scalar → 1 value; `LuaVariadic` → N values (0 allowed) (`StarLua.cpp:1146-1155`) | `LuaeHost.ret_kind` 0/1/2 → `returns` [nil] / [v] / list | match |
| invoke exceptions | instruction/recursion limit → lightuserdata key rethrown; `std::exception` → `luaL_where` + `printException(e,true)` concat (`:1156-1167`) | err kinds 2/3 limit keys; kind 1 host exception payload (where prefix/trace Deferred) | match |
| `callFunction` | recursion guard, 0 returns → default scalar nil, 1 → scalar, >1 → variadic; handleError wraps `res`/text, limit keys → typed exceptions (`StarLua.hpp:1991-2016`, `:1285-1310`) | `call_function`: recursion guard, invoke, shapes 0/1/2, `"Error code 2, <msg>"` wrapping, err kinds 3/4 for limits, `<eof>` → incomplete | match (traceback Deferred) |
| `countHook` | first tick 1, later += measureInterval; `limit != 0 && count > limit` trips (`:610-629`) | `count_hook_tick` exact arithmetic | match |
| `incrementRecursionLevel` | reset instructionCount at level 0; `limit != 0 && level == limit` throws before increment (`:1285-1296`) | identical check/order | match |
| `contextLoad` | compile then run with `_ENV=context`; no return values (`:965-981`) | `context_load` compile outcome + `run_guarded` (produce_values=false), `env_slot=ctx.slot` | match (VM run injected) |
| `contextEval` | try `"return "+lua`; only `LUA_ERRSYNTAX=3` retries raw statement; MULTRET result → shape (`:982-1014`, `StarLua.hpp:1841-1844`) | `context_eval` first/second compile rule, result shapes 0/1/2 | match (VM run injected) |
| `setContextRequire` | require userdata+mt (`__gc`, `__metatable=false`), C closure raw-set as `require` (overwrite), invocation converts argv[1] to `LuaString`, returns 0 values, limit keys rethrown (`:918-963`) | `set_require_function` raw-set marker overwrite returning updated ctx+fn; `invoke_require` arg conversion + fail mapping + 0 returns | match (require body injected) |
| `placeHandle` | reuse `maybeTakeLast` free slot, else grow stack ×2 when `max >= size`, then `++max` (`:1098-1113`) | `place_handle` LIFO reuse (drops stale fn record), growth ×2 from 19 | match |
| `destroyHandle` / GC | destroy only appends to free list; `collectGarbage` nils free slots, then `LUA_GCSTEP(steps)` or `LUA_GCCOLLECT` (`StarLua.hpp:2196-2203`, `StarLua.cpp:563-573`) | `destroy_handle` push; `collect_garbage` nils free list (drops wrapped records = `__gc`), mode step/full | match |
| auto GC / tune | `lua_gc(LUA_GCSTOP, flag?1:0)` (`:576`) — Lua 5.3 ignores the data argument, so GC always stops; pause/stepmul `round(x*100)` (`:579-582`) | `set_auto_gc` sets `gc_stopped=true` and records `gc_stop_arg`; `tune_auto_gc` round ×100 | literal original behavior preserved |
| Null enforcement | `m_nullTerminated` 0 default; enforcer ctor ++ / dtor --; `setNullTerminated(true)->0`, `false->INT_MIN`; active when `>0` (`:588-594`, `StarLua.cpp:118-131`) | `null_enforcer_enter/leave`, `set_null_terminated`, `null_term_active` exact | match |
| handle copy / ref equality | `copyHandle` new handle index; `operator==` on (engine, handleIndex) (`StarLua.cpp:1093-1096`, `StarLua.hpp:1620-1626`) | `copy_handle` allocates fresh slot; values compare by owner+slot (`luab_val_eq`) | match |

## Independent recomputations

| Input | Expected | Blood actual | Method |
|---|---|---|---|
| safe engine globals | print/assert present, dofile/load/collectgarbage pruned, `_VERSION` string, os.time present/os.execute pruned, coroutine.resume marker | same | test 1 |
| safe/unsafe libs | 5 / 8; io/package/debug only unsafe | same | test 1 |
| global handle slots | jarray..jresize 1..5, shared 6, next 6, fns 5 | same | test 1 |
| default env | print/os present, jarray/shared absent | same | test 1 |
| createContext slots | ctx 7, loadstring 8, next 8; second ctx 9/10 | same | test 2 |
| loadstring naming/env | `"loadstring"` / `"loadstring: mod"`, env ctx 7 or env table 9, chunk slot 11/12 | same | test 2 |
| loadstring arg errors | nil src → `Error converting LuaValue to type 'String'`; env int → `...'Maybe<LuaTable>'` | same | test 2 |
| loadstring compile error | `Error code 3, unexpected symbol near '<eof>'`, kind 1 (caught as Lua error) | same | test 2 |
| wrapped fn identity | tag 6, owner 4, slot 7, rec fn_id 77 | same | test 3 |
| arg conversion | `"41"`→int, 3.7→bool, variadic int 5/"6" accepted; used 4 | same | test 3 |
| missing fixed int | `Error converting LuaValue to type 'int'`, used 0 | same | test 3 |
| void return | one nil (`tag 0`) | same | test 3 |
| variadic 0 / 2 | returns len 0 / 2 | same | test 3 |
| host fail mapping | exception `boom`; limit err kinds 2 / 3 | same | test 3 |
| Maybe\<String\> arg | nil ok; bool → `Error converting LuaValue to type 'Maybe<String>'` | same | test 3 |
| method wrapper | no args → `No object argument passed to wrapped method`; receiver skipped from used | same | test 3 |
| cross-engine value | `lua reference values cannot be shared between engines` | same | test 3 |
| loadstring handle via invoke | non-wrapped kind guard error | same | test 3 |
| callFunction shapes | 0 VM returns → shape 0 [nil]; void → shape 1 [nil]; 2 values → shape 2 | same | test 4 |
| runtime error text | `Error code 2, boom`; `... <eof>` → incomplete kind 2 | same | test 4 |
| call on non-function | `Error code 2, attempt to call a nil value` | same | test 4 |
| recursion limit hit | err kind 4, level unchanged | same | test 4 |
| instruction limit | 3 ticks count 2001 ok; 4 ticks count 3001 → kind 3, level restored 0 | same | test 4 |
| load compile texts | res 3 msg → exact text; msg ending `<eof>` → kind 2; res 4 no msg → `<unknown error>` | same | test 5 |
| eval fallback | first syntax error + second ok → value 42, env_slot 7; first mem error → no retry | same | test 5 |
| eval instruction limit | 2 ticks with limit 1000 → kind 3, count 1001 | same | test 5 |
| require set/invoke | raw overwrite; slot −2; int 3 → ok 0 returns; bool → `...'LuaString'`; fails 2/3; exception `bad` | same | test 5 |
| handle reuse/gc | slot 7 reused (LIFO); GC nils 2, wrapped_freed 2; full mode; new slot 9 | same | test 5 |
| stack growth | 14 places from next 6 → slot 20, size 38 | same | test 5 |
| null enforcer | enter 1 active, leave 0; set(true)→0, set(false)→−2147483648; enter negative still inactive | same | test 5 |
| auto GC / tune | both flags stop GC, arg recorded; 1.5/2.5 → 150/250 | same | test 5 |
| copy handle | 7 → 8 | same | test 5 |

## Commands

| Command | Result |
|---|---|
| `blood check probe.blood` (blood 0.0.28) | `ok: check`, exit 0 |
| `blood test --engine native probe.blood -k 'bloodbound.E217c'` | `listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| full suite | optional for a draft, not run (ORC runs it on integration) |
| symbol collision check | 67 new names vs 11143 main.blood top-level names → 0 collisions; `luae_`/`Luae` occurrences in main.blood = 0 |

All heavy runs went through `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh`.

Reproduce (for ORC):
```
cp /tmp/midori/e217c/parts/impl1.blood /tmp/midori/e217c/parts/tests1.blood <probe>/
cat main.blood parts/impl1.blood parts/tests1.blood > probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" check probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" test --engine native probe.blood -k 'bloodbound.E217c'
```
Integration is append-only: paste `parts/impl1.blood` before `parts/tests1.blood` at the end of `main.blood`.

## Deferred / risks

- **Live VM seam:** compilation (`luaL_loadbufferx`), chunk/callback execution and C++ callback bodies are injected (`LuaeCompile`, `LuaeRun`, `LuaeHost`). Bytecode compile/dump (`LuaEngine::compile`), `debugInfo`, profile entries remain with the existing E123/E124 models and the live Lua 5.3 bridge (E217g).
- **Engine surface not ported here:** `createThread`/`resumeThread`/`threadPushFunction`/`threadStatus` (separate thread state machine, no consumer in this wave), `createRawFunction`, `tableGet/tableSet/tableLength/tableIterate/tableGetMetatable/tableSetMetatable`, `getGlobal/setGlobal`, `addImGui`, `memoryUsage` (E123 arithmetic already exists), `createString/createTable` (E123/E217a).
- **Library tables:** `luaopen_*` member tables are empty except `coroutine` (7 names, `resume` replaced). Library metatable protection (`__metatable=false`) is modeled by membership in `libs`; the metatable payload itself is not stored on `LuabVal` tables.
- **Self-referential globals:** `_G`/`_ENV` entries from `luaopen_base` are omitted (self-reference).
- **Error payloads:** runtime/compile error text drops the `luaL_traceback` section and the `luaL_where(state,1)` prefix inside wrapped callbacks (environment-dependent); Windows exception-class prefixes are not modeled; `typeid(T).name()` conversion names are caller-supplied (`Option<LuaeArgSpec>.name`).
- **Model conventions:** context/table values are copied when updated (`set_require_function` returns the updated context plus the closure value); `copy_handle` allocates the new slot without duplicating the handle payload; `invoke_wrapped`/`call_function` only accept wrapped function handles (kind 1) — `loadstring` chunks and closures have dedicated entry points (`loadstring_call`, `context_load`, `context_eval`, `invoke_require`); a wrapped callback's `luaL_where`/stack trace text is Deferred.
- **Integer/float conversion type names for `bool`:** `luab_to_bool_checked` uses the E217a "bool" payload; other converter payloads use the caller-supplied name.

## Next step

- ORC: append the two parts at the end of `main.blood` when claiming E217c (zero collisions against snapshot `1766a66`); run the full suite on integration.
- Next wave per split: E217d (`lroot_*` Root/`sb`/`http` bindings) consumes `LuaeEngine`/context values from this wave; thread state remains Deferred for a later `luae_` wave if needed.
