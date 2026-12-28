---
task: E220-T1
module: M15c
slice: E220c EntityFactory dispatcher — net/disk store+load, versioned-json helpers, 4 error branches, disk prohibition for Projectile/PlantDrop
status: implemented by ORC, ORC gates green; opencode DeepSeek free oracle done; independent codex-ver-entity r1: REJECT (C1: версия печатается как Just (1)), fixed in d1a68f4; opencode-ver-entity r1 (ext_e6163229-33a3-440f-a9f1-42975da114a9, 2026-12-28): ACCEPT (C1 fixed, minor stub remark)
source: OpenStarbound/source/game/StarEntityFactory.cpp:19-30,32-41,43-69,71-97,99-121,123-145,147-152,154-159,161-167,169-171; game/StarEntityFactory.hpp; game/interfaces/StarEntity.hpp:32-46; game/interfaces/StarEntity.cpp:14-25; core/StarBiMap.hpp:120-125,214-221; core/StarMap.hpp:184,192; core/StarOutputProxy.hpp:42-45; game/StarVersioningDatabase.hpp:17-45,50-70; game/StarVersioningDatabase.cpp:97-100,189-192,194-198,200-285,287-292
blood: main.blood:74078-74280 (E220c impl: header 74078-74098, consts 74099-74110, structs 74111-74115, helpers 74116-74123, functions 74124-74280), 74282-74539 (6 test blocks: 74282-74328, 74329-74378, 74379-74421, 74422-74464, 74465-74479 error precedence, 74480-74538)
---

# E220c/M15c — диспетчер EntityFactory: disk/net store+load, версии, четыре ветви ошибок

Волна E220c по плану [E220](E220-T1--codex-rcn-15--r1.md) (секция 3): `StarEntityFactory` как чистый диспетчер. Фабрика не создаёт настоящие сущности, а по типу/классу выбирает ветку и вызывает член `->netStore`/`->diskStore`/`->netLoad*`/`->diskLoad*`, фабрику игрока (`PlayerFactory`), базы (`MonsterDatabase`, `ObjectDatabase`, `ProjectileDatabase`, `NpcDatabase`, `VehicleDatabase`) или напрямую конструктор (`Plant`, `PlantDrop`, `ItemDrop`, `Stagehand`). На диске запрещены `Projectile` и `PlantDrop` (в обе стороны); по сети поддержаны все десять типов. `EntityStorageIdentifiers` (`PlayerEntity`…`VehicleEntity`) связывает тип с идентификатором `VersionedJson`; `loadVersionedEntity` берёт тип из идентификатора (getLeft, без учёта регистра), приводит данные к ожидаемому идентификатору (expectIdentifier, с учётом регистра) и отдаёт в `diskLoadEntity`; `storeVersionedEntity` берёт идентификатор из `entityType()`, а payload — из `diskStoreEntity` по реальному классу.

## Публичный контракт (priv-уровень файла)

| Сущность | Назначение |
|---|---|
| `EF_TYPE_PLANT=0 … EF_TYPE_PLAYER=9` | значения `EntityType` (`StarEntity.hpp:34-45`; порядок = порядок тика) |
| `EF_CLASS_OTHER = -1` | реальный класс вне списка диспетчеризации (в C++ — подкласс `Entity`, не приводимый ни к одному `as<T>`) |
| `EF_STUB_VERSION = 1` | текущая версия заглушки `VersioningDatabase` для всех идентификаторов |
| `EfEntity { cls, ent_type }` | `cls` — реальный класс (`as<T>`-цепочка), `ent_type` — то, что вернёт виртуальный `entityType()` |
| `EfRes { ok, text }` | результат диспетчера: при успехе `text` — токен вызванной ветки, при ошибке — текст исключения |
| `EfVJson { identifier, version, content: std.json.Value }` | `VersionedJson` (`StarVersioningDatabase.hpp:17-45`) |
| `EfVRes { ok, text, content }` | результат `ef_load_versioned_json` (возвращает именно Json-содержимое, а не `VersionedJson`) |
| `EfStoreRes { ok, text, vj }` | результат store-версий (`storeVersionedJson`/`storeVersionedEntity`) |
| `ef_type_name(t) -> Option<str>` | `EntityTypeNames.getRight` (`StarEntity.cpp:14-25`): plant, object, vehicle, itemDrop, plantDrop, projectile, stagehand, monster, npc, player |
| `ef_storage_ident(t) -> Option<str>` | `EntityStorageIdentifiers.getRight` (`StarEntityFactory.cpp:19-30`): PlantEntity, ObjectEntity, VehicleEntity, ItemDropEntity, PlantDropEntity, ProjectileEntity, StagehandEntity, MonsterEntity, NpcEntity, PlayerEntity |
| `ef_storage_type(ident) -> Option<i64>` | `getLeft`: идентификатор → тип, ASCII-без учёта регистра (`StarBiMap.hpp:120-125,219-221`) |
| `ef_net_store(e, rules) -> EfRes` | `netStoreEntity` (`:43-69`): Player→`player.netStore`, Monster, Object, Plant, PlantDrop, Projectile, ItemDrop, Npc, Stagehand — член сущности; Vehicle→`vehicleDatabase.netStore` |
| `ef_disk_store(e) -> EfRes` | `diskStoreEntity` (`:99-121`): Player, Monster, Object, Plant, ItemDrop, Npc, Stagehand — член; Vehicle→`vehicleDatabase.diskStore`; Projectile/PlantDrop/прочие → ошибка |
| `ef_net_load(t, bytes, rules) -> EfRes` | `netLoadEntity` (`:71-97`): Player→`playerFactory.netLoadPlayer`, Monster→`monsterDatabase.netLoadMonster`, Object→`objectDatabase.netLoadObject`, Plant→`Plant(bytes,rules)`, PlantDrop→`PlantDrop(bytes,rules)`, Projectile→`projectileDatabase.netLoadProjectile`, ItemDrop→`ItemDrop(bytes,rules)`, Npc→`npcDatabase.netLoadNpc`, Stagehand→`Stagehand(bytes,rules)`, Vehicle→`vehicleDatabase.netLoad` |
| `ef_disk_load(t, store) -> EfRes` | `diskLoadEntity` (`:123-145`): Player→`playerFactory.diskLoadPlayer`, Monster→`monsterDatabase.diskLoadMonster`, Object→`objectDatabase.diskLoadObject`, Plant→`Plant(json)`, ItemDrop→`ItemDrop(json)`, Npc→`npcDatabase.diskLoadNpc`, Stagehand→`Stagehand(json)`, Vehicle→`vehicleDatabase.diskLoad`; Projectile/PlantDrop → ошибка |
| `ef_store_versioned_json(t, content) -> EfStoreRes` | `storeVersionedJson` (`:154-159`): идентификатор по типу, версия = текущая (1), content сохраняется |
| `ef_load_versioned_json(vj, expected) -> EfVRes` | `loadVersionedJson` (`:147-152` → `StarVersioningDatabase.cpp:287-292`): expectIdentifier (точное сравнение), версия > текущей → ошибка с текстом `… newer than current version of Just (1), cannot load`, иначе content (апгрейд-заглушка для старых версий не меняет content) |
| `ef_load_versioned_entity(vj) -> EfRes` | `loadVersionedEntity` (`:161-167`): идентификатор → тип (getLeft) → канонический идентификатор → loadVersionedJson → diskLoadEntity |
| `ef_store_versioned_entity(e) -> EfStoreRes` | `storeVersionedEntity` (`:169-171`): payload из diskStoreEntity (реальный класс), затем идентификатор/версия из ent_type (entityType()) |

Четыре дословных шаблона `EntityFactoryException` (`StarEntityFactory.cpp:67,95,119,143`):

~~~text
Don't know how to make net store for entity type '{}'
Don't know how to create entity type '{}' from net store
Don't know how to make disk store for entity type '{}'
Don't know how to create entity type '{}' from disk store
~~~

Подстановка: для store — `EntityTypeNames.getRight(entity->entityType())` (то есть имя из **объявленного** типа, а ветка выбрана по **реальному** классу); для load — `EntityTypeNames.getRight(type)`.

## Карта C++ → Blood

| Оригинал | Blood |
|---|---|
| `StarEntityFactory.cpp:19-30` (`EntityStorageIdentifiers`, 10 пар) | 74150-74163 `ef_storage_ident`; 74164-74178 `ef_storage_type` (case-insensitive getLeft) |
| `StarEntity.hpp:34-45` (`EntityType`, uint8_t), `StarEntity.cpp:14-25` (`EntityTypeNames`) | 74099-74110 константы `EF_TYPE_*`; 74136-74149 `ef_type_name` |
| `StarBiMap.hpp:120-125` (`EnumMap`: строковая сторона `CaseInsensitiveStringHash/Compare`), `214-221` (`getRight`/`getLeft` → `*map.get(k)`) | 74124-74135 `ef_ci_eq` (ASCII-fold, как `star_to_lower_char`); отсутствие ключа → 74122-74123 `ef_map_key_missing` (`Key '…' not found in Map::get()`, `StarMap.hpp:184,192`) |
| `StarEntityFactory.cpp:43-69` `netStoreEntity` (`as<T>`-порядок: Player, Monster, Object, Plant, PlantDrop, Projectile, ItemDrop, Npc, Stagehand, Vehicle; Vehicle→`m_vehicleDatabase->netStore`) | 74179-74194 `ef_net_store` (тот же порядок; else → ошибка по `ent_type`) |
| `StarEntityFactory.cpp:99-121` `diskStoreEntity` (Player, Monster, Object, Plant, ItemDrop, Npc, Stagehand, Vehicle; Projectile и PlantDrop отсутствуют) | 74195-74211 `ef_disk_store` |
| `StarEntityFactory.cpp:71-97` `netLoadEntity` (все 10; PlayerFactory/Monster/Object/Projectile/Npc/Vehicle DB + прямые конструкторы Plant/PlantDrop/ItemDrop/Stagehand) | 74212-74225 `ef_net_load` |
| `StarEntityFactory.cpp:123-145` `diskLoadEntity` (8 типов; Plant/ItemDrop/Stagehand конструктором; Player/Monster/Object/Npc/Vehicle через фабрику/базы; Projectile/PlantDrop → ошибка) | 74226-74241 `ef_disk_load` |
| `StarEntityFactory.cpp:147-152` `loadVersionedJson` + `StarVersioningDatabase.cpp:287-292` (`expectIdentifier` :97-100 → `versionedJsonCurrent` :194-198 → `updateVersionedJson` :200-285; `:272-275` передаёт `Maybe<VersionNumber> targetVersion` в `format`) | 74250-74259 `ef_load_versioned_json` (mismatch → `VersionedJson identifier mismatch, expected '…' but got '…'`; version > 1 → `VersionedJson with identifier '…' and version N is newer than current version of Just (1), cannot load`, как печатает `Maybe` в C++ — `StarMaybe.hpp:382-386,400`) |
| `StarEntityFactory.cpp:154-159` `storeVersionedJson` + `makeCurrentVersionedJson` (`StarVersioningDatabase.cpp:189-192`) | 74242-74246 `ef_store_versioned_json` (версия 1, content без изменений) |
| `StarEntityFactory.cpp:161-167` `loadVersionedEntity` | 74262-74273 `ef_load_versioned_entity` |
| `StarEntityFactory.cpp:169-171` `storeVersionedEntity` (`entityPtr->entityType()` + `diskStoreEntity(entityPtr)`) | 74275-74279 `ef_store_versioned_entity` (payload вычисляется до поиска идентификатора, 74276-74278) |
| `StarEntityFactory.hpp:41` `mutable RecursiveMutex m_mutex` (локуется в 7 методах, не в `storeVersionedEntity`) | не моделируется: в однопоточном коде не наблюдаем |

## Отличия (документированы)

- **Заглушки загрузчиков/баз**: вместо выполнения конструкторов и баз возвращается токен вида `playerFactory.netLoadPlayer(bytes,rules)` / `Plant(<json>)` / `vehicleDatabase.diskStore()`; реальные `netStore`/`diskStore`/`netLoad*`/`diskLoad*` и `Root`-зависимости не исполняются. `NetCompatibilityRules` — просто передаваемая строка-токен.
- **`VersioningDatabase` — заглушка**: текущая версия всех идентификаторов = 1 (`EF_STUB_VERSION`); `makeCurrentVersionedJson` не проверяет конфиг `/versioning.config` (в C++ `m_currentVersions.get` бросает `MapException` для незарегистрированного идентификатора); апгрейд старой версии не запускает Lua-скрипты и возвращает content без изменений; ошибки `updateVersionedJson` (`Could not bring VersionedJson …`, `Versioned JSON has an unregistered identifier '…'`) не воспроизводятся.
- **`MapException` на отсутствующем ключе**: для строкового ключа текст совпадает (`Key '<identifier>' not found in Map::get()`); для enum-ключа (неотображённый `EntityType`, напр. 10 или −1) Blood печатает десятичное число (`Key '10' not found in Map::get()`), тогда как C++ `outputAny(enum)` печатает placeholder `<type … at address: …>` (`core/StarOutputProxy.hpp:12-13,42-45`).
- **Ветка `else` у `netLoadEntity`** (`Don't know how to create entity type '…' from net store`) недостижима для валидных 0..9: все десять типов покрыты, а для неотображённого значения `EntityTypeNames.getRight` бросает `MapException` до форматирования текста. В Blood `ef_net_load` для 10/−1 возвращает `MapException`-ошибку; сам текст шаблона в тестах не проверяется (недостижим).
- **Null-указатель сущности** в store-функциях — UB в C++ (разыменование null в `entity->entityType()`); в Blood сущность всегда value-структура, случай не представим.
- **Порядок вычисления `storeVersionedEntity`**: в C++ порядок аргументов `storeVersionedJson(entityPtr->entityType(), diskStoreEntity(entityPtr))` не специфицирован; Blood сначала вызывает `ef_disk_store`, затем `ef_store_versioned_json` (при невалидном `ent_type` и валидном классе ошибка — `Key '…' not found in Map::get()` от getRight).
- **Case-fold в `ef_ci_eq`** — только ASCII (`star_to_lower_char`), как и `CaseInsensitiveStringCompare`; идентификаторы `EntityStorageIdentifiers` и `EntityTypeNames` — чистый ASCII.
- **`RecursiveMutex`** не моделируется (однопоточная наблюдаемость нулевая).
- **Текст версии (C1)**: в C++ `updateVersionedJson`/`versionedJson` передаёт `Maybe<VersionNumber> targetVersion` (`StarVersioningDatabase.cpp:272-275`), и `format` печатает `Just (1)` (`StarMaybe.hpp:382-386,400`); Blood воспроизводит это дословно: `VersionedJson with identifier '…' and version N is newer than current version of Just (1), cannot load` (74254-74257). Комментарий в коде фиксирует источник.
- **Квирк несовпадения `entityType()` и реального класса** сохранён: `storeVersionedEntity` для `EfEntity { cls: ItemDrop, ent_type: Plant }` даёт `PlantEntity` с payload `itemDrop.diskStore()`, а `loadVersionedEntity` отдаёт его конструктору `Plant`. Store-ошибка при неизвестном классе подставляет имя из `ent_type` (напр. класс Projectile с `ent_type = Player` → `… for entity type 'player'`).

## Тесты (6 блоков, main.blood:74282-74539)

- `bloodbound.E220c entity type names and storage identifiers` 74282-74328: все 10 имён `EntityTypeNames` и 10 идентификаторов `EntityStorageIdentifiers`; `None` для 10/−1; getLeft без учёта регистра (`playerentity`, `PLAYERENTITY`, `pLaYeReNtItY`, `plantdropentity`, `projectileENTITY`, `vehicleEntity`), отказы (`PlayerEntit`, `Player Entity`, пустая строка); round-trip каждого идентификатора.
- `bloodbound.E220c net store and load dispatch all ten types` 74329-74378: точные токены `netStore` всех 10 (Vehicle — `vehicleDatabase.netStore(RULES)`) и `netLoad` всех 10 (фабрика/базы vs конструкторы `Plant`/`PlantDrop`/`ItemDrop`/`Stagehand`); передача `bytes`/`rules`; store идёт по реальному классу (`cls: Player, ent_type: Monster` → `player.netStore`); неизвестный класс → ошибка по имени из `ent_type` (`player`, `itemDrop`); неотображённый `ent_type = 10` → `Key '10' not found in Map::get()`; `netLoad(10/-1)` → та же MapException.
- `bloodbound.E220c disk store and load prohibit projectile and plantDrop` 74379-74421: 8 разрешённых типов для `diskStore`/`diskLoad`; запрет Projectile и PlantDrop в обе стороны с точными текстами; ошибка store по `ent_type` при неизвестном классе и при классе Projectile с `ent_type = Player` (`'player'`); `diskLoad` с JSON-строкой и числом (`vehicleDatabase.diskLoad(7)`).
- `bloodbound.E220c versioned json store and load` 74422-74464: `storeVersionedJson` → идентификатор + версия 1 + content для всех 10 типов; невалидный тип → MapException-ошибка; expectIdentifier точен (mismatch), `npcentity` проходит getLeft, но валит expectIdentifier (`expected 'NpcEntity' but got 'npcentity'`); `npc` ≠ `NpcEntity`; версия 2 → newer-than-current (`… current version of Just (1), cannot load`); версия 0 → content без изменений; числовой Json проходит без изменений.
- `bloodbound.E220c error precedence` 74465-74479 (C1): `loadVersionedEntity` с `pLaNtDrOpEnTiTy` v2 → сначала mismatch (`expected 'PlantDropEntity' but got 'pLaNtDrOpEnTiTy'`), затем с каноническим `PlantDropEntity` v2 → `newer than current version of Just (1)`, затем v1 → запрет диска `Don't know how to create entity type 'plantDrop' from disk store`; store для класса Vehicle (`cls 2`) с `ent_type = Projectile` даёт `ProjectileEntity` с payload `vehicleDatabase.diskStore()`, загрузка которого падает на `… 'projectile' from disk store`.
- `bloodbound.E220c versioned entity store load and dispatch quirks` 74480-74538: store+load round-trip для всех 8 дисковых типов; Projectile/PlantDrop: store падает в diskStoreEntity, load крафтового `VersionedJson` падает в diskLoadEntity; неизвестный идентификатор → `Key 'DragonEntity' not found in Map::get()`; `playerentity` → mismatch с каноническим `PlayerEntity`; версия 5 → newer-than-current до diskLoad; квирк ItemDrop-класс с `ent_type = Plant` → `PlantEntity` + `itemDrop.diskStore()` → `Plant("itemDrop.diskStore()")`; неизвестный класс с `ent_type = Player`; `ent_type = 12` при классе Plant → MapException после успешного diskStore.

## Ревью

- Oracle из opencode (`ext_6d33db89-58c6-445f-a7e3-98b17153ac4e`, `opencode/deepseek-v4.1-flash-free`, DeepSeek V4.1 Flash 1214 Free; вопросы A–H по оригиналу) подтвердил: список 10 значений `EntityType` и имён `EntityTypeNames` (0 Plant … 9 Player); `EnumMap` строковая сторона case-insensitive, `getRight`/`getLeft` при отсутствии ключа бросают `MapException("Key '…' not found in Map::get()")` (`StarMap.hpp:180-194`); порядок веток и каллее `netStoreEntity`/`diskStoreEntity` (Vehicle — через `m_vehicleDatabase`, у диска нет Projectile/PlantDrop, подстановка `EntityTypeNames.getRight(entity->entityType())`); `netLoadEntity` покрывает все 10 типов, else-ветка недостижима для валидных значений (неотображённый enum валит `getRight` раньше); `diskLoadEntity` отклоняет Projectile/PlantDrop; `loadVersionedJson` → `Json`, `storeVersionedJson` → `VersionedJson` с текущей версией; `loadVersionedEntity`: getLeft (case-insensitive) → expectIdentifier (case-sensitive, `VersionedJson identifier mismatch, expected '…' but got '…'`, `StarVersioningDatabase.cpp:97-100`) → diskLoadEntity, в т.ч. кейс `playerentity` → mismatch; `storeVersionedEntity` берёт идентификатор из `entityType()`, payload из класса (квирк несовпадения); `newer than current` текст (`:274`); `RecursiveMutex` в однопоточном коде не наблюдаем; `outputAny(String)` печатает строку без кавычек.
- **Независимая проверка codex-ver-entity r1** (`coord/reports/E220-T1--codex-ver-entity--r1.md`, отдельный Codex-прогон, независимый от ORC): **E220c REJECT** по C1 — текст исключения о слишком новой версии: в C++ печатается `Just (1)` (проверка ORC по C++: `StarVersioningDatabase.cpp:272-275` → `Maybe<VersionNumber>` → `StarMaybe.hpp:382-386,400`). Исправлено в `d1a68f4` (74255-74256), ожидания тестов обновлены, добавлен тест `bloodbound.E220c error precedence` (74465-74479).

## Отложено

- Реальные `netStore`/`diskStore`/`netLoad*`/`diskLoad*` тел сущностей и баз (`MonsterDatabase`, `ObjectDatabase`, `ProjectileDatabase`, `NpcDatabase`, `VehicleDatabase`, `PlayerFactory`) — E220e–E220h.
- Настоящий `VersioningDatabase` (конфиг версий, Lua-скрипты обновления, `updateVersionedJson`, `expectIdentifier` как исключение `VersionedJsonException`, `subVersions`) — E218/E221+.
- Сеть/сокеты, `RecursiveMutex`, `WorldStorage`-сериализация секторов (вызовы `storeVersionedEntity`/`loadVersionedEntity` из `StarWorldStorage.cpp:346,707,789,841`).
- Циклы `baseType`, генерация частей, скрипты модов, rebuilder и миграции (см. recon §6).

## Верификация

- План/волны: `coord/reports/E220-T1--codex-rcn-15--r1.md` (секция 3, строка волны E220c); предыдущие волны — `wiki/m15a-entity-map.md`, `wiki/m15b-entity-map-spatial.md`.
- Sandbox-проба вне репозитория (`%TEMP%\opencode\E220c\full\probe.blood` = `main.blood` + E220c impl + tests; `workspace.blood`/`package.blood`/`pkg\lua` скопированы из `E220b\full`): `blood check` ok; targeted `-k 'bloodbound.E220c'` 5/5; full **355/355**. В ходе пробы исправлены: `.clone()` параметров в `ef_ok`/`ef_err`/`ef_vjson`/`ef_store_ok`/`ef_store_err` (read-borrow параметры); сборка probe через Bun (PowerShell `Get-Content`/`Set-Content` перекодировал UTF-8 и ломал E206/E210 — на probe, собранном Bun, 355/355).
- Интеграция в `main.blood`: блок добавлен после E220b-тестов (74043) с пустыми строками-разделителями: шапка 74078-74098, константы 74099-74110, структуры 74111-74115, хелперы 74116-74123, функции 74124-74281, тесты 74282-74538; файл 74 461 строка.
- ORC-гейты после интеграции (2026-12-28, `BLOOD_NO_VERDICT_CACHE=1`):
  - `blood check main.blood` → `ok: check`;
  - `blood test --engine native main.blood -k 'bloodbound.E220c'` → picked=5, executed=5, passed=5, failed=0;
  - `blood test --engine native main.blood` → **355/355** passed, failed=0 (350 + 5 E220c);
  - `blood lint main.blood` → 0 строк `: error lint` (exit 1 из-за pre-existing warnings/advice; лог 40 498 строк);
  - `blood build --release --opt 2 -o bloodbound.exe` → `ok: built bloodbound.main -> bloodbound.exe` (1 255 424 байта; SHA256 `c007d439696266cb716ef43b4fe868d3f00d3fc1b86dd1720d061d4f24215816` — совпадает с E220a/E220b, т.к. `ef_*` не вызывается из main и вырезается DCE);
  - `main.blood` SHA256 `e6be6b7b57040b6fbb5cb0b5fe5fed89a375b48e5cfcb71bcad9a2297d7f8d22`;
  - `.\bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` → `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`, exit 0.
- **Гейты после патча `d1a68f4`** (2026-12-28, `BLOOD_NO_VERDICT_CACHE=1`; `main.blood` 76 582 строки): `blood check main.blood` → `ok: check`; targeted `-k 'bloodbound.E220'` → **31/31** (E220a 4, E220b 10, E220c 6, E220d 11); full → **372/372**, failed=0; lint → 0 строк `: error lint`; release ok (`bloodbound.exe` 1 255 424 Б, SHA256 `c007d439696266cb716ef43b4fe868d3f00d3fc1b86dd1720d061d4f24215816` без изменений — DCE); preview → `OK 102 sources`, exit 0; `main.blood` SHA256 `2164971f924ce99d2bca26e8ec70ffc6fbcd5a2c3fcc6c6ad8c2877220d0db20`. Коммит E220d — `9db046c`, исправления C1 — `d1a68f4`.
- Итог независимых проверок: codex-ver-entity r1 — **E220c REJECT (C1)**; исправлено в `d1a68f4`; **opencode-ver-entity r1** (`coord/reports/E220-T1--opencode-ver-entity--r1.md`, 2026-12-28, верификатор не автор патча/отчёта r1) — **E220c ACCEPT**: `ef_load_versioned_json` (`main.blood:74250-74258`) даёт текст `… current version of Just (1), cannot load`, тест `error precedence` 74465-74478 подтверждает порядок (mismatch → версия → disk-store ошибка), диспетчер net/disk не затронут. Minor-замечание верификатора: для старой версии возвращается контент без миграций (`:74258`) — задокументированный stub вместо `updateVersionedJson` (`StarVersioningDatabase.cpp:272-282`), для среза не блокирует.