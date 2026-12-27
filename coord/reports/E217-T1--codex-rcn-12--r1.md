# E217-T1 — Lua values, converters and bindings

Read-only source inspection. No VM, Blood build or tests were run. Source references are relative to OpenStarbound/source. H = core/StarLua.hpp, C = core/StarLua.cpp, CH = core/StarLuaConverters.hpp, CC = core/StarLuaConverters.cpp, V = core/StarVariant.hpp.

## 1. Inventory and public API

The requested rg file scan finds four top-level core implementation files (H, C, CH, CC). No separately named StarLuaUtils, StarLuaMath, StarLuaValue, LuaEngine or LuaContext units appeared. It also finds core/scripting/StarUtilityLuaBindings.hpp/.cpp, the game bindings below, test/lua_test.cpp, test/lua_json_test.cpp and the bundled Lua VM (extern/lua.h:18–19 identifies Lua 5.3). Lua integer/float default to long long/double, subject to build overrides (extern/luaconf.h:144–149).

| Symbol | Location |
|---|---|
| LuaEnginePtr, LuaException, LuaIncompleteStatementException, LuaInstructionLimitReached, LuaRecursionLimitReached, LuaConversionException | H:15–36 |
| LuaNilType, LuaBoolean, LuaInt, LuaFloat, LuaValue, LuaNil, stream operator and fmt formatter | H:38–47,125,266,2245. C:8–38 |
| LuaVariadic, luaUnpack, LuaTupleReturn constructors/assignment, luaTie, luaTupleReturn | H:49–98,1537–1616 |
| LuaHandle, LuaFunctionReturn, LuaWrappedFunction | H:101–120,1101–1139 |
| LuaReference constructors/assignment, equality, engine, handleIndex | H:130–147,1618–1634 |
| LuaString ptr/length/toString/view and symmetric string comparisons | H:150–175,1636–1706. C:768–799 |
| LuaTable get/set/contains/remove, including C-string overloads | H:177–199,1709–1736. C:40–46,802–855 |
| LuaTable length/rawLength, iterate/iterateWithSignature, getMetatable/setMetatable, rawGet/rawSet | H:201–224,1739–1766. C:48–61,857–916 |
| LuaFunction invoke, LuaThread Status/resume/pushFunction/status, LuaUserData is/get | H:227–264,1769–1796. C:517–540 |
| LuaCallbacks copyCallback/registerCallback/removeCallback/registerCallbackWithSignature/merge/callbacks | H:268–285,1800–1808. C:64–85 |
| LuaMethods registerMethod/registerMethodWithSignature/methods | H:289–300,1813–1828 |
| LuaContext RequireFunction, inherited table operations, getPath/containsPath/setPath, load/eval/setRequireFunction/setCallbacks/invokePath | H:306–351,1832–1852. C:87–116,918–1081 |
| LuaContext luaFrom/luaMaybeTo/luaTo, createString/createTable/createArrayTable/createFunction/createFunctionWithSignature/createUserData | H:356–387,1854–1907. C:118–128 |
| LuaNullTermWrapper, LuaNullEnforcer, LuaConverter, LuaUserDataMethods, LuaUserDataConverter, LuaProfileEntry | H:390–466,1910–1926. C:130–135. CH:14–30 |
| LuaEngine create/destructor, instruction/measuring/recursion/profiling settings, getProfile | H:472–516. C:209–449 |
| LuaEngine compile/debugInfo, luaFrom/luaMaybeTo/luaTo, createString/createTable/createArrayTable | H:525–559,1929–1979. C:451–508 |
| LuaEngine createFunction/createFunctionWithSignature/createWrappedFunction/createRawFunction/createFunctionFromSource/createThread/createUserData/createContext | H:565–585,1981–1990,2085–2099. C:510–515,542–560,1115–1191 |
| LuaEngine getGlobal/setGlobal/collectGarbage/setAutoGarbageCollection/tuneAutoGarbageCollection/memoryUsage/nullTerminate/setNullTerminated/addImGui | H:589–616,2102–2147. C:563–604 |
| bool, integral (including int), floating (including double) converters | H:753–765,768–816,819–843 |
| String/std::string/C-string/char array/Directives/LuaString, strict handle conversions, LuaValue/Maybe | H:846–911,915–988 |
| LuaMapConverter/LuaContainerConverter and List/HashSet/StaticList/SmallList/StringList/Set/Map/HashMap specializations | H:991–1080 |
| Json/JsonObject/JsonArray and insertJsonMetatable/jsonContainerToTable/tableToJsonContainer/jarrayCreate/jobjectCreate/jarray/jobject/jcontRemove/jcontSize/jcontResize/asInteger | H:1083–1099,1490–1534. C:137–207,1351–1579 |
| Pair/Vector/Matrix3/Rect/Polygon/Line/Variant/MVariant/Color/LuaCallbacks converters | CH:33,60,82,104,133,146,170,217,275,281. CC:13–59 |
| RpcPromise and AutoFailRpcPromiseKeeperPtr converters and userdata method factories | CH:287–325 |

Game wiring (paths below are relative to game/scripting unless indicated otherwise):

- Root: StarLuaComponents.cpp:9–15 installs sb/root/http. StarRootLuaBindings.hpp:13 and .cpp:72–80 build the root registry. Its assetJson is registered as Json(String) and forwards to the asset service (.cpp:465–467).
- World: StarLuaComponents.hpp:419 passes world and caller into makeWorldCallbacks (StarWorldLuaBindings.hpp:26–27; .cpp:243–254). entityPosition is Maybe<Vec2F>(int), returning position or absent (.cpp:617,1551–1557).
- Player: game/items/StarActiveItem.cpp:75 installs makePlayerCallbacks(player). StarPlayerLuaBindings.hpp:10 and .cpp:22 define the factory. uniqueId captures player and forwards uniqueId() (.cpp:289). Exact payload type unverified here.
- StarLuaComponents.cpp:37–51,161–169 rejects duplicate groups, installs immediately when a context exists, removes the context field on removal, and installs its groups after self/threads setup. StarLuaRoot.cpp:95–121 separately creates the context, sets require with a _SBLOADED guard marked before load, loads scripts, then installs its registered groups.
- StarLuaGameConverters.hpp/.cpp add per-game types. Header examples include InventorySlot/CollisionKind/CollisionSet (20/26/32), Path/PathFinder/Parameters (38/43/51), damage and liquid types (86/92/98), Drawable/Collection/Collectable (104/110/116) and BlackboardWeakPtr/AudioInstancePtr (145/153). Per-type behavior remains unverified in this core recon.

## 2. Implementation contract

### Values, identity and lifetime

- Use the variant tags in declaration order: nil, bool, integer, float, string, table, function, thread, full userdata. A default value is nil. Host equality is tag-sensitive, then delegates to payload equality, so integer 1 differs from float 1. Variant ordering is generic tag-then-payload code and requires orderable alternatives. No usable universal LuaValue ordering or Lua relational semantics was verified. (H:38–47,266; V:153–158,374–376,523–556.)
- Table, function, thread and userdata host handles compare owner and slot. Copying a reference makes a fresh slot pointing to the same Lua object, so two handles to that object can compare unequal. String equality compares contents. Keep the handle slot separate from shared object identity. A live ref retains the engine. Destruction queues the slot for release, and engine GC processing clears queued slots. Userdata that holds Lua references can form a cycle. (H:252–255,1101–1139,1620–1625,1652–1706,2196–2202; C:563–572,1083–1113.)
- Lua table keys follow VM equality independently of host handle equality. Integral float keys normalize to integer and reference keys use VM object identity. VM insertion rejects nil and NaN with `table index is nil` and `table index is NaN`. Ordinary get/set/length can execute metamethods. Raw operations bypass them. Setting nil removes a slot. Presence means a nonnil lookup result, including false. Iteration uses `lua_next` order and stops when the visitor returns false. Sparse raw length uses a VM border. (H:1709–1766; C:802–916; `extern/lua/ltable.c:150–170,461–475,582–615,645–685`.)
- By default sized strings preserve embedded NUL. C-string paths stop at NUL. A positive engine null-termination counter truncates sized conversions too. Counter starts at 0, scoped handles increment/decrement and transfer ownership on moves, and `setNullTerminated(true)` resets to 0 while false resets to `INT_MIN`. Display prints native scalars, recursive `{key: value, ...}` and tagged handle slots such as `<function reg:N>`. Cyclic display behavior has no verified safe contract. (C:8–38,130–135,224,482–500,588–594,768–799.)

### Converters

| Group | Observable rules |
|---|---|
| Dispatch | `luaFrom` delegates to the specialization. `luaMaybeTo` returns the specialization's optional result, but can itself throw if the specialization uses a throwing conversion. `luaTo` throws on missing result. H:1929–1960. |
| Bool | Nil and false yield false. Every other value yields true, including zero and empty string. H:753–765. |
| Integers | Accept integer/float tags by native cast, truncating in-range fractional values toward zero. For string, try integer parsing then float parsing and cast. Bool is rejected. H:768–816. |
| Floating point | Accept both numeric tags. String tries floating parse then integer parse. Numeric text goes through `LuaString::ptr` and the parsing helpers require full consumption of the resulting C-string. Do not promise behavior for out-of-range native casts or parser results. H:819–843 and `core/StarLexicalCast.hpp:15–47`. |
| Strings | String and LuaString accept strings and native integer/float tags, rendering numbers with `fmt::to_string`. `std::string` conversion uses throwing `luaTo<String>` internally. The C-string and Directives specializations supply from only. H:846–911 and `core/StarFormat.hpp:42–45`. |
| Handles and optionals | Exact tag for table/function/thread/userdata, LuaValue passes through. `Maybe<T>` maps nil to successful empty inner optional, distinct from outer failure for incompatible nonnil input. H:915–988. |
| Fixed fields | Pair keys 1 and 2, Vec keys 1 through N, Matrix3 keys 1 through 3 with Vec3 rows. Ordinary lookup applies, extras are ignored, and required entries use the element converter. Rect nil is null rect, otherwise it uses xmin,ymin,xmax,ymax. Line uses two endpoint vectors, polygon uses a vertex list. CH:33–163. |
| Lists and maps | Lists encode with consecutive one-based integer keys. Decode visits all entries in traversal order and requires LuaInt key tags, without checking positivity, contiguity or sorting. Maps decode keys and values, and a later value wins if distinct Lua keys convert to the same host key. H:991–1080,1962–1979. |
| Variants | Try alternatives in declaration order. Empty MVariant uses nil. CH:165–272. |
| Color | Encode normalized float channels and omit fully opaque alpha. Near-integral byte conversion snaps within 0.001. Missing or nonconvertible table alpha defaults to 1, and string parse catches ColorException. CC:6–48. |
| Callbacks and userdata | Callback collection becomes a table of wrapped functions. Reverse conversion always fails. Typed userdata requires the exact registered metatable, and a registered type is idempotent with self `__index`, false `__metatable` and `__gc` running its destructor. CC:50–59; H:1910–1926,2052–2099,2150–2194. |

### JSON

Native nil, bool, integer, float and string map to corresponding JSON kinds. Function, thread and userdata fail. Tables recurse. A JSON container gets a fresh metatable with `__nils` and `__typehint`, 1 for array and 2 for object. Each explicit null is absent from raw fields and present in `__nils` with integer marker 0. Ordinary `__newindex` on an absent slot maintains the markers. Overwriting an existing raw field with nil can delete that field without making a marker. Raw writes bypass marker maintenance. (C:137–207,1351–1579; `extern/lua/lvm.h:81–94` and `extern/lua/lvm.c:217–247`.)

Decoding visits markers, then live fields. Integer and integral-float keys enter an unsigned integer map. Other keys use String conversion, so numeric strings stay strings and fractional float keys are formatted. Produce an array if there are no string keys and either the hint is 1 or the hint is absent/non-2 with a nonempty integer map whose maximum key equals its entry count. Array writes use key minus one and expand with null gaps. Otherwise produce an object and stringify integer keys after writing string keys, so the integer entry wins on collision. An empty unhinted table is an object. JsonObject/JsonArray decode via throwing `luaTo<Json>` and accept the empty opposite container as empty. Extreme indices, unsigned overflow and cycles have no verified safe port behavior. (C:1390–1579; `core/StarList.hpp:757–760`.)

`jarray` and `jobject` attach fresh container metadata or create an empty table. `jremove` removes both the raw value and null marker. `jsize` uses maximum index while array-hinted and otherwise counts both traversals. `jresize` removes positive integer fields and markers above the size and writes the target slot back through normal assignment. (C:137–207.)

### Contexts, callbacks and stack

- A fresh context shallow-copies defaults, including shared referenced values, and adds `loadstring`. Path splitting preserves empty components. A read through a nontable intermediate yields nil. A write creates missing intermediate tables and errors at a nonnil nontable. `containsPath` checks for nonnil. `invokePath` requires a function at the resolved path. (C:376–390,542–560,1016–1081; H:1832–1851.)
- Registration rejects duplicate names. Copying a callback to a destination name can overwrite it. Merge inserts entries until a collision throws, leaving prior inserts. Installing callbacks skips the namespace entirely if it already resolves to nonnil, including false. Keep callbacks in a namespaced table. (C:64–85,107–116; H:1800–1828; `core/StarMap.hpp:181–193,264–270`.)
- Wrapped fixed arguments missing from the call become nil and extras are ignored. A final LuaVariadic consumes the tail. A leading engine parameter is injected. Methods need a typed receiver at argument 1. A return may be scalar, variadic or tuple. Tuple reads pad missing values with nil, and zero VM return values collect into one nil, including for typed variadic reads. The default LuaFunctionReturn, including wrapped void, is the scalar nil arm and pushes one nil. (H:119–120,1141–1307,1322–1392,1992–2015; C:1124–1155; V:374–376.)
- Pushing adds one stack value and rejects a foreign-engine ref. Popping consumes one, even before raising for unsupported types or userdata lacking a metatable. An empty pop is asserted. Normal table get/set/length and protected calls restore their stack baseline. The iterator removes the retained key and table on visitor exception. Protected calls insert and remove the traceback handler, and results are popped in original order. Do not assume rollback of every exception path. Engine destruction asserts an empty main stack. (C:394–397,716–723,802–895,982–1013,1083–1096,1124–1166,1193–1283; H:1992–2015,2204–2240.)
- Thread status is Error for a status other than OK/YIELD. YIELD or an OK thread with frame/stack state is Active, and the remainder is Dead. Push function requires OK, no Lua frame and an empty stack. It uses the function slot directly with no explicit owner check at that entry point. Resume rejects a nonyielding empty thread before entering the VM. A VM resume status other than OK/YIELD is propagated as an error. OK and YIELD both collect all stack results, including completion. (C:517–540; H:1781–1786,2019–2050; `test/lua_test.cpp:100–111`.)

### Exception payloads and prefixes

The table quotes literal format templates. Braces are substituted by the implementation. Windows StarException `what()` prefixes the payload with `(ExceptionClass)` and a space if the payload is nonempty (`core/StarException_windows.cpp:170–193,218–234` and `core/StarException.hpp:53–90`). A wrapped C++ callback error concatenates `luaL_where(state, 1)` and `printException(e, true)`, then the protected-call handler can add a traceback. Exact runtime source locations, typeid spellings and stack frames are unverified. (C:685–766,930–955,1156–1166.)

| Condition | Exact payload or format template | Source |
|---|---|---|
| Throwing conversion fails | `Error converting LuaValue to type '{}'` | H:1952,1959 |
| Callback or method duplicate | `Lua callback '{}' was registered twice` / `Lua method '{}' was registered twice` | H:1802,1808,1815,1823 |
| Callback copy source missing | `Key '{}' not found in Map::get()` | C:64–66; `core/StarMap.hpp:184,192` |
| Callback merge collision | `Failed to merge LuaCallbacks: {}` wrapping `Entry with key '{}' already present.` | C:77; `core/StarMap.hpp:269` |
| Wrapped method without receiver | `No object argument passed to wrapped method` | H:1331,1349,1367,1386 |
| Blocked path write | `Sub-path in setPath is not nil and is not a table` | C:1071 |
| Path is not function | `invokePath called on path '{}' which is not function type` | H:1851 |
| Resume rejected by C++ wrapper | `cannot resume a dead or errored thread` | H:2027 |
| Push function rejected | `Cannot push function to active or errored thread with status {}` | C:523 |
| Script-facing resume rejects input | `bad argument #1 to 'resume' (thread expected)` / `cannot resume dead coroutine`, returned with false | C:730,739 |
| Allocating Lua state fails | `Failed to initialize Lua` | C:227 |
| Allocating handle slot fails | `Exhausted the size of the handle thread stack` | C:1106 |
| Pushing a foreign reference | `lua reference values cannot be shared between engines` | C:1218 |
| Popping invalid userdata or unsupported VM tag | `Userdata in popLuaValue missing metatable` / `Unsupported type in popLuaValue` | C:1270,1278 |
| Typed userdata failures | `Userdata missing metatable in userDataIsType` / `Cannot convert userdata type of {}, not registered` / `Cannot get userdata from lua type, no metatable found` / `Improper conversion from userdata to type {}` | H:2160,2174,2182,2188 |
| Wrong JSON-container input | `jsonContainerToTable called on improper json type` | C:1377 |
| Generic script error | `Error code {}, {}` / `Error code {}, <unknown error>` | C:699–712 |
| Duplicate component namespace | `Duplicate callbacks named '{}' in LuaBaseComponent` | `game/scripting/StarLuaComponents.cpp:39` |

Error processing pops the VM error. Numeric errors can be stringified, end-of-input diagnostic suffix `<eof>` selects LuaIncompleteStatementException, and limit sentinels select specialized exceptions with empty payloads. Preserve these as distinct outcomes on the injected boundary. (C:685–712,1285–1295.)


## 3. VM-free scope and Deferred items

Port in four passes. First implement tagged scalars, optional conversion and fixed fields. Next implement keyed tables and engine-scoped handles, with separate slot and object IDs and an injectable traversal sequence for list/map tests. Then build namespaced contexts and JSON with separate live fields, null markers and a container hint. Finally register typed host callables, convert their arguments and results, and drive stack and coroutine bookkeeping with an injected state or call adapter. A tree suffices for detached scalar/container values. Use a graph or explicit object IDs for aliasing, mutation and identity. Model native game calls as named injected operations so tests can verify which arguments and results cross the boundary.

Deferred items requiring a real VM or the corresponding game runtime for full equivalence:

1. Lua parsing, bytecode, compiling/loading chunks, evaluation and execution of script functions, including component require and script cache behavior.
2. Arbitrary Lua metamethod execution, VM table resizing and sparse borders, VM-selected traversal order, and safe handling of cycles in recursive operations. A test adapter can provide order and selected metamethod outcomes directly.
3. Real C ABI state and opaque handles, allocator and handle-stack exhaustion, finalization, actual garbage collection, and host-destructor sequencing under VM GC. Model slots and queued releases independently.
4. Real coroutine execution, yield/resume continuations, Lua debug frames and traceback text. Model observable statuses and injected result/error sequences.
5. VM library safety restrictions, VM-bound ImGui behavior, count hooks, instruction/recursion limits, profiling and debug hooks. External counters can support tests of threshold logic. The default count interval is 1,000, the first hook uses a count of 1, and the instruction error test compares against a nonzero limit using greater-than (C:209–227,610–630,1285–1307).
6. Native asset/root lookups, entity/world/player mutation and queries, message/RPC completion, and other engine services. Binding names, argument conversion, injected effects and returned values can be modeled independently.
7. ABI-dependent C++ type names, C++ and Lua runtime stack traces, native unsafe casts and boundary cases marked unverified above.

## 4. Reusable Blood code and gaps

Line references are to `BloodBound/main.blood`. These are candidate helpers. Parity was checked by reading the implementations, without executing Blood.

| Area | Existing helpers | Gap before reuse |
|---|---|---|
| Value and scalars | `LuaVal` 3584, `lua_nil/bool/int/float/str/table` 3585–3590, `num_i64_str/f64_str` 3591–3592, `lua_parse_f64` 3593, `lua_to_bool/i64/f64/str` 3597/3598/3604/3616, `sj_parse_i64_manual` 8099, `lx_try_f64/i64` 33159/33174 | Bool currently treats false as truthy. Integer text lacks the verified float fallback. Numeric text formatting and parser parity need fixtures. |
| Geometry | `RectD` 870, `Line2` 934, `PolyD` 1038, `Mat3` 2063, `V2/V3` 6692/6694, `lua_vec2/vec3` 3634/3639, `lua_rect_from/to` 3644/3650, `lua_color_to_table/from` 3661/3669, `lua_table_at` 9960, `lua_vec2_to/vec3_to` 9965/9970, `lua_mat3_from/to` 9975/9982, `lua_poly_from/to` 10002/10008, `lua_line_from/to` 10019/10025, `lua_pair2_from/to` 10039/10044, `lua_maybe_to/from` 10059/10062 | Check ordinary keyed lookups for fixed fields and nil handling for optional values. The Rect helper expects an exact length, whereas C++ ignores extras. |
| JSON wrappers | `ljv_as_integer/to/obj_to/arr_to` 32717/32726/32734/32744, `ljv_jarray_create/jobject_create/jarray/jobject/remove/size/resize` 32754/32755/32756/32762/32766/32774/32796 | Reuse the wrapper shapes and check them against recursive JSON, null-marker deletion and integral-float key handling. |
| Keyed tables and JSON | `LuaKV` 3691, `lkv_eq/find/raw_set/raw_get/insert_json_mt/newindex` 3693/3710/3717/3724/3729/3732, `lua_json_container_to_table` 3751, `lkv_scalar_to_json` 3785, `lkv_table_to_json` 3804, `lua_to_json_value/lua_json_to_lua` 3877/3889 | Raw set retains nil, key equality is structural and tag-sensitive, decoded fields use a scalar-only helper, key handling covers integer/string only and hinted sparse arrays need capacity by index. Preserve metadata and shared table identity. |
| Callbacks and context | `LuaCbSet` 22965, `lcbs_register/copy/remove/merge/set_into_table` 22975/22989/22994/23006/23023, `lua_kv_array_values` 23036, `lua_kv_from_val/lua_val_from_kv` 23956/23965, `lctx_split_path/get_path/contains_path/set_path` 23975/23987/24002/24003, `lua_function` 24029, `lctx_invoke_path_guard` 24031 | Register overwrites duplicates, merge failure loses partial progress, and callback installation flattens names. Path helpers store alternating pairs using the same tag as sequences and lose table metadata on round trips. |
| Engine, thread and userdata | `LuaEngineCfg` 31408, `le_new/invoke_guard/profile_tick` 31409/31415/31423, `lt_status_of/resume_guard/resume_model/push_function` 32180/32187/32200/32218, `LudState` 32224, `lud_is/get` 32225/32239, `LuaMethodsSet` 32306, `lm_register/install_fields/register_ud_type` 32315/32325/32335 | Build an injectable adapter around the modeled pieces. No actual injected `lua_State` implementation was found in this file. Verify status transitions, ownership and typed metatable identity. |
| Table facade and results | `ltab_raw_get/get/contains/raw_set/set/remove/length/raw_length/iterate_prefix/get_mt/set_mt` 32381/32382/32390/32391/32392/32406/32411/32424/32425/32438/32439, `lua_value_is/print` 32484/32485, `lref_eq/ne` 32509/32510, `lstr_eq_s/len` 32511/32513, `lfr_first/wrap_single/tuple_pad` 32514/32520/32525 | Keep VM key identity separate from handle equality. Test nil deletion, ordinary vs raw operations, nil padding and return arity. |
| Factory and variadics | `lec_create_string/table/array_table/context` 32871/32888/32889/32901, `le_nullterm_inc/dec/move` 32991/32992/32997, `le_compile_chunk_name/loadstring_name/eval_try_expr` 33002/33008/33013, `lv_unpack/tie/tuple/to_variadic` 33056/33061/33066/33072 | Chunk naming and expression selection can remain pure. Evaluation still needs an adapter. Test scoped null termination and the empty VM result convention. |

## 5. Source-derived test vectors

`None` is outer conversion failure. `Some(None)` indicates an accepted nil for an optional. Error expectations quote exception payloads before Windows class prefixes and runtime location/traceback decoration. Table order is injected wherever the expected result depends on it. These are proposed assertions, unexecuted in this recon.

| # | Input or action | Expected |
|---|---|---|
| 1 | Convert nil, false, integer 0, and empty string to bool. | false, false, true, true. |
| 2 | Convert float −3.75 and string `"12.75"` to integer. | −3 and 12. |
| 3 | Maybe-convert `"42x"` and true to integer. | `None` for each. |
| 4 | Convert `"2.5"` and integer 7 to double. | 2.5 and 7.0. |
| 5 | Convert integer 42 and true to String with the maybe converter. | `Some("42")` and `None`. |
| 6 | Round-trip sized string bytes `61 00 62` at default and with the null-termination counter positive. | Bytes `61 00 62`, length 3 by default. Byte `61`, length 1 with positive counter. |
| 7 | Maybe-convert nil and true to `Maybe<int>`. | `Some(None)` for nil. `None` for true. |
| 8 | Convert `{[1]="2",[2]=3,[8]=99}` and `{[1]=2}` to Vec2D. | Vector (2.0,3.0) and `None`. |
| 9 | Convert nil and `{1,2,3,4,5}` to RectD. | Null rect and bounds (1,2,3,4). |
| 10 | Convert a table to list of integers with traversal [(9,`"8"`),(−1,5)], then repeat with string key `"9"`. | [8,5] in supplied order. `None` after changing the key tag. |
| 11 | Convert `{x="5"}` to a map String → integer. | `{"x":5}`. |
| 12 | Decode an empty unhinted table and one with array hint. | `{}` and `[]`. |
| 13 | Encode then decode JSON `[null,7,null]`. | Array hint 1, live key 2 with integer 7, markers at 1 and 3 with integer 0. Decode reproduces `[null,7,null]`. |
| 14 | Decode `{[3]="x"}` unhinted and with array hint. | `{"3":"x"}` and `[null,null,"x"]`. |
| 15 | Decode object-hinted `{[1]="numeric",["1"]="string"}`. | `{"1":"numeric"}`. |
| 16 | Compare host LuaValue Int(1) with Float(1.0). Then write both as keys into a VM-semantic table in that order. | Host values unequal. The table has one key with the second payload. |
| 17 | Register callback `ping` twice. Install a callback namespace at `world` when its path value is false. | `Lua callback 'ping' was registered twice`. Existing false survives installation. |
| 18 | Assign `world.x` when `world` is false, then invoke `world`. | `Sub-path in setPath is not nil and is not a table`. `invokePath called on path 'world' which is not function type`. |
| 19 | Push a table ref owned by a different engine. | `lua reference values cannot be shared between engines`. |
| 20 | Resume an empty OK thread. | `cannot resume a dead or errored thread`. |
| 21 | Call a fixed host binding with too few args, inspect a wrapped void return, then collect zero VM returns into LuaVariadic. | Missing args are nil before conversion. Wrapped void pushes one nil. LuaVariadic contains one nil. |
