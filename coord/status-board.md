# BloodBound — status board

Обновлено (UTC): 2026-12-28T09:45:00Z
Ветка: `main` · HEAD: `23672e0` (E212/M13k) поверх `70302f5` (dashboard fixes) / `507c927` (E211 CLOSED) поверх `03df095` (coord r2) / `a6142a6` (comment) / `378aa36` (r2 fix) / `be02746` (r1 fix) / `7f21aa1` (E211-T1).
Канонический реестр: `coord/tasks.json` (39 задач E198–E232). Этот файл — проекция.

## Гейт
- `blood check main.blood` -> ok.
- `blood test --engine native main.blood` -> 310/310 passed (E212: +3 теста; лог в gate-выводе ORC). Тесты: 310 / 310.
- `blood lint main.blood` -> 0 errors (21611 warnings, `e212-lint.log`; exit 1 spurious).
- `blood build --release --opt 2 -o bloodbound.exe` -> ok (`e212-build.log`).
- `bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` -> `OK 102 sources`, `Loaded /interface/title/starbound.png`, exit 0 (`e212-preview.log`).

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Что дальше |
|---|---|---|---|
| E216-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + фиксы c473a8d; E216-T2: REJECT (10 блокеров в deferred). Нужны: assets.json/exists-колбэки, порядок патчей (assetPaths/.patchlist/postLoad), кэш контекста, вложенные группы, i64, %q/%g, __eq/xpcall/error, table.sort metamethods, Image. Wiki: wiki/m19a-lua-runtime.md |
| E218-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + фиксы c473a8d; E218-T2: REJECT (коллизия pak и PNG-preview исправлены; остаются Workshop-набор, каталоги/регистр, Adam7, дескриптор pak, порядок патчей/postLoad, полный объём WorldStorage/потоки). Wiki: wiki/m05r-runtime-io.md |

## Активные recon / верификация

| Агент | Провайдер / модель | Задача | Отчёт |
|---|---|---|---|
| codex-ver-08 | codex / gpt-6.3-astra (effort medium) | E212-T2 — независимая реверификация DisplacementSelector `23672e0` | ожидается `coord/reports/E212-T2--codex-ver-08--r1.md` |
| codex-imp-01 | codex / gpt-6.3-astra (effort medium) | E213-T1 — sandbox WormCaveSector/WormCaveSelector | ожидается `coord/reports/E213-T1--codex-imp-01--r1.md` |
| codex-imp-02 | codex / gpt-6.3-astra (effort medium) | E214-T1 — sandbox KarstCaveSelector | ожидается `coord/reports/E214-T1--codex-imp-02--r1.md` |
| codex-imp-03 | codex / gpt-6.3-astra (effort medium) | E215-T1 — zstd spike (std.compress.zstd) + block/frame/streaming sandbox | ожидается `coord/reports/E215-T1--codex-imp-03--r1.md` |
| codex-fix-01 | codex / gpt-6.3-astra (effort medium) | E204-T3 + E207-T2 — sandbox точечных фиксов (worldWidth u32, deathCount/order i32, inventoryIcon tests) | ожидается `coord/reports/E204-E207-T3--codex-fix-01--r1.md` |
| codex-dash-02 | codex / gpt-6.3-astra (effort medium) | DASH-FIX-02 — завершено: дашборд исправен, 185 комбинаций фильтров в headless Chrome, watchdog подтверждён | `coord/reports/DASH-FIX-02--codex-dash-02--r1.md` |
| codex-ver-07 | codex / gpt-6.3-astra (effort medium) | E211-T2 r4 — завершено **ACCEPT** | `coord/reports/E211-T2--codex-ver-07--r4.md` |

## Принятые отчёты (ждут follow-up)

- E212/M13k DisplacementSelector влит: `main.blood` 69488-70128 (+641), код `23672e0`. Gate: check ok, targeted 3/3, full 310/310, lint 0/21611, release ok, preview OK 102 sources exit 0. Wiki `wiki/m13k-displacement.md` (карта C++→Blood, дефолты, yClamp, 8 векторов, 3 теста, deferred/divergences). E212-T2 r1 (codex-ver-08) запущен.
- E211-T2 r4 (codex-ver-07, `coord/reports/E211-T2--codex-ver-07--r4.md`): **ACCEPT. E211-T1 закрыт.** Б4в устранён: 18 независимых C++ static_assert сверок оригинального fast_float.h совпали с `bps_parse_index` (30000000000000000000 → 11553255926290448384, 28446744073709551616 → 10000000000000000000, 21 значащая цифра после ведущих нулей → 0); подтверждена seed-арифметика 18446744073709551616 − 1700962538518066731 = 16745781535191484885. Blood check/test верификатор не запускал (занят blood.exe); принят gate ORC 307/307 на `014128f`. Ссылки builders в wiki исправлены: 67328/67409/67468/67492.
- E211-T2 r3 (codex-ver-07, `coord/reports/E211-T2--codex-ver-07--r3.md`): **REJECT** для `378aa36` (HEAD `03df095`, комментарий `a6142a6`). Закрыты Б4а, Б4б, Б5 и SHOULD-FIX seed/defaults; открыт Б4в: fast_float для части 20-значащих индексов возвращает успех с обёрнутым значением (`30000000000000000000` → 11553255926290448384, `28446744073709551616` → 10000000000000000000), Blood возвращал 0; SHOULD-FIX diag/отрицательный seed/ceiling wording/itemToPlace. Исправлено в `014128f`: `bps_parse_index` (66994, `@overflow(wrap)`) повторяет fast_float base-10 (ведущие нули, sig = len-zeros, acc = acc*10+d с оборачиванием, >20 → 0, ==20 → 0 ⇔ acc < 10^19, иначе acc); тесты B/E расширены, gate зелёный; запущена r4. Проверка r3 static_assert с оригинальным fast_float.h (G++ 15.2.0); Blood не запускался.
- E211-T2 r2 (codex-ver-07, `coord/reports/E211-T2--codex-ver-07--r2.md`): **REJECT** для `be02746` (HEAD `f6d03a9`) — закрыты Б1, Б2, Б3 (в коде), Б6, Б7, Б8, Б9, Б10; оставались Б4а/Б4б/Б4в, Б5 (приоритет health) и SHOULD-FIX. Все исправлены в `378aa36`; тесты B/E расширены, gate зелёный; запущена r3. Проверка r2 статическая (Blood верификатор не запускал).
- E211-T2 r1 (codex-ver-07, `coord/reports/E211-T2--codex-ver-07--r1.md`): **REJECT** для `7f21aa1` — Б1–Б10 и неблокирующие замечания; исправлено в `be02746`.
- E211-T1 (orchestrator-01): реализовано `7f21aa1` + r1 `be02746` + r2 `378aa36` + r3 `014128f` (блок 66741-69486: код 66741-68543, helper 68783-68786, 5 тестов E211 68545-69486); wiki `wiki/m13j-biomeplacement.md` (карта 66741-69486, разделы r1/r2/r3/r4), строка E211 в `wiki/00-plan-modules.md`.
- E210/M13i CLOSED: E210-T2 r3 (codex-ver-06, `coord/reports/E210-T2--codex-ver-06--r3.md`): ACCEPT для 96e6239.
- E209-T2 r2 (codex-ver-05): ACCEPT для e06b2f5; E209 закрыт.
- E216-T2 (codex-ver-02): REJECT WIP; 2 пункта исправлены в c473a8d, остальные в E216-T1 deferred.
- E218-T2 (codex-ver-03): REJECT WIP; 2 пункта исправлены в c473a8d, остальные в E218-T1 deferred.
- E207-T2: SHOULD-FIX — сузить worldWidth до u32 (StarTerrainDatabase.hpp:22/.cpp:29,37).
- E204-T3: deathCount/order — точный i32 (as_i64() в star_json_opt_int), inventoryIcon тесты (missing -> "", nonstr -> "").
- E232-T1: аудит интеграции/Deferred (seams S1-S6, волны W0-W8).
- E228-T1..E231-T1: recon frontend/network/universe/application (отчёты на диске).

## Следующие шаги
1. E212-T2 (codex-ver-08) по `23672e0`: при ACCEPT — закрыть E212 в coord/wiki/dashboard; при REJECT — фиксы и r2.
2. Принять sandbox-результаты E213/E214/E215 и фиксы E204-T3/E207-T2; слить в main.blood по одному блоку с gate/wiki на каждый; запустить верификаторов.
3. Затем E219–E227; возврат к блокерам E216/E218 (Lua assets-колбэки/патчи, Workshop-набор, порядок патчей, Adam7, WorldStorage/потоки).
4. E226/E231 живой клиент: окно/ввод/рендер и загрузка ассетов из Steam; скриншоты; E232-T2 финальный релиз.
