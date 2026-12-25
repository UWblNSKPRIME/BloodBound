# M19c Lua JSON containers + keyed tables (E48)

Sources: core/StarLua.cpp:137-207 (LuaConverter<Json>,
LuaConverter<JsonObject>, LuaConverter<JsonArray>),
:1351-1373 insertJsonMetatable (__nils/__newindex/__typehint 1=array,
2=object), :1375-1401 jsonContainerToTable (null entries recorded in
__nils via __newindex, never rawSet), :1403-1471 tableToJsonContainer
(__nils int/string entries become Json null, failedConversion -> nullopt,
interpretAsList = stringEntries empty && (typeHint == 1 ||
(typeHint != 2 && !intEntries.empty() && maxKey == size))).

## Ported model
LuaKV { keys, vals, nil_keys, typehint, has_mt } over the M19 LuaVal
scalars — a keyed table next to the array-only M19 LuaVal table.
- lkv_raw_set / lkv_insert_json_mt / lkv_newindex: raw assignment,
  metatable insertion (typehint), and __newindex nil-tracking (setting
  nil enters the key in __nils; setting a value removes it).
- lua_json_container_to_table: List -> typehint 1, Object -> typehint 2;
  null members go through lkv_newindex (recorded, not stored as values
  via raw set), others raw-set. Empty/other inputs -> empty LuaKV.
- lkv_table_to_json: nil int-keys -> Null list slots, nil string-keys ->
  Null object members; non-scalar values and non-int/string keys -> None
  (failedConversion). interpretAsList per cpp:1453-1457; empty table
  without hints is an Object (maxKey check requires non-empty int
  entries) — matches original.
- lua_to_json_value: LuaConverter<Json>::to scalars (nil/bool/int/float/
  string) + table via lkv_table_to_json.

## Deferred (unchanged)
LuaEngine/GC/hooks/userdata/callbacks/RpcPromise runtime itself.
