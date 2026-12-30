# E224-T1 — midori-imp-e224 — r1

**Draft (IMP, sandbox).** E224a "Quest descriptor + template value core" is drafted and green in the probe (`ok: check`; targeted 5/5; full probe suite 503/503). It is **not** integrated: ORC owns `main.blood`, the wiki and any commit.

## Read
- Original: `game/StarQuestDescriptor.hpp:17-141`; `game/StarQuestDescriptor.cpp:13-322` (implementation) and `:324-442` (DataStream operators, Deferred); `game/StarQuestTemplateDatabase.hpp:18-78`; `game/StarQuestTemplateDatabase.cpp:10-82`; `core/StarJsonExtra.cpp:52-57, 92-97, 135-164, 289-294`; `core/StarJson.cpp:181-236, 244-247, 326-332, 426-530, 568-587, 750-754, 864-869`; `core/StarVersioningDatabase.cpp:67-100, 189-198, 200-209, 272-292`; `game/StarItemDescriptor.cpp:18-47, 99-112`; `game/StarGameTypes.cpp:14-17`, `game/StarGameTypes.hpp:43-47`; `game/StarItemDatabase.cpp:226-243, 513-543` (`itemShared`/`tryCreateItem` null/catch behaviour); `core/StarMaybe.hpp:224-243, 273-303`; `core/StarFlatHashTable.hpp:343-380, 507-544`; `core/StarMap.hpp:108-134, 266-272`; `core/StarRect.hpp:194, 826-827`; `core/StarJson.hpp:18` (JsonObject = StringMap = FlatHashMap).
- Blood: `main.blood` read for reuse only: `SDesc`/`desc_*` (3084-3119, 6532-6610), `VDb`/`VJson`/`vdb_*`/`vj_*`/`vdb_make_current`/`vdb_update` (15517-16920), `celc_*` (44379-44465), `pfr_rectd`/`pfr_vec2d` (58300-58420), `star_json_*`/`spt_*`/`liq_key_*` (7610-7900, 54406-54540, 55432-55503), `mon_flat_hash_order` (86500), `ef_ci_eq`, `oj_jv_*`/`jp_obj_set`/`sc_obj_pairs`/`empty_json_obj`. No E224 (`qst_`) code exists in `main.blood`.
- Wiki/reports: `wiki/m04b3-chatprocessor.md`, `wiki/m22q-chat-packets.md`, `coord/reports/E224-T1--freecode-rcn-02--r1.md` (recon; used for the wave split and seam list, cross-checked against the C++).
- Parts: `/tmp/midori/e224a/parts/impl1.blood` (1437 lines, 67 261 B, 101 declarations: `qst_*` functions, `Qst*` structs, `QST_*` constants) and `/tmp/midori/e224a/parts/tests1.blood` (426 lines, 47 009 B, 5 test blocks `bloodbound.E224a …`).
- Probe: `/tmp/midori/e224a/probe/` (`probe.blood` = `main.blood` snapshot 116 536 lines, sha256 `8eb87e9d56edba31fb9728585f0418a7b433a9a3e2343e955a9677e745f217ac` + `impl1.blood` + `tests1.blood`; `package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from `BloodBound`). `main.blood` has since advanced to 119 297 lines (sha256 `e58939501587267b25cf9f7e9c06033de06c741fee7722b74dae11495da47af2`); the prefix is untouched by E224a, so ORC can append the two parts to current `main.blood`.

## Wave split (E224)

| Wave | Original area (file:line) | Blood prefix | Test prefix | Deps |
|---|---|---|---|---|
| **E224a** (this draft) | `StarQuestDescriptor.hpp/.cpp:13-322` (QuestItem/Tag/List, QuestEntity/Location/MonsterType/NpcType/Coordinate, QuestParamDetail, QuestParam, QuestDescriptor, QuestArcDescriptor, questParamText/Tags, questParamsFrom/To*); `StarQuestTemplateDatabase.hpp/.cpp:10-82` (QuestTemplate fields/defaults, QuestTemplateDatabase) | `qst_*`, `QstRng`/`QstParam`/`QstDesc`/`QstArcDesc`/`QstTemplate`/`QstTemplateDb`, `QST_*` | `bloodbound.E224a` | E38 `VDb`, E174 `celc_*`, M06c `star_json_*`/`spt_*`, E220f `mon_flat_hash_order`, E186 `ef_ci_eq`, M17c `SDesc`/`desc_*` |
| **E224b** | `StarQuests.hpp:24-35` (QuestState + names), `StarQuests.cpp:37-315, 318-568, 565-604, 605-745, 734-781` (Quest ctor, diskStore/load, offer/decline/cancel/start/complete/fail/abandon, init/uninit/update/receiveMessage/interact, customIndicator, addReward, createPreviewQuest, callbacks table) | `qs_*`, `QsQuest`, `QsState` | `bloodbound.E224b` | E224a; Player/World seams (inventory, ship level, worldId, serverUuid), `ItemDatabase` seam |
| **E224c** | `StarQuestManager.hpp/.cpp:11-442` (readQuests, diskLoad/Store, init/uninit, canStart, offer, predicates, tracking `setAsTracked`, lists, getQuestIndicator, interestingObjects, receiveMessage, update, startInitialQuests, questValidOnServer) | `qm_*`, `QmManager` | `bloodbound.E224c` | E224b; `quests.config` / templates / entity seams |
| **E224d** | `StarCommandProcessor.hpp/.cpp:1-1120` (adminCheck 1081-1094, localCheck 1096-1104, playerCidFromCommand 980-1002, 40-handler dispatch table 1004-1057, per-command texts, handleCommand 1059-1079, Lua fallback) | `cmd_*`, `CmdProc`, `CmdCtx` | `bloodbound.E224d` | E149 `shp_tokenize`, E200 `chatcp_*`; Universe capability seam |
| **E224e** | `StarUniverseServer.cpp:98-100, 647, 768, 793-800, 1024, 1040, 1288-1348, 2297, 2502, 2524-2525` (chat handler bridge, processChat/override, channel membership, pending→packets), `StarUniverseClient.cpp:378-388, 395-408, 634-645, 1001-1002, 1105-1113, 1198-1205` (sendChat, pullChatMessages, local echo), `StarPlayer.cpp:819-887, 1526-1563` (receiveMessage chain, interactWithEntity quest flow), `server/StarServerRconClient.cpp:32-46` | `chato_*` / `chatc_*` / `plint_*` | `bloodbound.E224e` | E200, E95, E224a–d; live server/client/message seams |

E224a first because every other wave consumes its value types (`Quest::Quest` uses `QuestArcDescriptor`/`QuestParam`, `QuestManager::canStart/readQuests` use arcs/templates, `Player::interactWithEntity` uses `offeredQuests` → `QuestArcDescriptor::fromJson`), it needs no live server/client/Lua, and all its external dependencies already exist in `main.blood` as value cores — so it is the only wave that can be fully drafted and verified without inventing seams.

## Comparison
| Item | Original | Blood | Result |
|---|---|---|---|
| QuestParamDetail JSON types (`item`, `itemTag`, `itemList`, `entity`, `location`, `monsterType`, `npcType`, `coordinate`, `json`, `noDetail`) | `StarQuestDescriptor.cpp:41-86` | `qst_detail_from_json` (impl1.blood:507-622) | Match; unknown type → `Invalid QuestParam type <t>` |
| `QuestParam::fromJson/diskLoad` name/portrait/indicator | `StarQuestDescriptor.cpp:88-110` | `qst_param_from_json` / `qst_param_disk_load` | Match; `optString`/`opt` semantics (missing key or null → None; present non-string throws through `ptr`) |
| `questParamDetailToJson` per-type key order/fields | `StarQuestDescriptor.cpp:112-170` | `qst_detail_to_json` | Match; item → `ItemDescriptor(name, 1, params).toJson()`; entity gender via `GenderNames.getRight`; json → raw `.set("type","json")` |
| `QuestParam::toJson/diskStore` | `StarQuestDescriptor.cpp:172-197` | `qst_param_to_json` / `qst_param_disk_store` | Match; diskStore item/itemList use `ItemDescriptor::diskStore` versioned "Item" envelope |
| `QuestParam::operator==` | `StarQuestDescriptor.cpp:199-201` | `qst_param_eq` / `qst_detail_eq` | Match (Json equality uses `star_json_equal`, numeric int/float equality per `StarJson.cpp:49-71`) |
| `QuestDescriptor` fromJson/toJson/diskLoad/diskStore/== | `StarQuestDescriptor.cpp:203-239` | `qst_desc_from_json` / `qst_desc_to_json` / `qst_desc_disk_load` / `qst_desc_disk_store` / `qst_desc_eq` | Match; `Random::randu64()` always evaluated (one draw per call) even when `seed` present |
| `QuestArcDescriptor` fromJson/toJson/diskLoad/diskStore/== | `StarQuestDescriptor.cpp:241-272` | `qst_arc_from_json` / `qst_arc_to_json` / `qst_arc_disk_load` / `qst_arc_disk_store` / `qst_arc_eq` | Match; non-object or object without `"quests"` → single-descriptor arc with empty `stagehandUniqueId` |
| `questParamText`, `questParamTags` | `StarQuestDescriptor.cpp:274-306` | `qst_quest_param_text`, `qst_quest_param_tags` | Match with injected `Vec<(SDesc,str)>` friendly-name table (name+parameters match) |
| `questParamsFromJson/DiskLoad/ToJson/DiskStore` | `StarQuestDescriptor.cpp:308-322` | `qst_params_*` | Match; map order = `mon_flat_hash_order` (FlatHashMap simulation, `StarFlatHashTable.hpp:343-380,507-544`; String hash `StarHasher` = `h*101+c` `StarHash.hpp:19-35`) |
| `QuestTemplate` ctor fields/defaults | `StarQuestTemplateDatabase.cpp:10-59` | `qst_template_from_config` | Match; every `get*` default matches (`canBeAbandoned` true, `ephemeral` false, `showInLog`/`show*Dialog` true, `mainQuest`/`hideCrossServer` false, `questGiverIndicator` "questgiver", `questReceiverIndicator` "questreceiver", `updateDelta` 10) |
| `QuestTemplate` typing/quirks | `StarQuestTemplateDatabase.hpp:18-62`; `StarJson.cpp:464-468, 505-524` | `qst_template_from_config` | Match: `moneyRange` uses `Json::get(key,def)` → present null throws `jsonToVec2U` message; `prerequisites` present null → `jsonToStringList` throws; `rewards`/`rewardParameters`/`requiredItems`/`parameters`/`scriptConfig` use typed getters (null → default); `requiredShipLevel` optUInt; `guiConfigs` `opt` |
| `QuestTemplateDatabase` ctor/allQuestTemplateIds/questTemplate | `StarQuestTemplateDatabase.cpp:61-82` | `qst_tdb_new` / `qst_tdb_all_ids` / `qst_tdb_quest_template` | Match; duplicate → `Duplicate quest template '<id>'` (scanned in input order); missing → None + log text `No quest template found for id '<id>'`; ids in map bucket order |
| `VersionedJson::fromJson`/`loadVersionedJson` for QuestDescriptor/QuestArcDescriptor/Item | `StarVersioningDatabase.cpp:67-100, 189-198, 200-209, 272-292` | `qst_vj_from_json` / `qst_vload` / `qst_item_load_store` | Match on identifier mismatch, unregistered id (`Key '<id>' not found in Map::get()`), newer-version, older/upgrade-failure messages, `InvalidMaybeAccessException` for missing id/version/content, current-version fast path, Lua upgrade outcomes via `VDb` |
| `ItemDescriptor(Json)`/`toJson`/`diskStore`/`loadStore` | `StarItemDescriptor.cpp:18-47, 99-112` | `qst_item_from_json` / `qst_item_to_json` / `qst_item_disk_store` / `qst_item_load_store` | Match strictly (contains("name") → getString even when value null; count default only on missing/null; `data` default evaluated before `parameters`; list form index defaults; string form count 1) |
| `CelestialCoordinate(Json)` / `jsonToVec3I` | `StarCelestialCoordinate.cpp:17-49`; `StarJsonExtra.cpp:92-97` | `qst_celc_from_json` | Match via `celc_from_string` (string id) and object form; non-string/object/null → `Improper variant type <t> trying to convert to SystemCoordinate` |
| `jsonToVec2U`, `jsonToRectF`, `jsonToStringList` | `StarJsonExtra.cpp:52-57, 135-164, 289-294` | `qst_json_to_vec2u`, `qst_rectf_round` (via `pfr_rectd`), `qst_json_to_string_list` | Match; the original typo "jsonToVec2I" in the Vec2U error text is reproduced |
| `Json::set`/`get*`/`opt*`/`contains` strictness | `StarJson.cpp:220-236, 326-332, 426-530, 568-587` | `spt_key_get`, `spt_key_get_or`, `qst_get_*`, `qst_opt_*`, `qst_to_bool`, `qst_to_uint` | Match incl. `Cannot call get with key on Json type <t>, must be Object type`, `No such key in Json::get("<k>")`, `Cannot convert from <t> to string`, `Improper conversion to <x> from <t>` |
| `Maybe::operator*`/`get` | `StarMaybe.hpp:224-243, 273-279` | `qst_vj_from_json` returns `InvalidMaybeAccessException` when id/version/content are missing | Match (single missing field → error text) |

**Documented divergences (honest list)**
- **Errors as text**: upstream throws (`StarException`/`JsonException`/`MapException`/`InvalidMaybeAccessException`); the model returns the message as the last `str` of each result tuple, `""` on success.
- **JsonObject key order**: upstream `JsonObject = StringMap = FlatHashMap` iterates in unspecified hash order. Output objects produced by `qst_obj` follow the source initializer order (same convention as `mon_*`/`npc_*` blocks); input `JsonObject` iteration (params maps, template `parameters`) and output `StringMap` key order are simulated with `mon_flat_hash_order` (same `FlatHashTable` insert/swap algorithm as `StarFlatHashTable.hpp:343-380`, verified against the E220f vectors `world` o1..o7).
- **Versioning upgrade failure text**: `vdb_update` (E38) returns `None` on any script failure; `qst_vload` reports the generic `Could not bring VersionedJson with identifier '<id>' and version <v> forward to current version of Just (<t>), best version was <v>` instead of distinguishing partial sub-script progress or "returned null" (Deferred exact texts).
- **`pfr_rectd` wrapper text**: reused E220e helper wraps inner errors as `Inner position not well formed in jsonToRectD: <inner>`; upstream `outputException(e, true)` would prefix the exception type (`(JsonException) `) — inner cause text differs by style only; outer `Json not an array…` / `Json not an array of proper size…` / `Improper conversion to double from …` texts match.
- **`celc_from_string`**: reused E174 helper collapses the string-parse failure to `Error parsing CelestialCoordinate from '<id>'` (upstream adds a `Caused by` chain; outer text matches).
- **Random**: `Random::randu64()` is replaced by `QstRng { next }` — a deterministic counter that returns the current value and advances by one (called once per descriptor from/to variant, before `getUInt`, even when `"seed"` is present, as in C++ argument evaluation).
- **`Logger::error`**: the missing-template log is returned to the caller as a string rather than written.

## Independent recomputations
| Input | Expected | Blood actual | Method |
|---|---|---|---|
| `{"type":"item","item":{"name":"bandage","count":2}}` | item `bandage`, descriptor count **1**, params `{}`; toJson `{"type":"item","item":{"name":"bandage","count":1,"parameters":{}},"name":null,"portrait":null,"indicator":null}` | same | Hand from `StarQuestDescriptor.cpp:43-45, 113-116, 172-177` + `StarItemDescriptor.cpp:17-19, 99-112` (count dropped by `QuestItem::descriptor()`) |
| `{"type":"entity","gender":"Female"}` → `Some(1)`; toJson `"female"`; `"MALE"` → `Some(0)` | case-insensitive `GenderNames` (`StarGameTypes.cpp:14-17`, `StarBiMap.hpp:218-221`, `StarString.hpp` CI hash/compare) | same | Hand |
| `location` region `[0.1,2.0000002,3.3,-4.7]` | `[0.10000000149011612, 2.000000238418579, 3.299999952316284, -4.699999809265137]` (f32 narrowing) | same | Python `struct.pack('<f')` recomputation of the C++ `RectF(RectD)` conversion (`StarJsonExtra.cpp:158-164`, `StarRect.hpp:338-341`) |
| `coordinate` `"1:2:3:4:5"` | `{"location":[1,2,3],"planet":4,"satellite":5}` | same | Hand from `StarCelestialCoordinate.cpp:17-49, 111-119` |
| `{"quests":["a","b"],"stagehandUniqueId":"sh"}` with rng 10 | seeds 10, 11; next 12; `stagehandUniqueId` "sh" | same | Hand: one `randu64()` per `QuestDescriptor::fromJson` (`StarQuestDescriptor.cpp:205`), `getString`/`getUInt` don't draw |
| `{"seed":5}` with rng 42 | seed 5, next 43 | same | Hand: `json.getUInt("seed", Random::randu64())` evaluates the default argument (`StarQuestDescriptor.cpp:210`) |
| `{"seed":-1}` | `toUInt` of int64 −1 → `18446744073709551615u64`; toJson `${seed}` = `-1` | same | Hand: `StarJson.cpp:210-217`, `Json(unsigned long long)` stores int64 (`StarJson.cpp:149-151`) |
| params `{"b":{…},"a":{…}}` | iteration order a, b; parsed map insertion a,b; toJson keys a,b | same | Python replica of `FlatHashTable` insert/swap (`StarFlatHashTable.hpp:343-380`), cross-checked with `mon_flat_hash_order(["one".."six"]) == ["four","six","one","five","two","three"]` |
| six template ids `one,two,three,four,five,six` | bucket order `four, six, one, five, two, three` | same | Same Python replica |
| `itemList` `[bandage×1, apple×3]` + friendly names | `"1 Bandage, 3 Apple"` | same | Hand from `StarQuestDescriptor.cpp:284-290` (`strf("{} {}", count, friendlyName)`, `.join(", ")`; `count()` from `ItemDescriptor::count`) |
| template defaults from `{"id":"t"}` | 30+ defaults (see test 5) | same | Hand from `StarQuestTemplateDatabase.cpp:12-58` |
| template `moneyRange:[-1,4294967296]`, `updateDelta:4294967297`, `requiredShipLevel:-1` | `(4294967295u32, 0u32)`, `1u32`, `Some(4294967295u32)` | same | Hand: `Vec2U` unsigned wrap of `(uint64_t)int64_t` (`StarVector.hpp`, `StarJson.cpp:213-215`), `(unsigned)` truncation; Python mask |
| template `prerequisites:null` | `Improper conversion to JsonArray from null` | same | Hand: `Json::get(key, def)` returns present null (`StarJson.cpp:464-468`), `jsonToStringList` → `iterateArray()` → `arrayPtr()` (`StarJson.cpp:244-247`) |
| template `parameters` `{"b":…,"a":…}` | `parameter_types` keys a,b (input bucket order then map bucket order) | same | Python replica |
| `ItemDescriptor` spec `{"name":null,"item":"x"}` | `Cannot convert from null to string` | same | Hand: `spec.contains("name")` true → `getString("name")` → `toString()` (`StarItemDescriptor.cpp:23-27`, `StarJson.cpp:452-454, 220-224`) |
| descriptor diskStore with `Item` 1 | `{"id":"QuestDescriptor","version":1,"content":{...},"subVersions":{}}`; item envelope `{"id":"Item","version":1,"content":{"name":"bandage","count":1,"parameters":{"a":1}},"subVersions":{}}` | same | Hand from `StarVersioningDatabase.cpp:67-77, 189-192`, `StarItemDescriptor.cpp:99-105` |
| diskLoad with `version:2` (current 1) | `VersionedJson with identifier 'QuestDescriptor' and version 2 is newer than current version of Just (1), cannot load` | same | Hand: `StarVersioningDatabase.cpp:272-276` (`Maybe<VersionNumber>` output `Just (…)` per the E220d/E38 convention) |
| diskLoad with missing `id` | `InvalidMaybeAccessException` | same | Hand: `*id` on empty Maybe (`StarVersioningDatabase.cpp:83-90`, `StarMaybe.hpp:273-279`) |
| `questTemplate("zz")` on db | None + `No quest template found for id 'zz'` | same | Hand: `StarQuestTemplateDatabase.cpp:76-82` |

## Commands
Probe assembled from the snapshot (prefix sha256 `8eb87e9d…`); every heavy command via the lock wrapper:

```bash
cd /tmp/midori/e224a/probe
cp /d/Projects/BloodStarBound/BloodBound/main.blood probe.blood
cat /tmp/midori/e224a/parts/impl1.blood >> probe.blood
cat /tmp/midori/e224a/parts/tests1.blood >> probe.blood
B="/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe"
W=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
bash $W "$B" check probe.blood
bash $W "$B" test --engine native probe.blood -k 'bloodbound.E224a'
bash $W "$B" test --engine native probe.blood
```

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check` (16.3 s) |
| targeted `blood test --engine native probe.blood -k 'bloodbound.E224a'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` (72.4 s) |
| full `blood test --engine native probe.blood` | `ok listed=0 picked=503 executed=503 passed=503 failed=0 skipped=0 refused=0` (522.7 s) — 498 pre-existing + 5 new E224a, no regressions |
| name collision check `grep -c -E 'qst_|Qst|QST_|bloodbound\.E224a' main.blood` | `0` (checked against both the 116 536-line snapshot and current 119 297-line `main.blood`) |
| `diff <(head -n 116536 probe.blood) main.blood` | main advanced after the snapshot (E220h blocks at 116 538+); probe prefix equals the snapshot main.blood |

## Deferred / seams
- **Injected seams** (with the reason): `QstRng` for `Random::randu64()` (global RNG not portable — E224a uses an explicit counter so every draw is visible in tests); `Vec<(SDesc, str)>` friendly-name table for `ItemDatabase::itemShared(...)->friendlyName()` (live `ItemDatabase` is Player/items scope, not modelled); `Vec<std.json.Value>` config list for `assets->scanExtension("questtemplate")`/`assets->json` (no `*.questtemplate` files in the tree); `VDb` outcomes for Lua versioning update scripts (existing E38 seam); `Logger::error` text returned to the caller.
- **Deferred (no W1 consumer / missing subsystem)**:
  - `StarQuestDescriptor.cpp:324-442` DataStream operators `>>`/`<<` for the quest types — not consumed by the E224a contract and depend on the DataStream layer; port with E224b/c when disk transport is needed.
  - Lua callbacks (`makeQuestCallbacks`, `StarQuests.cpp:605-710`) — Lua bindings out of scope; the script operation surface is modelled as explicit functions in E224b.
  - Real `QuestTemplateDatabase()` asset scan (files absent in this tree), live `ItemDatabase`/`Item` construction, `quests.config` values (`trackedCustomIndicator` etc.), `VersioningDatabase` Lua script loading (already injected via `VDb`), `Logger::error` sink.
  - `questParamText` parameter-example generation and `createPreviewQuest` are E224b.
  - Client/server chat and quest integration are E224d/E224e (this wave is the value core only).
- **Risks for ORC integration**:
  - The parts assume `main.blood` helpers at their snapshot names/lines: `SDesc`, `desc_is_null`, `desc_params_obj`, `desc_new`, `desc_equal`, `liq_key_int`, `liq_idx_obj`, `liq_idx_int`, `spt_key_get`, `spt_key_get_or`, `spt_key_or`, `spt_to_string`, `spt_to_object`, `spt_to_array`, `spt_to_int`, `spt_to_uint`, `spt_key_object`, `spt_key_uint`, `spt_arr2_f64`, `spt_empty_arr`, `star_json_*` (opt helpers), `pfr_rectd`, `celc_*`, `vdb_new/vdb_add_script/vdb_make_current/vdb_update/vdb_is_current/vj_map_get/vj_to_json`, `mon_flat_hash_order`, `ef_ci_eq`, `oj_jv_*`, `jp_obj_set`, `sc_obj_pairs`, `empty_json_obj`. If any are renamed by an in-flight wave, ORC renames at append time.
  - `qst_item_from_json` intentionally duplicates the strict `ItemDescriptor(Json)` semantics instead of reusing the lenient `liq_itemdrop_from_json` helper (that helper collapses some type errors); keep both.
  - `qst_param_disk_store`/`qst_desc_disk_store`/`qst_arc_disk_store` require `VDb.current` to contain `"Item"`, `"QuestDescriptor"`, `"QuestArcDescriptor"`; a missing id returns `Key '<id>' not found in Map::get()` (tested).
  - Output `JsonObject` key order is initializer order, while input iteration is `mon_flat_hash_order`; tests assert the encoded order, so any formatting change to `std.json.Value.encode` (float rendering, key order) must be re-checked by the verifier.
  - The `ItemDescriptor` `count` (int64) is stored in `SDesc.count` as `u64`; the field type matches the existing `SDesc` (`count: u64`), so a negative count wraps via `to_u64` as in C++.

## Next step
1. ORC: claim E224a, append `/tmp/midori/e224a/parts/impl1.blood` then `/tmp/midori/e224a/parts/tests1.blood` to current `main.blood`, run `blood check main.blood` + `blood test --engine native main.blood -k 'bloodbound.E224a'` + full suite; add the `wiki/m22c-quests.md` page.
2. Assign an independent verifier (not the author) for E224a against `StarQuestDescriptor.cpp:13-322` + `StarQuestTemplateDatabase.cpp:10-82` with recomputation of the vectors above (especially the bucket-order and f32-narrowing rows).
3. Then start E224b (Quest state machine) on the E224a types.
