# M17e — descriptor versioned diskStore/loadStore (E38)

Source: game/StarItemDescriptor.cpp:44-47 (loadStore), :105-112
(diskStore).

## Ported
- desc_disk_store_v(db, d): content = {name,count,parameters}
  (M17c desc_to_json_spec); wrapped with vdb_make_current(db, "Item",
  content) and vj_to_json — the M06k JSON form {id,version,content,
  subVersions}.
- desc_load_store_v(db, spec, outcomes): vj_from_json, then
  vdb_load(db, vj, "Item", outcomes) (id check, isCurrent shortcut,
  update chain with injected Lua outcomes — M06l), then
  desc_from_json_spec on the resulting content.

The plain desc_disk_store/desc_load_store (M17c, spec round-trip) are
kept unchanged for callers that do not go through the versioning
database.

## Deferred
None beyond the M06l Lua-script injection model.
