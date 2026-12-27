# BloodBound — status board

Обновлено (UTC): 2026-12-27T20:18:00Z
Ветка: `main` · HEAD: `be02746` (E211-T2 r1 fix) поверх `1bfedf0` (coord: wiki m13j, r1 launch) и `7f21aa1` (E211-T1).
Канонический реестр: `coord/tasks.json` (39 задач E198–E232). Этот файл — проекция.

## Гейт
- `blood check main.blood` -> ok.
- `blood test --engine native` -> 307/307 passed (лог `e211-full-test.log`).
- `blood lint main.blood` -> 0 errors (21290 warnings, `e211-lint.log`).
- `blood build --release --opt 2 -o bloodbound.exe` -> ok.
- `bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` -> `OK 102 sources`, `Loaded /interface/title/starbound.png`, exit 0.

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Что дальше |
|---|---|---|---|
| E216-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + фиксы c473a8d; E216-T2: REJECT (10 блокеров в deferred). Нужны: assets.json/exists-колбэки, порядок патчей (assetPaths/.patchlist/postLoad), кэш контекста, вложенные группы, i64, %q/%g, __eq/xpcall/error, table.sort metamethods, Image. Wiki: wiki/m19a-lua-runtime.md |
| E218-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + фиксы c473a8d; E218-T2: REJECT (коллизия pak и PNG-preview исправлены; остаются Workshop-набор, каталоги/регистр, Adam7, дескриптор pak, порядок патчей/postLoad, полный объём WorldStorage/потоки). Wiki: wiki/m05r-runtime-io.md |

## Активные recon / верификация

| Агент | Провайдер / модель | Задача | Отчёт |
|---|---|---|---|
| codex-ver-07 | codex / gpt-6.3-astra (effort medium) | E211-T2 r2 — реверификация исправлений `be02746` (после REJECT r1) | ожидается `coord/reports/E211-T2--codex-ver-07--r2.md` |

## Принятые отчёты (ждут follow-up)

- E211-T2 r1 (codex-ver-07, `coord/reports/E211-T2--codex-ver-07--r1.md`): **REJECT** для `7f21aa1` — Б1–Б10 и неблокирующие замечания. Все блокеры исправлены в `be02746` (см. раздел r1 в `wiki/m13j-biomeplacement.md`); тесты E211 расширены, gate зелёный; запущена r2.
- E211-T1 (orchestrator-01): реализовано `7f21aa1` + исправления r1 `be02746` (блок 66741-69309: код 66741-68710, 5 тестов E211 68484-69309); wiki `wiki/m13j-biomeplacement.md` переписана (карта строк, r1-раздел), строка E211 в `wiki/00-plan-modules.md`.
- E210/M13i CLOSED: E210-T2 r3 (codex-ver-06, `coord/reports/E210-T2--codex-ver-06--r3.md`): ACCEPT для 96e6239.
- E209-T2 r2 (codex-ver-05): ACCEPT для e06b2f5; E209 закрыт.
- E216-T2 (codex-ver-02): REJECT WIP; 2 пункта исправлены в c473a8d, остальные в E216-T1 deferred.
- E218-T2 (codex-ver-03): REJECT WIP; 2 пункта исправлены в c473a8d, остальные в E218-T1 deferred.
- E207-T2: SHOULD-FIX — сузить worldWidth до u32 (StarTerrainDatabase.hpp:22/.cpp:29,37).
- E204-T3: deathCount/order — точный i32 (as_i64() в star_json_opt_int), inventoryIcon тесты (missing -> "", nonstr -> "").
- E232-T1: аудит интеграции/Deferred (seams S1-S6, волны W0-W8).
- E228-T1..E231-T1: recon frontend/network/universe/application (отчёты на диске).

## Следующие шаги
1. E211-T2 r2 (codex-ver-07) по `be02746`; отчёт `coord/reports/E211-T2--codex-ver-07--r2.md`. При ACCEPT — закрыть E211 (обновить coord/wiki/dashboard, push), при REJECT — фиксы.
2. E212/M13k DisplacementSelector (черновик в sandbox, recon `coord/reports/E212-T1--opencode-rcn-02--r1.md`): влить в main.blood после закрытия E211, тесты, wiki m13k-displacement.md, верификатор codex-ver-08.
3. Затем E213–E215 (recon готовы), E219–E227; параллельно фиксы E207-T2 / E204-T3.
4. Возврат к блокерам E216/E218 (Lua assets-колбэки/патчи, Workshop-набор, порядок патчей, Adam7, WorldStorage/потоки).
5. E226/E231 живой клиент: окно/ввод/рендер и загрузка ассетов из Steam; скриншоты; E232-T2 финальный релиз.
