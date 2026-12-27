# BloodBound — status board

Обновлено (UTC): 2026-12-27T10:15:02Z
Ветка: `main` · HEAD: `9e63db0` (E207/M13f) поверх `a38fec4` (coord), `88a5665` (E206/M04b9), `78b35f8` (coord), `04313a8` (E205/M04b8), `f5928c7` (coord), `223b594` (E204/M04b7), `20507ac` (E203/M04b6), `9cb3182` (E199/M07h closeout), `6f1a024` (E198/M13e).
Канонический реестр: `coord/tasks.json` (39 задач E198–E232). Этот файл — проекция.

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Провайдер / модель | client_request_id | Что дальше |
|---|---|---|---|---|---|
| E208-T1 | claimed (recon готов) | orchestrator-01 (ORC) | freecode / free | — | recon `coord/reports/E208-T1--codex-rcn-04--r1.md`; реализовать Spawner + SpawnerFacade (ячейки, activate/update, spawn/despawn, TTL), тест, wiki |

## Активные recon / верификация (внешние и native агенты)

| Агент | Провайдер / модель | Задача | Отчёт |
|---|---|---|---|
| freecode-rcn-04 | freecode / free | E232-T1 аудит интеграции и Deferred | `coord/reports/E232-T1--freecode-rcn-04--r1.md` |
| freecode-rcn-05 | freecode / free | E204-T3 SHOULD-FIX (deathCount/order, inventoryIcon) | `coord/reports/E204-T3--freecode-rcn-05--r1.md` |
| freecode-rcn-06 | freecode / free | E207-T2 независимая верификация vs оригиналы | `coord/reports/E207-T2--freecode-rcn-06--r1.md` |
| codex-rcn-20 | codex / gpt-6.3-astra (effort medium) | E228-T1 recon frontend/UI screens | `coord/reports/E228-T1--codex-rcn-20--r1.md` |
| codex-rcn-21 | codex / gpt-6.3-astra (effort medium) | E229-T1 recon network transport/protocol | `coord/reports/E229-T1--codex-rcn-21--r1.md` |
| codex-rcn-22 | codex / gpt-6.3-astra (effort medium) | E230-T1 recon universe/world server+client | `coord/reports/E230-T1--codex-rcn-22--r1.md` |
| codex-rcn-23 | codex / gpt-6.3-astra (effort medium) | E231-T1 recon application entry | `coord/reports/E231-T1--codex-rcn-23--r1.md` |
| claude-ver-01 | claude / opus (effort medium) | E206-T2 независимая верификация ModStorage | `coord/reports/E206-T2--claude-ver-01--r1.md` |
| claude-ver-02 | claude / sonnet (effort medium) | E205-T2 независимая верификация ForceRegions | `coord/reports/E205-T2--claude-ver-02--r1.md` |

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
| E203-T1 | orchestrator-01 | `20507ac` | `main.blood` (блок E203/M04b6, 56530-56879: TntSpawnableM/TntRentM/TenantM/TntDbM + 23 ф-ии), тест `bloodbound.E203 tenantdatabase` (56919-57177), `wiki/m04b6-tenantdatabase.md`, строка плана; gate 266/266 |
| E204-T1 | orchestrator-01 | `223b594` | `main.blood` (блок E204/M04b7, 57177-57753), тест `bloodbound.E204 playerlog collections` (57754-58224), `wiki/m04b7-playerlog-collections.md`, строка плана; gate 267/267. Верификация codex-ver-01: ACCEPT WITH NOTES, 2 SHOULD-FIX → follow-up E204-T3 в работе |
| E205-T1 | orchestrator-01 | `04313a8` | `main.blood` (блок E205/M04b8, 58225-59214), тест `bloodbound.E205 forceregions` (58877-59214), `wiki/m04b8-forceregions.md`, строка плана; gate 268/268 |
| E206-T1 | orchestrator-01 | `88a5665` | `main.blood` (блок E206/M04b9, 59216-60080), тест `bloodbound.E206 modstorage` (59642-60080), `wiki/m04b9-modstorage.md`, строка плана; gate 269/269 |
| E207-T1 | orchestrator-01 | `9e63db0` | `main.blood` (блок E207/M13f, 60081-61307: TlrCache/TlrParams/TlrSel/TlrTree/TlrDb + 58 `tlr_*` имён), тест `bloodbound.E207 terrain selectors` (60807-61307, 7 секций), `wiki/m13f-terrain-selectors.md`, строка плана; gate 270/270, check ok, lint 0 errors, release ok; dead-name audit 58 new / 0 unref. Верификация E207-T2 в работе |

## Очередь review

— пусто (ожидаются отчёты E207-T2, E204-T3, E232-T1, E228–E231; E205-T2, E206-T2).

## Blocked / Deferred-хвосты

- E204-T3 (SHOULD-FIX): ширина deathCount/order (int32 vs i64, общий JSON-парсер целых через f64 >2^53) и convention для отсутствующего/пустого/не-строкового `inventoryIcon` — разбор в `E204-T3--freecode-rcn-05--r1.md`.
- E206 deferred: реальные worker/SRW/pthread, ФС/rename/.new, конкурентный flush, Root lazy toStoragePath, Lua ModStorage bindings, JSON diagnostics, hash order, exception type names, Windows reserved names, Logger prefix.
- E205 deferred: MovementController::updateForceRegions, World/physics queries, Lua force setters, DataStream versioning, outputException traces, unknown Variant tag, StrSet hash order.
- E207 deferred: wormcave/karstcave/islandSurface/displacement/ridgeblocks (E212–E214), asset scanning, WorldLayout selector registry/Region generators (E223), hash order/allocator, exception names, global Random::randu64 seed injection, StarWorldTemplate callers.
- Ранние Deferred-списки (E199–E204, E215–E231) — в `coord/tasks.json` и wiki-страницах соответствующих модулей.
- opencode CLI: sign-in потерян (недоступен); claude — снова доступен (запущены claude-ver-01/02).

## Просроченные lease (> 30 мин без heartbeat)

— пусто. (TTL 30 мин; ORC продлевает heartbeat активных агентов.)

## Следующий шаг

1. E208/M13g Spawner + SpawnerFacade — реализация ORC из `coord/reports/E208-T1--codex-rcn-04--r1.md`: блок Blood, тест `bloodbound.E208 …`, gate (271/271), wiki, коммит; затем coord.
2. Принять/разобрать отчёты: E207-T2 (верификация E207), E204-T3 (SHOULD-FIX), E232-T1 (аудит), E228–E231 (recon), E205-T2/E206-T2 (верификация).
3. Дальше по очереди: E209, E210, E211, E212, E213, E214, E215… по готовым recon-отчётам; освободившиеся слоты codex/native занять recon/верификацией.

## Счётчики gate

- Тесты: 270/270 native (HEAD `9e63db0`; + `bloodbound.E207 terrain selectors`).
- `blood check`: ok · `blood lint`: 0 errors · `blood build --release --opt 2 -o bloodbound.exe`: ok · dead-name audit E207: 58 новых имён, 0 unref.
- Отчётов в `coord/reports`: 28 (E198–E227 задачи; приняты и закоммичены в coord).

## Панель прогресса (localhost)

- `http://localhost:7317` — `bun coord/dashboard/serve.mjs` (автообновление каждые 15 с; `/api/data`, `/raw?p=wiki/<file>.md`); статический снимок — `coord/dashboard/index.html` (`bun coord/dashboard/build.mjs`).
- ORC пересобирает снимок и коммитит `coord/dashboard/` вместе с каждой новой/обновлённой wiki-страницей. Агент DASH может пересобирать снимок после своих отчётов и улучшать `coord/dashboard/*`; см. `coord/dashboard/README.md`.

## Правила для пиров

- Захват/продление задачи — только через Оркестратора (`orchestrator-01`); `coord/tasks.json`, `agents.json`, `action-log.jsonl`, `status-board.md` правит только ORC.
- Внешние агенты read-only для исходников; их единственная запись — собственный уникальный файл отчёта в `coord/reports/<task_id>--<agent_id>--r<N>.md`.
- В `main.blood`, `wiki/`, `package.blood` пишет только ORC.
- Секреты не попадают в промпты, отчёты и журнал.
