# E224-T1 — orc-impl — r1 (E224a: Quest descriptor + template value core)

**Verdict: WIP (implementation report).** Wave E224a integrated from the BLOO-13 draft (comment-cleaned by BLOO-20, draft-verified ACCEPT by BLOO-19): 5 test blocks, gates green on snapshot `6c9e5596…`. Independent wave verification pending.

## Read

- Reports: `coord/reports/E224-T1--midori-imp-e224--r1.md`, `coord/reports/E224-T1--midori-comments--r1.md`, `coord/reports/E224-T1--midori-ver-drafts--r2.md`, `coord/reports/E224-T1--freecode-rcn-02--r1.md`.
- Parts: `/tmp/midori/comments/e224a/parts/impl1.blood`, `tests1.blood`.
- Wiki: `wiki/m22s-quest-descriptor.md` (new).

## What shipped

- `main.blood:129206-130637` — `qst_*`/`Qst*`/`QST_*` quest descriptor + template value core: QuestItem/Tag/List, entity/location/monster type/npc type/coordinate, QuestParamDetail, QuestParam JSON + disk load/store, QuestDescriptor, QuestArcDescriptor, questParamText/Tags, questParamsFrom/To*, QuestTemplate fields/defaults and QuestTemplateDatabase.
- `main.blood:130639-131052` — 5 test blocks `bloodbound.E224a ...`.

## Commands (lock wrapper, 0.0.23)

| Command | Result |
|---|---|
| `blood check main.blood` | `ok: check`, exit 0 |
| `blood test --engine native main.blood -k 'bloodbound.E224a'` | 5/5 passed |
| `blood test --engine native main.blood` | 569/569 passed |
| `blood lint main.blood` | 0 `: error lint`, 35 715 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 131 052 lines, SHA256 `6c9e5596f78d6d39b44c0a60df9f45487ff6c9d52831711b9331db0aabbdbe34`.

## Same commit

- E217a and E221a wiki pages updated with their draft-verifier reports (`E217-T1--midori-ver-drafts--r2.md`, `E221-T1--midori-ver-drafts--r2.md`, both ACCEPT) that landed after their wave commits.

## Deferred

DataStream operators (`StarQuestDescriptor.cpp:324-442`), E224b–e (quest lifecycle, QuestManager, CommandProcessor, chat bridge), asset-loaded template files.

## Next step

Independent wave verification; next waves E225a, E226, E227a, E218 deferred, E216f.
