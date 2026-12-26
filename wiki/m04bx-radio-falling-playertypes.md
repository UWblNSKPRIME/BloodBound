# E192/M04bx — RadioMessageDatabase + FallingBlocksAgent + PlayerTypes models

Originals (read in full):
- `OpenStarbound/source/game/StarRadioMessageDatabase.hpp` (45) + `.cpp` (83).
- `OpenStarbound/source/game/StarFallingBlocksAgent.hpp` (48) + `.cpp` (81).
- `OpenStarbound/source/game/StarPlayerTypes.hpp` (59) + `.cpp` (71).

## RadioMessageDatabase (radiotype_*, RadioMsgM, radiomsg_*, radiodb_*)

- `radiotype_*`: Generic=0 "generic", Mission=1 "mission", Quest=2 "quest", Tutorial=3 "tutorial".
- `RadioMsgM`: id/type/unique/important/text/sender/portrait/frames + f32 portraitSpeed/textSpeed/persistTime + chatterSound + species pairs `Vec<(str, RadioMsgSub)>`.
- `radiomsg_create(db, config, message_id, defaults, recursive)`: string config → `radiodb_find` lookup (two identical branches recursive/non-recursive — harmless redundancy, flag if challenged); object → `star_json_merge(defaults, config)`, messageId (param ?? merged) empty → `"Custom radio messages must specify a messageId!"`, `portraitFrames<=0` → `"Invalid portraitFrames {n} in radio message config!"` (via `num_i64_str`). Mission `unique` reads RAW config `getBool("unique", false)` (cpp:52-53); other types merged-required (missing → false model).
- Species: BOTH `speciesAiMessage` (cpp:67-68) AND `speciesMessage` (cpp:69-70) loops write into `species_message` — upstream BUG preserved: ai-map never populated, speciesMessage overwrites per key. Test asserts single entry `"SP-apex"`. Merger = chained erases `jp_obj_erase(jp_obj_erase(config,"speciesAiMessage"),"speciesMessage")` — merge-of-erases leaked the key downward (stack overflow).
- `radiodb_register_file(db, file_json, path, defaults)`: iterates `.Object{keys,values}`; dup → wrapped `"Error loading radiomessages file {f}: Duplicate radiomessage {n} in file {f}"`; create-fail same wrap. `radiodb_error(name)` = `"Unknown radio message {name}"`.

## FallingBlocksAgent (FallingM, falling_*)

- Types Immovable=0/Falling=1/Cascading=2/Open=3 injected as parallel outcome arrays per processing order; facade (blockType/moveBlock) and RandomSource shuffle/randb/randf are injected outcome arrays — no live World.
- `falling_visit_region` adds x∈[x0-1..x1], y∈[y0..y1] deduped; `falling_visit_location` = 1-cell region → 2 cells (test oracle corrected 4→2). `falling_sort_by_y` stable insertion by y asc (cpp:22-24 after injected shuffle).
- Falling moves below if Open; Cascading below else randb(once per cascading-not-below cell) picks left/right when both Open else the open one; move → roll `randf < probability` adds 3 cells above to extra_processing, then visitLocation(pos)+visitLocation(dst) appended to next pending. NOTE: extra_processing is RETURNED separately, not fed back into same-pass processing (upstream adds to `processing` set mid-pass) — documented divergence risk, test only checks moves.

## PlayerTypes (pmode_*, pbusy_*, PlayerModeCfgM, ShipUpM, shipup_*)

- `pmode_*` Casual=0/Survival=1/Hardcore=2; `pbusy_*` None=0/Chatting=1/Menu=2.
- `pmodecfg_from_json`: Null→{} via `gtype_empty_obj()`; hunger default TRUE (cpp), beamUnderground false, revive 0, `deathDropItemTypes` List→drop_kind=1+list else drop_kind=0+string, default `"none"`, permadeath false.
- `shipup_from_json`: shipLevel/maxFuel/crewSize via getUInt, shipSpeed getUInt→f32, fuelEfficiency default 1.0f32 (Null/missing), capabilities via `gtype_json_str_list`. `shipup_to_json` via `from_i64`/`from_f64` (cpp:12-20).
- `shipup_apply` (cpp:54-62): maxes shipLevel/crewSize but ASSIGNS maxFuel/fuelEfficiency/shipSpeed; capabilities addAll-dedup only if key present. No ds operators in cpp (declared hpp:55-56 only). `shipup_eq` full tie incl. set-equality of capabilities.

Gate: 255/255 native, check ok, build ok, audit 29 names 0 unref.
