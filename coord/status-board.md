# BloodBound — status board

Обновлено (UTC): 2026-12-27T15:04:38Z
Ветка: `main` · HEAD: `c473a8d` (E216/E218 verification fixes) поверх `58cb0f2` (E209/M13h), `30b5e2c` (coord), `9666d0f` (E216/E218 WIP), `dd78d71` (E208/M13g), `9e63db0` (E207/M13f).
Канонический реестр: `coord/tasks.json` (39 задач E198–E232). Этот файл — проекция.

## Гейт
- `blood test --engine native` -> 293/293 passed.
- `blood lint main.blood` -> 0 errors.
- `blood build --release --opt 2 -o bloodbound.exe` -> ok.
- `bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` -> 102 sources (base + opensb_base + 100 workshop), title.config, `Loaded /interface/title/starbound.png` (PNG декодирован).

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Что дальше |
|---|---|---|---|
| E216-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + фиксы c473a8d; E216-T2: REJECT (10 блокеров в deferred). Нужны: assets.json/exists-колбэки, порядок патчей (assetPaths/.patchlist/postLoad), кэш контекста, вложенные группы, i64, %q/%g, __eq/xpcall/error, table.sort metamethods, Image. Wiki: wiki/m19a-lua-runtime.md |
| E218-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + фиксы c473a8d; E218-T2: REJECT (коллизия pak и PNG-preview исправлены; остаются Workshop-набор, каталоги/регистр, Adam7, дескриптор pak, порядок патчей/postLoad, полный объём WorldStorage/потоки). Wiki: wiki/m05r-runtime-io.md |

## Активные recon / верификация

| Агент | Провайдер / модель | Задача | Отчёт |
|---|---|---|---|
| — | — | все codex-агенты idle; claude-ver-01/02 (E206-T2/E205-T2) отчёт не поставили, повторно не запускаются | — |

## Принятые отчёты (ждут follow-up)

- E216-T2 (codex-ver-02): REJECT WIP; 2 пункта исправлены в c473a8d (JsonPatch test existence-before-value, table.sort comparator n>1), остальные в E216-T1 deferred.
- E218-T2 (codex-ver-03): REJECT WIP; 2 пункта исправлены в c473a8d (pak коллизия /A->/a, preview PNG decode), остальные в E218-T1 deferred.
- E207-T2: SHOULD-FIX — сузить worldWidth до u32 (StarTerrainDatabase.hpp:22/.cpp:29,37).
- E204-T3: deathCount/order — точный i32 (as_i64() в star_json_opt_int), inventoryIcon тесты (missing -> "", nonstr -> "").
- E232-T1: аудит интеграции/Deferred (seams S1-S6, волны W0-W8).
- E228-T1..E231-T1: recon frontend/network/universe/application (отчёты на диске).

## Следующие шаги
1. E210/M13i Parallax по отчёту `coord/reports/E210-T1--codex-rcn-06--r1.md` (35890 Б), затем E211/M13j BiomePlacement (28991 Б).
2. Попутно E207-T2 / E204-T3 фиксы.
3. E212-E215 по готовым отчётам; возврат к блокерам E216/E218 (Lua assets-колбэки/патчи, Workshop-набор, порядок патчей).
4. E226/E231 живой клиент: окно/ввод/рендер и загрузка ассетов из Steam; E232-T2 финальный релиз.
