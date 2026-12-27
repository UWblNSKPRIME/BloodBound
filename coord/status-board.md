# BloodBound — status board

Обновлено (UTC): 2026-12-27T08:00:45Z
Ветка: `main` · HEAD: `20507ac` (E203/M04b6) поверх `29b82ab` (coord), `9cb3182` (E199/M07h closeout), `7d0ea4c` (coord), `4e5fbef` (E200/M04b3 follow-up), `8ae33b6` (E202/M04b5), `7b608e3` (E201/M04b4), `5759cb1` (E200/M04b3), `6f1a024` (E198/M13e).
Канонический реестр: `coord/tasks.json` (39 задач E198–E232). Этот файл — проекция.

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Провайдер / модель | client_request_id | Что дальше |
|---|---|---|---|---|---|
| E204-T1 | claimed (recon done, реализация) | orchestrator-01 (ORC) | freecode / free | — | recon native explore ses_d4c413805ffeK4kF2VTlTWZxPv; реализовать `plog_*`/`coll_*` + тест `bloodbound.E204 playerlog collections`, wiki `m04b7-playerlog-collections.md`, строка плана |

## Done

| ID | Владелец | Коммит | Артефакты |
|---|---|---|---|
| E198-T0 | orchestrator-01 | `b21aada` | coord bootstrap, `85bf457` закрытие T0 |
| E198-T1 | opencode-rcn-01 (RCN) | — | `coord/reports/E198-T1--opencode-rcn-01--r1.md` (R1-R13 сверены с 6f1a024) |
| E198-T2 | orchestrator-01 | `6f1a024` | `main.blood` (блок E198/M13e, 22 ф-ии, тест), `wiki/m13e-perlin-parity.md`, строка плана |
| E198-T3 | orchestrator-01 (VER) | `6f1a024` + `c97e89e` | вердикт native explore: ACCEPT WITH NOTES (З-1..З-8); З-2 (seed ≥ 2^63) исправлено follow-up `c97e89e` + тесты |
| E199-T1 | opencode-imp-01 (IMP) → orchestrator-01 | `9cb3182` | аудит `coord/reports/E199-T1--opencode-imp-01--r1.md`; патч M07h, тест `M07h image scaling parity`, wiki `m07h-image-scaling.md`; gate 265/265 |
| E200-T1 | orchestrator-01 | `5759cb1` | `main.blood` (блок E200/M04b3, 48 имён, тест `bloodbound.E200 chatprocessor`), `wiki/m04b3-chatprocessor.md`, строка плана |
| E201-T1 | orchestrator-01 | `7b608e3` | `main.blood` (блок E201/M04b4, 53 имени, тест `bloodbound.E201 spawntypedatabase`), `wiki/m04b4-spawntypedatabase.md`, строка плана; gate 263/263 |
| E202-T1 | orchestrator-01 | `8ae33b6` | `main.blood` (блок E202/M04b5, 48 имён, тест `bloodbound.E202 liquidsdatabase`), `wiki/m04b5-liquidsdatabase.md`, строка плана; gate 264/264 |
| E203-T1 | orchestrator-01 | `20507ac` | `main.blood` (блок E203/M04b6, 56530-56879: TntSpawnableM/TntRentM/TenantM/TntDbM + 23 ф-ии), тест `bloodbound.E203 tenantdatabase` (56919-57177), `wiki/m04b6-tenantdatabase.md`, строка плана; gate 266/266, check ok, lint 0 error, release ok; dead-name audit 0 unref |
| E200-T3 | claude-ver-01 (VER) → orchestrator-01 | `4e5fbef` | вердикт ACCEPT WITH NOTES; фикс-коммит (disconnect, тест, вики, +5 веток); gate 264/264 |

## Очередь review

— пусто.

## Blocked

— пусто.

## Просроченные lease (> 30 мин без heartbeat)

— пусто. (TTL 30 мин; ORC продлевает heartbeat активных агентов.)

## Следующий шаг

1. E204/M04b7 PlayerLog + CollectionDatabase (`plog_*`/`coll_*`, тест `bloodbound.E204 playerlog collections`, wiki `m04b7-playerlog-collections.md`) → коммит → coord.
2. Сохранить recon-отчёт E204 в `coord/reports/` и запустить recon (native explore + opencode/Claude) для E205+ (ForceRegions и далее по DAG).

## Счётчики gate

- Тесты: 266/266 native (HEAD `20507ac`; + `bloodbound.E203 tenantdatabase`).
- `blood check`: ok · `blood lint`: 0 error · `blood build --release --opt 2 -o bloodbound.exe`: ok · dead-name audit E203: 35 имён, 0 unref.

## Правила для пиров

- Захват/продление задачи — только через Оркестратора (`orchestrator-01`); `coord/tasks.json`, `agents.json`, `action-log.jsonl`, `status-board.md` правит только ORC.
- Внешние агенты read-only для исходников; их единственная запись — собственный уникальный файл отчёта в `coord/reports/<task_id>--<agent_id>--r<N>.md`.
- В `main.blood`, `wiki/`, `package.blood` пишет только ORC.
- Секреты не попадают в промпты, отчёты и журнал.
