# BloodBound — status board

Обновлено (UTC): 2026-12-26T18:05:46Z
Ветка: `main` · HEAD: `6f1a024` (E198/M13e Perlin parity, gate 261/261 native) поверх `85bf457` (E198-T0), `a27fe73` (PLAN), `7bd0d53` (E197/M04b2).
Канонический реестр: `coord/tasks.json` (39 задач E198–E232). Этот файл — проекция.

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Провайдер / модель | client_request_id | Что дальше |
|---|---|---|---|---|---|
| E198-T1 | claimed (running) | opencode-rcn-01 (RCN) | opencode / opencode/deepseek-v4.1-flash-free | E198-T1-opencode-rcn-01-r1 | recon-контракт Perlin parity → отчёт `coord/reports/E198-T1--opencode-rcn-01--r1.md`; ORC сверит с 6f1a024 |
| E198-T3 | claimed | orchestrator-01 (VER → ORC) | freecode / free | — | независимая перепроверка E198/M13e (native explore); затем done |
| E199-T1 | claimed (running) | opencode-imp-01 (IMP) | opencode / opencode/deepseek-v4.1-flash-free | E199-T1-opencode-imp-01-r1 | patch proposal + отчёт по ImageScaling closeout → `coord/reports/E199-T1--opencode-imp-01--r1.md` |

## Done

| ID | Владелец | Коммит | Артефакты |
|---|---|---|---|
| E198-T0 | orchestrator-01 | `b21aada` | coord bootstrap, `85bf457` закрытие T0 |
| E198-T2 | orchestrator-01 | `6f1a024` | `main.blood` (блок E198/M13e, 22 ф-ии, тест), `wiki/m13e-perlin-parity.md`, строка плана |

## Очередь review

— пусто.

## Blocked

— пусто.

## Просроченные lease (> 30 мин без heartbeat)

— пусто. (TTL 30 мин; ORC продлевает heartbeat активных агентов.)

## Следующий шаг

1. ORC: дождаться отчёта E198-T1 (opencode-rcn-01), сверить с реализацией (при расхождениях — фикс-коммит), закрыть E198-T1/E198-T3.
2. E199-T1 (opencode-imp-01): по получении patch proposal — ревью, применение ORC, обновление `wiki/m07h-image-scaling.md`, коммит E199.
3. E200-T1 ChatProcessor: recon запущен (native explore), затем реализация ORC.

## Счётчики gate

- Тесты: 261/261 native (E198/M13e, коммит `6f1a024`).
- `blood check`: ok · `blood lint`: только pre-existing zstd warnings · `blood build --release --opt 2 -o bloodbound.exe`: ok.

## Правила для пиров

- Захват/продление задачи — только через Оркестратора (`orchestrator-01`); `coord/tasks.json`, `agents.json`, `action-log.jsonl`, `status-board.md` правит только ORC.
- Внешние агенты read-only для исходников; их единственная запись — собственный уникальный файл отчёта в `coord/reports/<task_id>--<agent_id>--r<N>.md`.
- В `main.blood`, `wiki/`, `package.blood` пишет только ORC.
- Секреты не попадают в промпты, отчёты и журнал.
