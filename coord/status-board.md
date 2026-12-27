# BloodBound — status board

Обновлено (UTC): 2026-12-27T09:50:57Z
Ветка: `main` · HEAD: `88a5665` (E206/M04b9) поверх `78b35f8` (coord), `04313a8` (E205/M04b8), `f5928c7` (coord), `223b594` (E204/M04b7), `20507ac` (E203/M04b6), `9cb3182` (E199/M07h closeout), `7d0ea4c` (coord), `4e5fbef` (E200/M04b3 follow-up), `8ae33b6` (E202/M04b5), `7b608e3` (E201/M04b4), `5759cb1` (E200/M04b3), `6f1a024` (E198/M13e).
Канонический реестр: `coord/tasks.json` (39 задач E198–E232). Этот файл — проекция.

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Провайдер / модель | client_request_id | Что дальше |
|---|---|---|---|---|---|
| E207-T1 | claimed (recon готов) | orchestrator-01 (ORC) | freecode / free | — | recon `coord/reports/E207-T1--codex-rcn-03--r1.md`; реализовать LruCache/HashLruCache + TerrainSelector/TerrainSelectorParameters, тест, wiki |

## Done

| ID | Владелец | Коммит | Артефакты |
|---|---|---|---|
| E198-T0 | orchestrator-01 | `b21aada` | coord bootstrap, `85bf457` закрытие T0 |
| E198-T1 | opencode-rcn-01 (RCN) | — | `coord/reports/E198-T1--opencode-rcn-01--r1.md` (R1-R13 сверены с 6f1a024) |
| E198-T2 | orchestrator-01 | `6f1a024` | `main.blood` (блок E198/M13e, 22 ф-ии, тест), `wiki/m13e-perlin-parity.md`, строка плана |
| E198-T3 | orchestrator-01 (VER) | `6f1a024` + `c97e89e` | вердикт native explore: ACCEPT WITH NOTES (З-1..З-8); З-2 (seed ≥ 2^63) исправлено follow-up `c97e89e` + тесты |
| E199-T1 | opencode-imp-01 (IMP) → orchestrator-01 | `9cb3182` | аудит `coord/reports/E199-T1--opencode-imp-01--r1.md`; патч M07h, тест `M07h image scaling parity`, wiki `m07h-image-scaling.md`; gate 265/265 |
| E200-T1 | orchestrator-01 | `5759cb1` | `main.blood` (блок E200/M04b3, 48 имён, тест `bloodbound.E200 chatprocessor`), `wiki/m04b3-chatprocessor.md`, строка плана |
| E200-T3 | claude-ver-01 (VER) → orchestrator-01 | `4e5fbef` | вердикт ACCEPT WITH NOTES; фикс-коммит (disconnect, тест, вики, +5 веток); gate 264/264 |
| E201-T1 | orchestrator-01 | `7b608e3` | `main.blood` (блок E201/M04b4, 53 имени, тест `bloodbound.E201 spawntypedatabase`), `wiki/m04b4-spawntypedatabase.md`, строка плана; gate 263/263 |
| E202-T1 | orchestrator-01 | `8ae33b6` | `main.blood` (блок E202/M04b5, 48 имён, тест `bloodbound.E202 liquidsdatabase`), `wiki/m04b5-liquidsdatabase.md`, строка плана; gate 264/264 |
| E203-T1 | orchestrator-01 | `20507ac` | `main.blood` (блок E203/M04b6, 56530-56879: TntSpawnableM/TntRentM/TenantM/TntDbM + 23 ф-ии), тест `bloodbound.E203 tenantdatabase` (56919-57177), `wiki/m04b6-tenantdatabase.md`, строка плана; gate 266/266, check ok, lint 0 error, release ok; dead-name audit 0 unref |
| E204-T1 | orchestrator-01 | `223b594` | `main.blood` (блок E204/M04b7, 57177-57753: PlogM/plog_* 32 имени + CollM/CollableM/CollItemInfo/CollDbM/coll_* 27 имён), тест `bloodbound.E204 playerlog collections` (57754-58224), `wiki/m04b7-playerlog-collections.md`, строка плана; gate 267/267, check ok, lint 0 error, release ok; dead-name audit 0 unref |
| E205-T1 | orchestrator-01 | `04313a8` | `main.blood` (блок E205/M04b8, 58225-59214: PfrPcf/PfrDir/PfrRad/PfrGrad/PfrVar + 66 `pfr_*`), тест `bloodbound.E205 forceregions` (58877-59214), `wiki/m04b8-forceregions.md`, строка плана; gate 268/268, check ok, lint 0 error, release ok; dead-name audit 0 unref |
| E206-T1 | orchestrator-01 | `88a5665` | `main.blood` (блок E206/M04b9, 59216-60080: MstModData/MstRead/MstIo/MstStore + 30 `mst_*`), тест `bloodbound.E206 modstorage` (59642-60080), `wiki/m04b9-modstorage.md`, строка плана; gate 269/269, check ok, lint 0 error, release ok; dead-name audit 0 unref |

## Очередь review

— пусто.

## Blocked

— пусто.

## Просроченные lease (> 30 мин без heartbeat)

— пусто. (TTL 30 мин; ORC продлевает heartbeat активных агентов.)

## Следующий шаг

1. E207/M04b10 LruCache/HashLruCache + TerrainSelector/TerrainSelectorParameters — реализация, тест, wiki → коммит → coord; дальше E208–E214 по готовым recon-отчётам.
2. Отчёты E211, E214, E215, E217 приняты и закоммичены; E216 (codex-rcn-11) прервана — возобновляется; E218 (codex-rcn-13) в работе; освободившиеся слоты codex занять recon E219+ (effort medium).

## Счётчики gate

- Тесты: 269/269 native (HEAD `88a5665`; + `bloodbound.E206 modstorage`).
- `blood check`: ok · `blood lint`: 0 error · `blood build --release --opt 2 -o bloodbound.exe`: ok · dead-name audit E206: все 36 новых имён (`mst_*`/Mst*) referenced ≥2, 0 unref.

## Панель прогресса (localhost)

- `http://localhost:7317` — `bun coord/dashboard/serve.mjs` (автообновление каждые 15 с; `/api/data`, `/raw?p=wiki/<file>.md`); статический снимок — `coord/dashboard/index.html` (`bun coord/dashboard/build.mjs`).
- ORC пересобирает снимок и коммитит `coord/dashboard/` вместе с каждой новой/обновлённой wiki-страницей. Агент `claude-rcn-01` (роль DASH) может пересобирать снимок после своих отчётов и улучшать `coord/dashboard/*` (UI/сборщик); см. `coord/dashboard/README.md`.

## Правила для пиров

- Захват/продление задачи — только через Оркестратора (`orchestrator-01`); `coord/tasks.json`, `agents.json`, `action-log.jsonl`, `status-board.md` правит только ORC.
- Внешние агенты read-only для исходников; их единственная запись — собственный уникальный файл отчёта в `coord/reports/<task_id>--<agent_id>--r<N>.md`.
- В `main.blood`, `wiki/`, `package.blood` пишет только ORC.
- Секреты не попадают в промпты, отчёты и журнал.
