# BloodBound — status board

Обновлено (UTC): 2026-12-27T14:21:49Z
Ветка: `main` · HEAD: `9666d0f` (E216/E218 WIP) поверх `dd78d71` (E208/M13g), `a5fe9f8` (coord), `9e63db0` (E207/M13f), `88a5665` (E206/M04b9), `04313a8` (E205/M04b8).
Канонический реестр: `coord/tasks.json` (39 задач E198–E232). Этот файл — проекция.

## Гейт
- `blood test --engine native` -> 285/285 passed.
- `blood lint main.blood` -> 0 errors.
- `blood build --release --opt 2 -o bloodbound.exe` -> ok.
- `bloodbound.exe --check --steam D:/Steam/steamapps/common/Starbound --workshop D:/Steam/steamapps/workshop/content/211820` -> OK 102 sources, resolved /interface/windowconfig/title.config.

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Что дальше |
|---|---|---|---|
| E209-T1 | claimed | orchestrator-01 (ORC) | реализовать AmbientTrackGroup, AmbientNoisesDescription, AmbientManager по `coord/reports/E209-T1--codex-rcn-05--r1.md` |
| E216-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f: pkg/lua + live Lua/JSON patch; ждёт верификацию E216-T2 |
| E218-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f: SBAsset6 bounded reads, mod live order, PNG; ждёт верификацию E218-T2 |

## Активные recon / верификация

| Агент | Провайдер / модель | Задача | Отчёт |
|---|---|---|---|
| codex-ver-02 | codex / gpt-6.3-astra (effort medium) | E216-T2 верификация WIP | `coord/reports/E216-T2--codex-ver-02--r1.md` |
| codex-ver-03 | codex / gpt-6.3-astra (effort medium) | E218-T2 верификация WIP | `coord/reports/E218-T2--codex-ver-03--r1.md` |
| claude-ver-01 | claude / opus (effort medium) | E206-T2 (ранее запущен) | `coord/reports/E206-T2--claude-ver-01--r1.md` |
| claude-ver-02 | claude / sonnet (effort medium) | E205-T2 (ранее запущен) | `coord/reports/E205-T2--claude-ver-02--r1.md` |

## Принятые отчёты (ждут follow-up)

- E207-T2: SHOULD-FIX — сузить worldWidth до u32 (StarTerrainDatabase.hpp:22/.cpp:29,37).
- E204-T3: deathCount/order — точный i32 (as_i64() в star_json_opt_int), inventoryIcon тесты (missing -> "", nonstr -> "").
- E232-T1: аудит интеграции/Deferred (seams S1-S6, волны W0-W8).
- E228-T1..E231-T1: recon frontend/network/universe/application (отчёты на диске).

## Следующие шаги
1. ORC: E209 реализация + wiki + тесты; попутно E207-T2 / E204-T3 фиксы.
2. E210 Parallax, E211 BiomePlacement, E212-E215 по готовым отчётам.
3. E226/E231 живой клиент: окно/ввод/рендер и загрузка ассетов из Steam.
4. E232-T2 финальный релиз.
