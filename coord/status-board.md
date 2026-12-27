# BloodBound — status board

Обновлено (UTC): 2026-12-27T18:07:21Z
Ветка: `main` · HEAD: `96e6239` (E210-T2 r2 fix: fmt digit carry; r3 ACCEPT) поверх `9f6b9a8` (coord), `d96fa7d` (E210-T2 r1 fix), `eb7bacd` (coord), `e06b2f5` (E210/M13i + E209-T2 fix).
Канонический реестр: `coord/tasks.json` (39 задач E198–E232). Этот файл — проекция.

## Гейт
- `blood test --engine native` -> 302/302 passed.
- `blood lint main.blood` -> 0 errors (20495 warnings).
- `blood build --release --opt 2 -o bloodbound.exe` -> ok (1255424 байт).
- `bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` -> 102 sources (base + opensb_base + 100 workshop), title.config, `Loaded /interface/title/starbound.png` (PNG декодирован).

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Что дальше |
|---|---|---|---|
| E216-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + фиксы c473a8d; E216-T2: REJECT (10 блокеров в deferred). Нужны: assets.json/exists-колбэки, порядок патчей (assetPaths/.patchlist/postLoad), кэш контекста, вложенные группы, i64, %q/%g, __eq/xpcall/error, table.sort metamethods, Image. Wiki: wiki/m19a-lua-runtime.md |
| E218-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + фиксы c473a8d; E218-T2: REJECT (коллизия pak и PNG-preview исправлены; остаются Workshop-набор, каталоги/регистр, Adam7, дескриптор pak, порядок патчей/postLoad, полный объём WorldStorage/потоки). Wiki: wiki/m05r-runtime-io.md |

## Активные recon / верификация

| Агент | Провайдер / модель | Задача | Отчёт |
|---|---|---|---|
| — | — | все codex-агенты idle (codex-ver-06 завершил E210-T2 r3 ACCEPT) | — |

## Принятые отчёты (ждут follow-up)

- E210-T2 r3 (codex-ver-06, `coord/reports/E210-T2--codex-ver-06--r3.md`): **ACCEPT** для 96e6239 — Б4 закрыт, Б1–Б3 закрыты, новых блокеров нет. E210 закрыт; не-блокирующие замечания отражены в wiki m13i.

- E210-T2 r2 (codex-ver-06, отчёт `coord/reports/E210-T2--codex-ver-06--r2.md`): REJECT для d96fa7d — Б1/Б2 закрыты, Б3 на контрпримерах исправлен, но Б4: `cand < hi` отбрасывал перенос → `0.01f` печаталось `0.0099999998`. Исправлено: `cand <= hi` в `plx_fmt_f32` (main.blood:65627), тест 66678-66735 расширен, wiki m13i обновлена; ждёт r3.

- E210-T2 (codex-ver-06, r1): REJECT для e06b2f5 — 3 блокера: seed UINT64_MAX+1 без `@overflow(wrap)` (trap), целые JSON через f64 теряют младшие биты (repeat/frameNumber), fmt округляет половины от нуля вместо ties-to-even. Исправлено в d96fa7d: `plx_seed_add` (65905-65906, вызов 65939), `star_json_opt_int` as_i64-first (7631-7641), `plx_fmt_is_tie`/`plx_fmt_pick_upper` (65563-65593); тест `bloodbound.E210 parallax verification fixes b1 b2 b3` (66678-66712); wiki m13i обновлена. Ждёт r2 (`coord/reports/E210-T2--codex-ver-06--r1.md`).
- E209-T2 r2 (codex-ver-05): ACCEPT для e06b2f5; E209 закрыт, редакционные правки wiki m13h внесены в eb7bacd.
- E210-T1: выполнен (e06b2f5 + исправления d96fa7d; код 65195-66192, 8 тестов E210 66215-66712), wiki `wiki/m13i-parallax.md`.
- E216-T2 (codex-ver-02): REJECT WIP; 2 пункта исправлены в c473a8d (JsonPatch test existence-before-value, table.sort comparator n>1), остальные в E216-T1 deferred.
- E218-T2 (codex-ver-03): REJECT WIP; 2 пункта исправлены в c473a8d (pak коллизия /A->/a, preview PNG decode), остальные в E218-T1 deferred.
- E207-T2: SHOULD-FIX — сузить worldWidth до u32 (StarTerrainDatabase.hpp:22/.cpp:29,37).
- E204-T3: deathCount/order — точный i32 (as_i64() в star_json_opt_int), inventoryIcon тесты (missing -> "", nonstr -> "").
- E232-T1: аудит интеграции/Deferred (seams S1-S6, волны W0-W8).
- E228-T1..E231-T1: recon frontend/network/universe/application (отчёты на диске).

## Следующие шаги
1. E210-T2 r2-верификация (codex-ver-06) по d96fa7d; отчёт `coord/reports/E210-T2--codex-ver-06--r2.md`.
2. E211/M13j BiomePlacement по отчёту `coord/reports/E211-T1--codex-rcn-07--r1.md` (28991 Б), затем E212–E215; параллельно E207-T2 / E204-T3 фиксы.
3. Возврат к блокерам E216/E218 (Lua assets-колбэки/патчи, Workshop-набор, порядок патчей, Adam7, WorldStorage/потоки).
4. E226/E231 живой клиент: окно/ввод/рендер и загрузка ассетов из Steam; скриншоты; E232-T2 финальный релиз.
