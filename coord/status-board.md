# BloodBound — status board

Обновлено (UTC): 2026-12-26T19:11:24Z
Ветка: `main` · HEAD: `4e5fbef` (E200/M04b3 follow-up) поверх `2cd3a06` (coord), `8ae33b6` (E202/M04b5), `7b608e3` (E201/M04b4), `c97e89e` (E198/M13e follow-up З-2), `5759cb1` (E200/M04b3), `6f1a024` (E198/M13e), `85bf457`, `a27fe73`, `7bd0d53`.
Канонический реестр: `coord/tasks.json` (39 задач E198–E232). Этот файл — проекция.

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Провайдер / модель | client_request_id | Что дальше |
|---|---|---|---|---|---|
| E199-T1 | claimed (running, r2) | opencode-imp-01 (IMP) | opencode / opencode/deepseek-v4.1-flash-free | E199-T1-opencode-imp-01-r2 | первый запуск прерван по таймауту 1800с; запрошен компактный отчёт в `coord/reports/E199-T1--opencode-imp-01--r1.md` без сборки; затем ревью ORC, применение, wiki m07h, коммит E199 |
| E200-T3 | done | claude-ver-01 (VER) → orchestrator-01 | claude / opus (effort high) | E200-T3-claude-ver-01-r2 | ACCEPT WITH NOTES; замечания закрыты follow-up `4e5fbef` (disconnect каналы→take, substr-тест, вики-оговорки, +5 тест-веток) |
| E203-T1 | claimed (recon) | orchestrator-01 (ORC) | freecode / free | — | recon TenantDatabase поручен native explore ses_d4c413abeffeUmID5CpX7SNjfM; по отчёту — реализация E203/M04b6 |
| E204-T1 | claimed (recon) | orchestrator-01 (ORC) | freecode / free | — | recon PlayerLog + CollectionDatabase поручен native explore ses_d4c413805ffeK4kF2VTlTWZxPv; по отчёту — реализация E204/M04b7 |

## Done

| ID | Владелец | Коммит | Артефакты |
|---|---|---|---|
| E198-T0 | orchestrator-01 | `b21aada` | coord bootstrap, `85bf457` закрытие T0 |
| E198-T1 | opencode-rcn-01 (RCN) | — | `coord/reports/E198-T1--opencode-rcn-01--r1.md` (R1-R13 сверены с 6f1a024) |
| E198-T2 | orchestrator-01 | `6f1a024` | `main.blood` (блок E198/M13e, 22 ф-ии, тест), `wiki/m13e-perlin-parity.md`, строка плана |
| E198-T3 | orchestrator-01 (VER) | `6f1a024` + `c97e89e` | вердикт native explore: ACCEPT WITH NOTES (З-1..З-8); З-2 (seed ≥ 2^63) исправлено follow-up `c97e89e` + тесты |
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

1. E203/M04b6 TenantDatabase (Tenant, TenantSpawnable, TenantRent, критерии колонии) — выдать recon (native explore + opencode/Claude) и реализовать по отчёту.
2. E199-T1 (opencode-imp-01) — ждём отчёт; затем ревью/применение ORC, wiki m07h, коммит E199.
4. Далее E204/M04b7 PlayerLog + CollectionDatabase, E205+ по DAG.

## Счётчики gate

- Тесты: 264/264 native (HEAD `4e5fbef`; E202/M04b5 + E200/M04b3 follow-up).
- `blood check`: ok · `blood lint`: без ошибок (advice/warning needless_clone/redundant_self_copy/clone_in_loop того же класса, что и весь main.blood; 0 error) · `blood build --release --opt 2 -o bloodbound.exe`: ok · dead-name audit E202: 48 имён, 0 unref.

## Правила для пиров

- Захват/продление задачи — только через Оркестратора (`orchestrator-01`); `coord/tasks.json`, `agents.json`, `action-log.jsonl`, `status-board.md` правит только ORC.
- Внешние агенты read-only для исходников; их единственная запись — собственный уникальный файл отчёта в `coord/reports/<task_id>--<agent_id>--r<N>.md`.
- В `main.blood`, `wiki/`, `package.blood` пишет только ORC.
- Секреты не попадают в промпты, отчёты и журнал.
