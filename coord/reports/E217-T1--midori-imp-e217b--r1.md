# E217-T1 — midori-imp-e217b — r1

**Patch proposal: ACCEPT-ready sandbox draft for wave E217b.** `LuaContext` paths, `LuaCallbacks`, `LuaMethods` and userdata registration are appended-only parts (`luac_*`) on top of the integrated E217a `luab_*` layer; `blood check probe.blood` is ok and 5/5 targeted tests pass on the probe built from main.blood `93afb2b9` (137750 lines) + parts.

## Read
- Original: `core/StarLua.hpp:268-351,1800-1852,2052-2194`; `core/StarLua.cpp:64-116,1016-1081`; `core/StarMap.hpp:181-193,266-270`; `core/StarException_windows.cpp:180-192,231-238`.
- Blood: main.blood snapshot `93afb2b9` (137750 lines) — only the E217a `luab_*` helpers are reused (`LuabVal`, `luab_table_get/set/raw_set/new`, `luab_ref`, `luab_userdata`, `luab_str/bool/int/nil/val_eq/bytes_str`). No existing range touched.
- Wiki/reports: wave split `coord/reports/E217-T1--midori-imp-e217--r1.md`; recon `coord/reports/E217-T1--codex-rcn-12--r1.md` (§2 contexts/callbacks/userdata, §5 rows 17–18); `docs/WORKFLOW.md` §7.

## Parts (appended-only, no existing range changed)

| File | Lines | SHA-256 (24) | Content |
|---|---|---|---|
| `/tmp/midori/e217b/parts/impl1.blood` | 347 | `2fdb205ff81e1b01bf23fe4b` | `LuacCallbacks` map + setCallbacks, `LuacMethods`, path split/get/contains/set/invoke, `LuacUdRegistry` registration + create/is/get |
| `/tmp/midori/e217b/parts/tests1.blood` | 276 | `11bc7ea7ae14305d3168e593` | 5 tests, prefix `bloodbound.E217b` |

Section order of `impl1.blood`: callbacks map and map helpers, callbacks operations (register/register_sig/copy/remove/merge), `luac_set_callbacks_checked`, methods, context handle + path split/get/contains/unwind/set/invoke, userdata registry + metatable + register/create/is_type/get.

Probe: `/tmp/midori/e217b/probe/` = main.blood snapshot `93afb2b9` + the two parts = 138373 lines (`probe.blood` sha `74fd454e700bec2e93743901`), with `package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from BloodBound.

Name uniqueness: 37 new top-level names vs 10486 top-level names in main.blood (`comm -12`) → 0 collisions; `luac_`/`Luac` grep counts in main.blood = 0.

## Comparison

| Item | Original | Blood (`luac_*`) | Result |
|---|---|---|---|
| `LuaCallbacks` map | `StringMap<LuaWrappedFunction>` (`StarLua.hpp:268-286`) | `LuacCallbacks { names, fns }`; insertion-order model | match (traversal order model) |
| `registerCallback` / `registerCallbackWithSignature` | `insert` fails on duplicate → `Lua callback '{}' was registered twice` (`StarLua.hpp:1800-1809`) | `luac_callbacks_register_(sig_)checked` → exact text, map unchanged | match |
| `copyCallback` | `get(src)` throws `Key '{}' not found in Map::get()`; `set(dst)` overwrites (`StarLua.cpp:64-66`, `StarMap.hpp:181-193`) | `luac_callbacks_copy_checked` | exact text |
| `removeCallback` | `Map::remove` returns whether present (`StarLua.cpp:68-70`) | `luac_callbacks_remove` | match |
| `merge` | `add()` each; collision throws `Failed to merge LuaCallbacks: {}` wrapping `Entry with key '{}' already present.`; entries before the collision stay (`StarLua.cpp:72-81`, `StarMap.hpp:266-270`) | `luac_callbacks_merge_checked` keeps prior inserts; text `Failed to merge LuaCallbacks: (MapException) Entry with key '<k>' already present.` | match (stack trace dropped, Deferred) |
| `setCallbacks` | if `contains(tableName)` (non-nil; false counts) return; else fresh table of wrapped functions, set through `tableSet` (`StarLua.cpp:107-116`) | `luac_set_callbacks_checked` | match |
| `LuaMethods<T>` | `registerMethod`/`WithSignature` reject duplicate → `Lua method '{}' was registered twice`; `methods()` map (`StarLua.hpp:288-301,1811-1829`) | `LuacMethods`, `luac_methods_register_(sig_)checked`, `luac_methods_find` | exact text |
| Path split | `'.'` split on UTF-8 bytes, empty components preserved (`StarLua.cpp:1020-1041`) | `luac_split_path` (bytes) | match |
| `getPath` / `containsPath` | `lua_getfield` walk; every intermediate must be a table else nil; contains = result != `LuaNil` (`StarLua.cpp:1016-1045`, `StarLua.cpp:87-89`) | `luac_get_path`, `luac_contains_path` | match |
| `setPath` | missing intermediate → new table set into parent; non-nil non-table throws `Sub-path in setPath is not nil and is not a table`; final value ordinary-set (`StarLua.cpp:1047-1081`) | `luac_set_path_checked` (tree unwind keeps created tables attached, context handle preserved) | exact text |
| `invokePath` | resolved path must be a function else `invokePath called on path '{}' which is not function type` (`StarLua.hpp:1846-1852`) | `luac_invoke_path_check` | exact text |
| `registerUserDataType` | idempotent per `typeid(T)`; metatable with self `__index`, `__metatable=false`, `__gc` destructor, one raw field per method (`StarLua.hpp:2052-2083`) | `luac_ud_register_type` builds slot-identified metatable (slot = type_id+1), first registration kept | match |
| `createUserData` | registers the type on first use, attaches the metatable (`StarLua.hpp:2085-2099`) | `luac_ud_create` → tag-8, `has_mt`, `ud_type=type_id` | match |
| `userDataIsType` | unregistered type → false; no metatable throws `Userdata missing metatable in userDataIsType`; else metatable equality (`StarLua.hpp:2150-2168`) | `luac_ud_is_type` | exact text |
| `getUserData` | `Cannot convert userdata type of {}, not registered`; `Cannot get userdata from lua type, no metatable found`; `Improper conversion from userdata to type {}` (`StarLua.hpp:2170-2194`) | `luac_ud_get` | exact texts |

## Independent recomputations

| Input | Expected | Blood actual | Method |
|---|---|---|---|
| register `ping` twice | error `Lua callback 'ping' was registered twice`, first fn kept | same | test 1 |
| copyCallback `ping`→`alias`, then `pong`→`alias` | alias = f1 then f2 (overwrite) | same | test 1 |
| copyCallback missing src `nope` | `Key 'nope' not found in Map::get()` | same | test 1 |
| removeCallback `ping` twice | true then false | same | test 1 |
| merge `[c,b]` into `[a,b]` | `c` added, then error with key `b`; result `[a,b,c]` | same | test 2 |
| merge disjoint `[d]` into `[a,b]` | ok, 3 entries | same | test 2 |
| setCallbacks `world` into fresh context | `world` table holds ping/pong functions; context handle owner/slot/obj preserved | same | test 2 |
| setCallbacks `world` when `world=false` | skipped; false survives (recon row 17) | same | test 2 |
| registerMethod dup `getX` | `Lua method 'getX' was registered twice`, map unchanged | same | test 3 |
| split `a..b`, `""` | `["a","","b"]`, `[""]` | same | test 4 |
| getPath `a.b`, `a.b.c`, `a.missing` | `5`, nil, nil | same | test 4 |
| containsPath `flag` (false), `nope`, `flag.x` | true, false, false | same | test 4 |
| setPath `flag.x` when `flag=false` | `Sub-path in setPath is not nil and is not a table`; `flag` still false (recon row 18) | same | test 4 |
| setPath `a..b`, `.z`, `""` | nested tables created; getPath yields 8, 9, 7 | same | test 4 |
| setPath `a.c` = nil | slot removed; containsPath false | same | test 4 |
| invokePath `world`, `a.b`, `flag` | `invokePath called on path '<p>' which is not function type` | same | test 4 |
| register type 1 twice (second method set differs) | second no-op; metatable keeps m1/m2, no m3 | same | test 5 |
| metatable fields | `__index` == metatable (handle eq), `__metatable` == false, `__gc` tag 6, m1/m2 fns | same | test 5 |
| createUserData type 2 | type 2 auto-registered; ud tag 8, has_mt, ud_type 2 | same | test 5 |
| userDataIsType type 2 / 1 / 9 | true / false / false (unregistered → false, no error) | same | test 5 |
| userDataIsType on plain table / metatable table | error `Userdata missing metatable in userDataIsType` / false | same | test 5 |
| getUserData type 2 / 1 / 9 / plain table / metatable table | ok / `Improper conversion from userdata to type Thing` / `Cannot convert userdata type of Gadget, not registered` / `Cannot get userdata from lua type, no metatable found` / `Improper conversion from userdata to type Thing` | same | test 5 |

## Commands

| Command | Result |
|---|---|
| `blood check probe.blood` (blood 0.0.28) | `ok: check`, exit 0 |
| `blood test --engine native probe.blood -k 'bloodbound.E217b'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| full suite | optional for a draft, not run (ORC runs it on integration) |
| symbol collision check | 37 new names vs 10486 main.blood top-level names → 0 collisions |

All heavy runs went through `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh`.

Reproduce (for ORC):
```
cp /tmp/midori/e217b/parts/impl1.blood /tmp/midori/e217b/parts/tests1.blood <probe>/
cat main.blood parts/impl1.blood parts/tests1.blood > probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" check probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" test --engine native probe.blood -k 'bloodbound.E217b'
```
Integration is append-only: paste `parts/impl1.blood` before `parts/tests1.blood` at the end of `main.blood`.

## Deferred / risks

- **VM/engine seams:** a `LuaContext` is a tag-5 table carrying the context handle (`luac_context_new(owner, slot, obj)`). `createContext` (shallow copy of the default env + `loadstring`), `load`/`eval`/`setRequireFunction`, `createWrappedFunction` and invocation belong to E217c (VM/engine); wrapped functions enter this wave as caller-supplied tag-6 values.
- **Exception payload prefixes:** returned texts are exception payloads without the Windows `(ExceptionClass) ` prefix. `merge` reproduces the nested `(MapException) Entry with key '<k>' already present.` prefix and drops the trailing stack trace that `outputException(e, true)` appends (`StarException_windows.cpp:186-190`, environment-dependent).
- **ABI type identity:** the registry key is a caller-supplied type id, and the two `type {}` error texts take the type name from the caller (`typeid(T).name()` is ABI).
- **Metatable identity model:** userdata metatable presence is `has_mt`, attached type is `ud_type`, metatable table identity is owner 0 / slot `type_id+1` so the self `__index` compares equal by handle. `luac_ud_gc_value` models the raw C `__gc` function as a tag-6 value with slot -1. A value with `has_mt` but a non-userdata tag is treated as carrying a foreign metatable (false / `Improper conversion`); primitive per-type metatables (e.g. the Lua string metatable) are not modeled.
- **Map iteration order:** C++ `StringMap` order is unspecified; the model uses insertion order for callbacks/methods, the method loop in `registerUserDataType`, and therefore which entries a failing `merge` keeps before the collision.
- **`setPath` on a non-table context:** returns the E217a model text `attempt to index a non-table value` (no original vector; C++ raises a Lua runtime index error).
- **`getUserData` return:** returns the userdata handle value; the host unwraps the payload.

## Next step

- ORC: append the two parts at the end of `main.blood` when claiming E217b (zero collisions against snapshot `93afb2b9`); run the full suite on integration.
- Next worker wave: E217c (`LuaEngine` creation, `createContext`/`load`/`eval`/wrapped functions/lifetime/threads, prefix `luae_`) produces the context and wrapped-function values this wave consumes.
