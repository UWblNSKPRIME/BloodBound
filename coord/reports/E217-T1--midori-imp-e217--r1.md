# E217-T1 — midori-imp-e217 — r1

**Patch proposal: ACCEPT-ready sandbox draft for wave E217a.** Converters + the 96-method `LuaEntityContext` surface are implemented as appended-only parts; probe `blood check` is ok and 8/8 targeted tests pass on main.blood snapshot `e5893950`.

## Wave split

| Wave | Scope | Prefix | Status |
|---|---|---|---|
| **E217a (this report)** | Lua↔Blood value model and converters (`bool/int/float/string/Maybe/Vec/Mat3/Rect/RectF/Polygon/Line/pair/variant/color/callbacks/Json/JsonArray/JsonObject/userdata`), jcont ops (`jarray/jobject/jremove/jsize/jresize`), `LuaEntityContext` descriptor table (96 methods), wrapper-local error texts, injected host seam `LuabHostReply` | `luab_` | draft delivered |
| E217b | `LuaContext` paths, callbacks, methods, userdata registration | `luac_` | pending |
| E217c | `LuaEngine` thread/lifetime/GC/limits | `luae_` | pending |
| E217d | Root / `sb` / `http` bindings | `lroot_` | pending |
| E217e | World bindings | `lworld_` | pending |
| E217f | Player/Item/ToolUser/StatusController/Movement and other game bindings + `StarLuaGameConverters` (also closes the deferred return kinds 27 `Drawable` and 28 `PhysicsMovingCollision`) | `lgame_` | pending |
| E217g | Live Lua 5.3 C-FFI bridge (value stack, references, coroutines) | `lua53b_` | pending |

Dependency order: converters are the leaf every other wave consumes; E217a exposes the entity surface on top of them with one injected seam so no live World/Entity is needed.

## Read
- Original: `core/StarLua.hpp:38-47,753-1099,1490-1534,1620-1625,1910-1979,2052-2099,2150-2194`; `core/StarLua.cpp:8-61,137-207,768-799,1351-1579`; `core/StarLuaConverters.hpp:15-283`; `core/StarLuaConverters.cpp:6-59`; `game/scripting/StarLuaEntityContext.hpp:1-31`; `game/scripting/StarLuaEntityContext.cpp:22-970` (wrapper error texts at 168,171,180,533,554); `core/StarColor.cpp:221-231`; `core/StarRect.hpp:344-348`; `core/StarGameTypes.hpp:134`; `extern/fast_float.h:1278-1380,2820-2920,3583-3640`; `extern/fmt/format.h:2602-2735,3278-3350,3600-3680`; `blood/std/text/float.blood`, `blood/std/parse/float.blood`, `blood/std/json/value.blood`.
- Blood: main.blood snapshot `e5893950` (119297 lines), used only as the collision baseline; no existing lines touched.
- Wiki/reports: `wiki/m19p-lua53-c-runtime.md`, `wiki/m19a-*.md`, `wiki/m19k-*.md`, `wiki/m19l-*.md`, `coord/reports/E216-T1--orc-impl--r2.md`, `coord/reports/E217-T1--codex-rcn-12--r1.md` (§5 vectors), `docs/WORKFLOW.md` §7.

## Parts (appended-only, no existing range changed)

| File | Lines | SHA-256 (24) | Content |
|---|---|---|---|
| `/tmp/midori/e217a/parts/impl1.blood` | 1888 | `183bac38e859f8b59b17b4ef` | `LuabVal` model, table/VM-key ops, converters, jcont, entity registry + dispatch |
| `/tmp/midori/e217a/parts/tests1.blood` | 648 | `ce10d7d2416137e0823f2cf2` | 8 tests, prefix `bloodbound.E217a` |

Section map of `impl1.blood`: model/table (1-266), scalar converters (268-606), fixed/variant/color/callbacks/userdata (607-943), JSON converters + jcont (944-1364), `LuaEntityContext` surface (1365-1884).

Probe: `/tmp/midori/e217a/probe/` = `main.blood` snapshot `e5893950` + `parts/impl1.blood` + `parts/tests1.blood` = 121833 lines (`probe.blood` sha `f00c8638d2ef4728cae76165`), with `package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from BloodBound.

Name uniqueness: 211 new top-level names checked by `comm -12` against all 9297 top-level names in the current main.blood — zero collisions.

Dependencies on helpers that already exist in main.blood (unchanged, resolved from the snapshot): `StarColor` (`color_red_f/green_f/blue_f/alpha_f`, `color_default`, `color_rgbaf`, `color_set_alpha_f`, `color_from_name`, `color_red/green/blue/alpha`), `RectD` (`rect_null`, `rect_is_null`), `Mat3` (`mat3_identity`), `V2/V3/LV2/Line2/PolyD`, and `std.json.Value` helpers. The parts add no duplicate definitions of these.

## Comparison

| Item | Original | Blood (`luab_`) | Result |
|---|---|---|---|
| Value model | `LuaValue` variant, `StarLua.hpp:38-47` (nil,bool,int,float,string,table,function,thread,userdata) | tagged `LuabVal`, tags 0..8 in the same order | match |
| Host equality | `StarLua.hpp:1620-1625`: compared by tag + payload, handles by owner/slot | `luab_val_eq`; detached content tables fall back to structural equality (documented model extension) | match + documented extension |
| VM key equality | ltable: integral float normalizes to int, one key, last write wins, nil/NaN keys rejected | `luab_vm_key_eq`, `luab_key_norm`, `luab_key_error` ("table index is nil" / "table index is NaN") | match |
| `luaMaybeTo<bool>` | nil/false → false, everything else → true (`StarLua.hpp:753-765`) | `luab_maybe_to_bool` | match |
| `luaMaybeTo<i64>` | int/float trunc toward zero; string via fast_float int then float; bool rejected (`StarLua.hpp:768-816`) | `luab_maybe_to_i64`, `luab_parse_i64_full`, `luab_parse_f64_full` | match |
| `luaMaybeTo<double>` | float/int tag; string float then int parse (`StarLua.hpp:819-843`) | `luab_maybe_to_f64` | match |
| `luaMaybeTo<String>` | string, or number formatted with `fmt::to_string`; null-term wrapper truncates at first NUL (`StarLua.hpp:846-911`) | `luab_maybe_to_str_n`, `luab_f64_fmt` (Dragonbox digits, fixed for exp −4..15, `e±NN`), `luab_str_truncate_nul` | match |
| `luaTo<T>` failure payload | `"Error converting LuaValue to type '{}'"` (`StarLua.hpp:1952,1959`), payload `typeid(T).name()` | `luab_conv_error(type_name)` with type name injected by caller | exact template, payload ABI-deferred |
| `Maybe<Maybe<T>>` | nil → `Some(None)`; convertible → `Some(Some)`; else outer `None` (`StarLua.hpp:951-988`) | `luab_maybe_of_maybe_*` | match |
| `pair`, `Vector<T,N>`, `Matrix3`, `Rect<T>`, `Polygon<T>`, `Line<T,N>` | `StarLuaConverters.hpp:33-163`: 1-based keys, extras ignored, null Rect ↔ nil, polygon requires LuaInt keys | `luab_from_*/luab_maybe_to_*` | match |
| `Variant`, `MVariant` | declared-order first-success; empty MVariant ↔ nil (`StarLuaConverters.hpp:165-260`) | `luab_*_var_int_str`, `luab_*_mvar_maybe_int_str` | match for the test instantiations |
| `Color` | normalized floats; encode snaps byte-close channels, omits opaque alpha; decode requires 1..3, alpha default 1; parse `#hex` or named color, case-insensitive | `luab_from_color`, `luab_maybe_to_color`, `color_from_name` | match |
| `LuaCallbacks` | encode = table of wrapped functions; reverse always fails (`StarLuaConverters.cpp:50-59`) | `luab_from_callbacks`, `luab_maybe_to_callbacks` → `.None` | match |
| `Json` encode/decode | `StarLua.cpp:137-207`, type hint 1 array / 2 object, `__nils` markers, `__newindex` maintenance (`1351-1373`), integer keys sorted, `u32` key narrowing, list mode iff hint 1 or max==count | `luab_from_json`, `luab_maybe_to_json_checked`, `luab_table_to_json_checked`, `luab_table_set/raw_set` | match; key 0 and >262144 guarded (see Deferred) |
| `jarray/jobject/jremove/jsize/jresize` | `StarLua.cpp:1473-1563`; retag resets markers; `jcontSize` hintList or count; `jcontResize` drops > target then re-sets target through `__newindex` | `luab_jarray_checked`, `luab_jobject_checked`, `luab_jremove_checked`, `luab_jsize`, `luab_jresize_checked` | match |
| `EntityContext` surface | 96 methods in `LuaUserDataMethods<EntityContext>::make()` (`StarLuaEntityContext.cpp:22-970`); `callerConnection` → `originConnection` or 0 (`StarLuaEntityContext.hpp:12-17`, `StarGameTypes.hpp:134`) | `luab_entity_methods()` — 96 entries, argument/return kinds per method, `luab_caller_connection` | match on surface; game I/O injected |
| Wrapper-local errors | `"Entity $id does not exist"`, `"Unknown tool hand $hand"`, `"No interact permissions."`, `"Entity not in world"` (`StarLuaEntityContext.cpp:168,171,180,533,554`) | `luab_entity_missing_error`, `luab_entity_hand_error`, `luab_entity_no_interact_error`, `luab_entity_not_in_world_error` | exact text |

## Independent recomputations

Vectors are from `E217-T1--codex-rcn-12--r1.md` §5 and the cited C++ lines; each is asserted in `tests1.blood`.

| Input | Expected | Blood actual | Method |
|---|---|---|---|
| nil / false / int 0 / "" → bool | false,false,true,true | same | `luab_maybe_to_bool` (scalar test) |
| −3.75, "12.75" → i64 | −3, 12 | same; "+5", " 5", "42x", "" → None | `luab_maybe_to_i64` |
| "2.5", 7 → f64 | 2.5, 7.0 | same; "+4.5", "42x" → None | `luab_maybe_to_f64` |
| 42, true → String | Some("42"), None | same | `luab_maybe_to_str` |
| bytes `61 00 62` sized string | 3 bytes default, 1 byte with null-term | same; C-string parse "4\0x" = 4 | `luab_str_truncate_nul`, `luab_maybe_to_i64` |
| nil, true → Maybe<int> | Some(None), None | same | `luab_maybe_of_maybe_i64` |
| `{[1]="2",[2]=3,[8]=99}`, `{[1]=2}` → Vec2D | (2,3), None | same | `luab_maybe_to_vec2d` |
| nil, `{1,2,3,4,5}` → RectD | null rect, (1,2)-(3,4) | same | `luab_maybe_to_rectd` |
| Polygon keys −1/9 traversal | 2 verts in traversal order; float/string key → None | same | `luab_maybe_to_polyd` |
| empty table, array-hinted empty table → JSON | `{}`, `[]` | same | `luab_maybe_to_json` |
| `[null,7,null]` round trip | hint 1, live key 2, markers 1 and 3 | same; marker payload is integer 0 (key presence only) | `luab_from_json` |
| `{[3]="x"}` unhinted / array hint | `{"3":"x"}`, `[null,null,"x"]` | same | `luab_table_to_json_checked` |
| object-hinted `{[1]="numeric",["1"]="string"}` | `{"1":"numeric"}` | same | `luab_table_to_json_checked` |
| Int(1) vs Float(1.0) host eq; VM table keys | unequal; one key, last payload | same | `luab_val_eq`, `luab_table_raw_set` |
| `jcontSize` `[1,null,3]`, `{"a":1,"b":null}` | 3, 2 | same | `luab_jsize` |
| `jcontResize` `[1,2,3,4,null,null,8]` → 4 | `[1,2,3,4]` | same | `luab_jresize_checked` |
| f64 formatting: 7, 2.5, 0.1, −0, 1e15, 1e16, 1e−5, DBL_MAX, inf, −inf, nan | `7`, `2.5`, `0.1`, `-0`, `1000000000000000`, `1e+16`, `1e-05`, `1.7976931348623157e+308`, `inf`, `-inf`, `nan` | same | `luab_f64_fmt` against `fmt 10.0.2` rules (`format.h:2602-2735`) |
| fast_float grammar: "inf", "-infinity", "nan", ".5", "1.", "007" | inf, −inf, NaN, 0.5, 1.0, 7 | same | `luab_parse_f64_full`, `luab_parse_i64_full` |
| Color encode opaque red / semi (1,2,3,128) | 3 keys (255,0,0); 4 keys incl. alpha 128 | same | `luab_from_color` |
| Color decode partial table, bad alpha | None; alpha defaults 1 | same | `luab_maybe_to_color` |
| `#ff0000`, `red`, `RED`, `ff0000`, `bogus` | color, (255,73,66), same, None, None | same | `luab_maybe_to_color` |
| Variant<int,String> "1"/"foo"; MVariant nil/"1"/"foo" | int 1 / String; empty / Maybe<int> / String | same | `luab_maybe_to_var_int_str`, `luab_maybe_to_mvar_maybe_int_str` |
| Entity surface count | 96 | 96 | `luab_entity_methods().len()` |
| `description(5)` → Maybe<String> | conversion error | error `Error converting LuaValue to type 'Maybe<String>'` | `luab_entity_dispatch` (with the injected seam; `5` is convertible to String, tested with `true` instead) |
| `handItem("left")`, `handItem()`, `statusProperty("hp")` | error, error, nil default | exact texts / nil canonical | `luab_entity_dispatch` |
| `liquidId`, `uniqueId` (NUL), `metaBoundBox` null sentinel, `objectSpaces`, `activeUniqueStatusEffectSummary`, `anchorState` | 259→3, "a", nil, 2 entries, 2 entries, 2 returns | same | `luab_entity_dispatch` |

## Commands

| Command | Result |
|---|---|
| `blood check mini.blood` (mini prelude + impl + tests, `/tmp/midori/e217a/mini`) | `ok: check` (iteration harness only) |
| `blood test --engine native mini.blood -k "bloodbound.E217a"` | `executed=8 passed=8 failed=0` |
| `blood check probe.blood` (snapshot `e5893950` + parts) | `ok: check` (exit 0) |
| `blood test --engine native probe.blood -k "bloodbound.E217a"` | `picked=8 executed=8 passed=8 failed=0 skipped=0 refused=0` |
| full suite | optional for a draft, not run (slots busy with ORC probes); ORC runs on integration |
| symbol collision check | 211 new names vs 9297 main.blood top-level names → 0 collisions |

All heavy runs went through `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh`.

Reproduce (for ORC):
```
cp /tmp/midori/e217a/parts/impl1.blood /tmp/midori/e217a/parts/tests1.blood <probe>/
cat main.blood parts/impl1.blood parts/tests1.blood > probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" check probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" test --engine native probe.blood -k 'bloodbound.E217a'
```
Integration is append-only: paste `parts/impl1.blood` before `parts/tests1.blood` at the end of `main.blood`.

## Deferred / risks

- **Host seam (injected, not a stub in the original's sense):** the 96 methods' game queries/mutations (World/Entity lookups, inventory, collisions) are behind `LuabHostReply`; `luab_entity_dispatch` performs registry lookup, argument conversion, wrapper-local validation and return conversion. Wiring to `World`/`Entity` belongs to E217e/E217f.
- **Return kinds 27 `Drawable`/`LuaNullTermWrapper<Maybe<List<Drawable>>>` and 28 `PhysicsMovingCollision`** pass through a host-supplied Lua value until E217f ports `StarLuaGameConverters`.
- **Error payload `typeid(T).name()`** is ABI-dependent, so `luab_conv_error` takes the type name from the caller; callers in `luab_entity_convert_arg` use readable names (`EntityId`, `String`, `Json`, `Maybe<Json>`, `Maybe<String>`, `Maybe<bool>`, `Maybe<size_t>`, `bool`, `size_t`, `int`).
- **Key 0 / >262144 in JSON list mode** (`StarLua.cpp:1403-1471`) is guarded to return failure where the original's unsigned arithmetic is unverified; this is a deliberate divergence boundary, not a claim about the original.
- **Table equality for detached non-handle tables** falls back to structural comparison (model extension; the original always compares VM references).
- **`LuaTableKey` float normalization** uses `i64` bounds; floats outside the exact range fall through to IEEE equality, matching ltable's integer conversion only for in-range values.
- **`luab_f64_fmt`** relies on `std.text.push_f64_shortest` producing shortest Dragonbox digits, then re-lays them out to `fmt 10.0.2`'s rules; verified by boundary vectors above.
- **`luab_jsize`** counts markers + live fields in the non-list branch, matching the C++ `elem_count` increment over `nils` and table entries.

## Next step

- ORC: append the two parts to `main.blood` when claiming E217a (zero collisions on snapshot `e5893950`); run the full suite on integration.
- Next worker wave: E217b (`LuaContext` paths/callbacks/methods/userdata registration, prefix `luac_`) built on `luab_*`; E217f later closes the two deferred return kinds.
