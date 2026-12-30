# E224a / M22s — Quest descriptor + template value core

Status: **implemented, awaiting independent verification** (ORC integration r1 2026-12-30). Draft by BLOO-13 (`E224-T1--midori-imp-e224--r1.md`), comment-cleaned by BLOO-20 (`E224-T1--midori-comments--r1.md`), draft-verified ACCEPT by BLOO-19 (`E224-T1--midori-ver-drafts--r2.md`). Report: `coord/reports/E224-T1--orc-impl--r1.md`.

Originals: `game/StarQuestDescriptor.hpp` (17-141), `game/StarQuestDescriptor.cpp` (13-322; DataStream 324-442 deferred), `game/StarQuestTemplateDatabase.hpp` (18-78), `game/StarQuestTemplateDatabase.cpp` (10-82), `core/StarJsonExtra.cpp` (52-57, 92-97, 135-164, 289-294), `core/StarJson.cpp` (181-236, 244-247, 326-332, 426-530, 568-587, 750-754, 864-869), `core/StarVersioningDatabase.cpp` (67-100, 189-198, 200-209, 272-292), `game/StarItemDescriptor.cpp` (18-47, 99-112).

Wave split (E224): E224a (this wave, `qst_*`/`Qst*`/`QST_*`), E224b `qs_*` Quest state/lifecycle, E224c `qm_*` QuestManager, E224d `cmd_*` CommandProcessor, E224e chat bridging (`chato_*`/`chatc_*`/`plint_*`).

## Line map (`main.blood`, 131 052 lines)

| Part | Code | Tests |
|---|---|---|
| `qst_*`/`Qst*`/`QST_*` quest descriptor + template value core | `129206-130637` | 5 blocks `130639-131052` |

## Semantics covered

- Quest item/tag/list, entity/location/monster type/npc type/coordinate, `QuestParamDetail`, `QuestParam` JSON + disk load/store, `questParamDetailFromJson`/`ToJson`, `operator==`.
- `QuestDescriptor`, `QuestArcDescriptor`, `questParamText`, `questParamTags`, `questParamsFromJson`/`DiskLoad`/`ToJson`/`DiskStore`.
- `QuestTemplate` fields/defaults and `QuestTemplateDatabase` (`StarQuestTemplateDatabase.cpp:10-82`).

## Injected / deferred / divergences

- **Deferred**: DataStream operators (`StarQuestDescriptor.cpp:324-442`), E224b–e (quest lifecycle, manager, commands, chat bridge), asset-loaded template files.
- **Injected**: existing `SDesc`/`desc_*` (ItemDescriptor), `VDb`/`VJson`/`vdb_*`/`vj_*` (versioning), `celc_*`, `star_json_*`/`spt_*`, `mon_flat_hash_order`, `ef_ci_eq`.

## Tests

5 blocks `bloodbound.E224a ...`: quest param json; quest params maps text; quest descriptors; quest disk store and load; quest template and database.

## Gates (ORC, 2026-12-30, r1)

| Gate | Result |
|---|---|
| `blood check main.blood` | `ok: check` |
| Targeted `-k 'bloodbound.E224a'` | 5/5 passed |
| Full `blood test --engine native main.blood` | 569/569 passed |
| `blood lint main.blood` | 0 `: error lint`, 35 715 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 131 052 lines, SHA256 `6c9e5596f78d6d39b44c0a60df9f45487ff6c9d52831711b9331db0aabbdbe34`.

## Verification

- Draft verification: `coord/reports/E224-T1--midori-ver-drafts--r2.md` (ACCEPT, 0 blockers).
- Independent wave verification: pending.
