# E220-T1 · ORC impl r3 · E220c EntityFactory dispatcher

- Дата: 2026-12-28 (UTC), исполнитель: orchestrator-01 (ORC, freecode/free), Codex CLI по-прежнему 403.
- Слайс: E220c — диспетчер `EntityFactory` (disk/net store+load, versioned-json helpers, 4 ветви ошибок, запрет диска для Projectile и PlantDrop).
- Источник истины: `OpenStarbound/source/game/StarEntityFactory.cpp:19-171`, `StarEntityFactory.hpp`, `game/interfaces/StarEntity.hpp:34-46`, `game/interfaces/StarEntity.cpp:14-25`, `core/StarBiMap.hpp:120-125,214-221`, `core/StarMap.hpp:184,192`, `core/StarOutputProxy.hpp:42-45`, `game/StarVersioningDatabase.hpp:17-45`, `StarVersioningDatabase.cpp:97-100,189-192,194-198,200-285,287-292`.
- Oracle: opencode `opencode/deepseek-v4.1-flash-free` (DeepSeek V4.1 Flash 1214 Free), задача `ext_6d33db89-58c6-445f-a7e3-98b17153ac4e` (read-only, вопросы A–H). Go-вариант `ext_2652d18c-…` отменён/не использован.

## Что сделано

- `main.blood:74018-74220` — реализация: шапка 74018-74038; константы `EF_TYPE_*` (0..9) и `EF_CLASS_OTHER=-1`, `EF_STUB_VERSION=1` 74039-74050; структуры `EfEntity`, `EfRes`, `EfVJson`, `EfVRes`, `EfStoreRes` 74051-74055; хелперы 74056-74063 (`ef_ok/ef_err/ef_entity/ef_vjson/ef_store_err/ef_store_ok/ef_map_key_missing`); `ef_ci_eq` 74064-74075 (ASCII case-fold); `ef_type_name` 74076-74089; `ef_storage_ident` 74090-74103; `ef_storage_type` 74104-74118; `ef_net_store` 74119-74134; `ef_disk_store` 74135-74151; `ef_net_load` 74152-74165; `ef_disk_load` 74166-74181; `ef_store_versioned_json` 74182-74189; `ef_load_versioned_json` 74190-74200; `ef_load_versioned_entity` 74201-74213; `ef_store_versioned_entity` 74214-74220.
- `main.blood:74221-74461` — 5 тест-блоков `bloodbound.E220c` (имена/идентификаторы; net dispatch 10 типов; disk запрет Projectile/PlantDrop; versioned json store/load; versioned entity + квирки). Файл 74 461 строка (было 74 017).
- Документы: `wiki/m15c-entity-factory.md`, строка плана в `wiki/00-plan-modules.md`.

## Ключевые факты (сверено с C++ и oracle)

- `EntityStorageIdentifiers`: Player→PlayerEntity, Monster→MonsterEntity, Object→ObjectEntity, ItemDrop→ItemDropEntity, Projectile→ProjectileEntity, Plant→PlantEntity, PlantDrop→PlantDropEntity, Npc→NpcEntity, Stagehand→StagehandEntity, Vehicle→VehicleEntity. `EntityTypeNames`: plant, object, vehicle, itemDrop, plantDrop, projectile, stagehand, monster, npc, player.
- Store выбирает ветку по реальному классу (`as<T>`): net — Player, Monster, Object, Plant, PlantDrop, Projectile, ItemDrop, Npc, Stagehand (член `->netStore(rules)`), Vehicle (`m_vehicleDatabase->netStore`); disk — Player, Monster, Object, Plant, ItemDrop, Npc, Stagehand (член), Vehicle (`m_vehicleDatabase->diskStore`), **без Projectile и PlantDrop**. Текст ошибки подставляет `EntityTypeNames.getRight(entity->entityType())` — имя объявленного типа, не класса.
- Load: net — все 10 (Player→PlayerFactory; Monster/Object/Projectile/Npc/Vehicle→базы; Plant/PlantDrop/ItemDrop/Stagehand→конструкторы); disk — 8 (то же без Projectile/PlantDrop).
- Четыре шаблона: `Don't know how to make net store for entity type '{}'` (:67), `Don't know how to create entity type '{}' from net store` (:95), `Don't know how to make disk store for entity type '{}'` (:119), `Don't know how to create entity type '{}' from disk store` (:143). Else-ветка netLoad для валидных 0..9 недостижима; для неотображённого значения `getRight` бросает `MapException` раньше.
- VersionedJson: `loadVersionedJson` → `Json` content (expectIdentifier точен, case-sensitive; иначе `VersionedJson identifier mismatch, expected '…' but got '…'`); `storeVersionedJson` → `VersionedJson` текущей версии; `loadVersionedEntity`: getLeft (case-insensitive) → loadVersionedJson(канонический идентификатор) → diskLoadEntity; `storeVersionedEntity`: идентификатор из `entityType()`, payload из `diskStoreEntity` по классу (квирк при расхождении).

## Отличия (документированы в вики)

Заглушки загрузчиков/баз (токены); VersioningDatabase-заглушка (версия 1, без Lua и конфига); MapException для enum-ключа печатает число; netLoad else недостижим; null-entity UB не представим; порядок diskStore→storeVersionedJson; ASCII case-fold; mutex не моделируется; квирк несовпадения типа/класса сохранён и протестирован.

## Гейты

- Probe `%TEMP%\opencode\E220c\full\probe.blood`: check ok; targeted 5/5; full **355/355**. (Первая сборка probe через PowerShell перекодировала UTF-8 и дала 4 падения в E206/E210; пересобрано Bun → 355/355. В пробе исправлены `.clone()` параметров в 5 хелперах.)
- Реальный `main.blood`: `blood check main.blood` → `ok: check`; targeted `bloodbound.E220c` → 5/5; full → **355/355**; lint → 0 `: error lint` (exit 1 из-за pre-existing warnings, лог 40 498 строк); `blood build --release --opt 2 -o bloodbound.exe` → ok (1 255 424 Б; SHA256 `c007d439696266cb716ef43b4fe868d3f00d3fc1b86dd1720d061d4f24215816`, без изменений из-за DCE); preview `--workshop D:/Steam/steamapps/workshop/content/211820` → `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`, exit 0.
- `main.blood` SHA256 `e6be6b7b57040b6fbb5cb0b5fe5fed89a375b48e5cfcb71bcad9a2297d7f8d22`. Stray `.blood` в `BloodBound` нет (только `main.blood`, `package.blood`, `workspace.blood`, `pkg/lua/*.blood` и игнорируемый `.blood`).

## Не сделано / дальше

- Независимый Codex-вердикт по E220a–E220c отсутствует (шлюз 403); `codex-gap-26`, `codex-ver-14/15` ждут починки шлюза.
- Следующие волны по recon: E220d (TileEntity/Plant: pieces, потеря корня, ветер, отделение сегмента), E220e (Object/Lua/Wire), E220f (Monster), E220g (Npc), E220h (world master/slave wiring).