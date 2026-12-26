# BloodBound — status board

Обновлено (UTC): 2026-12-26T18:45:56Z
Ветка: `main` · HEAD: `7b608e3` (E201/M04b4) поверх `c97e89e` (E198/M13e follow-up З-2), `5759cb1` (E200/M04b3), `6f1a024` (E198/M13e), `85bf457`, `a27fe73`, `7bd0d53`.
Канонический реестр: `coord/tasks.json` (39 задач E198–E232). Этот файл — проекция.

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Провайдер / модель | client_request_id | Что дальше |
|---|---|---|---|---|---|
| E199-T1 | claimed (running) | opencode-imp-01 (IMP) | opencode / opencode/deepseek-v4.1-flash-free | E199-T1-opencode-imp-01-r1 | patch proposal + отчёт по ImageScaling closeout → `coord/reports/E199-T1--opencode-imp-01--r1.md`; по получении — ревью ORC, применение, wiki m07h, коммит E199 |
| E202-T1 | claimed (in_progress) | orchestrator-01 (IMP) | freecode / free | — | recon получен; реализация блока E202/M04b5 (LiquidsDatabase + LiquidSettings + LiquidInteractionResult) по StarLiquidsDatabase.hpp/.cpp → wiki m04b5 → коммит |
| E200-T3 | claimed (running) | claude-ver-01 (VER) | claude / opus (effort high) | E200-T3-claude-ver-01-r1 | независимая перепроверка E200/M04b3 ChatProcessor (read-only) → вердикт; затем закрыть или фикс-коммит |

## Done

| ID | Владелец | Коммит | Артефакты |
|---|---|---|---|
| E198-T0 | orchestrator-01 | `b21aada` | coord bootstrap, `85bf457` закрытие T0 |
| E198-T1 | opencode-rcn-01 (RCN) | — | `coord/reports/E198-T1--opencode-rcn-01--r1.md` (R1-R13 сверены с 6f1a024) |
| E198-T2 | orchestrator-01 | `6f1a024` | `main.blood` (блок E198/M13e, 22 ф-ии, тест), `wiki/m13e-perlin-parity.md`, строка плана |
| E198-T3 | orchestrator-01 (VER) | `6f1a024` + `c97e89e` | вердикт native explore: ACCEPT WITH NOTES (З-1..З-8); З-2 (seed ≥ 2^63) исправлено follow-up `c97e89e` + тесты |
| E200-T1 | orchestrator-01 | `5759cb1` | `main.blood` (блок E200/M04b3, 48 имён, тест `bloodbound.E200 chatprocessor`), `wiki/m04b3-chatprocessor.md`, строка плана |
| E201-T1 | orchestrator-01 | `7b608e3` | `main.blood` (блок E201/M04b4, 53 имени, тест `bloodbound.E201 spawntypedatabase`), `wiki/m04b4-spawntypedatabase.md`, строка плана; gate 263/263 |

## Очередь review

— пусто.

## Blocked

— пусто.

## Просроченные lease (> 30 мин без heartbeat)

— пусто. (TTL 30 мин; ORC продлевает heartbeat активных агентов.)

## Следующий шаг

1. E199-T1 (opencode-imp-01): дождаться patch proposal → ревью, применение ORC, обновление `wiki/m07h-image-scaling.md`, коммит E199.
2. E202/M04b5 LiquidsDatabase: реализация ORC по полученному recon-отчёту.
3. E200-T3 (claude-ver-01) — ждём вердикт; при замечаниях фикс-коммит.
4. E199-T1 (opencode-imp-01) — ждём отчёт; затем ревью/применение ORC.
5. Следующие карточки DAG (E203+) — выдавать recon-задания по мере закрытия E202.

## Счётчики gate

- Тесты: 263/263 native (E201/M04b4, HEAD `7b608e3`).
- `blood check`: ok · `blood lint`: без ошибок (advice/warning needless_clone/redundant_self_copy того же класса, что и весь main.blood; 0 error) · `blood build --release --opt 2 -o bloodbound.exe`: ok · dead-name audit E201: 53 имени, 0 unref.

## Правила для пиров

- Захват/продление задачи — только через Оркестратора (`orchestrator-01`); `coord/tasks.json`, `agents.json`, `action-log.jsonl`, `status-board.md` правит только ORC.
- Внешние агенты read-only для исходников; их единственная запись — собственный уникальный файл отчёта в `coord/reports/<task_id>--<agent_id>--r<N>.md`.
- В `main.blood`, `wiki/`, `package.blood` пишет только ORC.
- Секреты не попадают в промпты, отчёты и журнал.
