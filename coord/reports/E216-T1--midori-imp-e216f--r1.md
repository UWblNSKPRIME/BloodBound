# E216-T1 follow-ups — midori-imp-e216f — r1

**Patch proposal (sandbox draft, not integrated).** A standalone Blood part (`impl1.blood` + `tests1.blood`, 2,132 lines) that closes the runtime parity follow-ups left open after E216-T1 r2 / ver-lua53 on top of `Lua53` (commit `8a1cd50`): `sb.makeRandomSource()` default seed via `Random::randu64()`, the full `RandomSource` method set, `formatLua`/log semantics, safe-mode library pruning, JSON prelude edge cases, base `assets.*` callbacks, `checkPatchArray` group rollback + string refs, and a `live_json_v2` pipeline. Sandbox `check` ok, targeted 6/6 pass, full suite 504/504 pass. All new names are prefixed (`lua53x_`, `live_*_v2`, `Lua53X*`) so `main.blood` is untouched until ORC appends it; collateral deferred items (patch order/context cache/pushGlobalContext/Image/SBAsset6/E217) remain open.

## What this closes (E216-T1 deferred list after ver-lua53)

| Ver-lua53 follow-up | Status in draft |
|---|---|
| `sb.makeRandomSource()` default seed ≠ `RandomSource()`/`Random::randu64()` | closed — `lua53x_host` keeps `Lua53XState { global: RandSrc, sources: Vec<RandSrc> }`; `rng.new` with no seed draws from the injected global seed (`live_lua53_patch_v2(..., global_seed, ...)`, `live_json_v2(..., mut global, ...)`); two consecutive no-arg sources now give independent streams (test 1, test vectors from `ref.py`) |
| `RandomSource` userdata exposes only `randUInt` | closed — `init`, `addEntropy`, `randu32/64`, `randi32/64`, `randf`, `randd`, `randb`, `randInt`, `randUInt`, single- and two-arg forms, with original bound error texts and `addEntropy` post-draw carry (`lua53x_add_entropy`) |
| `sb.logInfo/logWarn/logError` are no-ops; `formatLua` semantics differ | closed — `_bb.format_lua` (`formatLua`, `StarUtilityLuaBindings.cpp:75-104`) and `_bb.to_string` (`toString`, `:186-197`), `%s`/`%%`, `nil`/missing args, iostream 6-digit float format, table pretty-print, error texts (`No specifier following '%'`, `Improper lua log format specifier X`); log calls execute at top level as well as inside `patch()` |
| Host ops cannot run at top level / inside nested coroutine | closed for the tested paths — top-level `sb.logInfo` and `assets.exists` in the chunk run before `patch()`; request/step bridge exercised at top level in test 2 and test 6 |
| Safe-mode env: `io`/`package`/`debug`/`load` open, `os` replaces `time()` only | closed — prelude prunes `_G` to the original keep list (`StarLua.cpp:287-391`), reduces `os` to `clock/difftime/time/date`, restores `unpack`, protects `math/string/table/coroutine/utf8` metatables (`__metatable = false`), injects `os.time` seconds; `json_decode/json_encode` and `_bb_*` internals hidden from user code |
| JSON prelude edges: non-numeric keys of `jarray`, negative numeric keys, malformed literals, BOM, export/import | closed — `_bb.encode`/`jarray`/`jobject`/`jremove`/`jsize`/`jresize` edge vectors (test 4); decode rejects malformed literals and skips BOM (test 4) |
| `assets` only `exists`/`json`; `assets.json` subPath | closed for base callbacks — prelude exposes `exists`, `json` (`path:sub` split via `lua53x_split_subpath`, `StarAssetPath.cpp:22-65`, `Assets::json` subPath at `StarAssets.cpp:1493-1526`), `bytes`, `origin` (highest-priority source path), `sourcePaths(withMetadata)`, `sourceMetadata` (test 6); `assets.json` still reads the unpatched asset (same as ver-lua53 note) |
| `checkPatchArray` nested groups / rollback / string refs / `search` | closed — `lua53x_check_patch_array` models `StarAssets.cpp:1127-1160`: nested arrays are groups whose failure rolls back only that group; top-level failures return `(doc,false)`; string items validate/load the referenced asset (`lua53x_load_refs`, `Lua53XRef{path,loaded}`); `test` with `search` object (test 5, 13 assertions) |
| `live_json` fixed-suffix loop, IOException skip, object-only merge, non-object ignore | closed — `live_json_v2` (see Deferred for what stays out): `.patch`, `.patch.lua`, `.patch0..9`; `.patch.lua` routed through `lua53x_patch_run`; patches load only while the source's local copy of the asset is unseen (`live_local`), errors on a patch source skip (`StarAssets.cpp:1184-1187`), list patches through `checkPatchArray`, object patches merged (`live_merge`), non-object/non-list ignored |

Still deferred (unchanged, matches `coord/tasks.json` E216-T1): `pushGlobalContext`, patch assignment order/`assetPaths` ordering/`.patchlist`/onLoad/postLoad, per-source/path patch-context caching, `JsonPatch` nested-group rollback inside a single operation list, Image patch path (`original:process`, `image:copyInto`), `SBAsset6` limit boundary tests, E217 bindings.

## Read

- Original (relative to `OpenStarbound/source`): `core/scripting/StarUtilityLuaBindings.cpp:26-47` (RandomSource methods), `:75-104` (formatLua), `:131` (makeRandomSource default), `:186-197` (toString), `:210-221` (logInfo/logWarn/logError); `core/StarRandom.cpp:8-117,179-196,205-228` (RandomSource, `Random::randu64`); `core/StarLua.cpp:287-391` (safe-mode library pruning), `:1346-1563` (JSON metatable helpers, `tableToJsonContainer`), `:153-173` (`LuaConverter<Json>`); `core/StarLua.hpp:822-866` (`LuaConverter<String>`); `base/StarAssets.cpp:168-253` (assets callbacks), `:1173-1215` (`applyJsonPatches`), `:1127-1160` (`checkPatchArray`), `:1493-1526` (`Assets::json` subPath); `core/StarJsonPatch.cpp:44-116` (applyOperation ignores `externalRef`); `core/StarJsonParser.hpp:470-545` (whitespace, BOM, comments); `core/StarJsonBuilder.hpp:14-27,50-56` (sorted object, duplicate keys, integer overflow); `core/StarAssetPath.cpp:22-65` (`basePath`/`subPath` split).
- Blood base: `main.blood` snapshot = current working-tree `main.blood` (HEAD `3f474dc` for `main.blood`), 116,537 lines, SHA-256 `85b66d6cfb2b00bced6bee6258a6999d51d112dfa975929d2f0ecfbe668a3c9e`; the sandbox probe's first 116,537 lines hash identically.
- Replaced functions in base (ORC wiring when integrated): `live53_prelude` (`main.blood:64226`), `live53_host` (`64610`), `live53_script` (`64667`), `live_lua53_patch` (`64678`), `live_json` (`64867`).
- Wiki/reports: `coord/reports/E216-T1--orc-impl--r2.md`, `coord/reports/E216-T1--ver-lua53--r1.md`, `coord/reports/E216-T2--codex-ver-02--r1.md`, `wiki/m19p-lua53-c-runtime.md`, `wiki/m19a-lua-runtime.md`.

## Patch proposal (sandbox → main.blood)

Append only; no existing line of `main.blood` is edited. ORC rewires the callers (`live53_prelude` → `lua53x_prelude`, `live53_script` → `lua53x_script`, `live_lua53_patch` → `live_lua53_patch_v2`, `live53_host` → `lua53x_host`, `live_json` → `live_json_v2`).

- Sandbox probe: `C:\Users\freska\AppData\Local\Temp\midori\e216f\probe\probe.blood` = `main.blood` (116,537 lines) + `impl1.blood` (1,994 lines) + `tests1.blood` (138 lines) = 118,669 lines; SHA-256 `225940417b3a040fd611713a5e2357b147d8cb322e935eb8d2f07ea6a296c603`.
- `impl1.blood`: 1,994 lines, SHA-256 `06d7aa476f3690777b6855420b76ed86a7f561a4dfc36ae97ca0705e925fa8cc`; probe lines 116538–118531.
- `tests1.blood`: 138 lines, SHA-256 `61e6741fe36e602997cf83047422fe95ca04f647b3c3b1bde862861692dffdcd`; probe lines 118532–118669.
- Collision check: 25 top-level names (`lua53x_*`, `live_lua53_patch_v2`, `live_json_v2`, `Lua53XState`, `Lua53XRef`), 0 occurrences in `main.blood` (`collide.py`, and separate `grep -c` for `lua53x_`/`live_json_v2`/`live_lua53_patch_v2`/`Lua53X` = 0); test names `bloodbound.E216f *` (6), 0 occurrences in `main.blood`.
- Integration for ORC: append `impl1.blood`, then `tests1.blood`, to `main.blood`; run `blood check`, `blood test --engine native -k 'bloodbound.E216f'`, full `blood test --engine native`. Then rewire the five callers above and re-run the E216 group + full suite.

Changed ranges (sandbox `probe.blood`):

| Range | Content |
|---|---|
| 116538–116583 | header, `Lua53XState`/`Lua53XRef`, `lua53x_ok`/`err`/`ok_bytes`, `lua53x_i64_to_u64`/`u64_to_i64`, `lua53x_add_entropy`, `lua53x_randf32`, `lua53x_split_subpath` |
| 116631–118085 | `lua53x_prelude()` — Lua text built in a Blood string (readable copy `prelude_v2.lua`): sandbox `_G`/`os` pruning, protected library metatables, `shared`, `as_integer`/`hint`/`jarray`/`jobject`/`jremove`/`jsize`/`jresize`, decode/encode with comments, BOM, integer/float subtype, i64, `_bb.format_lua`/`_bb.to_string`/`_bb.encode`, `assets.*` table, `sb.makeRandomSource`/`sb.log*` |
| 118086–118100 | `lua53x_script` |
| 118101–118135 | `lua53x_source_paths`, `lua53x_source_meta`, `lua53x_origin` |
| 118136–118205 | `lua53x_ref_loaded`, `lua53x_collect_ref_paths`, `lua53x_check_patch_array`, `lua53x_load_refs`, `lua53x_asset_json_value` |
| 118206–118416 | `lua53x_host` — ops `assets.exists`, `assets.bytes`, `assets.origin`, `assets.source_paths`, `assets.source_metadata`, `assets.json`, `log`, `json.merge`, `json.equal`, `json.query`, `rng.new`, `rng.init`, `rng.addentropy`, `rng.randu32/randi32/randb`, `rng.randu64/randi64`, `rng.randf/randd`, `rng.randint/randuint` |
| 118417–118529 | `lua53x_patch_run`, `live_lua53_patch_v2` |
| 118530–118555 | `live_json_v2` |
| 118556–118669 | 6 tests `bloodbound.E216f *` |

## Comparison

| Item | Original | Blood | Result |
|---|---|---|---|
| `RandomSource()` default seed | `StarUtilityLuaBindings.cpp:131` `seed ? RandomSource(*seed) : RandomSource()`; `StarRandom.cpp:8-10` seeds from `Random::randu64()` (`produceRandomSeed`) | global `Lua53XState.global: RandSrc` injected as `global_seed`; each no-arg `sb.makeRandomSource()` takes `randu64()` from it; state threaded through `live_lua53_patch_v2`/`live_json_v2` | exact for seeds 42, 12345, 777, 987654321 (see vectors); non-integer seed raises ("bad seed") |
| `RandomSource` methods | `StarUtilityLuaBindings.cpp:26-47`; `StarRandom.cpp:8-117` | prelude `sb.makeRandomSource` userdata → host ops `rng.*`; methods `init`, `addEntropy`, `randu32/64`, `randi32/64`, `randf`, `randd`, `randb`, `randInt`, `randUInt` (1-arg and (lo,hi)) | exact values; `randf` uses f32 arithmetic (`lua53x_randf32`), single-arg non-number `randUInt(0)` = 0, bound errors `Maximum bound in randUInt/randInt/randf/randd must be >= minimum bound!`; `addEntropy` XOR uses post-draw carry (kept separate from E152 `rs_add_entropy`) |
| `formatLua` / `sb.log*` | `StarUtilityLuaBindings.cpp:75-104,210-221` | `_bb.format_lua` + `sb.logInfo/logWarn/logError` (host op `log` = ok) | `%s`/`%%`, `nil`/`true`/`false`/integers/floats/tables, iostream 6-digit float (`0.333333`, `1e+06`, `-0`), `toString` via `_bb.to_string`; malformed spec errors match |
| `LuaConverter<String>` (toString) | `StarLua.hpp:822-866` | `_bb.to_string` in prelude | `0.1` → `0.1`, `17` → `17`; integers vs floats distinguished by Lua 5.3 subtype |
| Safe-mode env | `StarLua.cpp:287-391` | prelude `_G`/`os` keep-lists, `protect_lib`, `unpack` restored (`table.unpack`), hidden `_bb_*`/`json_decode`/`json_encode` | top-level and in-patch globals match: `io/package/debug/load/loadfile/dofile/collectgarbage/require/_G` nil; `os` = `clock/difftime/time/date`; `os.exit/getenv/execute/remove/rename/tmpname/setlocale` nil; `os.time()` returns injected seconds (explicit table arg delegates to real `os.time`) |
| JSON prelude | `StarLua.cpp:1346-1563`, `153-173` | `jarray/jobject/jremove/jsize/jresize`, `_bb.encode/_bb.decode` | `jarray` with string keys exports as object `{"a":1}`, plain list `[1,2,3]`; integer/float subtype preserved; decode rejects malformed literals, accepts `//`/`/* */` comments, skips BOM (test 4) |
| `assets.*` callbacks | `StarAssets.cpp:168-253,1493-1526` | `exists`, `json` (with `path:sub`), `bytes`, `origin`, `sourcePaths(withMetadata)`, `sourceMetadata`; missing asset error `No such asset '<q>'` | test 6 passes against a real live index (`/package.blood`, `/coord/tasks.json`, `/coord/tasks.json:tasks[0].id`); bad subpath raises; `byExtension`, `getConfiguration*`, `image`, `frames`, `scan` remain deferred |
| `checkPatchArray` + `applyJsonPatches` | `StarAssets.cpp:1127-1160,1173-1215`; `StarJsonPatch.cpp:44-116` | `lua53x_check_patch_array`, `lua53x_load_refs`, `lua53x_collect_ref_paths` | nested group failure rolls back only that group; top-level failure leaves doc unchanged; invalid ops/non-object items fail their group; string refs roll back the group when missing; `test` with `search` object; `externalRef` ignored |
| `live_json` pipeline | `StarAssets.cpp:1173-1215` | `live_json_v2` | `.patch`, `.patch.lua`, `.patch0..9`; per-source visibility guard (`live_local`); patch-source errors skip; object merge; list patch via `checkPatchArray`; recursion depth 32; error texts `No such asset '<q>'`, `Invalid JSON <q>`, `Invalid patch <name> <file>` |

## Independent recomputations

Method: separate Python model (`C:\Users\freska\AppData\Local\Temp\midori\e216f\ref.py`) implementing MWC `RandomSource` (init, carry, 69069/362437 table, `randu32/64`, `randi32/64`, f32 `randf`, `randd`, parity `randb`, `randUInt` denom, `randInt`, two-arg forms, `addEntropy`) with no Blood code imported; run after the tests were written to confirm the pinned vectors.

| Input | Expected (ref.py) | Blood actual | Method |
|---|---|---|---|
| `makeRandomSource(42)` sequence: `randu32, randu64, randi32, randi64, randf, randd, randb, randInt(10), randInt(3,7), randUInt(10), randUInt(3,7), randUInt(0), randf(2,5), randd(-1,1)` | `3898931093, 6008446034857506604, 3432666, -5038528530918688945, 0.13374370336532593, 0.7903535997240693, false, 0, 4, 8, 6, 0, 3.3439228534698486, -0.7070371202531833` | all 14 exact (test 1) | Python MWC model vs Lua assertions through live patch |
| `makeRandomSource(12345)` → `randUInt(3000)`, `randUInt(5)` | `2496, 5` | exact | same |
| `makeRandomSource(42)` → `randf()`, `randf(99)` (quirk: argument ignored by original binding) | `0.8155812621116638` both | exact | same |
| `makeRandomSource(777)` → `randu32`; `addEntropy(5)` → `randu64`, `randu32` | `1980711825, 8663505435965356886, 1518764895` | exact | same |
| `init(42)` after one draw, then `init(777)` → `randu32` | draw reset; `1980711825` | exact | same |
| global seed `987654321`: `a = makeRandomSource()`, `b = makeRandomSource()`; `a:randUInt(1000000)`, `a:randu32()`, `b:randu32()` | seeds `6929498522917754080`, `2870576474179441823` → `768894, 2758889344, 1148117247` | exact | same |
| `format_lua` vectors (`%s` on `1/3`, `2.5`, `-0.0`, `1000000.0`, tables, `nil`, `true`, `9007199254740993`), `to_string(0.1)`, `to_string(17)` | iostream 6-digit (`0.333333`, `1e+06`, `-0`), table `{1: 10, 2: 20}` / `{a: {b: 1}}`, precision-17 `0.1` | exact (test 2) | expected values read from `StarUtilityLuaBindings.cpp:75-104,186-197` and `StarLua.hpp:822-866` |
| safe-env / JSON / checkPatchArray / assets vectors (tests 3–6) | globals and metatable guards per `StarLua.cpp:287-391`; group rollback per `StarAssets.cpp:1127-1160`; asset table per `StarAssets.cpp:168-253` | exact (tests 3–6) | assertions read from original source and executed via `blood test` |

## Commands

All heavy runs through the shared wrapper `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" …`, probe at `C:/Users/freska/AppData/Local/Temp/midori/e216f/probe/probe.blood`.

| Command | Result |
|---|---|
| `blood check probe.blood` (base only) | `ok: check` (log `check-base.log`) |
| `blood check probe.blood` (base + impl) | `ok: check` (log `check-impl.log`) |
| `blood check probe.blood` (base + impl + tests) | `ok: check` (log `check-tests.log`) |
| `blood test --engine native probe.blood -k 'bloodbound.E216f'` | `listed=0 picked=6 executed=6 passed=6 failed=0 skipped=0 refused=0`, exit 0 (log `test-e216f.log`) |
| `blood check` + `blood test --engine native probe.blood` (full) | `check_exit=0`; `listed=0 picked=504 executed=504 passed=504 failed=0 skipped=0 refused=0`, `full_exit=0` (log `check-full.log`) |
| `python collide.py` | 25 top-level names, no `COLLISION`, no `E216f` test in `main.blood` |
| `sha256sum parts/impl1.blood parts/tests1.blood probe/probe.blood` | `06d7aa47…a8cc`, `61e6741f…fdcd`, `22594041…c603`; probe prefix = `main.blood` `85b66d6c…3c9e` |

## Deferred / risks

- **Caller rewiring is not part of this draft**: the five base functions (`live53_prelude`, `live53_host`, `live53_script`, `live_lua53_patch`, `live_json`) still exist in `main.blood`; ORC must switch callers or delete them when integrating. Until then E216 tests keep running against the r2 path.
- `assets.byExtension`, `getConfiguration*`, `image`, `frames`, `scan` callbacks are not provided; `assets.json` returns the unpatched winning-source bytes (`live_asset`), same as ver-lua53 noted (stock patches read unpatched assets).
- Patch ordering/`.patchlist`/onLoad/postLoad registration, per-source/path context caching, and `pushGlobalContext` remain out of scope (deferred blockers 2–4 in `coord/tasks.json`).
- `JsonPatch` nested-group rollback covers the `checkPatchArray` shape plus `search` tests; operation ordering inside a single op list still relies on the existing `star_json_patch` helper and ignores `externalRef`.
- Image patch path (`original:process`, `image:copyInto`) and `SBAsset6` limit boundary tests are untouched; E217 bindings untouched.
- `formatLua` table pretty-print depth/width limits and exact spacing are exercised on two small shapes only; exotic cycles in Lua tables raise via recursion limit, not an original-specific message.
- Error-path tests write diagnostic files to `C:/Users/freska/AppData/Local/Temp/e216f-lua53-err-*.txt` only on failure (same convention as the r2 lua53 tests).

## Next step

ORC appends `impl1.blood` + `tests1.blood` to `main.blood`, runs check + `bloodbound.E216f` + full suite, then rewires the five live53/live_json callers to the `*_v2` functions and re-runs the E216 group + full suite. Remaining E216-T1 deferred blockers (patch order/context cache, `pushGlobalContext`, Image, SBAsset6 limits) and E217 follow after that.
