# BloodBound — status board

Обновлено (UTC): 2026-12-28T10:38:00Z
Ветка: main @ HEAD: 70a1b39 (wiki E212–E215). Код: 6b0a6f6 (E212 r2) / 00582f8 (E214+E215) / 6fb7b85 (E213) / 5fe380c (E204/E207 follow-up). Предыдущие закрытия: 507c927 (E211 CLOSED), 70302f5 (dashboard fixes).
Источники состояния: coord/tasks.json (39 задач E198…E232). Детали — в reports/notes.

## Гейт
- blood check main.blood -> ok.
- blood test --engine native main.blood -> **319/319** passed (E212 r2 +3, E213 +3, E214 +3, E215 +3; E204/E207 проверки внутри существующих). Текущие: 319 / 319.
- VM/native targeted E204+E207 -> 2/2 each.
- blood lint main.blood -> 0 errors (21721 warnings; exit 1 spurious).
- blood build --release --opt 2 -o bloodbound.exe -> ok.
- bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820 -> OK 102 sources, Loaded /interface/title/starbound.png, exit 0.

## Активные задачи (claimed / in_progress)

| ID | Статус | Владелец | Примечание |
|---|---|---|---|
| E216-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + поправки c473a8d; E216-T2 REJECT, 10 блокеров deferred. Wiki: wiki/m19a-lua-runtime.md |
| E218-T1 | in_progress | orchestrator-01 (ORC) | WIP 9666d0f + поправки c473a8d; E218-T2 REJECT (pak/PNG/Workshop/Adam7 и др. deferred). Wiki: wiki/m05r-runtime-io.md |

## Независимая проверка / sandbox-агенты

| Агент | Провайдер / модель | Задача | Состояние |
|---|---|---|---|
| codex-ver-08 | codex / gpt-6.3-astra (medium) | E212-T2 r1 DisplacementSelector 23672e0 | REJECT: seed bits, octaves int32. r2 код 6b0a6f6 ожидает r2 verifier |
| codex-ver-08 r2 | codex / gpt-6.3-astra (medium) | E212-T2 r2 DisplacementSelector 6b0a6f6 | **ACCEPT, E212 закрыт** |
| codex-ver-10 | codex / gpt-6.3-astra (medium) | E214-T2 r1 KarstCaveSelector 00582f8 | **ACCEPT, E214 закрыт** |
| codex-ver-11 | codex / gpt-6.3-astra (medium) | E215-T2 r1 zstd adapter 00582f8 | **ACCEPT, E215 закрыт** |
| codex-ver-09 | codex / gpt-6.3-astra (medium) | E213-T2 r1 6fb7b85 | **ACCEPT, E213-T1 закрыт** |
| codex-imp-01/02/03 | codex / gpt-6.3-astra (medium) | E213/E214/E215 sandbox | Влиты: 6fb7b85 / 00582f8 / 00582f8 |
| codex-fix-01 | codex / gpt-6.3-astra (medium) | E204-T3 + E207-T2 | Патчи применены 5fe380c; check ok, VM/native 2/2, full 319/319 |
| codex-ver-07 | codex / gpt-6.3-astra (medium) | E211-T2 r4 | **ACCEPT**, E211 закрыт |

## Последние результаты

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

1. E212 r2, E214, E215 закрыты ACCEPT. Продолжить E219 после gap-analysis.
2. Продолжить E219–E227 (E219 movement/physics recon готов); затем вернуться к блокерам E216/E218.
3. E226/E231 поднять окно/рендер/UI с оригинальными Steam-ресурсами, затем сетевой клиент; скриншоты, E232-T2 финальный release.
