# E122 M19l: Json converter wrappers + jcont ops

## Sources read (original)
- `OpenStarbound/source/core/StarLua.cpp:137-173` LuaConverter<Json>::from (Null->Nil, Float->LuaFloat, Bool, Int, String via createString, containers via jsonContainerToTable) and ::to (Nil->Json(), bool/int/float/string direct, table->tableToJsonContainer, else None).
- `OpenStarbound/source/core/StarLua.cpp:175-207` LuaConverter<JsonObject>::to (Object ok; empty Array -> empty Object; else None) and LuaConverter<JsonArray>::to (symmetric).
- `OpenStarbound/source/core/StarLua.cpp:1351-1401` insertJsonMetatable (__nils/__newindex/__typehint metatable) and jsonContainerToTable (throws on improper type; Null entries go to __nils).
- `OpenStarbound/source/core/StarLua.cpp:1403-1471` tableToJsonContainer: __typehint/__nils from metatable, per-entry conversion failure -> None, interpretAsList rule (no string entries and (typehint==1 or (typehint!=2 and last int key == count))).
- `OpenStarbound/source/core/StarLua.cpp:1473-1497` jarrayCreate/jobjectCreate/jarray/jobject (retag existing table metatable or fresh empty container table).
- `OpenStarbound/source/core/StarLua.cpp:1500-1563` jcontRemove (clear __nils entry, rawSet Nil), jcontSize (hintList when typehint==1 and all keys int>=0; highestIndex vs elemCount), jcontResize (set int entries > target to Nil in __nils and table, then re-set target slot).
- `OpenStarbound/source/core/StarLua.cpp:1565-1579` asInteger: LuaInt direct; LuaFloat only when exactly integral; string branch commented out in original.

## Port
- The container cores were already ported in E48/M19c (`lua_json_container_to_table`, `lkv_table_to_json` with the interpretAsList rule, `lua_json_to_lua`, `ljv` metatable fields). E122 adds the missing wrapper layer:
- `ljv_as_integer` mirrors asInteger exactly (int direct, float exact-integral only).
- `ljv_to` mirrors LuaConverter<Json>::to (Nil/scalars direct via `lkv_scalar_to_json`, table via `lkv_table_to_json`, function -> None).
- `ljv_obj_to`/`ljv_arr_to` mirror the JsonObject/JsonArray::to empty-cross rules.
- `ljv_jarray_create`/`ljv_jobject_create`/`ljv_jarray`/`ljv_jobject` mirror the create/retag helpers over LuaKV typehint+has_mt.
- `ljv_remove`/`ljv_size`/`ljv_resize` mirror jcontRemove/jcontSize/jcontResize over LuaKV (nil_keys model the __nils table).

## Test
`test "E122 json converter wrappers and jcont"` - asInteger matrix, ljv_to scalars/function-None, create/retag typehints, obj/arr empty-cross both ways + non-container None, size with hintList, resize dropping past-target entries, remove leaving Nil, round-trip through lkv_table_to_json.

Gate: 185/185 tests, blood check, release build, priv-fn audit 0 unreferenced.
