# BloodBound — план разработки и мульти-провайдерной координации

| Поле | Значение |
|---|---|
| Версия плана | 1.0 от 2026-12-26 |
| Срез репозитория | ветка `main`, HEAD `7bd0d53c776dd9207d9d647bab8ee7bd46c3ebb2` (E197/M04b2) |
| Рабочий каталог | `D:\Projects\BloodStarBound`, пакет `BloodBound` |
| Назначение | Единый операционный план для Оркестратора и агентов любых провайдеров: цели, архитектура, состояние, DAG этапов E198 → финальная сборка, роли, координация в `BloodBound/coord/`, дорожная карта и шаблоны |
| Статус | Документ описывает процесс; `BloodBound/coord/` пока не создан и будет создан отдельным организационным коммитом (`E198-T0`) |

> Этот файл — единственный документ, созданный в рамках задачи планирования. Исходники `OpenStarbound/source`, `starbound-no-packed-assets`, `main.blood`, `wiki/` и прочие файлы не изменялись; git-команды не запускались.

## Оглавление

1. [Цели, границы и принципы](#1-цели-границы-и-принципы)
2. [Архитектура и стратегия порта](#2-архитектура-и-стратегия-порта)
3. [Текущее состояние на E197](#3-текущее-состояние-на-e197)
4. [Этапы E198 → финальная сборка и DAG задач](#4-этапы-e198--финальная-сборка-и-dag-задач)
5. [Мульти-провайдерная модель агентов](#5-мульти-провайдерная-модель-агентов)
6. [Координация, журналирование и отчётность](#6-координация-журналирование-и-отчётность)
7. [Дорожная карта, вехи и риски](#7-дорожная-карта-вехи-и-риски)
8. [Приложения](#8-приложения)

---

## 1. Цели, границы и принципы

### 1.1. Цель

Довести BloodBound до **drop-in совместимого порта OpenStarbound на Blood**: те же публичные имена, форматы данных, порядок операций и float-семантика, с прохождением всех шлюзов и финальной release-сборкой `bloodbound.exe`. План должен позволять передать любую задачу агенту любого провайдера без потери контекста, ролей и следов работы.

**Определение готовности (DoD):**
- все этапы E198–E232 из DAG (§4) закрыты либо явно переведены в `cancelled` с причиной;
- незакрытые символы оригинала не выдуманы, а перечислены в `Deferred` соответствующей wiki-страницы и в сводном реестре долгов (§8.2);
- каждый принятый этап = один коммит в `main` + одна страница `wiki/*.md` + запись в `coord/action-log.jsonl`;
- финальный шлюз (`blood check` → `blood lint` → `blood build --release --opt 2 -o bloodbound.exe`) проходит на тулчейне с `D:` без ошибок;
- агенты любого провайдера работают по единым правилам §5–§6 и оставляют воспроизводимый отчёт.

### 1.2. Границы

| Входит в план | Не входит / запрещено |
|---|---|
| Порт исходников `OpenStarbound/source` в `BloodBound/main.blood` и сопровождение в `BloodBound/wiki/` | Правка `OpenStarbound/source`, `starbound-no-packed-assets`, `blood/` (тулчейн) и любых внешних проектов |
| Модели, алгоритмы, форматы, протоколы, рантайм-адаптеры и финальная сборка `bloodbound.exe` | Установка тулчейна, LLVM/MSVC/Windows SDK или кэшей на `C:` |
| Координация агентов через `BloodBound/coord/` (описана здесь; создаётся будущим `E198-T0`) | Секреты, ключи, токены, `.env`, конфиги провайдеров в промптах, отчётах, логах и командах |
| Проверяемые утверждения об оригинале с цитированием `файл:строки` | Непроверенные утверждения, догадки о символах, «примерно как в оригинале» |

### 1.3. Обязательные принципы (из `AGENTS.md` и `README.md`)

1. **Истина — оригинал.** `OpenStarbound/source` в `D:\Projects\BloodStarBound` — источник истины; `starbound-no-packed-assets/source` — копия без ассетов для сверки. Оригинал только читается.
2. **Цитирование.** Каждое утверждение об оригинале содержит файл и строки, которые агент реально прочитал; для `main.blood` и wiki ссылки даются по номерам строк или якорям разделов.
3. **Одна логическая часть = один коммит + одна wiki-страница.** Не смешивать несвязанные модули в одном коммите; каждый E-этап имеет отдельную страницу wiki (кроме чисто организационного `E198-T0`).
4. **Шлюзы после каждой правки.** Внутренний цикл — `blood test`; в конце части — полная последовательность: `blood check main.blood` → точечный `blood test --engine native -k "<фильтр>"` → полный `blood test --engine native` → `blood check` → `blood lint` → `blood build --release --opt 2 -o bloodbound.exe` (подробно в §8.1).
5. **Не выдумывать символы.** Неразрешённые или ещё не портированные символы оригинала фиксируются как `Deferred` с файлом и строками; пример из `AGENTS.md` — `norm`/`vec2d` в `StarVector.hpp`.
6. **Тулчейн только с `D:`.** LLVM/MSVC/Windows SDK, рабочие каталоги сборки, `--db` и временные файлы сборки — на `D:`. Ничего не ставить на `C:`.
7. **Один писатель.** В `main.blood` пишет только главный агент-интегратор (Оркестратор). Сабагенты и внешние агенты — только read-only разведка, черновики патчей и отчёты; их единственный возможный файл записи — собственный отчёт в `coord/reports/` (или отчёт возвращается текстом Оркестратору).
8. **Drop-in семантика.** Сохранять публичные имена, форматы JSON/DataStream, порядок операций, float-семантику и даже известные баги апстрима (их фиксируют в wiki как «preserved upstream bug»), а не «улучшать» поведение.
9. **Безопасность.** Не читать и не цитировать секреты; не выполнять сетевые загрузки репозитория; git-операции (коммит, ветки, worktree, merge) выполняет только Оркестратор.

### 1.4. Термины

| Термин | Значение |
|---|---|
| E-этап | Нумерованный логический шаг (`E198`, `E199`, …), соответствующий одному коммиту и одной wiki-странице |
| Модуль MNN | Кодовый домен оригинала из `wiki/00-plan-modules.md` (M01–M24); не путать с вехами M1–M6 из §7 |
| REA | Подход `Reverse Engineer Anything`: оригинал → модель → тесты → порт → wiki → коммит |
| Deferred | Явно отложенный символ/поведение с указанием оригинала; не влияет на честность отчёта, но запрещает выдумывать реализацию |
| Lease | Аренда задачи агентом: `owner` + `heartbeat`; истекает без обновления, после чего задачу можно переназначить |
| Drop-in | Замена оригинала без изменения внешних контрактов (имена, данные, порядок операций, float-семантика) |

---

## 2. Архитектура и стратегия порта

### 2.1. Целевая архитектура

Единый пакет `bloodbound` (`package.blood`: `name: "bloodbound"`, `version: "0.1.0"`, `entry: "bloodbound.main"`). Весь порт живёт в `main.blood` (52 661 строка на E197) как `namespace bloodbound`: приватные функции/структуры модулей и один `pub fn main()` (`main.blood:6677`). Внешние контракты — только через drop-in имена и форматы, ожидаемые оригиналом и тестами.

| Слой | Содержимое | Кодовые модули | Статус на E197 |
|---|---|---|---|
| L0. Ядро данных | математика, векторы, интерполяция, алгоритмы, строки, DataStream, JSON/JsonPath/Patch, изображения, геометрия, свет, аудио-DSP, headless-рендер | M01–M12, M24-часть | базово закрыт (см. §3.2) |
| L1. Контент и модели | базы и модели игровых данных, `Json`-конфиги, `DataStream`-кодеки, `OrderedMap`, `IdMap`, `Perlin`/`Random`, частицы, биомы, эффекты | M04b*, M06, M07, M10, M13-часть | E189–E197 закрыли большую часть моделей; хвосты в §3.3 |
| L2. Симуляция и мир | worldgen, террейн, сущности, физика, игрок, предметы, бой, Lua-биндинги, проводка | M13–M20 | частично: мир/модели и Lua-модели без VM; основной объём впереди |
| L3. Рантайм-сервисы | файловая система/хранилище, zstd, Lua VM, сеть, рендер, окно, звук, UI | M19, M21–M22 | модели/подмножества; живые адаптеры впереди |
| L4. Приложение | клиент, сервер, платформа, точка входа, `bloodbound.exe` | M23 | не портировано; финальная цель |

**Поток вызовов целевой системы:** `main()` → конфигурация/ассеты → `UniverseServer`/`UniverseClient` → `WorldServer`/`WorldClient` → сущности/игрок/мир → Lua-скрипты → сеть/рендер/аудио/UI. Каждый слой тестируется изолированно через инъекцию фасадов (`SpawnerFacade`, `ParticleManager`, `CommandHandler`, `AudioInstance` и т.п.), как это уже сделано в E189–E197.

### 2.2. Стратегия порта

1. **Снизу вверх по зависимостям, вертикальными срезами по модулям.** Сначала закрываются чистые модели и алгоритмы (L0–L1), затем поведение с внедрёнными фасадами, затем живые адаптеры (L3) и интеграция (L4). Не начинать тяжёлый модуль, пока его зависимости не приняты или не оформлены как Deferred-фасад.
2. **Контракт сначала (recon-first).** Для каждого E-этапа Рекон-исследователь фиксирует: сигнатуры, строки оригинала, исключения/ошибки, порядок полей, краевые случаи, тест-векторы, список недостающих зависимостей. Только после этого Имплементер-ревьюер готовит patch proposal, а Верификатор проверяет независимо.
3. **Сначала тест-векторы, потом код.** Для каждого модуля добавляется `test "bloodbound.<E> <name>"` (или расширение существующего блока), покрывающий happy path, краевые случаи, ошибки и round-trip форматов. Эталон — оригинал, а не догадка.
4. **Инъекция зависимостей вместо раннего рантайма.** Пока нет Lua VM, сети, рендера или ФС, модули портируются с внедряемыми фасадами и чистыми функциями; живой адаптер появляется на своём этапе (E216–E231). Так сделаны `ParticleManager` (E197), `SpawnerFacade`, `CommandHandler`, `AudioInstance`.
5. **Сохранение багов апстрима.** Если оригинал содержит ошибку (например, `includeBack` дропается при `toJson`, цикл `speciesMap` в E192, UAF/квирки `OrderedMap` в E196), порт повторяет поведение и документирует это в `Key semantics preserved` / `Deferred`.
6. **Явный реестр долгов.** Каждая wiki-страница имеет раздел `Deferred`; сводка ведётся в `wiki/00-plan-modules.md` и дублируется в `coord/reports/` как минимум при закрытии вехи. Никаких «молчаливых» заглушек.
7. **Декомпозиция тяжёлых файлов.** Для файлов >1000 строк (см. §3.3) запрещён «большой взрыв»: этап дробится на задачи ≤400–600 строк оригинала или ≤1 связной класс/подсистему, с интерфейсом-фасадом и отдельными тестами. Каждая задача проходит один и тот же цикл и при необходимости становится отдельным E-этапом (E219–E231).
8. **Переиспользование локального тулчейна — только после проверки.** В `D:\Projects\BloodStarBound\blood` разведаны (чтение без изменения) `std/compress/zstd.blood` (RFC 8878, документация в шапке), `pkg/lua` (`lexer`, `parser`, `vm`, `stdlib`), `pkg/audio`, `pkg/gpu`, `pkg/ui`. План разрешает spike-задачу на их пригодность (capabilities/grants/FFI, совместимость с пакетом `bloodbound`), но **не гарантирует** их API и не требует слепо импортировать: решение фиксируется в отчёте этапа (E215, E216, E226, E227).

### 2.3. Правила доказательства соответствия

| Аспект | Как доказывается |
|---|---|
| Сигнатуры и поведение | Ссылка на `OpenStarbound/source/<путь>:<строки>` в отчёте и в `wiki/<page>.md`; тест воспроизводит сценарий оригинала |
| Формат данных | Round-trip тест JSON/DataStream: `toJson`/`fromJson`, порядок ключей, `toJson` после `fromJson`, кодеки `operator<<`/`>>` |
| Ошибки и исключения | Точный текст ошибки (например, `"::get called on uninitialized Perlin"`) и условие срабатывания; тест на негативный сценарий |
| Float-семантика | Явные f32/f64 там, где оригинал использует `float`/`double`; проверка порядка операций и округлений; отдельный тест для граничных значений |
| Непортированные зависимости | Раздел `Deferred` с `файл:строки`; при необходимости — фасад с задокументированным контрактом, не выдаваемый за полный порт |
| Отсутствие регрессий | Полный прогон `blood test --engine native`; сравнение числа тестов и результата с предыдущим этапом |

---

## 3. Текущее состояние на E197

### 3.1. Снимок репозитория (только чтение, git-команды не запускались)

| Параметр | Значение | Подтверждение |
|---|---|---|
| Дата среза | 2026-12-26 | — |
| Ветка / HEAD | `main` / `7bd0d53c776dd9207d9d647bab8ee7bd46c3ebb2` | `.git/refs/heads/main`, последняя запись `.git/logs/HEAD` |
| Последний коммит | `E197/M04b2 Particle + typed ParticleConfig/ParticleDatabase + ParticleManager models` | `.git/logs/HEAD` |
| `main.blood` | 52 661 строка; `namespace bloodbound`; 5 196 `priv fn`, 475 `priv struct`, 1 `pub fn main()` (строка 6677); 182 маркера `// -----` | подсчёт по файлу |
| Тесты | 260 блоков `test "..."`; последний — `bloodbound.E197 particle` (строка 52137); базовый результат 260/260 | `main.blood`, `wiki/00-plan-modules.md:350` |
| Wiki | 249 страниц `wiki/*.md`; журнал E1–E197 и таблица модулей M00–M24 | `wiki/`, `wiki/00-plan-modules.md` |
| Пакет | `Package { name: "bloodbound", version: "0.1.0", entry: "bloodbound.main" }` | `package.blood` |
| Координация | каталог `BloodBound/coord/` отсутствует | листинг каталога |
| Артефакт | `bloodbound.exe` в корне `BloodBound` (пересобирается финальным шлюзом) | листинг каталога |

### 3.2. Что уже закрыто (сводка по E1–E197)

| Домен | Закрытые возможности (подтверждение) |
|---|---|
| Ядро и данные (M01–M12, M24) | математика/векторы/интерполяция/алгоритмы, строки/кодировки/DataStream, JSON + JsonPath + JsonPatch + FormattedJson, `StarImage`/PNG (M07c, см. wiki), HSV/цвета, ImageProcessing (E33, `wiki/m07i-image-processing.md`), геометрия/полигоны/коллизии, освещение, аудио-DSP/ресемплинг, headless-рендер, `WidgetParser`/`GuiReader` |
| ImageScaling | порт E32/M07h (`wiki/m07h-image-scaling.md`, `main.blood:18441` и далее); closeout E199: bicubic ipart+0..+3, литеральные формы lerp/cubic4, nearest raw-copy для float, parity-тест; Deferred float-output буфера закрыт (не нужен) |
| Игровые модели (M04b*) | базы и модели E189–E197: `MicroDungeonFactory`, `LightSource`, `EntitySplash`, `RenderCallback`, `MaterialTypes`, `DamageDatabase`, `TechDatabase`, `DanceDatabase`, `StatusEffectDatabase`, `VehicleDatabase`, `PlayerCodexes`, `RadioMessageDatabase`, `FallingBlocksAgent`, `PlayerTypes`, `StatisticsDatabase`, `PlayerTech`, `PlayerDeployment`, `EffectEmitter`, `UniverseSettings`, `Biome`, `IdMapWrapper`, `PatternedNameGenerator`, `OrderedMapWrapper`, `Particle`/`ParticleConfig`/`ParticleDatabase`/`ParticleManager` (`wiki/00-plan-modules.md:339-350`) |
| Численные модели | `RandomSource`, `Perlin` (D) и `PerlinF` (M13b/M13c/M13d), `Perlin3D`-обёртки; но есть расхождения parity (ниже) |
| Сеть (модели) | все пакеты `StarNetPackets.hpp` (E104), `NetElement`-модели, `VersionedJson`/`VersioningDatabase`, модели сокетов TCP/UDP (E183/M04bo), zlib-framing; живые сокеты и серверные циклы не портированы |
| Сжатие | zstd-декодер Raw/RLE-блоков и Raw-энкодер + xxhash64 (M25b/M25c, `wiki/m25b-zstd-subset.md`, `wiki/m25c-xxhash-zstd-encode.md`); сжатые блоки (FSE/Huffman) не сделаны |
| Lua | конвертеры и модели типов без VM/биндингов (M19-часть) |
| Прочее | `Assets` registry/FramesSpecification, `BTree` policy, базы `SpawnProfile`/`UniverseSettings`/`Biome`, `StatusController`, `ParticleDatabase`, проводка-модели; полный перечень — `wiki/00-plan-modules.md` |

> Граница честности: «закрыто» выше означает «есть порт и тест на уровне модели/чистой функции согласно wiki», а не «подсистема работает в живом клиенте». Живые рендер, сеть, Lua VM, ФС/потоки и приложение — впереди.

### 3.3. Незакрытые хвосты и среды выполнения

| Хвост | Оригинал (файл:строки / объём) | Что именно не закрыто и что нужно | Задача |
|---|---|---|---|
| **E198 Perlin parity** | `core/StarPerlin.hpp:184-203` (конструкторы JSON), `:281,295,309` (ошибка uninitialized), `:349-362` (`toJson`), `:589,593,614,618,641,645` (`offset`/`gain`); `StarPerlin.cpp:5-10` (имена типов) | В `main.blood:2325-2375` (`PerlinD`) и `:5984,6148-6156` (`PerlinF`): имена типов сейчас `"Perlin"`, `"Billow"`, `"RidgedMulti"`, `"Uninitialized"` вместо строчных `uninitialized/perlin/billow/ridgedMulti`; `perlin_from_json` не читает `offset/gain` и не проверяет обязательный `seed`; нет `toJson` с порядком ключей `seed, octaves, frequency, amplitude, bias, alpha, beta, offset, gain, type`; при `typ == 0` `perlin_get1/2` возвращают `bias` (`main.blood:2326,2340`), тогда как оригинал бросает `PerlinException("::get called on uninitialized Perlin")` | E198 |
| **ImageScaling + ChatProcessor** | `core/StarImageScaling.cpp` (162 строки; `scaledSize`/`scaleNearestWindow` и др. — строки 9-20); `game/StarChatProcessor.hpp:12-86` (88 строк), `game/StarChatProcessor.cpp:5-49` (296 строк) | ImageScaling закрыт в E199 (`wiki/m07h-image-scaling.md`: bicubic ipart+0..+3, литеральные формы lerp/cubic4, nearest raw copy для float и byte-clamp для bilinear/bicubic, parity-тест; Deferred float-output закрыт). ChatProcessor портирован в E200 (`wiki/m04b3-chatprocessor.md`) | E199, E200 |
| **Spawner / Ambient / Parallax / BiomePlacement** | `game/StarSpawner.hpp:18-60` + `.cpp` (116/350 строк); `StarAmbient.hpp:13-59` + `.cpp` (69/174); `StarParallax.hpp:13-59` + `.cpp` (78/275); `StarBiomePlacement.hpp:16-58` + `.cpp` (99/298) | Spawner: фасад `SpawnerFacade` (`StarSpawner.hpp:18-42`), спавн-ячейки, TTL-кэш, интеграция `SpawnTypeDatabase`; Ambient: `AmbientTrackGroup`/`AmbientNoisesDescription`/`AmbientManager` с инъекцией `AudioInstance`; Parallax: `ParallaxLayer`/`Parallax` store/DataStream, `Directives`/`TreeVariant` могут быть не портированы → Deferred; BiomePlacement: `BiomeItemDistribution`, `PerlinF`-веса, режимы `Floor/Ceiling/Background/Ocean` | E208, E209, E210, E211 |
| **ForceRegions / PlayerLog / SpawnTypeDatabase** | `game/StarForceRegions.hpp:9-58` + `.cpp` (92/199); `StarPlayerLog.hpp:11-51` + `.cpp` (54/127); `StarSpawnTypeDatabase.hpp:13-44` + `.cpp` (91/146) | ForceRegions: `PhysicsCategoryFilter`, `DirectionalForceRegion`, `RadialForceRegion`, JSON/DataStream; PlayerLog: смерти/время/сканы/радио/кино/коллекции; SpawnTypeDatabase: `SpawnParameters` (`Area/Region/Time`), `compatible`, взвешенный выбор | E201, E204, E205 |
| **LiquidsDatabase / TenantDatabase** | `game/StarLiquidsDatabase.hpp:12-44` + `.cpp` (100/156); `StarTenantDatabase.hpp:12-44` + `.cpp` (72/103) | Liquids: `LiquidSettings`, взаимодействия `LiquidInteractionResult`, параметры движка/дренаж; Tenant: `Tenant`, `TenantSpawnable`, `TenantRent`, критерии колонии; зависят от существующих Liquid/Chat-моделей E184 и JSON | E202, E203 |
| **DisplacementSelector / WormCave / KarstCave** | `game/terrain/StarDisplacementSelector.hpp:9-33` + `.cpp` (34/69); `StarWormCave.hpp:8-37` + `.cpp` (39/157); `StarKarstCave.hpp:8-44` + `.cpp` (61/114) | Нужны `TerrainSelector`/`TerrainSelectorParameters` (из `StarTerrainDatabase`, 155/63), `HashLruCache` (LruCache), `RandomSource`, `PerlinF` parity; DisplacementSelector — смещение по двум PerlinF и clamp; WormCave/KarstCave — секторные генераторы с кэшем | E207, E212–E214 |
| **ModStorage / CollectionDatabase** | `game/StarModStorage.hpp:11-41` + `.cpp` (63/168); `StarCollectionDatabase.hpp:10-43` + `.cpp` (60/128) | ModStorage: политика per-mod JSON, лимит `MaxModDataSize = 4 MiB`, `WriteDelayMillis = 2000`, `get/set/keys/clear/flush`; реальные поток/ФС — отдельно (E218). CollectionDatabase: `CollectionType`, `Collection`, `Collectable`, загрузка/выборки | E206, E204 |
| **zstd decode/compress** | `core/StarZSTDCompression.cpp:2` (`#include <zstd.h>`) | Только Raw/RLE-блоки декодера и Raw-энкодер (M25b/M25c). Нет FSE/Huffman-сжатых блоков (тип 2), потокового API и совместимости по степени сжатия. В локальном тулчейне есть `blood/std/compress/zstd.blood` — проверить пригодность или портировать FSE/Huffman | E215 |
| **Lua runtime** | `core/StarLua.hpp` (2245 строк), `StarLua.cpp` (1581), `game/scripting/StarWorldLuaBindings.cpp` (2399), `StarLuaEntityContext.cpp` (974), `StarPlayerLuaBindings.cpp` (876), `StarRootLuaBindings.cpp` (647) | Есть только конвертеры/модели. Нет VM, окружений, загрузки скриптов, биндингов Root/Universe/World/Player/EntityContext, сопрограмм/ошибок. В тулчейне разведан `blood/pkg/lua` (`lexer/parser/vm/stdlib/lua_tests.blood`) — spike перед выбором «адаптировать или портировать» | E216–E217 |
| **Рендер** | `application/StarRenderer_opengl.cpp` (1442), `StarMainApplication_sdl.cpp` (1378), `rendering/StarWorldPainter.cpp` (324), `StarEnvironmentPainter.cpp` (499), `StarTextPainter.cpp` (541), `StarTilePainter.cpp` (394), `StarFontTextureGroup.cpp` (134) | Есть headless-модели M12; нет живого окна, GPU-бэкенда, painter-цикла, шрифтовых атласов, UI-экранов. В тулчейне разведаны `pkg/gpu` (README: standalone, без in-repo потребителей, backend-драйверы вне пакета) и `pkg/ui` (нативные хосты Win/mac/Linux); spike E226 | E225–E228 |
| **Сеть** | `game/StarUniverseServer.cpp` (3214), `StarWorldServer.cpp` (3155), `StarWorldClient.cpp` (2882), `StarUniverseConnection.cpp` (308), `StarSystemWorldServer.cpp` (466), `StarWorldServerThread.cpp` (323), `StarWorldClientThread.cpp` (169), `client/StarClientApplication.cpp` (1429), `server/main.cpp` (110) | Есть модели пакетов/сокетов, zlib/zstd-подмножества. Нет живого транспорта, потоков, handshake/версионирования, серверных/клиентских циклов, мира и вселенной; зависит от E215, E218 и игровых подсистем | E229–E231 |
| **Тяжёлые файлы** | `game/StarUniverseServer.cpp` 3214, `StarWorldServer.cpp` 3155, `StarPlayer.cpp` 3015, `StarWorldClient.cpp` 2882, `StarHumanoid.cpp` 2574, `scripting/StarWorldLuaBindings.cpp` 2399, `core/StarLua.hpp` 2245, `frontend/StarMainInterface.cpp` 1707, `base/StarAssets.cpp` 1702, `StarNetPackets.cpp` 1666, `StarWorldGeneration.cpp` 1610, `StarDungeonGenerator.cpp` 1601 | Не портировать целиком одним куском: дробить по фасадам и связным классам (≤400–600 строк оригинала на патч), каждый кусок — тест + отчёт; см. §4 (E219–E231) и §7 | E219–E231 |

---

## 4. Этапы E198 → финальная сборка и DAG задач

### 4.1. Правила нумерации и ролей

- E198–E232 — последовательность этапов; **один E-этап = один логический коммит + одна wiki-страница** (исключение: организационный `E198-T0`, который не является модулем и не получает отдельную модульную wiki-страницу).
- Роли в таблице: **ORC** — Оркестратор/главный writer; **RCN** — Рекон-исследователь; **IMP** — Имплементер-ревьюер; **VER** — Верификатор. Подробно — §5.
- Содержательные зависимости указаны в `Deps`; все задачи, кроме `E198-T0`, неявно требуют завершённого `E198-T0` (наличие `coord/`). `E199` и `E200` можно вести параллельно с `E198` после bootstrap. Если этап декомпозирован на волны, волны нумеруются как подэтапы (`E217a`, `E217b`, …), и каждый подэтап получает собственный коммит и wiki-страницу; один коммит не смешивает разные логические части.
- После каждого E-этапа число тестов и результат полного gate фиксируются в отчёте и wiki; целевой минимум — baseline 260/260 без регрессий плюс новые тесты этапа.

### 4.2. DAG задач

| ID | Этап / модуль | Задача | Deps | Роль | Критерий приёмки (кратко) |
|---|---|---|---|---|---|
| E198-T0 | OPS | Bootstrap `coord/`: `tasks.json`, `agents.json`, `action-log.jsonl`, `status-board.md`, `reports/` | — | ORC | Каталог создан, реестр содержит задачи E198–E232, журнал и `status-board.md` соответствуют §6; коммит `OPS: bootstrap coord` |
| E198-T1 | E198 / M13e | Recon-контракт Perlin parity: `PerlinD`/`PerlinF`, JSON ctor, `toJson`, имена, ошибки, тест-векторы | — | RCN | Отчёт `E198-T1--…` с цитатами `StarPerlin.hpp:184-203,281,295,309,349-362,589,593`, `StarPerlin.cpp:5-10` и списком расхождений; вопросы к Оркестратору закрыты |
| E198-T2 | E198 / M13e | Реализация parity: строчные имена типов, `offset/gain`, `seed`-контракт JSON, `toJson` с точным порядком ключей, ошибка uninitialized | E198-T1 | IMP | Patch proposal + тест-кейсы; `PerlinD` и `PerlinF` покрыты; старые M13-тесты не ослаблены |
| E198-T3 | E198 / M13e | Независимая верификация, wiki `m13e-perlin-parity.md`, коммит | E198-T2 | VER → ORC | Полный gate зелёный; `toJson` порядок `seed,octaves,frequency,amplitude,bias,alpha,beta,offset,gain,type`; ошибка `"::get called on uninitialized Perlin"`; 1 коммит + 1 wiki |
| E199-T1 | E199 / M07j | ImageScaling closeout: аудит E32 (`main.blood:18441+`), закрытие/подтверждение Deferred float-output буфера, parity-тесты | — | IMP + VER | Все функции `StarImageScaling.cpp` (162 строки) сверены; Deferred оформлен или закрыт; wiki `m07h-image-scaling.md` обновлена |
| E200-T1 | E200 / M04b3 | `ChatProcessor` модель: клиенты, ники, каналы, broadcast/message/whisper, `CommandHandler`, pending messages, promises | — | IMP + VER | Поведение `StarChatProcessor.hpp:12-86` и `.cpp` покрыто тестами; зависимости Chat-типов E184 подтверждены; wiki `m04b3-chatprocessor.md` |
| E201-T1 | E201 / M04b4 | `SpawnTypeDatabase` + `SpawnParameters` (`Area/Region/Time`, `compatible`, взвешенный выбор) | — | IMP + VER | JSON-форматы и ошибки по `StarSpawnTypeDatabase.hpp:13-44` + `.cpp` (146 строк) воспроизведены; wiki |
| E202-T1 | E202 / M04b5 | `LiquidsDatabase` + `LiquidSettings` + `LiquidInteractionResult` | — | IMP + VER | Поля/взаимодействия/движковые параметры по `StarLiquidsDatabase.hpp:12-44` + `.cpp` (156 строк); зависимости E184 подтверждены; wiki |
| E203-T1 | E203 / M04b6 | `TenantDatabase`: `Tenant`, `TenantSpawnable`, `TenantRent`, критерии колонии | — | IMP + VER | JSON/ошибки по `StarTenantDatabase.hpp:12-44` + `.cpp` (103 строки); инъекция загрузки ассетов; wiki |
| E204-T1 | E204 / M04b7 | `PlayerLog` + `CollectionDatabase` (`CollectionType`, `Collection`, `Collectable`) | — | IMP + VER | JSON round-trip и все методы `StarPlayerLog.hpp:11-51`, `StarCollectionDatabase.hpp:10-43`; один коммит + wiki `m04b7-playerlog-collections.md` |
| E205-T1 | E205 / M04b8 | `ForceRegions`: `PhysicsCategoryFilter`, `DirectionalForceRegion`, `RadialForceRegion` | — | IMP + VER | JSON/DataStream/`check`/`translate` по `StarForceRegions.hpp:9-58` + `.cpp` (199 строк); wiki |
| E206-T1 | E206 / M04b9 | `ModStorage` policy-модель: лимит 4 MiB, debounce 2000 мс, `get/set/keys/clear/flush` через инъекцию ФС/часов | — | IMP + VER | Семантика `StarModStorage.hpp:11-41` + `.cpp` (168 строк); без реального потока; Deferred на live-адаптер зафиксирован; wiki |
| E207-T1 | E207 / M13f | `LruCache`/`HashLruCache` + `TerrainSelector`/`TerrainSelectorParameters` (минимум из `StarTerrainDatabase`) | — | IMP + VER | Кэш-политика и базовый интерфейс селектора покрыты тестами; цитаты `game/StarTerrainDatabase.*`; wiki |
| E208-T1 | E208 / M13g | `Spawner` + `SpawnerFacade`: ячейки, activate/update, spawn/despawn, TTL | E201, E194 | IMP + VER | `StarSpawner.hpp:18-60` + `.cpp` (350 строк) через фасад; TtlCache/IdMap задействованы; wiki |
| E209-T1 | E209 / M13h | `AmbientTrackGroup`, `AmbientNoisesDescription`, `AmbientManager` с инъекцией `AudioInstance` | E194 | IMP + VER | JSON round-trip и логика смены треков/grace/fade по `StarAmbient.hpp:13-59` + `.cpp` (174 строки); wiki |
| E210-T1 | E210 / M13i | `ParallaxLayer`/`Parallax` store/DataStream/fadeToSkyColor; UI/рендер — Deferred | — | IMP + VER | `StarParallax.hpp:13-59` + `.cpp` (275 строк); зависимости `Directives`/`TreeVariant` явно оформлены Deferred, если отсутствуют; wiki |
| E211-T1 | E211 / M13j | `BiomePlacement`: `BiomeItemDistribution`, `BiomeItem`, режимы `Floor/Ceiling/Background/Ocean` | E198-T3, E194 | IMP + VER | `StarBiomePlacement.hpp:16-58` + `.cpp` (298 строк), PerlinF-веса; тест на распределение/приоритеты; wiki |
| E212-T1 | E212 / M13k | `DisplacementSelector`: смещения по двум PerlinF, влияния, `yClamp` | E207, E198-T3 | IMP + VER | `StarDisplacementSelector.hpp:9-33` + `.cpp` (69 строк); тесты границ/clamp; wiki |
| E213-T1 | E213 / M13l | `WormCaveSector`/`WormCaveSelector`: сектора, кэш, генерация значений | E207 | IMP + VER | `StarWormCave.hpp:8-37` + `.cpp` (157 строк); детерминизм по seed; wiki |
| E214-T1 | E214 / M13m | `KarstCaveSelector`: слойные PerlinF, секторный кэш, значения | E207, E198-T3 | IMP + VER | `StarKarstCave.hpp:8-44` + `.cpp` (114 строк); детерминизм и границы секторов; wiki |
| E215-T1 | E215 / M25e | zstd compressed blocks: FSE/Huffman decode/encode, streaming-контракт; spike на `std.compress.zstd` или собственный порт | — | RCN + IMP + VER | Векторы RFC 8878 и сжатые блоки типа 2 проходят; выбор и ограничения зафиксированы; wiki `m25e-zstd-compressed.md` |
| E216-T1 | E216 / M19a | Spike Lua VM + `StarLua` core: окружение, загрузка, ошибки, стек/значения | — | RCN + IMP + VER | Решение «адаптировать `pkg/lua` или портировать» с тестами; минимальный VM-контракт `core/StarLua.*`; wiki |
| E217-T1 | E217 / M19b | Lua bindings: конвертеры, `LuaEntityContext`, Root/World/Player bindings (волны `E217a`, `E217b`, … — отдельные коммиты и wiki) | E216-T1 | IMP + VER | Биндинги сверены с `game/scripting/*` (объёмы §3.3); Deferred-волны перечислены; тесты на каждый биндинг-набор |
| E218-T1 | E218 / M05r | Runtime I/O: реальные ФС/ассеты, `WorldStorage`, потоки/синхронизация, `ModStorage` adapter | E215-T1 | IMP + VER | Чтение/запись/ошибки/конкурентность на `D:`-путях; тесты с временным каталогом; wiki |
| E219-T1 | E219 / M14r | Movement/physics/collision: `MovementController`, `ActorMovementController`, pathfinding | — | IMP + VER | Декомпозиция по классам; тесты движения/коллизий по оригиналам `StarMovementController.*`; wiki |
| E220-T1 | E220 / M15r | Entities/AI: `EntityMap`, `EntityFactory`, Npc/Monster/Object/Plant (волны `E220a`, `E220b`, …) | E219-T1, E208-T1 | IMP + VER | Фабрика/карта/жизненный цикл сущностей и спавн работают через фасады; каждая волна ≤400–600 строк оригинала, свой коммит + wiki |
| E221-T1 | E221 / M16r | Player/Humanoid/Inventory/items: `StarPlayer`, `StarHumanoid`, `StarPlayerInventory`, item-логика (волны `E221a`, `E221b`, …) | E220-T1 | IMP + VER | Инвентарь/экипировка/движение игрока покрыты тестами; тяжёлые файлы раздроблены; у каждой волны коммит + wiki |
| E222-T1 | E222 / M18r | Combat/Status/Projectile/Wire: `StatusController`, `Projectile`, `Monster`, проводка | E221-T1 | IMP + VER | Статусы/урон/снаряды/проводка по оригиналам, без выдуманных символов; wiki |
| E223-T1 | E223 / M13r | World generation/dungeon/layout/template: `WorldGeneration`, `DungeonGenerator`, `WorldLayout`, `WorldTemplate`, TMX/Image/MicroDungeon (волны `E223a`, …) | E212, E213, E214, E220 | IMP + VER | Генерация мира/подземелий детерминирована по seed; секторные селекторы и Spawner интегрированы; волны по классам, у каждой коммит + wiki |
| E224-T1 | E224 / M22c | Chat/commands/quests интеграция: `CommandProcessor`, `ChatProcessor` в клиент/сервер, `Quests` | E200, E221 | IMP + VER | Маршрутизация чата и команд между клиентом/сервером; квесты-модели; тесты; wiki |
| E225-T1 | E225 / M12r | Headless render/UI pipeline: `rendering/*`, painter-цикл, шрифтовые метрики, `FakeShell`/`Tape`-тесты | E218, E223 | IMP + VER | Кадр строится детерминированно без окна; голден-снапшоты/команды отрисовки; wiki |
| E226-T1 | E226 / M23g | GPU/window backend: Win32-хост, `pkg/gpu`/`pkg/ui` или SDL/OpenGL-адаптер (spike + решение) | E225-T1 | RCN + IMP + VER | Окно/контекст/буфер кадра на Windows; smoke-тест; ограничения backend зафиксированы; wiki |
| E227-T1 | E227 / M11r | Live audio: `core/StarAudio.cpp` (758 строк) + адаптер `pkg/audio` или системный выход | E225-T1 | IMP + VER | Микширование/ресемплинг/поток аудио; headless-тест + smoke; wiki |
| E228-T1 | E228 / M21r | Frontend/UI screens: `MainInterface`, инвентарь, крафт, чат, меню (волны `E228a`, `E228b`, …) | E225, E226, E224 | IMP + VER | Экраны подключаются к headless-кадрам и Win-хосту; волны по экранам, у каждой коммит + wiki |
| E229-T1 | E229 / M22n | Network transport/live protocol: TCP/UDP, handshake, версии, сжатие, `UniverseConnection`, потоки | E215, E218 | IMP + VER | Loopback-тест клиент↔сервер, пакетные корпуса, таймауты/обрывы; wiki |
| E230-T1 | E230 / M22u | Universe/World server+client: `UniverseServer`, `WorldServer`, `WorldClient`, `UniverseClient`, system-world циклы (волны `E230a`, …) | E220–E224, E229 | IMP + VER | Два пира в одном процессе проходят вход/мир/сущности/чат; детерминированные логи; волны по классам, у каждой коммит + wiki |
| E231-T1 | E231 / M23a | Application/platform entry: `ClientApplication`, `MainApplication_sdl`, `server/main`, загрузка ассетов, конфиг, single-player boot | E226, E227, E228, E230 | IMP + VER | `bloodbound.exe` запускает согласованный сценарий (single-player smoke); ошибки/пути/логи; wiki |
| E232-T1 | E232 / QA | Интеграция, производительность, аудит Deferred/ссылок, финальные тесты | E231-T1 | ORC + VER | Полный gate, бенчмарки, отчёт о Deferred, отсутствие секретов/незакрытых P0-хвостов |
| E232-T2 | E232 / REL | Финальная release-сборка и фиксация релиза | E232-T1 | ORC + VER | `blood check` + `blood lint` + `blood build --release --opt 2 -o bloodbound.exe` с `D:`; коммит/тег релиза; финальный отчёт |

> Примечание к зависимостям: E199/E200/E204/E205/E206/E207/E210/E215/E216/E219 могут выполняться параллельно (разные read-only исследователи и имплементеры) при условии, что Оркестратор — единственный писатель `main.blood`, а задачи не перекрываются по изменяемым строкам. Перед стартом зависимого этапа Оркестратор сверяет, что его `deps` имеют статус `done` или явно принятый Deferred-контракт.

---

## 5. Мульти-провайдерная модель агентов

### 5.1. Роли

| Роль | Код | Кто пишет | Обязанности | Что запрещено |
|---|---|---|---|---|
| **Оркестратор / главный writer** | ORC | `main.blood`, `wiki/`, `package.blood`, `coord/tasks.json`, `coord/agents.json`, `coord/action-log.jsonl`, `coord/status-board.md` | Декомпозиция, выдача и аренда задач, единоличная правка `main.blood` и wiki, запуск шлюзов, приёмка/отклонение по отчёту Верификатора, коммит, фиксация артефактов, разрешение конфликтов и Deferred | Назначать задачу без зависимости/без отчёта; коммитить без зелёного gate; скрывать Deferred |
| **Рекон-исследователь** | RCN | только свой отчёт `coord/reports/<task_id>--<agent_id>--r<N>.md` (или отчёт в ответе) | Read-only разведка оригинала: сигнатуры, строки, исключения, тест-векторы, карта зависимостей, поиск недостающих символов, оценка объёма, предложение дробления тяжёлых файлов | Править `main.blood`, wiki, coord-реестры; выдумывать символы; выдавать догадку за факт |
| **Имплементер-ревьюер** | IMP | только свой отчёт/patch proposal в `coord/reports/` | Проектирует и предлагает patch (дифф или точное описание вставки), тест-кейсы, self-review; кросс-ревью patch proposal другого агента; проверяет соответствие drop-in и цитат | Применять patch к `main.blood`; коммитить; менять файлы, не входящие в задачу |
| **Верификатор** | VER | только `coord/reports/<task_id>--<agent_id>--verify.md` (или отчёт в ответе) | Независимая проверка: читает оригинал сам, сверяет строки и семантику, проверяет тесты/шлюзы, отсутствие секретов и регрессий, выносит `ACCEPT`/`REJECT` с причинами | Писать код в `main.blood`; принимать по отчёту автора без собственной проверки; принимать при красном gate |

**Жёсткое правило:** в `main.blood`, `wiki/` и `package.blood` пишет только Оркестратор (главный агент-интегратор). Сабагенты/внешние агенты — read-only относительно исходников; их единственная возможная запись — собственный уникальный файл отчёта в `coord/reports/`, если это разрешено средой; иначе они возвращают отчёт текстом, а Оркестратор сохраняет его и вносит запись в журнал.

### 5.2. Провайдеры и модели

Ниже перечислены **заявленные/примерные** каналы и ID. Фактическую доступность, точное имя модели и лимиты Оркестратор проверяет перед запуском (например, запросом списка моделей у провайдера); в промпт и отчёт попадают только `provider` и `model`, без ключей и токенов.

| Провайдер / канал | Пример ID | Типовые роли | Режим запуска | Ограничения |
|---|---|---|---|---|
| Нативный сабагент `explore` | `explore` | RCN | Фон для широкого поиска; синхронно для точечного вопроса | Read-only, без записи; не правит `main.blood` |
| Нативный сабагент `general` | `general` | RCN, IMP, VER | Фон для многошаговых исследований; синхронно для коротких проверок | Не пишет `main.blood`/wiki/coord-реестры |
| opencode | `opencode/deepseek-v4.1-flash-free`, `opencode/big-pickle` | RCN, IMP, VER | Фон (батчи), синхронно для блокирующих вопросов | ID примерные; проверять доступность; без секретов в промпте |
| claude | `<модель claude>` | RCN, IMP, VER | Фон для ревью/разведки; синхронно для критичных решений | Не передавать ключи/куки; не разрешать прямые коммиты |
| codex | `<модель codex>` | IMP, VER | Фон для patch proposal/ревью | Только отчёт/patch proposal; без доступа к секретам |
| antigravity (Claude/Gemini) | `<модель Claude/Gemini>` | RCN, VER | Параллельная фоновая разведка/ревью | Модель уточняется у провайдера; без записи в исходники |
| muse | `<модель muse>` | RCN, VER | Фон | Заявленный канал; доступность не гарантирована |
| bob | `<модель bob>` | RCN, VER | Фон | Заявленный канал; доступность не гарантирована |
| compatible | `<любой OpenAI-совместимый ID>` | RCN, IMP, VER | Только через Оркестратора | Совместимость API/лимиты проверяются; без секретов и автозагрузки репозитория |

### 5.3. Правила запуска

1. **Фон vs синхронно.** Read-only разведка, кросс-ревью, параллельные проверки — в фоне (`background`) с `client_request_id`. Блокирующие решения (архитектурный выбор, приёмка, коммит, финальный gate) и короткие уточнения — синхронно у Оркестратора. Фоновый агент не запускает вложенных писателей и не делает коммитов.
2. **Worktree vs shared checkout.** Общий checkout `D:\Projects\BloodStarBound` — рабочее пространство Оркестратора. Внешние агенты работают с ним только на чтение. Если нужен черновик кода в файлах, Оркестратор создаёт отдельный worktree на `D:` (например, `D:\Projects\BloodStarBound-worktrees\<task_id>`) и отдельный `--db` на `D:`; агент пишет только в этот worktree. Перенос изменений в `main.blood` и коммит делает Оркестратор. Два агента никогда не пишут в один файл и в один checkout.
3. **`client_request_id`.** Каждый запуск получает идемпотентный ключ `<task_id>-<agent_id>-r<N>` (например, `E198-T2-impl-01-r1`). Повтор при сбое использует **тот же** `client_request_id`; новая попытка/новый агент — новый `r<N>`. Ключ пишется в отчёт, `notes` записи журнала и `agents.json`.
4. **Ретраи при «All runs are busy».** Не спамить запусками: повторы с экспоненциальной задержкой и джиттером (15 с → 30 с → 60 с → 120 с, максимум 5 попыток), сохраняя `client_request_id`. Если очередь не освободилась — переключиться на другого провайдера/модель или отложить задачу, записав `blocked`/`notes` в журнал. Каждый повтор и итог отражаются в `action-log.jsonl`.
5. **Один писатель на файл.** Для любого файла в любой момент не более одного агента с правом записи. В `main.blood` писатель всегда один — Оркестратор; в `coord/reports/` — владелец отчёта; в `coord/tasks.json`, `agents.json`, `action-log.jsonl`, `status-board.md` — только Оркестратор.
6. **Аренда задачи.** Агент работает только с задачей, где он `owner`, статус `claimed/in_progress` и `deps` закрыты. Захват и продление — через Оркестратора (он обновляет `owner`, `provider`, `model`, `heartbeat`, `updated_at`).
7. **Секреты.** Никаких ключей/токенов/паролей/cookie/`.env` в промптах, отчётах, логах, именах файлов и командах. Не читать конфиги провайдеров и credential-файлы. При случайном попадании секрета в вывод — не копировать его, пометить `[REDACTED]` и сообщить Оркестратору.
8. **Границы изменений.** Запрещено менять `OpenStarbound/source`, `starbound-no-packed-assets`, `blood/`. Запрещены git-операции со стороны RCN/IMP/VER; git-команды и worktree — только Оркестратор.
9. **Усилие (thinking) codex-агентов.** Все новые запуски внешних codex-агентов выполняются с `tuning: {"effort": "medium"}` (указание пользователя от 2026-12-27, «на будущее»). Усилие фиксируется при запуске: `message_subagent`/resume сохраняет исходные настройки, поэтому уже запущенные на `low` сессии (E210–E216) не перезапускаются и дорабатывают на `low`. Смена усилия — только новым запуском `delegate_task`; в `agents.json` для новых codex-агентов указывать модель `gpt-6.3-astra (effort medium)`.

### 5.4. Онбординг агента (перед первой задачей)

1. Прочитать `AGENTS.md`, `PLAN.md` (§1, §4, §5, §6), карточку своей задачи в `coord/tasks.json` и wiki-страницу предыдущего этапа/зависимости.
2. Убедиться: задача в статусе `claimed`/`in_progress`, `owner` — его `agent_id`, `deps` — `done`, `heartbeat` свежий; иначе остановиться и вернуть вопрос Оркестратору.
3. Проверить HEAD (`git rev-parse HEAD` разрешён только Оркестратору; агент читает зафиксированный в `status-board.md` SHA) и что рабочее дерево не содержит чужих незакоммиченных правок.
4. Прочитать оригинальные файлы **самому** (не только отчёт предыдущего агента), выписать `файл:строки` в раздел «Прочитано» будущего отчёта.
5. Заявить в отчёте: `agent_id`, роль, `provider`, `model`, `client_request_id`, задачу, план работы и критерии приёмки.
6. Работать только в разрешённом режиме (read-only / свой отчёт / выданный worktree); при блокере — сообщить сразу, не «додумывать» символ.

---

## 6. Координация, журналирование и отчётность

### 6.1. Каталог `BloodBound/coord/`

Каталог создаётся организационным этапом `E198-T0` (в рамках текущей задачи планирования он **не создан**). Источник истины по задачам — `tasks.json`; `status-board.md` — только человекочитаемая проекция. Два источника истины запрещены: если среды не поддерживают JSON и Оркестратор вынужден перейти на `TASKS.md`, он фиксирует переход в `status-board.md` и архивирует `tasks.json`.

| Файл / каталог | Назначение | Кто пишет | Правила |
|---|---|---|---|
| `coord/tasks.json` | Канонический реестр задач: карточки E198–E232, статусы, владельцы, зависимости, приёмка, heartbeat | Только ORC | Атомарная замена (запись во временный файл на `D:` + rename) или аккуратный patch; схема §6.2; `updated_at` меняется при любом изменении |
| `coord/agents.json` | Реестр агентов/каналов: `agent_id`, роль, провайдер, модель, статус, текущая задача, последний heartbeat, `client_request_id` | Только ORC | Секретов нет; запись создаётся при онбординге; `status`: `active/offline/disabled` |
| `coord/action-log.jsonl` | Append-only журнал событий (одна JSON-строка на событие) | Только ORC (или единственный выделенный логгер по поручению ORC) | Не редактировать и не удалять строки; исправление — новой компенсирующей записью; поля и правила §6.3 |
| `coord/status-board.md` | Сводка для людей и агентов: HEAD, активные задачи, очередь review, blocked, просроченные lease, следующий шаг, счётчик тестов и gate | Только ORC | Обновляется при каждом переходе статуса и не реже раза в 30 минут активной работы; не заменяет `tasks.json` |
| `coord/dashboard/` | Визуальная панель прогресса (localhost): `collect.mjs` собирает `tasks.json`, `agents.json`, `action-log.jsonl`, `status-board.md`, `coord/reports/`, `wiki/*.md` и `git log`; `page.mjs` — HTML-шаблон; `build.mjs` пишет самодостаточный снимок `index.html`; `serve.mjs` — сервер `http://localhost:7317` (`/`, `/api/data`, `/raw?p=wiki/...`) с автообновлением каждые 15 с | ORC — вместе с каждой wiki-страницей (шаг gate: `bun coord/dashboard/build.mjs` → коммит вместе с вики); агент `claude-rcn-01` (роль DASH) — может перегенерировать снимок и улучшать `coord/dashboard/*` после своих отчётов | Проекция, не источник истины: ничего не решает и не заменяет coord-реестры; правки UI/сборщика — только в `coord/dashboard/`; после любого изменения `wiki/`, `tasks.json`, `agents.json`, `action-log.jsonl`, `status-board.md` снимок пересобирается (`bun coord/dashboard/build.mjs`) |
| `coord/reports/` | Отчёты и patch proposal: `<task_id>--<agent_id>--r<N>.md`; верификация: `<task_id>--<agent_id>--verify.md`; сводные отчёты вех: `M1--summary.md` | Автор отчёта — единственный писатель своего файла; иначе ORC сохраняет текст | Один файл = одна попытка/один вердикт; секреты не допускаются; шаблон §6.6 |

### 6.2. Реестр задач (`tasks.json`)

Обязательные поля карточки:

| Поле | Тип | Описание |
|---|---|---|
| `id` | string | Уникальный ID: `E198-T0`, `E198-T1`, … `E232-T2` |
| `title` | string | Краткое название задачи (одна строка) |
| `stage` | string | E-этап: `E198` … `E232` |
| `status` | enum | `todo/claimed/in_progress/blocked/review/done/cancelled` |
| `owner` | string \| null | `agent_id` текущего владельца lease; `null` для `todo` |
| `provider` | string \| null | Канал/провайдер владельца (`native`, `opencode`, `claude`, …) |
| `model` | string \| null | ID модели владельца без секретов |
| `deps` | string[] | ID задач-предшественников; пустой массив, если нет |
| `priority` | `P0` \| `P1` \| `P2` | P0 — блокирует этап/веху; P1 — плановый; P2 — откладываемая |
| `artifacts` | string[] | Ожидаемые/полученные артефакты: wiki-страница, отчёт, SHA коммита |
| `acceptance` | string[] | Проверяемые критерии приёмки (команды, свойства, тесты) |
| `heartbeat` | string | UTC ISO-8601 последнего heartbeat владельца (или `updated_at` при создании) |
| `updated_at` | string | UTC ISO-8601 последнего изменения карточки |

Допустимые дополнительные поля (не заменяют обязательные): `lease_until` (UTC ISO-8601, вычисляется как `heartbeat + 30 мин`), `commit` (SHA после `done`), `blocked_reason`, `deferred` (ссылки на Deferred-записи). Для `done` обязательны `commit` и wiki-страница в `artifacts`.

**Состояния и переходы:**

| Из | В | Кто инициирует | Условие / запись в журнал |
|---|---|---|---|
| `todo` | `claimed` | ORC | `deps` все `done` (или принят Deferred-контракт), `owner` пуст; назначается `owner/provider/model`, `heartbeat=now`; `action=claim` |
| `claimed` | `in_progress` | ORC по первому отчёту агента | Агент подтвердил онбординг и начал работу; `action=start` |
| `in_progress` | `review` | ORC по отчёту владельца | Отчёт и patch proposal/тесты готовы, acceptance заполнен; `action=submit` |
| `review` | `done` | ORC после `ACCEPT` от VER | Все критерии, шлюзы, wiki, цитаты, отсутствие секретов; затем один коммит; `action=accept`, `commit` |
| `review` | `in_progress` | ORC по `REJECT` от VER | Указаны конкретные причины и что переделать; новая попытка `r<N+1>`; `action=reject` |
| `in_progress` | `blocked` | ORC/владелец | Нет зависимости, неясность оригинала, сбой инструмента/провайдера; `blocked_reason`; `action=block` |
| `blocked` | `in_progress` | ORC | Блокер снят; `action=unblock` |
| `claimed`/`in_progress`/`blocked` | `todo` | ORC | Истёк lease (нет heartbeat 30 мин), добровольный release или переназначение; частичный отчёт сохраняется; `action=lease_expired` или `release` |
| любое нетерминальное | `cancelled` | Только ORC | Задача устарела/заменена/дублирует другую; обязательна причина в `notes`; `action=cancel` |
| `done`, `cancelled` | — | — | Терминальные состояния; повторное открытие — только новой задачей с новым ID |

### 6.3. Append-only журнал (`action-log.jsonl`)

Одна строка — один валидный JSON-объект (UTF-8, LF, без переносов внутри строки). Обязательные поля:

| Поле | Тип | Содержание |
|---|---|---|
| `ts` | string | UTC ISO-8601 с `Z`, например `2026-12-26T10:15:00Z` |
| `agent_id` | string | Кто выполнил действие (`orchestrator-01`, `recon-01`, …) |
| `provider` | string | `native`, `opencode`, `claude`, … |
| `model` | string | ID модели (без ключей и токенов) |
| `task_id` | string | ID задачи из `tasks.json` |
| `action` | string | Словарь: `bootstrap/onboard/claim/start/heartbeat/read/propose/submit/review/verify/accept/reject/block/unblock/lease_expired/release/commit/cancel` |
| `files_read` | string[] | Прочитанные файлы/диапазоны (`path:lines`), без секретов |
| `files_written` | string[] | Реально записанные файлы (для RCN/IMP/VER — только отчёт) |
| `commands` | string[] | Команды/проверки с кодом выхода; секреты и токены вырезаны |
| `result` | string | `ok/partial/failed/info` |
| `status` | string | Статус задачи после действия (из enum §6.2) |
| `notes` | string | Краткие пояснения, `client_request_id`, ссылки на отчёт, причина блокера |
| `commit` | string \| null | SHA коммита для `accept/commit`, иначе `null` |

**Правила ведения:** журнал только дополняется; удаление и правка строк запрещены; при необходимости исправления добавляется новая запись с пояснением. Записи упорядочены по времени; одна логическая операция — одна строка. Секреты, токены, пароли, содержимое `.env` и приватные URL не попадают в журнал; при сомнении значение заменяется `[REDACTED]`. Для каждого перехода статуса, каждого heartbeat, каждого запуска внешнего агента (включая ретраи «All runs are busy») и каждого коммита — минимум одна запись.

### 6.4. Lease, heartbeat, падение агента, приёмка

- **Claim / lease.** ORC назначает задачу (`todo → claimed`), фиксируя `owner/provider/model`, `heartbeat=now`, `updated_at=now`, и пишет `claim` в журнал. Агент не начинает работу без `owner == agent_id`.
- **Heartbeat.** TTL lease — **30 минут**. Владелец обязан обновлять heartbeat **не реже каждых 10 минут** и после каждого длительного шага/команды; ORC обновляет `heartbeat`, `updated_at`, `lease_until` и добавляет запись `heartbeat` в течение 1–2 минут после получения сигнала. При длительной задаче (>30 минут) — промежуточный отчёт каждые 30 минут.
- **Падение/зависание агента.** Если `now - heartbeat > 30 минут` или агент вернул ошибку/отключился: ORC помечает lease истёкшим, переводит задачу в `todo` (или `blocked`, если нужен разбор), сохраняет последний отчёт и артефакты, пишет `lease_expired` с причиной. Новая попытка получает нового `owner` и новый `client_request_id`; при необходимости создаётся компенсирующая запись о частичном прогрессе. «Молчаливое» присвоение задачи другому агенту запрещено.
- **Приёмка.** VER (или отдельный агент под ролью VER) читает оригинал и отчёт, независимо сверяет цитаты, критерии, тесты, шлюзы, отсутствие секретов и регрессий; выносит `ACCEPT`/`REJECT` в `coord/reports/<task_id>--<verifier>--verify.md`. ORC принимает только `ACCEPT` и только при зелёном gate. Конфликт интересов: автор patch не может быть единственным верификатором своей задачи.
- **Отклонение.** При `REJECT`: `review → in_progress`, в отчёте VER перечислены конкретные несоответствия (файл:строки, критерий, тест), владелец дорабатывает и представляет `r<N+1>`; счётчик попыток растёт, старые отчёты сохраняются.
- **Фиксация коммита и wiki.** После `ACCEPT` ORC применяет patch к `main.blood`, добавляет/обновляет `wiki/<page>.md`, прогоняет полный шлюз §8.1, делает **один** коммит с сообщением по шаблону §6.6, затем переводит задачу в `done`, вносит SHA коммита и wiki-страницу в `artifacts`, пишет `accept` и `commit` в журнал, обновляет `status-board.md`. Если после коммита обнаружен дефект — исправление оформляется новым коммитом/этапом, а не переписыванием истории.

### 6.5. Отчётность: шаблон и периодичность

**Периодичность:**

| Событие | Действие | Срок/частота |
|---|---|---|
| Старт задачи | Запись `onboard/claim/start`, первичный отчёт с планом и критериями | Сразу после онбординга |
| Работа идёт | Heartbeat + краткий progress в `notes` | Каждые 10 минут (обязательно), плюс после каждого крупного шага |
| Длительная задача | Промежуточный отчёт в `coord/reports/` | Каждые 30 минут или при смене этапа |
| Блокер/падение инструмента | Запись `block`/`lease_expired`, сообщение ORC | Немедленно |
| Submit / Review / Accept / Reject | Полный отчёт по шаблону §6.6 | На каждом переходе |
| Смена владельца/агента | Отчёт о передаче (что сделано, что осталось, где артефакты) | До передачи lease |
| Закрытие E-этапа | Сводка в `status-board.md`: тесты, gate, wiki, SHA | Сразу после коммита |

Структура полного отчёта (файл `coord/reports/<task_id>--<agent_id>--r<N>.md`): заголовок с метаданными → цель и критерии приёмки → прочитанные строки оригинала → результат/patch proposal/дифф → команды и шлюзы (таблица) → тесты и покрытие → риски/Deferred/расхождения → открытые вопросы и следующий шаг → итоговый статус (`review`/`blocked`/`done`).

### 6.6. Готовые шаблоны

**А. Карточка задачи (`coord/tasks.json`, элемент массива `tasks`):**

```json
{
  "id": "E198-T2",
  "title": "Perlin parity: lowercase types, offset/gain, seed ctor, toJson, uninitialized error",
  "stage": "E198",
  "status": "todo",
  "owner": null,
  "provider": null,
  "model": null,
  "deps": ["E198-T1"],
  "priority": "P0",
  "artifacts": ["wiki/m13e-perlin-parity.md"],
  "acceptance": [
    "Типы читаются и пишутся как uninitialized|perlin|billow|ridgedMulti",
    "offset и gain читаются из JSON и влияют на get1/2/3 у PerlinD и PerlinF",
    "toJson отдаёт ключи в порядке seed,octaves,frequency,amplitude,bias,alpha,beta,offset,gain,type",
    "get при typ==0 не возвращает bias, а даёт ошибку с текстом '::get called on uninitialized Perlin'",
    "Старые M13-тесты не ослаблены; полный gate зелёный; добавлен тест E198"
  ],
  "heartbeat": "2026-12-26T00:00:00Z",
  "updated_at": "2026-12-26T00:00:00Z"
}
```

**Б. Запись журнала (`coord/action-log.jsonl`, ровно одна строка):**

```json
{"ts":"2026-12-26T10:15:00Z","agent_id":"impl-01","provider":"opencode","model":"opencode/big-pickle","task_id":"E198-T2","action":"submit","files_read":["OpenStarbound/source/core/StarPerlin.hpp:184-203","OpenStarbound/source/core/StarPerlin.cpp:5-10","BloodBound/main.blood:2325-2375"],"files_written":["BloodBound/coord/reports/E198-T2--impl-01--r1.md"],"commands":["blood check main.blood (exit 0)"],"result":"ok","status":"review","notes":"client_request_id=E198-T2-impl-01-r1; patch proposal в отчёте; секретов нет","commit":null}
```

**В. Шаблон отчёта (`coord/reports/<task_id>--<agent_id>--r<N>.md`):**

```markdown
# Отчёт: <task_id> / <agent_id> / попытка r<N>
- Роль: RCN | IMP | VER (agent_id, provider, model, client_request_id)
- Время начала/сдачи (UTC), HEAD из status-board.md:
- Итоговый статус: review | blocked | done

## 1. Цель и критерии приёмки
<кратко из карточки tasks.json; что именно проверить>

## 2. Прочитано в оригинале (файл:строки)
- `OpenStarbound/source/...:N-M` — что подтверждает цитата
- `BloodBound/main.blood:N-M` — текущее состояние

## 3. Результат / patch proposal
<для RCN: выводы и карта зависимостей; для IMP: точный дифф или вставка, тесты;
для VER: чек-лист критериев и вердикт ACCEPT/REJECT с причинами>

## 4. Команды и шлюзы
| Команда | Код выхода | Результат |
|---|---|---|
| `blood check main.blood` | 0 | ok |

## 5. Тесты и покрытие
- Новые/изменённые тесты, число тестов до/после, что не покрыто и почему

## 6. Риски, Deferred, расхождения
- `Deferred`: символ — файл:строки — почему отложен — кто/когда закроет
- Сохранённые баги апстрима, ограничения среды, потенциальные регрессии

## 7. Открытые вопросы и следующий шаг
- Вопросы Оркестратору/Верификатору; что нужно для перехода в review/done
```

**Г. Сообщение коммита (один логический этап = один коммит):**

```text
E198/M13e Perlin parity: lowercase types, offset/gain, toJson, uninitialized error

- Original: core/StarPerlin.hpp:184-203, 281, 295, 309, 349-362; StarPerlin.cpp:5-10
- PerlinD + PerlinF: JSON seed contract, offset/gain, exact toJson key order
- typ==0 get raises "::get called on uninitialized Perlin"
- Tests: E198 Perlin parity (<N>/<N>), full gate ok
- Wiki: wiki/m13e-perlin-parity.md
```

**Д. Скелет wiki-страницы (`wiki/m13e-perlin-parity.md`):**

```markdown
# M13e Perlin parity

Stage E198. Original: `source/core/StarPerlin.hpp` (lines 184-203, 281, 295, 309, 349-362),
`source/core/StarPerlin.cpp` (lines 5-10).

## Original
<краткая суть контракта с цитатами; что именно проверялось>

## Ported
| Blood | Original |
|---|---|
| `perlin_type_from_name` | `PerlinTypeNames` (`StarPerlin.cpp:5-10`) |
| `perlin_from_json` / `perlin_to_json` | JSON ctor (`StarPerlin.hpp:184-203`), `toJson` (`:349-362`) |

## Key semantics preserved
- Строчные имена `uninitialized/perlin/billow/ridgedMulti`; порядок ключей `toJson`.
- `offset`/`gain` в комбинировании октав (`StarPerlin.hpp:589,593,614,618,641,645`).
- Ошибка uninitialized: `PerlinException("::get called on uninitialized Perlin")` (`:281,295,309`).

## Deferred
- <символ — файл:строки — причина; или «нет»>

## Tests
`E198 Perlin parity` — <что покрыто: имена, offset/gain, seed, toJson round-trip, uninitialized>.

## Gate
`blood check main.blood` → targeted `-k "E198"` → full `blood test --engine native` → `blood check` → `blood lint` → `blood build --release --opt 2 -o bloodbound.exe`: <результат, N/N>.
```

**Е. Стартовый промпт для внешнего агента:**

```text
Ты — <RCN|IMP|VER> в проекте BloodBound. agent_id: <id>; provider/model: <provider/model>;
client_request_id: <task_id>-<agent_id>-r<N>. Рабочий каталог: D:\Projects\BloodStarBound (только чтение для тебя).

1. Прочитай AGENTS.md, PLAN.md (§1, §4, §5, §6), свою карточку <task_id> в coord/tasks.json,
   coord/status-board.md и wiki-страницу зависимости <page>.
2. Задача: <название и критерии приёмки из tasks.json>. Deps: <...>.
3. Ограничения: OpenStarbound/source и starbound-no-packed-assets — только чтение и истина;
   main.blood, wiki/, package.blood, coord/tasks.json, agents.json, action-log.jsonl, status-board.md
   правит только Оркестратор. Ты можешь писать только coord/reports/<task_id>--<agent_id>--r<N>.md
   (если запись недоступна — верни отчёт текстом). Git-операции не выполняй.
   Каждое утверждение об оригинале — с файлом и строками, которые ты реально прочитал.
   Не выдумывай символы: оформляй Deferred. Тулчейн и временные файлы — только на D:.
   Секреты, ключи, токены, .env не читай и не цитируй.
4. При «All runs are busy» — backoff по PLAN §5.3 (15/30/60/120 с, до 5 попыток), без спама.
5. Результат: отчёт по шаблону PLAN §6.6; в конце — статус (review | blocked | done),
   список прочитанных строк, риски/Deferred и следующий шаг. Жди приёмки Оркестратора.
```

---

## 7. Дорожная карта, вехи и риски

### 7.1. Вехи M1–M6

> Вехи плана M1–M6 не путать с кодовыми модулями M01–M24 из `wiki/00-plan-modules.md`.

| Веха | Этапы | Цель и критерий выхода | Главные риски | Меры снятия |
|---|---|---|---|---|
| **M1. Модели и worldgen-хвосты** | E198–E214 | Закрыты Perlin parity, ImageScaling closeout, ChatProcessor, Spawner/Ambient/Parallax/BiomePlacement, ForceRegions/PlayerLog/SpawnTypeDatabase, LiquidsDatabase/TenantDatabase, DisplacementSelector/WormCave/KarstCave, ModStorage/CollectionDatabase; координация работает; baseline 260/260 не снижен | Изменение Perlin ломает старые тесты/веса; нехватка `LruCache`/`TerrainSelector`/`Directives`; неоднозначность исключений в Blood | Контракт E198-T1 до кода; новые helper-модули отдельными E-этапами; явный Deferred для `Directives`/`TreeVariant`; обязательный полный gate |
| **M2. Runtime-фундамент** | E215–E218 | zstd сжатые блоки, Lua VM core, первые волны биндингов, реальные ФС/хранилище/потоки; решения по переиспользованию `std.compress.zstd`/`pkg/lua` зафиксированы | Несовместимость возможностей/grants/FFI локального тулчейна с пакетом `bloodbound`; размер и сложность Lua; конкурентность/ФС на Windows | Spike-задачи E215/E216 с критерием «адаптировать или портировать»; отдельный `--db` и рабочие каталоги на `D:`; тесты с временными каталогами; запрет на реальные потоки до E218 |
| **M3. Игровая симуляция** | E219–E224 | Movement/physics, сущности/AI, игрок/инвентарь, бой/статусы/проводка, полный worldgen/dungeon/layout, чат/команды/квесты; тяжёлые файлы раздроблены на волны | «Большой взрыв» в файлах 3k+ строк; скрытые связи; выдуманные символы; регрессии из-за сохранения багов апстрима | Декомпозиция ≤400–600 строк оригинала на патч; фасады и инъекции; RCN-карта зависимостей до IMP; каждая волна — отдельный отчёт и тест; сохранённые баги документируются |
| **M4. Клиентское представление** | E225–E228 | Headless-пайплайн кадров, Win32/GPU-бэкенд, живой звук, экраны UI; детерминированные снапшоты кадров | Драйверы/OpenGL/GPU; `pkg/gpu` без in-repo потребителей и backend-драйверы вне пакета; объём `frontend/*`; расхождение headless и окна | Сначала headless (`FakeShell`/`Tape`, голден-снапшоты), затем Win-only smoke; spike E226; экраны волнами; звук через инъекцию и отдельный smoke |
| **M5. Сеть и приложение** | E229–E231 | Живой транспорт, loopback-тест, Universe/World server+client, точка входа и single-player smoke `bloodbound.exe` | Гонки потоков, дрейф протокола, таймауты/обрывы, зависимости от игровых подсистем, пути к ассетам при запуске | Детерминированные пакетные корпуса; два пира в одном процессе; тесты обрыва/таймаута; версионирование фикстур; ранний smoke E231 |
| **M6. Финальная сборка** | E232 | Полный gate, бенчмарки, аудит Deferred/цитат/секретов, release-сборка `bloodbound.exe` на `D:` | Долгая/памятная компиляция `main.blood`; флаки; незакрытые P0-хвосты; случайный тулчейн с `C:` | Заморозка приёмки перед E232; чистый прогон на `D:`; фиксация метрик и версий; отчёт о Deferred; релизный коммит/тег |

### 7.2. Сводная матрица рисков

| ID | Риск | Вероятность / влияние | Признак (триггер) | Мера |
|---|---|---|---|---|
| R1 | Разрастание тяжёлых файлов и «большой взрыв» | Высокая / высокое | Задача >600 строк оригинала или >3 дней без промежуточного отчёта | Дробить по классам/волнам, отдельные E-этапы, RCN-карта, лимит патча |
| R2 | Конфликт параллельных писателей | Средняя / высокое | Два агента пишут один файл/checkout, расхождение `tasks.json` | Один писатель (ORC); один owner на файл; worktree только ORC; lease |
| R3 | Недоступность провайдера/лимиты | Высокая / среднее | «All runs are busy», таймауты, 429/5xx | Backoff 15/30/60/120 с, тот же `client_request_id`, смена провайдера, статус `blocked` |
| R4 | Утечка секретов | Низкая / критическое | Ключ/токен в промпте, отчёте, логе, команде | Запрет чтения секретов; редактирование `[REDACTED]`; проверка отчётов VER |
| R5 | Недостоверные утверждения об оригинале | Средняя / высокое | Нет `файл:строки`, выдуманный символ, «примерно» | RCN-цитаты, независимая проверка VER, Deferred вместо догадок |
| R6 | Тулчейн/кэши на `C:` | Средняя / высокое | Ошибки путей, установка SDK/LLVM на `C:` | Явные пути `D:`; проверка окружения перед gate; запрет установок на `C:` |
| R7 | Несовместимость локальных `std`/`pkg` | Средняя / высокое | `pkg/lua`/`std.compress.zstd`/`pkg/gpu` требуют недоступных grants/FFI | Spike-задачи E215/E216/E226/E227; фиксация решения и ограничений; запасной порт |
| R8 | Регрессии при parity-правках | Средняя / среднее | Падают старые M13/M07-тесты после E198/E199 | Контракт до кода; точечный и полный прогон; не ослаблять старые тесты |
| R9 | Дрейф протокола/фикстур сети | Средняя / высокое | Пакеты не совпадают с `StarNetPackets.hpp`, плавают тайминги | Пакетные корпуса, версионирование, детерминированные логи, два пира в одном процессе |
| R10 | Рост времени/памяти сборки `main.blood` | Средняя / среднее | Сборка/тесты выходят за допустимое время | Волновая декомпозиция, регулярные полные прогоны, замер времени в отчётах; не копить изменения до конца вехи |
| R11 | Потеря контекста при смене провайдера/агента | Средняя / среднее | Новый агент не знает, что уже сделано | Обязательный отчёт/шаблон, `tasks.json`, `status-board.md`, `action-log.jsonl`, `Deferred` в wiki |
| R12 | Незакрытые Deferred перед релизом | Средняя / высокое | В `wiki/*.md` остались P0-Deferred на момент E232 | Аудит E232-T1, сводный реестр §8.2, запрет релиза с незакрытым P0 без явного решения ORC |

### 7.3. Контрольные точки и показатели

| Точка | Когда | Что проверяется | Кто |
|---|---|---|---|
| Gate этапа | Перед каждым коммитом E-этапа | §8.1 полностью; новые тесты; отсутствие регрессий; отчёт VER = ACCEPT | VER + ORC |
| Сводка вехи | После закрытия последнего E этапа вехи | Все DoD вехи, обновление `status-board.md`, сводный отчёт `reports/M<N>--summary.md`, аудит Deferred | ORC + VER |
| Кросс-ревью | Перед `review → done` | Независимый агент проверил цитаты и критерии; нет секретов; нет правок вне задачи | VER |
| Финальный релиз | E232-T2 | Полный gate, release-сборка, метрики, чистый HEAD, тег/коммит релиза | ORC + VER |

---

## 8. Приложения

### 8.1. Чек-лист шлюзов и среды (обязателен для каждого этапа)

Рабочий каталог: `D:\Projects\BloodStarBound\BloodBound`. Тулчейн, `--db`, кэши и временные каталоги — только на `D:`.

```text
[ ] 1. blood check main.blood
[ ] 2. blood test --engine native -k "<фильтр этапа>"          # например, -k "E198" или -k "perlin"
[ ] 3. blood test --engine native                              # полный прогон, без регрессий
[ ] 4. blood check
[ ] 5. blood lint
[ ] 6. blood build --release --opt 2 -o bloodbound.exe
```

- До коммита: чистое рабочее дерево относительно задачи (нет чужих/случайных файлов), `main.blood` содержит только изменения этапа, wiki-страница создана/обновлена, SHA и число тестов записаны в отчёт.
- После коммита: `coord/tasks.json` переведён в `done`, `artifacts` содержит wiki и SHA, журнал дополнен `accept`/`commit`, `status-board.md` обновлён.
- Если шлюз красный: коммит не делается; задача остаётся `in_progress`/`blocked`, причина и вывод команды фиксируются в отчёте и журнале.

### 8.2. Шаблон реестра Deferred (для wiki и сводки вехи)

```markdown
| Символ/поведение | Оригинал (файл:строки) | Почему отложено | Контракт-заглушка | Закрывающий этап | Статус |
|---|---|---|---|---|---|
| `<имя>` | `path/file.hpp:10-20` | нет зависимости X / вне текущего среза | фасад/явная ошибка | E2xx | open/closed |
```

### 8.3. Глоссарий

| Сокращение | Расшифровка |
|---|---|
| ORC / RCN / IMP / VER | Оркестратор / Рекон-исследователь / Имплементер-ревьюер / Верификатор |
| E-этап | Логическая часть порта = 1 коммит + 1 wiki-страница |
| M1–M6 | Вехи дорожной карты (§7), не путать с кодовыми модулями M01–M24 |
| REA | Reverse Engineer Anything: оригинал → модель → тесты → порт → wiki → коммит |
| Deferred | Явно отложенный символ/поведение с указанием оригинала |
| Lease / heartbeat | Аренда задачи владельцем и её продление (TTL 30 минут, сигнал каждые 10 минут) |
| `client_request_id` | Идемпотентный ключ запуска агента `<task>-<agent>-r<N>` |

### 8.4. Опорные файлы и ссылки

- `D:\Projects\BloodStarBound\BloodBound\AGENTS.md` — правила проекта (6 пунктов, шлюзы, тулчейн `D:`).
- `D:\Projects\BloodStarBound\BloodBound\README.md` — цели, методика REA, drop-in совместимость.
- `D:\Projects\BloodStarBound\BloodBound\wiki\00-plan-modules.md` — журнал E1–E197, модули M00–M24, отложенные хвосты.
- `D:\Projects\BloodStarBound\BloodBound\main.blood` — единый пакет `bloodbound` (52 661 строка, 260 тестов, 182 маркера секций).
- `D:\Projects\BloodStarBound\OpenStarbound\source` — истина (1255 `.cpp/.hpp`, ~325 589 строк по подсчёту; 21 подсистема в `BloodStarBound_Subsystem_Map.md`).
- `D:\Projects\BloodStarBound\BloodStarBound_Subsystem_Map.md`, `BloodStarBound_Function_Index.csv` — карта подсистем и индекс функций.
- `D:\Projects\BloodStarBound\blood` — локальный тулчейн (`std/compress/zstd.blood`, `pkg/lua`, `pkg/audio`, `pkg/gpu`, `pkg/ui`); только чтение/проверка применимости, без изменений.

### 8.5. Журнал изменений плана

| Версия | Дата | Изменение |
|---|---|---|
| 1.0 | 2026-12-26 | Первый выпуск: срез E197, цели/границы, архитектура, DAG E198–E232, мульти-провайдерная модель, координация в `coord/`, вехи M1–M6, риски, шаблоны и чек-листы |

