# BloodBound — status board

Обновлено (UTC): 2026-12-27T16:28:02Z
Ветка: `main` · HEAD: `e06b2f5` (E210/M13i Parallax + E209-T2 fix) поверх `c463e04` (coord), `c473a8d` (E216/E218 verification fixes), `58cb0f2` (E209/M13h), `dd78d71` (E208/M13g).
Канонический реестр: `coord/tasks.json` (39 задач E198–E232). Этот файл — проекция.

## Гейт
- `blood test --engine native` -> 301/301 passed.
- `blood lint main.blood` -> 0 errors (20458 warnings).
- `blood build --release --opt 2 -o bloodbound.exe` -> ok (1254400 байт).
- `bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` -> 102 sources (base + opensb_base + 100 workshop), title.config, `Loaded /interface/title/starbound.png` (PNG декодирован).

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Что дальше |
|---|---|---|---|
| E216-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + фиксы c473a8d; E216-T2: REJECT (10 блокеров в deferred). Нужны: assets.json/exists-колбэки, порядок патчей (assetPaths/.patchlist/postLoad), кэш контекста, вложенные группы, i64, %q/%g, __eq/xpcall/error, table.sort metamethods, Image. Wiki: wiki/m19a-lua-runtime.md |
| E218-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + фиксы c473a8d; E218-T2: REJECT (коллизия pak и PNG-preview исправлены; остаются Workshop-набор, каталоги/регистр, Adam7, дескриптор pak, порядок патчей/postLoad, полный объём WorldStorage/потоки). Wiki: wiki/m05r-runtime-io.md |

## Активные recon / верификация

| Агент | Провайдер / модель | Задача | Отчёт |
|---|---|---|---|
| — | — | все codex-агенты idle (codex-ver-04 завершил E209-T2 r1); claude-ver-01/02 отчёт не поставили, повторно не запускаются | — |

## Принятые отчёты (ждут follow-up)

- E209-T2 (codex-ver-04, r1): REJECT для 58cb0f2 — потеря точности `loops` через f64 и диапазон ctor; исправлено в e06b2f5 (`as_i64` + сужение i32, ctor narrowing, тест `bloodbound.E209 ambient loops precision` 66570-66618), цитаты wiki m13h исправлены; ждёт r2-реверификации (отчёт `coord/reports/E209-T2--codex-ver-04--r1.md`).
- E210-T1: выполнен в e06b2f5 (код 65177-66134, 7 тестов 66157-66569), wiki `wiki/m13i-parallax.md`; E210-T2 верификация — запускается.
- E216-T2 (codex-ver-02): REJECT WIP; 2 пункта исправлены в c473a8d (JsonPatch test existence-before-value, table.sort comparator n>1), остальные в E216-T1 deferred.
- E218-T2 (codex-ver-03): REJECT WIP; 2 пункта исправлены в c473a8d (pak коллизия /A->/a, preview PNG decode), остальные в E218-T1 deferred.
- E207-T2: SHOULD-FIX — сузить worldWidth до u32 (StarTerrainDatabase.hpp:22/.cpp:29,37).
- E204-T3: deathCount/order — точный i32 (as_i64() в star_json_opt_int), inventoryIcon тесты (missing -> "", nonstr -> "").
- E232-T1: аудит интеграции/Deferred (seams S1-S6, волны W0-W8).
- E228-T1..E231-T1: recon frontend/network/universe/application (отчёты на диске).

## Следующие шаги
1. E209-T2 r2-реверификация (codex) по e06b2f5 и E210-T2 верификация (codex); отчёты в `coord/reports/`.
2. E211/M13j BiomePlacement по отчёту `coord/reports/E211-T1--codex-rcn-07--r1.md` (28991 Б), затем E212–E215; параллельно E207-T2 / E204-T3 фиксы.
3. Возврат к блокерам E216/E218 (Lua assets-колбэки/патчи, Workshop-набор, порядок патчей, Adam7, WorldStorage/потоки).
4. E226/E231 живой клиент: окно/ввод/рендер и загрузка ассетов из Steam; скриншоты; E232-T2 финальный релиз.
