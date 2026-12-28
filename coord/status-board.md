# BloodBound — status board

Обновлено (UTC): 2026-12-28T13:02:04.659Z
Ветка: main @ HEAD: cc25ebb (E219c collision candidates интегрирован, ORC-гейты зелёные; независимая проверка codex-ver-14 заблокирована сбоями Codex CLI). Код: E219a collisionSeparate 71027-71302 (закрыт ACCEPT), E219b collisionMove 71304-71563 (закрыт ACCEPT), E219c collision candidates 71565-71878 (код 71565-71651, helper'ы 71653-71692, тесты 71694-71878). E219d: gap готов (codex-gap-25), sandbox-реализация — следующий шаг.
Источники состояния: coord/tasks.json (39 задач E198…E232). Детали — в reports/notes.

## Гейт
- blood check main.blood -> ok.
- blood test --engine native main.blood -> **335/335** passed (E219c +7 блоков / 15 векторов поверх 328/328). Targeted bloodbound.E219 -> 16/16 (E219a 2 + E219b 7 + E219c 7).
- VM/native targeted E204+E207 -> 2/2 each.
- blood lint main.blood -> 0 errors (21760 warnings, 18075 advice; в диапазоне E219c 71565+ диагностик 0; exit 1 spurious).
- blood build --release --opt 2 -o bloodbound.exe -> ok.
- bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820 -> OK 102 sources, Loaded /interface/title/starbound.png, exit 0.

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Примечание |
|---|---|---|---|
| E216-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + поправки c473a8d; E216-T2 REJECT, 10 блокеров deferred. Wiki: wiki/m19a-lua-runtime.md |
| E218-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + поправки c473a8d; E218-T2 REJECT (pak/PNG/Workshop/Adam7 и др. deferred). Wiki: wiki/m05r-runtime-io.md |
| E219-T1 (E219a, E219b закрыты ACCEPT; E219c интегрирован cc25ebb, верификация codex-ver-14 blocked по CLI) | in_progress | orchestrator-01 (ORC) | E219a ACCEPT codex-ver-12; E219b ACCEPT codex-ver-13 (closure 2a49680); E219c collision candidates cc25ebb: check ok, targeted 16/16, full 335/335, lint 0 errors, release/preview ok, wiki готова; независимая проверка codex-ver-14 — blocked сбоями Codex CLI (5 попыток, отчёт не написан); E219d gap готов (codex-gap-25) |

## Независимая проверка / sandbox-агенты

| Агент | Провайдер / модель | Задача | Состояние |
|---|---|---|---|
| codex-ver-08 | codex / gpt-6.3-astra (medium) | E212-T2 r1 DisplacementSelector 23672e0 | REJECT: seed bits, octaves int32. r2 код 6b0a6f6 ожидает r2 verifier |
| codex-ver-08 r2 | codex / gpt-6.3-astra (medium) | E212-T2 r2 DisplacementSelector 6b0a6f6 | **ACCEPT, E212 закрыт** |
| codex-ver-10 | codex / gpt-6.3-astra (medium) | E214-T2 r1 KarstCaveSelector 00582f8 | **ACCEPT, E214 закрыт** |
| codex-ver-11 | codex / gpt-6.3-astra (medium) | E215-T2 r1 zstd adapter 00582f8 | **ACCEPT, E215 закрыт** |
| codex-ver-09 | codex / gpt-6.3-astra (medium) | E213-T2 r1 6fb7b85 | **ACCEPT, E213-T1 закрыт** |
| codex-imp-01/02/03 | codex / gpt-6.3-astra (medium) | E213/E214/E215 sandbox | Влиты: 6fb7b85 / 00582f8 / 00582f8 |
| codex-ver-12 | codex / gpt-6.3-astra (medium) | E219a collisionSeparate 9884893 | **ACCEPT**: check ok, targeted 2/2, full 321/321, C++ probe 10/10; report E219-T2--codex-ver-12--r1.md |
| codex-ver-13 | codex / gpt-6.3-astra (medium) | E219b collisionMove c29bc13 | **ACCEPT**: check ok, targeted 9/9, full 328/328, 18/18 независимых C++ проб (оригинальные геометрия/солвер); только некритичные wiki-ниты (исправлены); report E219-T2--codex-ver-13--r1.md |
| codex-gap-23 | codex / gpt-6.3-astra (medium) | E219c collision candidate construction gap | завершён: два чистых seam (`mv_query_plan` + `mv_query_collisions`), X-only wrap без клиппинга и без сдвига sort-позиций тайлов, moving-снапшоты с f32-центром/ID/фильтрами, 15 векторов, 7 тест-блоков; отчёт E219-T1--codex-gap-23--r1.md |
| codex-impl-24 | codex / gpt-6.3-astra (medium) | E219c collision candidates sandbox | завершён: 7 блоков / 15 векторов; full check ok, targeted 16/16, full 335/335, isolated 16/16, 0 новых lint; snippet `%TEMP%\\opencode\\E219c\\e219c_snippet.blood` влит cc25ebb; отчёт E219-T1--codex-impl-24--r1.md |
| codex-ver-14 | codex / gpt-6.3-astra (medium) | E219c collision candidates cc25ebb | **blocked (CLI)**: 5 попыток (initial + r1..r4) + r5 второго цикла — ошибка Codex CLI; до сбоя успел прогнать гейты (check ok, targeted 16/16, full 335/335, lint 0 ошибок) и свой oracle/probe (16/16) в `%TEMP%\\opencode\\E219c-ver`, но отчёт E219-T2--codex-ver-14--r1.md не написан; main.blood не тронут; сессия resumable. **Причина (13:01Z):** шлюз `api.keyruo.com` отвечает HTTP 403 — см. заметку в action-log |
| codex-gap-26 | codex / gpt-6.3-astra (medium) | E220a Entity registry gap | **blocked (CLI)**: 5 попыток (initial + r1..r4) + r5 второго цикла — ошибка Codex CLI (шлюз `api.keyruo.com` → HTTP 403), отчёт не написан; сессия resumable |
| codex-gap-25 | codex / gpt-6.3-astra (medium) | E219d tick loop wiring gap | завершён: общий чистый tick-core (injected + snapshot), plan→collect→solve→commit на подшаг, 21 вектор, 6 групп тестов; найдены расхождения M14b (wake сеттеров, залипший sticking, удержание surface-позиции, sv раз в тик); отчёт E219-T1--codex-gap-25--r1.md |
| codex-gap-21 | codex / gpt-6.3-astra (medium) | E219b collisionMove gap analysis | полный one-substep solver, f32 boundary, ground slope, 13 vectors; report E219-T1--codex-gap-21--r1.md |
| codex-impl-22 | codex / gpt-6.3-astra (medium) | E219b collisionMove sandbox | завершён: 7 тестов / 13 векторов + 2 проверки; full check exit 0, E219b 7/7, isolated 9/9 native+release; влит c29bc13 |
| codex-gap-20 | codex / gpt-6.3-astra (medium) | E219a gap analysis | collisionSeparate scope + f32 boundary + 6 vectors; report E219-T1--codex-gap-20--r1.md |
| codex-fix-01 | codex / gpt-6.3-astra (medium) | E204-T3 + E207-T2 | Патчи применены 5fe380c; check ok, VM/native 2/2, full 319/319 |
| codex-ver-07 | codex / gpt-6.3-astra (medium) | E211-T2 r4 | **ACCEPT**, E211 закрыт |

## Последние результаты

- **E219c/M14r3 collision candidates** (интегрирован `cc25ebb`, ожидает вердикта `codex-ver-14`): main.blood:71565-71878 — чистые seam'ы `mv_query_plan(body, movement, cap) -> MvQueryPlan { r#region, tiles, sort_center }` и `mv_query_collisions(r#region, width, blocks, moving, ignored, categories) -> Vec<MvColPoly>`; f32-граница, X-only nearest-image wrap (width 0 → target по контракту; отличие округления от C++ задокументировано и закреплено тестом), террейн в порядке callback'а (пропуск None=1/пустых, сдвиг поданных bounds на d от vertex0, инклюзивное пересечение с Q, sort_pos = floor(space)+(.5,.5) без d, kind сохраняется, ID нет), затем moving-слоты (фильтр ignored и PfrPcf, X-обёрнутая позиция, трансляция локального полигона на позицию, пересчёт bounds, f32-центр, Some(original slot ID), kind даже None); без клиппинга/SAT/дедупликации/velocity. 7 блоков / 15 векторов, 71694-71878. Sandbox codex-impl-24 r1 (отчёт `coord/reports/E219-T1--codex-impl-24--r1.md`): check ok, targeted 16/16, full 335/335, isolated 16/16, 0 новых lint. ORC gate 2026-12-28: check ok, targeted 16/16, full 335/335, lint 0 errors, release ok, preview OK 102 sources exit 0. Wiki: wiki/m14r-collision-candidates.md.
- **E219a/M14r1 collisionSeparate ЗАКРЫТ ACCEPT** (`codex-ver-12` r1): автономный проход по готовым полигонам, f32-граница PolyF/RectF/Vec2F, обычный/направленный/chooseSign SAT, лимит платформ, ignorePlatforms, сортировка с возвратом списка, Null, сохранение MovingCollisionId, повторная ε² проверка solutionFound. ORC: check ok, targeted 2/2, full 321/321, lint 0 errors, release/preview OK 102 sources. Независимо: check ok, targeted 2/2, full 321/321, C++ probe всех 10 вызовов. Wiki-замечания (округление 0.25000001→0.25, 10 вызовов, sortDistance) исправлены. Отчёт `coord/reports/E219-T2--codex-ver-12--r1.md`. Wiki: wiki/m14r-collision-separate.md.
- **E219b/M14r2 collisionMove** (ЗАКРЫТ ACCEPT): влито `c29bc13` (main.blood:71304-71563): one-substep solver по готовым мировым полигонам (M:856-993), f32 scale/eps, C без масштаба, P масштабируется один раз, upward с проверками угла (pi/3 f32) и лимита, до 3 ordinary, fallback от оригинала с безусловным ignore платформ, kind не сбрасывается, Null-доминантность, moving ID только от принятого upward; success movement=m+total, correction=total, ground iff total.y>eps; failure zero movement, -m, stuck+ground; ground slope по финальному телу вкл. игнорируемые платформы (M:954-987). Код 71304-71439, helpers 71441-71452, тесты 71454-71563 (7 блоков / 13 векторов + 2 проверки; вектор 9: движение (0,.25) по M:945 — в gap-таблице было 0). ORC gate 2026-12-28: check ok, targeted 9/9, full 328/328, lint 0 errors, release ok, preview OK 102 sources exit 0. Sandbox codex-impl-22 r1 завершён; отчёты `coord/reports/E219-T1--codex-gap-21--r1.md`, `coord/reports/E219-T1--codex-impl-22--r1.md`. Wiki: wiki/m14r-collision-move.md. Независимая проверка codex-ver-13 r1: **ACCEPT** (отчёт `coord/reports/E219-T2--codex-ver-13--r1.md`; 18/18 C++ проб, 328/328, 9/9; некритичные wiki-ниты исправлены). E219b закрыт.
- **Замечание по окружению**: `blood check` из корня зависал, пока временные файлы лежали в `coord/sandbox/**/*.blood` — workspace member `.` подхватывает их как модули (`rejected unbound_name`). Временники вынесены в `%TEMP%\opencode\E219b-sandbox-backup`, корневой ws-кэш пересобран; check снова проходит за ~1–2 мин.
- **E212/M13k ЗАКРЫТ ACCEPT r2** (`codex-ver-08`): signed seed round-trip, int32 octaves wrap, независимый C++ probe, E212 3/3, full 319/319; соседние блоки неизменны. Отчёт `coord/reports/E212-T2--codex-ver-08--r2.md`.
- **E215/M25e ЗАКРЫТ ACCEPT** (`codex-ver-11`): libzstd 1.5.7 побайтно воспроизвела три вектора, приняла свежий вывод Blood, extra edge tests 1/1; check ok, E215 3/3, full 319/319. После ошибки потокового чтения контекст и непроверенный вывод отбрасываются. Отчёт `coord/reports/E215-T2--codex-ver-11--r1.md`.
- **E214/M13o ЗАКРЫТ ACCEPT** (`codex-ver-10`): пересчитаны gate `a9c5fd0a -> 0.32635462284088135`, четыре layer seed, профили, границы/taper и LRU; `blood check` ok, E214 3/3, full 319/319. Отчёт `coord/reports/E214-T2--codex-ver-10--r1.md`.
- E215/M25e: адаптер на std.compress.zstd (Blood 0.0.23): strict one-frame encode/decode, FSE/Huffman block type 2, Tiled tile-byte checks, streaming sender/receiver contexts, malformed/window/checksum tests, libzstd 1.5.7 round trip both ways. Код 00582f8, тесты 70926–71025. Подключение PathEmbed/TCP/P2P и совместимость с живым узлом deferred. Wiki: wiki/m25e-zstd-compressed.md.
- E214/M13o KarstCaveSelector: ленивые caveDecision/layerHeightVariation/caveHeightVariation/caveFloorVariation, gate seed/y, секторный carve/taper, упорядоченные кэши. Код 00582f8, тесты 70728–70865. Регистрация/сканирование/store-load/композиция deferred. Wiki: wiki/m13o-karstcave.md.
- E213/M13n WormCaveSelector: **ACCEPT**, модуль закрыт. Проверены XXH64-сектора, XXH32 turn salts, taper/движение, LRU 468750 совпадений. Код 6fb7b85, wiki/m13n-wormcave.md.
- E212/M13k DisplacementSelector r2: seed JSON сохраняет signed i64 bit pattern, octaves [2^31,2^32) приводятся к int32, NaN/negative/>=2^32 -> 0 documented divergence. Код 6b0a6f6, E212 3/3, full 319/319. Ожидает независимой r2 верификации.
- E204-T3 + E207-T2 follow-ups: deathCount/order i32, inventoryIcon missing/nonstring fixtures, worldWidth u32 + rotate /2u32. Патчи codex-fix-01 применены, код 5fe380c, wiki follow-up 80fcc74.
- E211-T2 r4 ACCEPT: E211-T1 закрыт. См. wiki/m13j-biomeplacement.md.

## Следующие шаги

1. **Codex CLI заблокирован внешне:** провайдер `OpenAI` в `~/.codex/config.toml` указывает на шлюз `https://api.keyruo.com/v1`, который отвечает `403 Forbidden` («только последний официальный клиент»); установлен codex-cli 0.180.0 = npm latest. Нужно исправить конфиг/шлюз на стороне пользователя. До этого Codex-агенты (верификаторы/sandbox/gap) недоступны.
2. E219c: интегрирован (cc25ebb), ORC-гейты зелёные; независимая проверка codex-ver-14 — blocked (частично: гейты 16/16, 335/335, lint 0 ошибок, свой probe 16/16). После починки шлюза — возобновить ver-14 или свежий верификатор; при ACCEPT закрыть E219c.
3. E219d: gap-отчёт codex-gap-25 готов (21 вектор, 6 групп); sandbox-реализация — после починки Codex (или силами ORC по решению пользователя).
4. E220a gap-26, затем E220–E227, возврат к блокерам E216/E218, E226/E231 окно/рендер/UI, сетевой клиент, скриншоты, E232-T2 финальный release.
