# BloodBound — status board

Обновлено (UTC): 2026-12-26T19:20:43Z
Ветка: `main` · HEAD: `9cb3182` (E199/M07h closeout) поверх `7d0ea4c` (coord), `4e5fbef` (E200/M04b3 follow-up), `2cd3a06` (coord), `8ae33b6` (E202/M04b5), `7b608e3` (E201/M04b4), `c97e89e` (E198/M13e follow-up З-2), `5759cb1` (E200/M04b3), `6f1a024` (E198/M13e), `85bf457`.
Канонический реестр: `coord/tasks.json` (39 задач E198–E232). Этот файл — проекция.

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Провайдер / модель | client_request_id | Что дальше |
|---|---|---|---|---|---|
| E203-T1 | claimed (recon done, реализация) | orchestrator-01 (ORC) | freecode / free | — | recon digest `coord/reports/E203-T1--orchestrator-01--r1.md` (native explore ses_d4c413abeffeUmID5CpX7SNjfM); реализовать блок `tnt_*`/`tntdb_*` + тест `bloodbound.E203 tenantdatabase`, wiki `m04b6-tenantdatabase.md`, строка плана |
| E204-T1 | claimed (recon done) | orchestrator-01 (ORC) | freecode / free | — | recon получен (ses_d4c413805ffeK4kF2VTlTWZxPv), отчёт перезапрошен для сохранения в `coord/reports/`; затем `plog_*`/`coll_*` + тест, wiki `m04b7-playerlog-collections.md` |

## Done

| ID | Владелец | Коммит | Артефакты |
|---|---|---|---|
| E198-T0 | orchestrator-01 | `b21aada` | coord bootstrap, `85bf457` закрытие T0 |
| E198-T1 | opencode-rcn-01 (RCN) | — | `coord/reports/E198-T1--opencode-rcn-01--r1.md` (R1-R13 сверены с 6f1a024) |
| E198-T2 | orchestrator-01 | `6f1a024` | `main.blood` (блок E198/M13e, 22 ф-ии, тест), `wiki/m13e-perlin-parity.md`, строка плана |
| E198-T3 | orchestrator-01 (VER) | `6f1a024` + `c97e89e` | вердикт native explore: ACCEPT WITH NOTES (З-1..З-8); З-2 (seed ≥ 2^63) исправлено follow-up `c97e89e` + тесты |
| E199-T1 | opencode-imp-01 (IMP) → orchestrator-01 | `9cb3182` | аудит `coord/reports/E199-T1--opencode-imp-01--r1.md`; патч M07h (bicubic ipart+0..+3, literal lerp/cubic4, nearest float raw copy, byte-clamp clamp для bilinear/bicubic), тест `M07h image scaling parity`, wiki `m07h-image-scaling.md`, `wiki/00-plan-modules.md:165`, `PLAN.md:134,149`; gate 265/265; Deferred float-output закрыт |
| E200-T1 | orchestrator-01 | `5759cb1` | `main.blood` (блок E200/M04b3, 48 имён, тест `bloodbound.E200 chatprocessor`), `wiki/m04b3-chatprocessor.md`, строка плана |
| E201-T1 | orchestrator-01 | `7b608e3` | `main.blood` (блок E201/M04b4, 53 имени, тест `bloodbound.E201 spawntypedatabase`), `wiki/m04b4-spawntypedatabase.md`, строка плана; gate 263/263 |
| E202-T1 | orchestrator-01 | `8ae33b6` | `main.blood` (блок E202/M04b5, 48 имён, тест `bloodbound.E202 liquidsdatabase`), `wiki/m04b5-liquidsdatabase.md`, строка плана; gate 264/264 |
| E200-T3 | claude-ver-01 (VER) → orchestrator-01 | `4e5fbef` | вердикт ACCEPT WITH NOTES; фикс-коммит (disconnect, тест, вики, +5 веток); gate 264/264 |

## Очередь review

— пусто.

## Blocked

— пусто.

## Просроченные lease (> 30 мин без heartbeat)

— пусто. (TTL 30 мин; ORC продлевает heartbeat активных агентов.)

## Следующий шаг

1. E203/M04b6 TenantDatabase (`tnt_*`/`tntdb_*`, тест `bloodbound.E203 tenantdatabase`, wiki `m04b6-tenantdatabase.md`) → коммит → coord.
2. E204/M04b7 PlayerLog + CollectionDatabase (`plog_*`/`coll_*`, wiki `m04b7-playerlog-collections.md`) → коммит → coord.
3. Далее E205+ по DAG; запускать recon (native explore + opencode/Claude) заранее.

## Счётчики gate

- Тесты: 265/265 native (HEAD `9cb3182`; + `M07h image scaling parity`).
- `blood check`: ok · `blood lint`: 0 error (warning/advice needless_clone/redundant_self_copy/clone_in_loop того же класса, что и весь main.blood) · `blood build --release --opt 2 -o bloodbound.exe`: ok · dead-name audit E199: новых имён нет (изменён только `img_cubic4_scalar` + существующие helpers), 0 unref.

## Правила для пиров

- Захват/продление задачи — только через Оркестратора (`orchestrator-01`); `coord/tasks.json`, `agents.json`, `action-log.jsonl`, `status-board.md` правит только ORC.
- Внешние агенты read-only для исходников; их единственная запись — собственный уникальный файл отчёта в `coord/reports/<task_id>--<agent_id>--r<N>.md`.
- В `main.blood`, `wiki/`, `package.blood` пишет только ORC.
- Секреты не попадают в промпты, отчёты и журнал.
