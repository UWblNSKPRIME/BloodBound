# BloodBound — status board

Обновлено (UTC): 2026-12-27T19:30:30Z
Ветка: `main` · HEAD: `7f21aa1` (E211-T1: StarBiomePlacement + PlantDatabase variant builders) поверх `96e6239` (E210-T2 r3 ACCEPT), `97cc4fd` (coord).
Канонический реестр: `coord/tasks.json` (39 задач E198–E232). Этот файл — проекция.

## Гейт
- `blood test --engine native` -> 307/307 passed (лог `e211-full-test.log`).
- `blood lint main.blood` -> 0 errors (21140 warnings, `e211-lint.log`).
- `blood build --release --opt 2 -o bloodbound.exe` -> ok (1255424 байт).
- `bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` -> packed.pak + ~25 workshop pak + opensb_base.

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Что дальше |
|---|---|---|---|
| E216-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + фиксы c473a8d; E216-T2: REJECT (10 блокеров в deferred). Нужны: assets.json/exists-колбэки, порядок патчей (assetPaths/.patchlist/postLoad), кэш контекста, вложенные группы, i64, %q/%g, __eq/xpcall/error, table.sort metamethods, Image. Wiki: wiki/m19a-lua-runtime.md |
| E218-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + фиксы c473a8d; E218-T2: REJECT (коллизия pak и PNG-preview исправлены; остаются Workshop-набор, каталоги/регистр, Adam7, дескриптор pak, порядок патчей/postLoad, полный объём WorldStorage/потоки). Wiki: wiki/m05r-runtime-io.md |

## Активные recon / верификация

| Агент | Провайдер / модель | Задача | Отчёт |
|---|---|---|---|
| codex-ver-07 | codex / gpt-6.3-astra (effort medium) | E211-T2 r1 — независимая верификация 7f21aa1 | ожидается `coord/reports/E211-T2--codex-ver-07--r1.md` |

## Принятые отчёты (ждут follow-up)

- E211-T1 (orchestrator-01): реализовано и закоммичено `7f21aa1` (код 66737-68177, 5 тестов E211 68180-68863; gate 307/307, lint 0 errors, release ok, exe preview OK); wiki `wiki/m13j-biomeplacement.md`, строка E211 в `wiki/00-plan-modules.md`. Отправлен E211-T2 r1 (codex-ver-07).
- E210/M13i CLOSED: E210-T2 r3 (codex-ver-06, `coord/reports/E210-T2--codex-ver-06--r3.md`): ACCEPT для 96e6239 — Б4 закрыт, Б1–Б3 закрыты, новых блокеров нет. Wiki: wiki/m13i-parallax.md.
- E210-T2 r2 (codex-ver-06): REJECT для d96fa7d — Б4: `0.01f` печаталось 0.0099999998; исправлено `cand <= hi` в plx_fmt_f32.
- E210-T2 r1 (codex-ver-06): REJECT для e06b2f5 — 3 блокера (seed overflow, int64 через f64, fmt ties); исправлено в d96fa7d.
- E209-T2 r2 (codex-ver-05): ACCEPT для e06b2f5; E209 закрыт.
- E216-T2 (codex-ver-02): REJECT WIP; 2 пункта исправлены в c473a8d, остальные в E216-T1 deferred.
- E218-T2 (codex-ver-03): REJECT WIP; 2 пункта исправлены в c473a8d, остальные в E218-T1 deferred.
- E207-T2: SHOULD-FIX — сузить worldWidth до u32 (StarTerrainDatabase.hpp:22/.cpp:29,37).
- E204-T3: deathCount/order — точный i32 (as_i64() в star_json_opt_int), inventoryIcon тесты (missing -> "", nonstr -> "").
- E232-T1: аудит интеграции/Deferred (seams S1-S6, волны W0-W8).
- E228-T1..E231-T1: recon frontend/network/universe/application (отчёты на диске).

## Следующие шаги
1. E211-T2 r1-верификация (codex-ver-07) по 7f21aa1; отчёт `coord/reports/E211-T2--codex-ver-07--r1.md`. При REJECT — фиксы/тесты/повторная верификация; при ACCEPT — закрыть E211 и закоммитить отчёт.
2. E212/M13k DisplacementSelector по отчёту `coord/reports/E212-T1--opencode-rcn-02--r1.md` (recon готов), затем E213–E215 (recon готовы), E219–E227; параллельно фиксы E207-T2 / E204-T3.
3. Возврат к блокерам E216/E218 (Lua assets-колбэки/патчи, Workshop-набор, порядок патчей, Adam7, WorldStorage/потоки).
4. E226/E231 живой клиент: окно/ввод/рендер и загрузка ассетов из Steam; скриншоты; E232-T2 финальный релиз.
