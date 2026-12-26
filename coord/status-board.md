# BloodBound — status board

Обновлено (UTC): 2026-12-26T17:55:23Z
Ветка: `main` · HEAD: `a27fe73` (PLAN) поверх `7bd0d53` (E197/M04b2, gate 260/260 native)
Канонический реестр: `coord/tasks.json` (39 задач E198–E232). Этот файл — проекция для людей и агентов.

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Провайдер / модель | client_request_id | Что дальше |
|---|---|---|---|---|---|
| E198-T0 | in_progress | orchestrator-01 (ORC) | freecode / free | — | bootstrap `coord/`, коммит `OPS: bootstrap coord` |
| E198-T1 | claimed | opencode-rcn-01 (RCN) | opencode / opencode/deepseek-v4.1-flash-free | E198-T1-opencode-rcn-01-r1 | recon-контракт Perlin parity → отчёт `coord/reports/E198-T1--opencode-rcn-01--r1.md` |
| E198-T2 | claimed | orchestrator-01 (ORC/IMP) | freecode / free | — | реализация parity в `main.blood` + тесты; сверка с отчётом E198-T1 |
| E199-T1 | claimed | opencode-imp-01 (IMP) | opencode / opencode/deepseek-v4.1-flash-free | E199-T1-opencode-imp-01-r1 | patch proposal + отчёт по ImageScaling closeout (E32 audit) → `coord/reports/E199-T1--opencode-imp-01--r1.md` |

## Очередь review

— пусто.

## Blocked

— пусто.

## Просроченные lease (> 30 мин без heartbeat)

— пусто. (TTL lease 30 мин; владелец обновляет heartbeat не реже каждых 10 мин через ORC.)

## Следующий шаг

1. ORC: закрыть E198-T0 (отметить done, зафиксировать SHA), затем E198-T2 → шлюзы → wiki `m13e-perlin-parity.md` → коммит E198 → E198-T3 (верификация).
2. E198-T2 зависит от E198-T1: ORC начинает реализацию по собственному чтению `StarPerlin.hpp`, финальная сверка — по отчёту opencode-rcn-01.

## Счётчики gate

- Тесты: 260/260 native (последний прогон: E197/M04b2, коммит `7bd0d53`).
- `blood check`: ok · `blood lint`: только pre-existing zstd warnings · `blood build --release --opt 2 -o bloodbound.exe`: ok.

## Правила для пиров

- Захват/продление задачи — только через Оркестратора (`orchestrator-01`); `coord/tasks.json`, `agents.json`, `action-log.jsonl`, `status-board.md` правит только ORC.
- Сабагенты/внешние агенты read-only для исходников; их единственная запись — собственный уникальный файл отчёта в `coord/reports/<task_id>--<agent_id>--r<N>.md`.
- В `main.blood`, `wiki/`, `package.blood` пишет только ORC.
- Секреты не попадают в промпты, отчёты и журнал.
