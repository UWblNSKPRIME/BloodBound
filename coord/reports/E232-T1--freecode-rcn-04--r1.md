# E232-T1 · Recon-реконструкция финальной интеграции (freecode-rcn-04, r1)

| Поле | Значение |
|---|---|
| Задача | E232-T1 «Интеграция, производительность, аудит Deferred/ссылок, финальные тесты» (E232 / QA; родитель — E232-T2) |
| Агент | freecode-rcn-04, read-only recon |
| Дата | 2026-12-27 |
| Точка отсчёта | BloodBound @ `9e63db0` (E207/M13f), проверено `git log --oneline -8` |
| Источник истины | `D:\Projects\BloodStarBound\OpenStarbound\source` (только чтение) |
| Записано | только этот отчёт |

**Свидетельства состояния (на момент разведки).**
- В `main.blood` 270 тестовых блоков `test "..."` (подсчёт по `^\s*test "`); последний — `bloodbound.E207 terrain selectors` (`main.blood:60807`), он покрывает LRU/TerrainSelector и явные маркеры отложенных типов (`main.blood:61293-61306`).
- CLI: `blood 0.0.23`; `blood check` → `ok: check` (запускался в ходе разведки, только чтение).
- `coord/tasks.json` отстаёт от git: E207 всё ещё `claimed`, E208–E232 — `todo`, хотя `9e63db0` уже в `main` (ср. `git log`). Это расхождение координации, не кода (см. §5).
- Неотслеживаемые отчёты E216, E218–E227 лежат в `coord/reports/` (`git status --short`) — в HEAD не закоммичены.

---

## 1. Что уже смоделировано и что ещё нет

### 1.1 Подсистемы оригинала, уже закрытые моделями (E1–E207)

Сводка по заголовкам блоков `main.blood` (вывод grep по строкам-заголовкам) и строкам `wiki/00-plan-modules.md:121-359`. «Модель» = value/contract-модель с инъекцией внешних исходов, не живой рантайм.

| Подсистема (карта) | Что уже есть | Где в `main.blood` (блоки) | Чего нет (задачи) |
|---|---|---|---|
| 19 Core: математика, векторы, Maybe/Algorithm, контейнеры, строки, JSON, VersionedJson, утилиты | M01–M06, E16–E19, E21, E23–E25, E39, E44–E46, E58–E60, E85, E89–E94, E105–E109, E115, E126–E155, E160–E165, E170–E183 | M06h `5782`, M13c `5982`, M12b `15559`, M12c `15682`, E23 `16331`, E24 `16432`, E25 `16671`, E58 `6986`, E59 `7117`, E89–E94 `27666-28186`, E105–E109 `30668-31131`, E115 `32016`, E126–E165 `33107-41840`, E170–E183 `42850-46964` | — |
| 18 Images/IO: PNG/DEFLATE, цвет, масштабирование и обработка изображений | M07, E6–E8, E10, E23, E32–E33, E36–E37, E40–E42, E92, E106, E199 closeout | M07c `10719`, M07d `13712`, M07e `14031`, E32 `18443`, M07i `18871`, E40–E42 `18927-20274`, E106 `30759` | шрифтовые метрики/глифы и glyph-кэш — только value-модель E156 (`39712`), реальный рендер — E225/E226 |
| 16 Audio | M11 (WAV-инфо, resample, perceptual), M24/E116, E166 Mixer/AudioInstance | M11 `1933-2014`, E166 `41840-41999` | декод/ресемплинг/микширование и live-выход — E227 |
| 3 Rendering (математика) | M12, E17, E44, E85, E89, E188 (RenderCallback) | E17 `15559`, M12c `15682`, E85 `27451`, E89 `27666`, E188 `48338` | headless painter-цикл — E225; GPU/окно — E226 |
| 2 Physics / 4 WorldGen: шум, селекторы, WorldStorage, тайлы | M13, M13b, M13c, E60, E198, M20b/E78, E79–E88, E207 | M13 `2191`, M13b `11721`, M13c `5982`, E198 `52877`, E78 `25060`, E79–E88 `26375-27666`, E207 `60081` | Spawner — E208; Ambient — E209; Parallax — E210; BiomePlacement — E211; Displacement/WormCave/KarstCave — E212–E214; WorldGeneration/Dungeon/WorldLayout/Template — E223 |
| 2 Physics / движение и pathfinding | M14, E20, E27–E30, E34, E43, E47, E77, E179, E185 | M14 `2409`, E27–E30 `17318-18172`, E34 `20274`, E43 `20387`, E47 `20907`, E77 `24776`, E179 `45511`, E185 `47353` | MovementController/ActorMovementController/коллизии — E219; ForceRegions-математика — E205 (`58225`), но `updateForceRegions` — E219 |
| 5 Entities / ИИ | M15, M15b, E9, E194 EffectEmitter/Biome, E197 Particle/ParticleManager | M15 `2504`, M15b `10385`, E194 `50127`, E197 `51747` | EntityMap/EntityFactory/Npc/Monster/Object/Plant — E220 |
| 6 Player / 8 Items | M16, M16b, E52, E62, M17, M17b–M17j | M16 `2614`, M16b `12610`, M17 `3080` (SItem `3083`, SDesc `3084`, ItemBag `3120`), M17b `4919` (ItemDb `4985`), E53–E55 `5409-5782`, M17c `6532`, E38 `20636`, E86 `27488`, E91 `27912` | StarPlayer/Humanoid/PlayerInventory/item-логика — E221 |
| 7 Combat / статусы | M18, E52, E74, E111, E190, E191, E222-модели БД | M18 `3398`, E52 `12900`, E74 `23531`, E111 `31296`, E190 `48791`, E191 `49072` | StatusController-интеграция, Projectile, Monster, проводка — E222 |
| 13 Lua (модели) | M19, E48, E70, E75, E111–E125, E149 ShellParser | M19 `3582`, M19b `9959`, E70 `22956`, E75 `23953`, E112 `31400`, E117–E125 `32168-33106` | Lua VM + StarLua core — E216; биндинги — E217 |
| 9 Wiring | M20, M20b, E51, E76, E107, E87 | M20 `3949`, M20b `10113`, E51 `10257`, E76 `24068`, E107 `30778` | проводка в живых сущностях/мире — E222 |
| 12 Networking | M22a–M22z-модели (пакеты, NetElement, компрессия, сокеты-модели), M25a–d, E11, E13–E15, E26, E31, E61, E63–E69, E95–E104 | M22d `12267`, E26 `16947`, E63–E69 `21997-22956`, E95–E104 `28186-30650`, M25a–d `14640-15330`, E183 `46636` | zstd compressed blocks — E215; live TCP/UDP/handshake — E229; Universe/World server+client — E230 |
| 17 Assets / 10-15 игровые БД и контроллеры (M04a*–M04b*) | E156–E159, E166–E197 (Directives/Assets, BTree, WorldGeometry tail, Thread/Mutex/CV, Mixer, DataStream devices, WorkerPool, File, RpcPromise, BTree, FX, Particle, все *Database-модели) | E156–E169 `39712-42850`, E184–E197 `46964-52877` | asset-scan в живом Root, runtime I/O — E218; Root/Assets-синглтоны — E231 |
| 14-15 UI / 20 App | M21, M21b, E50, E110, E113, E114, M23, E45, E57, E165 OptionParser | M21 `4011`, M21b `12123`, E110 `31131`, E113 `31470`, E114 `31856`, M23 `4537`, E45 `4581` | headless render/UI — E225; окно/GPU — E226; экраны — E228; точка входа — E231 |
| Тонкие модели последних модулей (E198–E207) | E198 Perlin parity, E200 ChatProcessor, E201 SpawnTypeDatabase, E202 LiquidsDatabase, E203 TenantDatabase, E204 PlayerLog+CollectionDatabase, E205 ForceRegions, E206 ModStorage, E207 LruCache/TerrainSelector | E198 `52877`, E200 `53345`, E201 `54350`, E202 `55364`, E203 `56530`, E204 `57177`, E205 `58225`, E206 `59216`, E207 `60081` | закрываются интеграционно: E208, E212–E214, E217–E221, E223–E224, E227 (см. §3) |

### 1.2 Реестр задач E208–E232 (`coord/tasks.json`) — что ещё не сделано

Статусы в `tasks.json` на момент чтения: E207 = `claimed`, все E208–E232 = `todo`.

| ID | Модуль | Суть | Зависит от | Статус в tasks.json |
|---|---|---|---|---|
| E208 | M13g | Spawner + SpawnerFacade: ячейки, activate/update, spawn/despawn, TTL | E201, E194 | todo |
| E209 | M13h | AmbientTrackGroup, AmbientNoisesDescription, AmbientManager (инъекция AudioInstance) | E194 | todo |
| E210 | M13i | ParallaxLayer/Parallax store/DataStream/fadeToSkyColor; UI/рендер — Deferred | — | todo |
| E211 | M13j | BiomePlacement: BiomeItemDistribution/BiomeItem, Floor/Ceiling/Background/Ocean | E198-T3, E194 | todo |
| E212 | M13k | DisplacementSelector (два PerlinF, влияния, yClamp) | E207, E198-T3 | todo |
| E213 | M13l | WormCaveSector/WormCaveSelector | E207 | todo |
| E214 | M13m | KarstCaveSelector (слойные PerlinF, секторный кэш) | E207, E198-T3 | todo |
| E215 | M25e | zstd compressed blocks: FSE/Huffman, streaming-контракт | — | todo |
| E216 | M19a | Spike Lua VM + StarLua core | — | todo |
| E217 | M19b | Lua bindings: конвертеры, LuaEntityContext, Root/World/Player bindings (волны) | E216 | todo |
| E218 | M05r | Runtime I/O: реальные ФС/ассеты, WorldStorage, потоки/синхронизация, ModStorage adapter | E215 | todo |
| E219 | M14r | Movement/physics/collision: MovementController, ActorMovementController, pathfinding | — | todo |
| E220 | M15r | Entities/AI: EntityMap, EntityFactory, Npc/Monster/Object/Plant (волны) | E219, E208 | todo |
| E221 | M16r | Player/Humanoid/Inventory/items (волны) | E220 | todo |
| E222 | M18r | Combat/Status/Projectile/Wire | E221 | todo |
| E223 | M13r | World generation/dungeon/layout/template (WorldGeneration, DungeonGenerator, TMX/Image/MicroDungeon) | E212–E214, E220 | todo |
| E224 | M22c | Chat/commands/quests интеграция (CommandProcessor, ChatProcessor в клиент/сервер, Quests) | E200, E221 | todo |
| E225 | M12r | Headless render/UI pipeline (painter-цикл, шрифтовые метрики, FakeShell/Tape) | E218, E223 | todo |
| E226 | M23g | GPU/window backend: Win32-хост или SDL/OpenGL (spike + решение) | E225 | todo |
| E227 | M11r | Live audio: core/StarAudio.cpp + адаптер pkg/audio или системный выход | E225 | todo |
| E228 | M21r | Frontend/UI screens: MainInterface, инвентарь, крафт, чат, меню (волны) | E225, E226, E224 | todo |
| E229 | M22n | Network transport/live protocol: TCP/UDP, handshake, сжатие, UniverseConnection | E215, E218 | todo |
| E230 | M22u | Universe/World server+client (волны) | E220–E224, E229 | todo |
| E231 | M23a | Application/platform entry: ClientApplication, server/main, загрузка ассетов, конфиг, single-player boot | E226–E228, E230 | todo |
| E232-T1 | QA | Интеграция, производительность, аудит Deferred/ссылок, финальные тесты | E231 | todo |
| E232-T2 | REL | Финальная release-сборка и фиксация релиза | E232-T1 | todo |

Для E208–E231 уже лежат recon-отчёты (`coord/reports/E208-T1--…` … `E227-T1--…`); E228–E231 — вне этого чтения (помечено Deferred).

### 1.3 Deferred последних закрытых модулей (wiki + tasks.json + main.blood)

| Модуль | Отложено | Записано | Кто может закрыть |
|---|---|---|---|
| E198/M13e | новых нет; f32-округление шумового пути ≤1–2 ulp (как в M13c) | `wiki/m13e-perlin-parity.md:57-59` | — (документировано) |
| E200/M04b3 ChatProcessor | реальная генерация Uuid, живой `RpcPromise<String>`, настоящие `CommandHandler`-замыкания (нужен Lua/скрипт-бридж), блокировки потока | `wiki/m04b3-chatprocessor.md:79-81`, `main.blood:53354-53358` | E224 (оркестрация + CommandProcessor), E217 (Lua-мост) |
| E201/M04b4 SpawnTypeDatabase | scanExtension/queueJsons/Root, «/spawning.config:spawnGroups», реальные типы спавна | `tasks.json` E201 notes; `main.blood:54361-54363`, `54939` | E218 (ассеты), E208 (Spawner), E220 |
| E202/M04b5 LiquidsDatabase | scanExtension/queueJsons, Root, /liquids.config, MaterialDatabase, LiquidCellEngine, radiantLight-рендер | `tasks.json` E202 notes; `main.blood:55375-55376` | E218, E223, E225 |
| E203/M04b6 TenantDatabase | Root, scanExtension("tenant")/queueJsons, Mutex, HashTtlCache (10 с ±1 с; сейчас re-parse на каждый вызов), Lua-bindings, colony-deed consumers, префиксы/трейсы исключений, STAR_DEBUG starAssert abort | `main.blood:56536-56541`, `56848`; `tasks.json` E203 | E218 (ассеты/кэш), E221/E223/E224 (потребители), E217 |
| E204/M04b7 PlayerLog+CollectionDatabase | Root, scanExtension("collection")/queueJsons, `MonsterDatabase::monsterVariant` (seed 0), `ItemDatabase::itemShared`/`ItemDescriptor(String)`/`friendlyName`/`description`/`instanceValue`/`itemConfig`, CollectionDatabaseException, Lua-bindings и потребители | `main.blood:57185-57190`; `wiki/m04b7-playerlog-collections.md:83-85`; `tasks.json` E204 deferred[] | E220 (monsterVariant), E221 (itemShared), E218, E217 |
| E205/M04b8 ForceRegions | `MovementController::updateForceRegions` (математика сил), World/physics queries и вызывающие, Lua setForceRegions/setItemForceRegions/setPhysicsForces, версионирование DataStream, трейсы, unknown Variant tag (None vs throw), порядок hash StringSet | `main.blood:58232-58234`; `wiki/m04b8-forceregions.md:80-82`; `tasks.json` E205 deferred[] | E219 (updateForceRegions/мир), E217 (Lua) |
| E206/M04b9 ModStorage | Root::toStoragePath("modstorage"), Lua-bindings getModStorage/…/flushModStorage и mod-id из метаданных, реальный worker/SRW/pthread (модель — детерминированный фазовый автомат), реальная ФС/rename/.new/конкурентный flush, диагностика JSON-парсера, порядок hash-итерации, имена исключений, Windows-имена файлов, префикс логгера | `main.blood:59216-59225`; `wiki/m04b9-modstorage.md:49-53`; `tasks.json` E206 deferred[] | E218 (live-адаптер ФС/потоков), E217 (Lua), E231 (Root) |
| E207/M13f TerrainSelector | конкретные `wormcave`, `karstcave`, `islandSurface`, `displacement`, `ridgeblocks` (E212–E214) и их Perlin-кэши; сканирование ассетов (`scanExtension("karstcave"|"wormcave"|"ridgeblocks"|"terrain")`), `TerrainSelectorConstPtr`-идентичность, реестр WorldLayout и Region-генераторы; порядок hash-итерации/аллокатор/имена исключений; вызывающие из StarWorldTemplate и `utility/render_terrain_selector.cpp` | `wiki/m13f-terrain-selectors.md:90-95`; `main.blood:60090-60097` | E212–E214 (типы), E218 (ассеты), E223 (WorldLayout/WorldTemplate), E225 (utility-рендер) |

---

## 2. Маркеры отложенного/незавершённого в `main.blood` (строки 50000–61307)

Подсчёт (без учёта регистра, по строкам): `deferred` — 29 строк, `injected` — 47 строк, `placeholder` — 5 строк, `not implemented` — 7 строк. Отдельно: `TODO`/`FIXME`/`XXX`/`stub`/`TBD` в этом диапазоне **не найдены** (5 совпадений `todo` — это подстроки `toDouble`/`toDouble()` в комментариях, ложные срабатывания). Все `not implemented` входят в маркер `Deferred terrain selector type ... (not implemented in E207)` (`main.blood:60572-60574`).

Легенда: «Блок» — модуль-владелец по заголовку блока; «Закрывает» — задача/отчёт, который может снять маркер.

| Строка(и) | Суть маркера | Блок | Закрывает |
|---|---|---|---|
| `50003`, `50010`, `50033` | `pdeploy_receive_message`: исходы Lua-колбэков инъектируются (`injected: Option<Json>`) | E193 PlayerDeployment (`49743`) | E217 (Lua-биндинги) / E221 |
| `50131` | EffectEmitter: tick/particle/sound исходы инъектируются | E194 (`50127`) | E220/E225/E227 |
| `50185-50188` | `fefx_tick`: expired-флаги, suggestedSpawnLocation, factory-исходы инъектируются | E194 | E220/E223 |
| `50236-50239` | `fefx_render`: позиции (missing → (0,0) placeholder; upstream throws), счётчики источников инъектируются | E194 | E225/E227 |
| `50424`, `50452` | `biomepl_first_tree`: TreeVariant-исход инъектируется (`injected: Option<i64>`) | E194 Biome | E223 / E211 |
| `50732` | PatternedNameGenerator: инъектированная лента RandomSource | E195 (`50598`) | E218/E223 (RNG-поток) |
| `50844-50845` | `scanExtension("namesource")` и profanity-словарь инъектируются | E195 | E218 (ассеты) |
| `51756`, `52081` | `StarAnimation` отложена: `anim_inited/anim_path`, `initializeAnimation`/`animation->update(dt)` — no-op | E197 (`51747`) | E225/E220 |
| `52111-52130`, `52228`, `52268` | `applyVariance`/`ParticleConfig::instance`/`ParticleDatabase::particle`: 11 бросков `randf(-1,1)` инъектируются | E197 | E220/E223 (RNG), E225 |
| `52275` | `ClientTileSectorArray::tile` (мир) инъектируется по индексу частицы | E197 | E225/E223 |
| `52889` | E198: неверный тип/нечисло в optional-ключе → default (upstream toInt/toDouble бросает) — задокументированное расхождение | E198 (`52877`) | — (документировано, `wiki/m13e-perlin-parity.md:57-59`) |
| `53357` | `chatcp_promise_complete`: завершение RpcPromise инъектируется, дренится `chatcp_update_promises` | E200 (`53345`) | E224 (живой CommandProcessor) / E217 |
| `53852` | Комментарий о удалении завершённых промисов в `chatcp_update_promises` (injected) | E200 | E224 |
| `54361-54363`, `54939` | SpawnTypeDatabase: файлы `scanExtension("spawntypes")` и `/spawning.config:spawnGroups` инъектируются | E201 (`54350`) | E218 (ассеты), E208 |
| `55375-55376` | LiquidsDatabase: файлы `assets->json` и `materialDatabase->materialId` инъектируются | E202 (`55364`) | E218 |
| `55557` | `liq_mat_id_lookup`: оба индекса (name,id) инъектируются одним списком | E202 | E218 |
| `56535-56541` | TenantDatabase: файлы + colony tags инъектируются; Deferred: Root, scanExtension("tenant")/queueJsons, Mutex, HashTtlCache | E203 (`56530`) | E218 (ассеты), E221/E223 (потребители) |
| `56794`, `56810`, `56848` | `tntdb_file_cfg`: `assets->json` инъектируется («asset json unavailable (deferred Assets::json)»); HashTtlCache отложен — re-parse на каждый вызов | E203 | E218 |
| `57146` | Тест E203: ожидаемая строка ошибки с «(deferred Assets::json)» | E203 test | E218 (обновить текст вместе с адаптером) |
| `57182-57190` | E204 шапка: файлы, monster variant lookup, item lookup инъектируются; Deferred: Root, scanExtension("collection"), MonsterDatabase::monsterVariant, ItemDatabase::itemShared/`ItemDescriptor(String)`/friendlyName/description/instanceValue/itemConfig, CollectionDatabaseException, Lua; Blood-only тексты «(deferred … lookup)» | E204 (`57177`) | E220 (monsterVariant), E221 (itemShared), E218, E217 |
| `57504`, `57528` | `coll_parse_monster`/`coll_parse_item`: тексты ошибок «Unresolved monster variant '<t>' (deferred MonsterDatabase lookup)» / «Unresolved item '<spec>' (deferred ItemDatabase lookup)» | E204 | E220 / E221 (заменить на реальный lookup + обновить тесты `58088`, `58134`, `58139`) |
| `57597-57609` | `coll_load`: работает по инъектированным файлам; ошибка «asset json unavailable (deferred Assets::json)» | E204 | E218 |
| `58232-58234` | ForceRegions: Deferred — `MovementController::updateForceRegions` (математика сил), World/physics queries и callers, Lua setForceRegions/…, версионирование DataStream | E205 (`58225`) | E219 (main), E222 (world queries), E217 (Lua) |
| `59220-59221` | ModStorage: `now_ms` — инъектированные часы; `MstIo` — инъектированный I/O (reads/dir_exists/mkdir_error/write_errors) | E206 (`59216`) | E218 (live-адаптер) |
| `59386`, `59847` | `mst_load`: исход чтения/JSON инъектируется; ошибка чтения после положительной пробы дописывается дословно | E206 | E218 |
| `60090`, `60096` | E207: seed по умолчанию (Random::randu64) инъектируется аргументом `tlr_params_default`; сканирование ассетов — через записи `TlrDb` | E207 (`60081`) | E218/E223; seed — документировано |
| `60260-60261` | `TlrParams`: `base_height` не инициализируется в оригинале, `0.0f32` — только placeholder | E207 | — (документировано; E223 не должен полагаться на 0) |
| `60441`, `60572-60574` | `tlr_create_type`: типы `wormcave`, `karstcave`, `islandSurface`, `displacement`, `ridgeblocks` → маркерная ошибка «Deferred terrain selector type '<t>' (not implemented in E207)» | E207 | E212 (displacement), E213 (wormcave), E214 (karstcave); `islandSurface`/`ridgeblocks` — задача не назначена (см. §5) |
| `60714` | `tlr_db_new`: реестр TerrainDatabase без файлового I/O, записи через `tlr_db_register` | E207 | E218/E223 |
| `60760` | `tlr_constant_selector`: seed по умолчанию инъектируется аргументом | E207 | — (документировано) |
| `61293-61306` | Тест E207: 6 проверок маркеров отложенных типов (включая вложенный `ridgeblocks` в `max`) | E207 test (`60807`) | E212–E214 (заменить маркеры на реализацию и переписать проверки) |

## 3. Швы интеграции готовых моделей

Общий принцип сегодняшнего `main.blood`: модели E166–E207 — это value/contract-модели без собственного файлового I/O, Lua, реальных часов и потоков; всё внешнее передаётся аргументами или колбэками (см. §2 и `wiki/m13e-perlin-parity.md`, `wiki/m04b3-chatprocessor.md`, `wiki/m04b7-playerlog-collections.md`, `wiki/m04b8-forceregions.md`, `wiki/m04b9-modstorage.md`, `wiki/m13f-terrain-selectors.md`). «Шов» ниже — это пара «готовый экспорт в `main.blood` → будущий потребитель», с указанием конкретной функции/типа, которую нужно вызвать или заменить. Таблица S1–S6 — основные швы; 3.7 — остальные точки, найденные в листинге.

### 3.1 S1 · TerrainSelector: E207 ↔ E212 / E213 / E214 (+ `islandSurface`, `ridgeblocks`)

| Элемент | Строки | Что соединяется |
|---|---|---|
| `TlrParams` | `main.blood:60098` | `world_width, base_height, seed, commonality`; JSON-ctor/toJson — `tlr_params_from_json` `60270`, `tlr_params_to_json` `60282`; инъекция seed по умолчанию — `tlr_params_default` `60262`, `tlr_params_with_seed` `60291`, `tlr_params_with_commonality` `60294` |
| `TlrSel` | `main.blood:60102` | поля `kind, type, config, params, value, adjustment, flip, surface_level, func: PerlinF, x_inf, y_inf, children, rotation, center_x, center_y, cache: TlrCache` (`TlrCache` `60101`). Арена `TlrTree` `60120`; `kind`: 1 constant, 2 flatSurface, 3 perlin, 4 max, 5 minmax, 6 mix, 7 rotate, 8 cache (комментарий `main.blood:60094-60095`) |
| Фабрика типов | `tlr_create_type` `main.blood:60442-60578` | Отложенная ветка `60572-60574` («Deferred terrain selector type '<t>' (not implemented in E207)») и unknown `60575-60578`. Замена: 5 веток → вызовы моделей E212 (`displacement`), E213 (`wormcave`), E214 (`karstcave`), плюс не назначенные `islandSurface`/`ridgeblocks` (см. §5) |
| Дочерние селекторы | `tlr_read_sources` `60407`, `tlr_read_mix_child` `60431` | `child factory + seedBias`: фабрика детей уже инъектируется — новые типы должны переиспользовать её (а не строить узлы напрямую), чтобы вложенность (`max`/`minmax`/`mix`, `rotate`, `cache`) работала единообразно; тест вложенного `ridgeblocks` — `main.blood:61306` |
| Вычисление | `tlr_get` `main.blood:60580-60688` | Диспетчер по `kind`; ошибки `invalid node` `60581`, `invalid kind` `60686`. Новые типы E212–E214 либо добавляют свои `kind` (9+), либо реализуются поверх `func: PerlinF` + `x_inf/y_inf`/`children`/`cache` |
| Хэш/Perlin-хелперы | `xxh32` `main.blood:25167` (seed 0 захардкожен → нужен seed `2938728349`), `xxh64_seed` `33826`, `ds_w_u32le` `13371`, `LruCacheS`/`lru_*` `33662-33737` | В E213/E214 Perlin-кэши (E212 report §6, `coord/reports/E212-T1--opencode-rcn-02--r1.md:143-180`; E213 §3–4 `coord/reports/E213-T1--codex-rcn-08--r1.md:64-78`; E214 §3–4 `coord/reports/E214-T1--codex-rcn-09--r1.md:84-98`). `perlin_new_f32` `main.blood:5993`, `perlin_new_full_f32` `52955`, `perlin_type_from_name_lower` `52890`, `perlinf_get2_err` `53127`; RNG `rs_new`/`rs_randu64` `2194-2231`; строгие JSON-хелперы `spt_key_get` `54389`, `spt_to_double` `54417`, `spt_vec2f` `54493`, `perlin_json_req` `52998` (не lenient `star_json_opt_key_double` `7851`); коды Perlin в Blood: 2=RidgedMulti, 3=Billow |
| Реестр/ассеты | `tlr_db_new` `60715`, `tlr_db_register` `60720`, `tlr_db_selector_config` `60743`, `tlr_db_create_named` `60754` | `kind` = расширение ассета (`karstcave`, `wormcave`, `ridgeblocks`, `terrain`); для `"terrain"` читается `type`; дубли — `Duplicate composed terrain generator name` / `Duplicate terrain generator name`. E218 подключает файлы → `tlr_db_register`; E223 — WorldLayout/Region-генераторы |
| Сериализация | `tlr_store_selector` `60689`, `tlr_load_selector` `60701`, `tlr_constant_selector` `60761` | WorldStorage: store/load selector как JSON {type, config, parameters} (см. E218 §3 `coord/reports/E218-T1--codex-rcn-13--r1.md:91-115`) |
| Тест | `main.blood:60807`, deferred-ассерты `61293-61306` (`wormcave` 61295, `karstcave` 61297, `islandSurface` 61299, `displacement` 61301, `ridgeblocks` 61303, вложенный `ridgeblocks` 61306) | При закрытии типов ассерты маркеров заменить на проверки математики; unknown-ассерты `61025`, `61036`, `61136`, `61245` не трогать |

### 3.2 S2 · ModStorage ↔ Runtime I/O: E206 ↔ E218

| Элемент | Строки | Что соединяется |
|---|---|---|
| `MstStore` / `MstIo` / `MstModData` | `main.blood:59244`, `59238`, `59226` (`MstRead` `59232`) | `MstIo { reads, dir_exists, mkdir_error, write_errors }` — инъектированный I/O; часы `now_ms` (`MstStore`, маркер `59220-59221`). Живой адаптер (реальная ФС/часы/поток) реализует именно этот контракт, код модели не меняется (E218 §3, `coord/reports/E218-T1--codex-rcn-13--r1.md:91-115`; Deferred `wiki/m04b9-modstorage.md:49-53`) |
| Константы/политика | `mst_max_size` `59259` (4194304 = 4 MiB), `mst_write_delay` `59261` (2000.0 мс) | Бюджет и отложенная запись (writeDirty) — проверить совместимость с реальными rename/.new из E218 |
| API | `mst_new` `59273`, `mst_load` `59389`, `mst_get` `59457`, `mst_set` `59472`, `mst_keys` `59506`, `mst_clear` `59521`, `mst_write_dirty` `59541`, `mst_flush` `59586` | Потребитель — `Root::toStoragePath("modstorage")` (E231) и Lua-биндинги `getModStorage/…/flushModStorage` (E217); сейчас путь передаётся снаружи |
| Воркер | `mst_worker_wake` `59589`, `mst_worker_timer` `59601`, `mst_shutdown` `59613` | Фазовый автомат (wait_start_ms/deadline_ms/phase) → либо реальный поток E169 (`ThrState` `42580-42592`, `MtxState` `42634-42649`), либо тик из серверного цикла E230; часы — `tm_clock_new` `34962` |
| Переиспользуемое | `filem_*` (E164), `TtcCache`/`ttc_cleanup` `33968`/`34074` | Адаптер ФС/rename/.new и кэш — E218 report §3 (там же) |
| Тест | `main.blood:59642` | Расширить сценарием реального адаптера (E218 test vectors `coord/reports/E218-T1--codex-rcn-13--r1.md:124+`) |

### 3.3 S3 · ChatProcessor ↔ CommandProcessor / сеть: E200 ↔ E224 (+ E95)

| Элемент | Строки | Что соединяется |
|---|---|---|
| `ChatProc` | `main.blood:53374` (поля `clients, nicks, channels, handler_on, rules, proms`; типы `ChatCpClient` `53370`, `ChatCpChan` `53371`, `ChatCpRule` `53372`, `ChatCpProm` `53373`) | Состояние чата; создание `chatcp_new` `53375`, подключение `chatcp_connect` `53510` / отключение `chatcp_disconnect` `53535`, ник `chatcp_renick` `53600`, каналы `chatcp_join_channel` `53616` / `chatcp_leave_channel` `53637` |
| Вход из сети (E95) | `MsgCtx` `main.blood:28191`, `ChatRecvMsg` `28192`; `msgctx_write/read` `28222/28223`, `chatrecv_write/read` `28231/28240`; `pkt_chat_send_write/read` `28291/28297`, `pkt_chat_receive_write/read` `28312/28313` | Пакеты чата → `chatcp_message` `53789`, `chatcp_whisper` `53815`, `chatcp_broadcast` `53778`; E224 (§2 seams `coord/reports/E224-T1--freecode-rcn-02--r1.md:138-178`, сводка швов `169`) |
| Команды | `chatcp_handle_command` `main.blood:53715` | Мост `chatcp_handler_add` `53683` → CommandProcessor (E224 §1, волна W4 `coord/reports/E224-T1--freecode-rcn-02--r1.md:367-399`); токенизация — `shp_tokenize` `38586` |
| Хуки/промисы | `chatcp_handler_on/off/add` `53681-53683`, `chatcp_promise_complete` `53688`, `chatcp_pull_pending` `53841`, `chatcp_update_promises` `53855` | Завершение `RpcPromise<String>` сейчас инъектируется (`53357`, `53852`); заменить на Lua-хук chatMessage (E217) и/или синхронный CommandProcessor; оркестрация `processChat`: pending → Lua-хук → маршрутизация Broadcast/Party/Local → pull → updatePromises (E224) |
| Админ | `chatcp_admin_*` `53837-53839` | Права/админ-команды сервера (E230) |
| Deferred | `wiki/m04b3-chatprocessor.md:79-81` | Uuid-генерация, живой RpcPromise, реальные CommandHandler-замыкания (Lua-бридж), блокировки потока |
| Тест | `main.blood:53884` | Интеграционный сценарий E224 §5 (`coord/reports/E224-T1--freecode-rcn-02--r1.md:306+`) |

### 3.4 S4 · ForceRegions ↔ MovementController / мир: E205 ↔ E219 (+ E222 / E217)

| Элемент | Строки | Что соединяется |
|---|---|---|
| Типы PFR | `PfrPcf` `main.blood:58234`, `PfrDir` `58235`, `PfrRad` `58236`, `PfrGrad` `58237`, `PfrVar` `58238` | Данные зон силы: JSON `pfr_from_json` `58545`, геометрия `pfr_bound_box` `58586`, `pfr_translate` `58619`, равенство `pfr_eq` `58663`, DataStream `pfr_ds_w_variant` `58726` / `pfr_dsr_variant` `58856` |
| Математика | `pfr_pcf_has_intersection` `main.blood:58263`, `pfr_pcf_check` `58273` | Вход для `MovementController::updateForceRegions` (отложена, `main.blood:58232-58234`) — E219 §5 `coord/reports/E219-T1--codex-rcn-14--r1.md:99-104`. Порядок: PhysicsEntity (кроме исключённых ID) → мир; флаг appliedForceRegion до силы; Directional/Gradient: `polyRegion`, иначе `rectRegion`, `q = polyOverlapArea / body.convexArea`; Radial: множитель по distance `min(1 − (d − inner)/(outer − inner), d / inner)`; dt не читается (approach через `m_timeStep`) |
| Потребители | — | E219: тела/коллизии/pathfinding; E222: world queries/категории; E217: Lua `setForceRegions/setItemForceRegions/setPhysicsForces`; E205 → `pfr_from_json` для tenant/collectable/item-источников |
| Deferred | `wiki/m04b8-forceregions.md:80-82` | updateForceRegions, World/physics queries и callers, Lua, версионирование DataStream, unknown Variant tag, порядок hash StringSet |
| Тест | `main.blood:58877` | Добавить тест `updateForceRegions` на телах из E219 (векторы — E219) |

### 3.5 S5 · PlayerLog / CollectionDatabase ↔ ItemDatabase / MonsterDatabase: E204 ↔ E221 / E220 (+ E218 / E228)

| Элемент | Строки | Что соединяется |
|---|---|---|
| `PlogM` | `main.blood:57192`, API `plog_*` `57197-57420` | Таблица игрока → `StarPlayer`/`PlayerInventory` E221 и UI экраны E228 |
| `CollDbM` / `CollM` / `CollableM` / `CollItemInfo` | `main.blood:57428`, `57425`, `57426`, `57427` (`CollItemInfo { friendly, description, inventory_icon, directory }`) | `coll_load` `57601` принимает `files`, `monster_variants: Vec<(str,(Option<str>,Option<str>))>`, `items: Vec<(str, CollItemInfo)>` — сейчас инъекции (`57182-57190`, `57597-57609`) |
| Шов с E221 | `idb_item_shared` `main.blood:27497` (`ItemDb` `4985`, `ItemCacheE` `5471`, `SDesc` `3084`) | Заменить инъектированные `items` на lookup `itemShared(ItemDescriptor(spec)) → friendlyName/description/inventoryIcon/directory`; `coll_parse_item` `57512` — текст ошибки `57528` «Unresolved item '<spec>' (deferred ItemDatabase lookup)» заменить на реальное разрешение |
| Шов с E220 | — | `MonsterDatabase::monsterVariant` (seed 0) → `(shortDescription, description)`; `coll_parse_monster` `57482` — текст ошибки `57504` «Unresolved monster variant '<t>' (deferred MonsterDatabase lookup)» заменить |
| Шов с E218 | — | `scanExtension("collection")` / очередь JSON вместо инъектированных файлов; `coll_load` `57601` |
| API для UI/игрока | `coll_collections/collection/collectables/collectable/has_collectable` `main.blood:57663-57725` | E221 `StarPlayer`, E228 UI коллекций |
| Deferred | `wiki/m04b7-playerlog-collections.md:83-85` | Root, scanExtension, monsterVariant, itemShared/ItemDescriptor(String)/friendlyName/description/instanceValue/itemConfig, CollectionDatabaseException, Lua-binding |
| Тесты, зависящие от текстов | `main.blood:58088`, `58134`, `58139` (и `57504`, `57528`) | Обновить вместе с заменой lookup |

### 3.6 S6 · Audio: E166 / M11 ↔ E227 (+ E192 / E194 / E225)

| Элемент | Строки | Что соединяется |
|---|---|---|
| Состояние микшера | `MixrRamp` `main.blood:41841`, `MixiInst` `41851`, `MixrEffect` `41892`, `MixrState` `41893`; `mixi_new` `41852`, `mixr_new` `41894` | `MixiInst` держит `group, volume: MixrRamp, pitch, loops, stopping, finished, pos, range_mult, clock` — E227 добавляет к нему реальный PCM-буфер, историю фильтров и read-позицию (сейчас их нет) |
| Фильтры | `mixr_lowpass_apply` `main.blood:41961` | Возвращает копию входа (value-модель); в E227 — потоковая обработка голоса |
| M11 | `audio_perceptual_to_amplitude` `main.blood:1934`, `audio_wav_info` `1956`, `audio_resample` `1987`, `audio_resample_same_rate` `1971` | Готовые утилиты декодирования/ресемплинга WAV для E227 (переиспользовать, не дублировать) |
| Потребители | `fefx_render` `main.blood:50240` (E194, звуки эффектов), `rcb_add_audios` `48487`, `RadioMsgM.chatter_sound` (E192) | E227 — реальный выход (pkg/audio или системный); E225 — Fake sink |
| Deferred/инъекции | `coord/reports/E227-T1--codex-rcn-19--r1.md:88-102` (reuse `88`, инъекции `96`), headless `103-108`, волны `128` | Декод/ресемплинг/микширование и live-выход — E227; звуковые callback-исходы в E194/E197 остаются инъекцией до E227 |

### 3.7 Прочие швы (найдены в листинге, без отдельной модели-потребителя в этом отчёте)

| Шов | Готовый экспорт в `main.blood` | Потребитель / когда |
|---|---|---|
| Spawner-данные → E208 | `SpawnTypeDbM` `54380`, `spt_db_new` `54944`; `spt_key_get` `54389`, `spt_to_double` `54417`, `spt_vec2f` `54493` | E208 Spawner / E218 (файлы), E220 (monster spawn) |
| Жидкости → E218/E223 | `LiqDbM` `55404`, `liqdb_new` `55848` | E218 (assets), E223 (WorldGeneration), E225 (рендер) |
| Tenant/колонии → E221/E223/E224 | `TenantM` `56547`, `TntDbM` `56551`, `tntdb_new` `56829` | E221 (colony deed, tenant lookup), E223 (dungeon/tenant-расстановка), E224 |
| EffectEmitter/Particles | `FefxM` `50135`, `PartM` `51758`, `fefx_render` `50240` | E225 (headless painter), E220 (создание эффектов), E194 |
| Инвентарь/предметы | `SItem` `3083`, `SDesc` `3084`, `ItemBag` `3120`, `ItemDb` `4985`, `ItemCacheE` `5471`, `idb_item_shared` `27497` | E221 (item logic/Humanoid), E224 (quests), E228 (UI) |
| Сущности/фабрики | `BuilderOutcome` `20537`, `StrSet` `46970`, `PerlinF` `5984` | E220/E223/E212–E214 |
| Анимации | `StarAnimation` отложена (`main.blood:51756`, `52081`), `ClientTileSectorArray::tile` (`52275`) | E225/E220 |
| Потоки/часы/кэш | `ThrState` `42580-42592`, `MtxState` `42634-42649`, `tm_clock_new` `34962`, `TtcCache`/`ttc_cleanup` `33968`/`34074`, `LruCacheS`/`lru_*` `33662-33737` | E218, E206-адаптер, E226 |
| Сеть чата | `MsgCtx` `28191`, `ChatRecvMsg` `28192` | E224/E229/E230 (уже в S3) |

---

## 4. План финальной интеграции (для E232-T1 как приёмки)

### 4.1 Волны интеграции (порядок и зависимости)

| Волна | Что делается | Швы | Критерий готовности волны |
|---|---|---|---|
| **W0** | Синхронизировать `coord/tasks.json` с git (`9e63db0`): закрыть E207, зафиксировать отчёты E216, E218–E227; назначить `islandSurface`/`ridgeblocks` (E213/E214 или E223) | §5 п.1–2 | `tasks.json` не содержит `claimed` для закоммиченных задач; для всех Deferred-типов есть задача-владелец |
| **W1** | E212 `displacement`, E213 `wormcave`, E214 `karstcave` (+ islandSurface/ridgeblocks по решению W0) поверх `tlr_create_type` `60442`/`tlr_get` `60580`/`TlrDb` `60122`; Perlin-кэши через `LruCacheS`/`xxh` с seed | S1 | `main.blood:60572-60574` не содержит `Deferred` для закрытых типов; ассерты `61293-61306` заменены на проверки значений; новые тесты зелёные |
| **W2** | E218: live-адаптеры I/O (ФС/ассеты/часы/поток) к `MstIo`/`now_ms` `59238-59244`, `TlrDb`-скан `60720`, загрузка `SpawnTypeDbM` `54380`, `LiqDbM` `55404`, `TntDbM` `56551`, `CollDbM` `57428` | S2, S5, 3.7 | Маркеры «injected» у реестров сняты или заменены адаптером; `wiki/m04b9-modstorage.md:49` пункты закрыты; тест `59642` расширен |
| **W3** | E219 + E205: `updateForceRegions` на `Pfr*` `58234-58238` + `pfr_pcf_check` `58273`, движение/коллизии/pathfinding | S4 | `main.blood:58232-58234` маркер снят; тест на телах и PFR-зонах; `pfr_eq`/`translate` без регрессий |
| **W4** | E220 Entities/AI, E208 Spawner, E201-потребители; E221 Player/Humanoid/Inventory + E204 lookup (`idb_item_shared` `27497`, `monsterVariant`); E222 Combat/Status/Projectile/Wire | S5, 3.7 | `coll_load` `57601` больше не принимает инъектированные списки; тексты `57504`/`57528` заменены; тесты `58088`, `58134`, `58139` обновлены; `57146` обновлён |
| **W5** | E223 WorldGeneration/Dungeon/Template; E224 Chat/CommandProcessor/Quests + E200 + E95; E222-интеграция с миром/E219 | S3, S1 (WorldLayout), 3.7 | `chatcp_handler_*` `53681-53683` вызывает CommandProcessor; `chatcp_promise_complete` `53688` не является единственным источником; тесты E224 зелёные |
| **W6** | E225 Headless render/UI (painter, шрифты, FakeShell/Tape, `fefx_render` `50240`, `PartM` `51758`); E226 GPU/window (spike + решение); E227 live audio (`MixrState` `41893`, `MixiInst` `41851`, M11 `1934-2014`, `mixr_lowpass_apply` `41961`); E215 zstd compressed blocks; E216/E217 Lua VM/bindings | S6, 3.7 | `coord/reports/E227-T1--codex-rcn-19--r1.md:96-102` инъекции заменены/закрыты; headless-тесты E225 без GPU; E226 spike-решение зафиксировано |
| **W7** | E228 UI screens (MainInterface/инвентарь/крафт/чат/меню); E229 live network transport (TCP/UDP, handshake, UniverseConnection); E230 Universe/World server+client | S3, 3.7 | Сетевая/серверная модель проходит сценарии E229/E230 на loopback/симуляции; UI-экраны собираются поверх E225/E226 |
| **W8** | E231 Application/platform entry (ClientApplication, server/main, boot single-player); затем **E232-T1** (аудит) и **E232-T2** (release) | все | Чек-лист 4.2 выполнен полностью; релизная сборка и фиксация |

Порядок волн основан на зависимостях из `coord/tasks.json` (поле `dependsOn`): W1 (E212–E214) не зависит от E218 по данным, но для реального скана ассетов нужны оба; E220 зависит от E219/E208; E221 от E220; E222 от E221; E223 от E212–E214/E220; E224 от E200/E221; E225 от E218/E223; E226/E227 от E225; E228 от E225/E226/E224; E229 от E215/E218; E230 от E220–E224/E229; E231 от E226–E228/E230. Рекомендация E224 по волнам W1–W6 — `coord/reports/E224-T1--freecode-rcn-02--r1.md:367-399` (если они пересекаются с этой таблицей, следовать W-нумерации E224 внутри E224).

### 4.2 Чек-лист аудита E232-T1

Каждый пункт — проверяемое утверждение; в финальном отчёте E232-T1 на каждый — строка «claim → файл:строки».

| № | Проверка | Как проверять (команда/метод) | Критерий |
|---|---|---|---|
| A1 | Инвентарь Deferred | Grep по `main.blood` (диапазон актуальной длины, не 61307): `deferred|injected|placeholder|not implemented|TODO|FIXME|stub` (без учёта регистра; исключить ложные `toDouble`) + `grep -i deferred wiki/*.md` + `deferred[]` в `coord/tasks.json` | Для каждого маркера указана закрывающая задача; для оставшихся — строка «Deferred: <причина>» с `файл:строки` |
| A2 | Каждая claim ссылается на файл:строки | Сверка таблиц §1–§3 этого отчёта и итогового отчёта E232-T1: ссылки `path:line` только на реально прочитанные файлы; неопределённое помечено Deferred | 100% строк в итоговых таблицах имеют `файл:строки`; нет ссылок на непрочитанные файлы |
| A3 | Нет неразрешённых символов | `blood check` (и `blood lint`, если настроен) по `main.blood`; дополнительно grep имён типов/функций из §3 по `main.blood`: `TlrSel|tlr_create_type|MstIo|chatcp_handler_add|PfrPcf|CollItemInfo|MixiInst` | `blood check` → `ok: check`; `blood lint` → 0 error; все имена из §3 существуют в `main.blood` |
| A4 | Тесты | `blood test` (текущая база: 270 тестов, последний `main.blood:60807`; на момент разведки `blood check` давал `ok: check`) | 270/270 (или больше после W1–W8) зелёные; ни один Deferred-ассерт не удалён без замены |
| A5 | Ссылки на `OpenStarbound/source` не отредактированы | `git -C D:\Projects\BloodStarBound status` (или дата изменения) по `OpenStarbound/source` и `BloodBound/wiki` | Нет изменений в `OpenStarbound/source`; в `wiki` — только ожидаемые |
| A6 | Сборка | `blood build --release --opt 2 -o bloodbound.exe` (в `D:\Projects\BloodStarBound\BloodBound`) | Успешная сборка, бинарник создан, размер/время зафиксированы |
| A7 | Dead-name аудит | Поиск объявлений `priv fn`/`priv struct`/`priv const` без единого использования (скрипт-подсчёт по `main.blood`) | 0 неиспользуемых имён, либо каждое имеет пометку «используется задачей E…» |
| A8 | Секреты/приватные инструкции | Проверить, что в новом коде/отчётах нет ключей, паролей, токенов (не печатая содержимое); инструкции/правила не цитировать | 0 секретов; отчёты не содержат приватных текстов |
| A9 | Производительность | Бенчмарк/замеры ключевых циклов (тайминг `blood test` или отдельный бенч), фиксация времени `blood check/test` до/после волн | Регрессий нет (или отмечены и обоснованы); отчёт с числами |
| A10 | Итоговый отчёт E232-T1 | Заполнить отчёт по шаблону: что закрыто, что Deferred, ссылки §4.1/§4.2 | Все разделы заполнены, ссылки валидны, статус в `coord/tasks.json` обновлён |

---

## 5. Расхождения, риски и открытые вопросы

1. **`coord/tasks.json` отстаёт от git.** На момент разведки E207 = `claimed`, E208–E232 = `todo`, тогда как HEAD `9e63db0` уже содержит E207/M13f; отчёты E216, E218–E227 неотслеживаемы (`git status --short`). Риск: планирование W0–W8 будет исходить из неверных статусов. Действие: синхронизировать в W0.

2. **`islandSurface` и `ridgeblocks` не назначены ни одной задаче E212–E214.** В оригинале есть `OpenStarbound/source/game/terrain/StarIslandSurfaceSelector.cpp` (2155 байт) / `.hpp` (716 байт) и `StarRidgeBlocksSelector.cpp` (1228 байт) / `.hpp` (537 байт); в E207 они отложены (`main.blood:61299`, `61303`, `61306`; `wiki/m13f-terrain-selectors.md:90-95`), а E212 покрывает `displacement`, E213 — `wormcave`, E214 — `karstcave`. Риск: после E212–E214 маркер `Deferred` для этих двух типов останется. Действие: в W0 назначить их на E213/E214 или E223.

3. **Тесты завязаны на Deferred-тексты.** При закрытии Deferred придётся обновить:
   - E207: `main.blood:61293-61306`;
   - E204: `main.blood:57504`, `57528` (тексты ошибок) и зависящие тесты `58088`, `58134`, `58139`;
   - E203: `main.blood:57146` (ожидаемая строка «(deferred Assets::json)»); `56848`/`56794`/`56810` — при подключении ассетов;
   - прочие текстовые маркеры из §2 (E201 `54939`, E202 `55375-55376`, E203 `56535-56541`, E206 `59220-59221`).
   Риск: если менять код без обновления тестов — регрессия «text mismatch». Действие: в каждой волне обновлять тест рядом с кодом.

4. **Perlin-хэш в E207/E212–E214.** `xxh32` в `main.blood:25167` хардкодит seed 0, а E213/E214 нужен seed `2938728349`; `xxh64_seed` есть (`33826`). Риск: тихое несовпадение кэшей при копировании `xxh32`. Действие: добавить фикстуру с ожидаемым хэшем (вектор из E213/E214 отчётов) до интеграции.

5. **Кодировка семантики Perlin.** В Blood коды Perlin: 2=RidgedMulti, 3=Billow — порядок отличается от upstream enum (`coord/reports/E212-T1--opencode-rcn-02--r1.md:143-180`). Риск: при создании `PerlinF` для новых типов перепутать код. Действие: использовать `perlin_type_from_name_lower` `52890` и строгие JSON-хелперы.

6. **`updateForceRegions` отсутствует.** `main.blood:58232-58234` прямо помечает его Deferred; E219-отчёт (`coord/reports/E219-T1--codex-rcn-14--r1.md:99-104`) готов, но код не написан. Риск: E222/E223/E230 начнут дублировать формулы. Действие: одна функция + один тест-набор в W3.

7. **Отчёты E219–E222 готовы, но слоты задач не закрыты; E228–E231 не проверялись этим recon-агентом (Deferred).** Риск: неизвестные зависимости у E228–E231 (UI/сеть/entry point) не отражены в W7–W8. Действие: до W7 прочитать отчёты E228–E231 и обновить таблицу W7–W8 (пометить как «не проверено»).

8. **`TlrParams.base_height` = `0.0f32` placeholder** (`main.blood:60260-60261`), `StarAnimation` deferred (`51756`), `ClientTileSectorArray::tile` (`52275`), `fefx_render` missing-позиция → (0,0) placeholder (`50236`), PatternedNameGenerator RNG-лента (`50732`). Риск: потребители (E220/E223/E225) начнут полагаться на placeholder-значения. Действие: явные проверки «placeholder» в тестах или замена на реальный расчёт в соответствующих волнах.

9. **`blood` CLI/окружение.** `blood 0.0.23` в PATH; `blood check` → `ok: check` на момент разведки. Риск: смена версии CLI/стора (store vintage `#ce5d0f30`) может изменить правила/линт. Действие: зафиксировать версию в итоговом отчёте E232-T1 (строка «CLI: blood 0.0.23»), не обновлять без отдельного решения.

**Что не проверено (Deferred):** отчёты E228–E231; полный текст E216/E218/E219/E220/E221/E223/E225/E226 (читались заголовки и секции Deferred/seam — ссылки на номера строк в этом отчёте соответствуют реально прочитанным заголовкам и секциям); фактические результаты `blood build`, `blood lint`, `blood test` в этом recon не запускались (кроме `blood check`); изменения `OpenStarbound/source` не проверялись на стороне репозитория (agent read-only).

---

### Приложение A. Проверенные опорные строки (сводка)

- `BloodBound/main.blood` — E166 `41840-41999`; E193–E197 `49743-52877`; E198–E207 `52877-61307` (E200 `53345`, E201 `54350`, E202 `55364`, E203 `56530`, E204 `57177`, E205 `58225`, E206 `59216`, E207 `60081`); тест E207 `60807`; deferred-ассерты `61293-61306`.
- `BloodBound/coord/tasks.json` — задачи E198–E232 (читаны все); `deferred[]` у E204/E205/E206.
- `BloodBound/wiki/00-plan-modules.md:121-359` — статусы E1–E207.
- Wiki Deferred: `wiki/m13e-perlin-parity.md:57-59`, `wiki/m04b3-chatprocessor.md:79-81`, `wiki/m04b7-playerlog-collections.md:83-85`, `wiki/m04b8-forceregions.md:80-82`, `wiki/m04b9-modstorage.md:49-53`, `wiki/m13f-terrain-selectors.md:90-95`.
- Отчёты: `coord/reports/E207-T1--codex-rcn-03--r1.md`, `E208-T1--codex-rcn-04--r1.md:31`, `E209-T1--codex-rcn-05--r1.md:87`, `E212-T1--opencode-rcn-02--r1.md:143-180`, `E213-T1--codex-rcn-08--r1.md:64-78`, `E214-T1--codex-rcn-09--r1.md:84-98`, `E218-T1--codex-rcn-13--r1.md:91-115` (`110` — Deferred), `E219-T1--codex-rcn-14--r1.md:99-104`, `E221-T1--codex-rcn-16--r1.md:91`, `E223-T1--freecode-rcn-01--r1.md:384`, `E224-T1--freecode-rcn-02--r1.md:138-178` (`169` — сводка швов, `283-306` — внешние зависимости, `367-399` — волны), `E225-T1--freecode-rcn-03--r1.md:295`, `E226-T1--codex-rcn-18--r1.md:78`, `104`, `E227-T1--codex-rcn-19--r1.md:88-108` (`128` — волны).
- Git: HEAD `9e63db0` (E207/M13f); `git status --short` — неотслеживаемые отчёты E216, E218–E227.
- Оригинал: `OpenStarbound/source/game/terrain/` — 26 файлов, в т.ч. `StarIslandSurfaceSelector.cpp` (2155), `StarIslandSurfaceSelector.hpp` (716), `StarRidgeBlocksSelector.cpp` (1228), `StarRidgeBlocksSelector.hpp` (537).
