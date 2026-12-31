# E217-T1 (E217b) — midori-ver-drafts — r3

**Verdict: ACCEPT.** E217b (`c78596a`, lines `137753..138376`) is integrated code-identical to the draft, its 5 tests pass, and the callback/method/path/userdata logic matches `core/StarLua.hpp` and `core/StarLua.cpp`.

## State verified

- Commit `c78596a`; LF blob 142,403 lines, SHA-256 `6e9d3652…0208`.
- E217b block `137753..138375` (623 lines); draft `/tmp/midori/e217b/parts/impl1.blood` (347 lines, `2fdb205f…402e`) + `tests1.blood` (276 lines, `11bc7ea7…f8e2`). Non-comment code lines 531 = 531 identical.

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| `registerCallback` / `registerMethod` duplicates | `StarLua.hpp:1800-1829`: `insert` fails → `Lua callback '{}' was registered twice` / `Lua method '{}' was registered twice` | `luac_callbacks_register_checked`, `luac_methods_register_checked` | Match; map unchanged on the throw. |
| `copyCallback` / `removeCallback` / `merge` | `StarLua.cpp:64-82`: `set(dst, get(src))` (MapException on missing src); `remove` returns bool; `merge` add each, collision → `Failed to merge LuaCallbacks: …` after earlier entries were added | `luac_callbacks_copy_checked`, `luac_callbacks_remove`, `luac_callbacks_merge_checked` | Match; merge text keeps `(MapException) Entry with key '…' already present.` and drops the environment-dependent stack trace (documented Deferred). |
| `setCallbacks` | `StarLua.cpp:107-116`: no-op when the context contains `tableName` (any non-nil, false counts); else build a table of wrapped callbacks and set it | `luac_set_callbacks_checked` | Match. |
| `contextGetPath` | `StarLua.cpp:1016-1045`: split on `.`; every intermediate must be a table (Lua table = tag 5) else nil; final field any value | `luac_get_path`, `luac_split_path` | Match, incl. empty components (`"a..b"` → `["a","","b"]`). |
| `contextSetPath` | `:1047-1081`: missing intermediates get a new table set into the parent; non-nil non-table sub-path throws `Sub-path in setPath is not nil and is not a table`; already-written tables stay attached | `luac_set_path_checked`, `luac_path_unwind` | Match; tree-copy unwind reproduces the in-place VM writes when the throw happens mid-path. |
| `invokePath` | `StarLua.hpp:1841-1852`: non-function → `invokePath called on path '{}' which is not function type` | `luac_invoke_path_check` | Match. |
| Userdata registration | `StarLua.hpp:2052-2099`: idempotent per type id; metatable gets self `__index`, `__metatable = false`, `__gc` C function, one raw field per method | `luac_ud_register_type`, `luac_ud_create` | Match (`__index` written last on a stable handle is equivalent because it self-references). |
| `userDataIsType` / `getUserData` | `:2150-2194`: unregistered → false (no throw only in `userDataIsType`); missing metatable → `Userdata missing metatable in userDataIsType` / `Cannot get userdata from lua type, no metatable found`; type mismatch → `Improper conversion from userdata to type {}`; unregistered in `getUserData` → `Cannot convert userdata type of {}, not registered` | `luac_ud_is_type`, `luac_ud_get` | Exact texts; metatable identity equals registry type id in the model since each type owns one metatable. |

## Commands

| Command | Result |
|---|---|
| `check probe.blood` (`probe_w2`) | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E217b' -k 'bloodbound.E227b' -k 'bloodbound.E221b' -k 'bloodbound.E222b'` | `picked=28 executed=28 passed=28 failed=0` (E217b 5/5) |
| block diff vs draft | code lines 531 = 531 identical |

## Deferred (unchanged)

`LuaEngine::createWrappedFunction` and the real VM (E217c), userdata destructor bodies, ABI `typeid(T).name()` strings, stack traces in exception text.

## Next step

No change requested for E217b.
