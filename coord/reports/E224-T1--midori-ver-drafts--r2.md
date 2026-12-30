# E224-T1 — midori-ver-drafts — r2

**Verdict: ACCEPT.** The E224a quest descriptor + template value core reproduces its hashes, passes `check` and its 5 targeted tests here, and my independent vector test passes against values read from `StarQuestDescriptor.cpp` / `StarQuestTemplateDatabase.cpp`.

Verified draft: `/tmp/midori/e224a/parts/impl1.blood` (1,437 lines, SHA-256 `bb957bdb…ebc8`) + `tests1.blood` (426 lines, SHA-256 `415ff4e3…3ea7`); probe 118,400 lines (SHA-256 `fa342720…848c`) = `main.blood` snapshot `85b66d6c…3c9e` (116,537 lines) + parts. Hashes match the report; not yet integrated.

## Read
- Original: `game/StarQuestDescriptor.hpp:17-141`; `game/StarQuestDescriptor.cpp:13-322`; `game/StarQuestTemplateDatabase.cpp:10-82`; `game/StarGameTypes.cpp:14-17`; `game/StarItemDescriptor.cpp:18-47,99-112`.
- Blood (probe): `impl1.blood:36-106` (types), `:507-622` (`qst_detail_from_json`), `:1025-1085` (`qst_desc_from_json`), `:1086-…` (`qst_arc_from_json`), `:1215-…` (`qst_template_from_config`), `:1400-…` (`qst_tdb_*`).
- Wiki/reports: `coord/reports/E224-T1--midori-imp-e224--r1.md`, `E224-T1--freecode-rcn-02--r1.md`.

## Comparison
| Item | Original | Blood draft | Result |
|---|---|---|---|
| QuestParamDetail JSON read | `StarQuestDescriptor.cpp:41-86` | `qst_detail_from_json` | Match: item → `{descriptor.name(), descriptor.parameters()}` (count dropped), itemTag/itemList/entity (CI gender)/location (RectD→RectF)/monsterType/npcType/coordinate/json/noDetail. |
| detail/toJson key order + `QuestParam::toJson` setters | `StarQuestDescriptor.cpp:112-180` | `qst_detail_to_json`, `qst_param_to_json` | Match on my independent encodings below and worker tests. |
| `QuestDescriptor::fromJson` / seed draw | `:203-211`: string form; `json.getUInt("seed", Random::randu64())` (default argument always evaluated) | `qst_desc_from_json` `:1025-1085` | Match on my independent vectors (rng 77 → seed 77 next 78; explicit seed 9 still consumes the draw). |
| `QuestArcDescriptor` | `:241-272` | `qst_arc_from_json` | Match per worker tests. |
| `questParamText` / `questParamTags` | `:274-306` | `qst_quest_param_text`/`_tags` | Match: itemList `"<count> <friendlyName>"` joined `", "`. |
| `QuestTemplate` defaults | `StarQuestTemplateDatabase.cpp:10-59` | `qst_template_from_config` `:1215+` | Match on my independent defaults check. |
| `QuestTemplateDatabase` | `:61-82` | `qst_tdb_new/all_ids/quest_template` | Match per worker tests (bucket order via `mon_flat_hash_order`). |
| Param map ordering | `StarFlatHashTable.hpp:343-380`; `StarHasher` | `mon_flat_hash_order` reuse | Match on worker vectors (`four,six,one,five,two,three`). |

## Independent recomputations

My own test `bloodbound.E224a independent vectors` (`/tmp/midori/ver-drafts/e224a/indep_test.blood`), values derived from `StarQuestDescriptor.cpp:41-60,112-180,203-211`, `StarQuestDescriptor.hpp:17-25`, `StarGameTypes.cpp:14-17`, `StarQuestTemplateDatabase.cpp:10-58`:

| Input | Expected (from C++) | Blood actual | Result |
|---|---|---|---|
| `{"type":"item","item":{"name":"bandage","count":7}}` → toJson | item count 1, params `{}`; `{"type":"item","item":{"name":"bandage","count":1,"parameters":{}},"name":null,"portrait":null,"indicator":null}` | equal | pass |
| entity gender `"FEMALE"` / `"male"` | `Some(1)` / `Some(0)` (GenderNames male 0, female 1, CI) | equal | pass |
| coordinate object `{"location":[3,4,5],"planet":2}` | satellite defaults 0; toJson includes `"satellite":0` | equal | pass |
| `QuestDescriptor::fromJson("\"xyz\"")`, rng next 77 | questId/templateId `xyz`, seed 77, rng next 78 | equal | pass |
| `{questId:"q",templateId:"t",parameters:{},seed:9}`, rng next 77 | seed 9, rng still advances to 78 (default arg evaluated) | equal | pass |
| template `{"id":"t"}` | update_delta 10, giver `"questgiver"`, receiver `"questreceiver"`, can_be_abandoned true, ephemeral false, show_in_log true, main_quest false, hide_cross_server false, required_ship_level None, script None, money_range (0,0) | equal | pass |

## Commands

All via the lock wrapper.

| Command | Result |
|---|---|
| worker probe `/tmp/midori/ver-drafts/e224a/probe`: `check probe.blood` | `ok: check`, exit 0 |
| same: `test --engine native probe.blood -k 'bloodbound.E224a'` | `picked=5 executed=5 passed=5 failed=0`, exit 0 |
| `probe_i` (probe + my independent test): `check` + same filter | `check_exit=0`; `picked=6 executed=6 passed=6 failed=0`, exit 0 |

## Deferred / risks
- Non-blocking: documented divergences hold (errors as text, `mon_flat_hash_order` simulation of `FlatHashMap`, `QstRng` counter instead of `Random::randu64`, generic versioning upgrade-failure text, `pfr_rectd`/`celc_from_string` reused wrappers, Logger::error returned as text).
- Draft base is the 116,537-line snapshot; current `main.blood` is 129,204 lines (ORC integrated other waves). Prefix scan on current `main.blood`: `qst_`/`Qst[A-Z]`/`QST_` = 0 hits, `bloodbound.E224a` = 0 hits; safe to append.

## Next step
ORC may append `parts/impl1.blood` + `parts/tests1.blood` to current `main.blood`, run `check`, `-k 'bloodbound.E224a'` (expect 5/5) and the full suite; then E224b.
