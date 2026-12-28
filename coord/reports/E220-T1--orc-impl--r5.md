# E220-T1 · ORC impl r5 · E220e Object + ObjectDatabase + Lua/Wire

- Дата: 2026-12-28 (UTC), исполнитель: orchestrator-01 (ORC; черновик E220e подготовлен предыдущим ORC-прогоном в `%TEMP%\opencode\E220e`, интеграция, ревизия, гейты и координация — этот прогон). Codex CLI по-прежнему 403.
- Слайс: E220e — `Object`/`ObjectDatabase` value core: JSON merge/query, ориентации/якоря/пространства, конструктор из конфига и параметров, `configValue`, `init`/`uninit`, `update` (кадры/таймер/скриптовый тик), урон/поломка/уничтожение с планом дропа, проводные узлы (`addNodeConnection`/`removeNodeConnection`/`evaluate`), `interact`, `writeStoredData`/`readStoredData`/`diskStore`/`diskLoadObject`.
- Источник истины: `OpenStarbound/source/game/StarObject.cpp:27-134,136-154,156-278,330-337,347-429,459-565,687-770,772-889,906-926,1160-1252,1427-1437`; `game/StarObjectDatabase.cpp:34-105,117-317,386-428,454-601`; `core/StarJson.cpp:1038-1066`; `core/StarJson.hpp:330-363`; `core/StarJsonExtra.hpp:297-316`; `core/StarJsonExtra.cpp:7-15,212-226`; `core/StarAssetPath.cpp:129-136`; `game/scripting/StarLuaComponents.hpp:148-188,273-411`; `core/StarPeriodic.hpp`; `game/StarWiring.hpp`; `game/StarDamage.cpp:244-281`; `game/StarDamageTypes.hpp:13-14`; `game/StarGameTypes.hpp:16-20,62-65,121-131`; `game/StarInteractionTypes.hpp:36-46`.
- Проверено ORC по оригиналу лично: `StarObject.cpp:459-496` (`damageTiles`/`canBeDamaged`/`checkBroken`/`shouldDestroy`), `:489-565` (`destroy` ветки smash/break/предмет), `:840-880` (`addNodeConnection`/`removeNodeConnection`/`evaluate`/`setImageKey`), `:1176-1252` (`applyDamage`/`interactiveBoundBox`/`interact`/`interactiveSpaces`).

## Что сделано

- `main.blood:76584-78321` — реализация (1738 строк): impl1 76584-77114 (JSON merge/query/конвертеры, value-типы, `OjWorld`, ориентации/якоря/размещение), impl2 77116-77546 (конструктор `oj_new`, `configValue`, сеттеры, `init`/`uninit`, Periodic/скриптовый лог), impl3 77548-78321 (пространства/объём, поломка/урон/уничтожение/update, проводка/evaluate, interact, stored data/diskLoad).
- `main.blood:78323-79779` — 14 тест-блоков `bloodbound.E220e`. Файл **79 779** строк (было 76 582), SHA256 `a5c06f0d2b7f86cd9debd1ae3ff80cba71506fa3b058fcd583970871f5eaa7cf`.
- Документы: `wiki/m15e-object-lua-wire.md`, строка плана в `wiki/00-plan-modules.md:378`.

### Карта функций impl (main.blood)

- JSON/конвертеры: `oj_json_merge_nulling` 76599; `oj_json_merge_query_impl` 76627; `oj_json_merge_query_def` 76647; `oj_obj_empty` 76651; `oj_jv_*` 76652-76659; `oj_val_*` 76664-76676; `oj_json_str` 76679; `oj_contains` 76691; `oj_get` 76698; `oj_get_*` 76705-76709; `oj_asset_relative` 76712; `oj_team_from_name` 76734; `oj_dir_name` 76745; `oj_icon_in/out` 76746-76747; `oj_red` 76748.
- Типы/мир: константы 76751-76761; структуры 76763-76779; `OjState` 76781; `oj_mat_id` 76824; `oj_otile/oj_otile_full/oj_world` 76825-76832; `oj_world_tile` 76835; `oj_world_material` 76850; `oj_world_mat_name_id` 76851; `oj_fdiff` 76862.
- Ориентации: `oj_parse_orientations` 76873; `oj_orient_spaces` 76899; `oj_bb_add` 76917; `oj_bb_of_spaces` 76925; `oj_orient_anchors` 76942; `oj_o_frames/cycle/dir_affinity/interactive_spaces` 77017-77024; `oj_placement_valid` 77040; `oj_anchors_valid_raw` 77054; `oj_orient_anchors_valid` 77080; `oj_find_valid_orientation` 77088.
- Конструктор/init: `oj_parse_scripts` 77117; `oj_parse_nodes` 77131; `oj_parse_drop_options` 77167; `oj_dmg_params` 77192; `oj_layers2/3` 77212-77218; `oj_img_set_vec` 77225; `oj_img_apply_config` 77242; `oj_new` 77256; `oj_current_orient` 77388; `oj_config_value` 77396; сеттеры 77405-77437; `oj_init` 77453; `oj_uninit` 77488; `oj_script_update_ready` 77499; `oj_script_set_delta` 77504; `oj_script_log_call` 77515; `oj_call` 77525; `oj_script_tick` 77531.
- Пространства/урон/update: `oj_update_orientation` 77551; `oj_set_tile_position_full` 77559; `oj_spaces` 77568; `oj_anchor_positions` 77575; `oj_roots` 77591; `oj_volume` 77608; `oj_rect_null` 77618; `oj_interactive_bound_box` 77620; `oj_is_interactive` 77628; `oj_interactive_spaces` 77631; `oj_biome_placed` 77639; `oj_can_be_damaged` 77642; `oj_can_query_hit` 77645; `oj_break_object` 77646; `oj_check_broken` 77654; `oj_should_destroy` 77668; `oj_damage_tiles` 77670; `oj_hit_type_name` 77677; `oj_notif_json` 77686; `oj_notif_to_json` 77701; `oj_notifs_to_json` 77704; `oj_apply_damage` 77716; `oj_drop_plan_none` 77760; `oj_destroy` 77779; `oj_update` 77836.
- Проводка/interact/stored: `oj_node_count/pos/state/icon/color/connections` 77861-77927; `oj_conn_eq/contains/append/remove` 77902-77918; `oj_add_node_connection` 77940; `oj_remove_node_connection` 77972; `oj_read_level` 78002; `oj_evaluate` 78011; `oj_interact` 78047; `oj_store_nodes_json` 78084; `oj_write_stored_data` 78114; `oj_disk_store` 78133; `oj_res_err/ok` 78139-78140; `oj_load_node_list` 78146; `oj_read_stored_data` 78205; `oj_load_disk` 78287.

### Тест-блоки (main.blood)

- `bloodbound.E220e object json merge and query` 78333-78401
- `bloodbound.E220e object orientations anchors spaces` 78402-78476
- `bloodbound.E220e object placement anchors valid orientation` 78477-78572
- `bloodbound.E220e object new defaults and config` 78573-78705
- `bloodbound.E220e object init uninit affinity scripts` 78706-78791
- `bloodbound.E220e object config value and image keys` 78792-78852
- `bloodbound.E220e object update frames and script tick` 78853-78917
- `bloodbound.E220e object tile damage break gates` 78918-79076
- `bloodbound.E220e object apply damage notifications` 79077-79160
- `bloodbound.E220e object destroy drop plan` 79161-79244
- `bloodbound.E220e object wire nodes evaluate` 79245-79370
- `bloodbound.E220e object interact` 79371-79455
- `bloodbound.E220e object stored data roundtrip and errors` 79456-79711
- `bloodbound.E220e object disk load` 79712-79779

## Ключевые факты (сверено с C++)

- **Один вызов на фронт входа** (`StarObject.cpp:861-874`): `evaluate` сравнивает `in.state` с OR по `readInputConnection`; `onInputNodeChange {node, level}` вызывается только при изменении. Повторные те же `reads` колбэк не вызывают; первое совпадение `reads` побеждает; пустой `reads` → false; без скриптов состояние меняется, но лог пуст.
- **Поломка vs смерть** (`StarObject.cpp:459-496,489-531`): `checkBroken` ставит `broken` при отсутствии валидных якорей/ориентации (кроме unbreakable); `damageTiles` ставит `broken` при `dead` статусе; `shouldDestroy = broken || health<=0`. `destroy` различает ветки по `doSmash = health<=0 || configValue("smashOnBreak", ...)`: smash-ветка (`smashDropPool`/`smashDropOptions`) и break-ветка (`breakDropPool`/`breakDropOptions`/предмет объекта с `retainObjectParametersInItem`); `die(health<=0)` вызывается до ветвления; не-master не получает план.
- **applyDamage** (`StarObject.cpp:1176-1203`): гейт `smashable && inWorld && health>0`; при ответе Lua сумма `healthLost` клэмпится здоровьем, возвращается ответ скрипта; без ответа `damageDealt` остаётся исходным `damage`, `healthLost = min(health, damage)`, `hitType = Kill` при `health<=0`; `unbreakable` не блокирует `applyDamage` (в C++ нет такого гейта).
- **interact** (`StarObject.cpp:1219-1236`): `diff` через `geometry().diff` (x wrap); `Some(Null)` отменяет действие; строка → action+entityId+Null; массив → `[action,data]`; при отсутствии результата — `configValue("interactAction")`/`interactData`.
- **stored data** (`StarObject.cpp:698-770`): `writeStoredData` пишет `uniqueId` как Null при отсутствии, `orientationIndex` как Null при NPos, узлы `[{connections:[[[x,y],node],...],state}]`; `readStoredData` атомарен, порядок ошибок: `uniqueId` → `tilePosition` → `orientationIndex` → `direction` → `interactive` → `scriptStorage` → `inputWireNodes` → `outputWireNodes`; `connections` парсятся до `state`; `diskLoadObject` для `perfectlygenericitem` подменяет store на `parameters.genericItemStorage`.
- **configValue** (`StarObject.cpp:687-692`): слои `config`, `[orientation.config]`, `parameters`; `customOrientations` сливаются в сырые ориентации до `dualImage`/`leftImage`-разворота; `unbreakable` в config форсирует `smashable=false`, `unbreakable` только в parameters — нет; `smashOnBreak` по умолчанию берёт сырой `smashable`.

## Отличия / Deferred / Injected

- **Отложено (Deferred)**: `Assets::fetchJson` (включая строковый `damageTable` и дефолтный `/objects/defaultParameters.config:damageTable`), декодирование изображений и `imageMetadataDatabase->imageSpaces` (явные `spaces` используются как есть), звук/частицы/аниматор/свет/жидкости/эмиссионные таймеры, Lua VM и реальные результаты колбэков (лог + инжектируемый `reply`), `World`/`WorldServer`/удаление сущностей/`ItemDrop`/`TreasureDatabase`, `Random::randFrom` (инжектируемый `rand_choice`), `DataStream`/сеть/интерполяция, рендер, `ClientEntityMode`, `queryHit`-пересечение hitPoly, `ObjectDatabase`-скан ассетов и `createObject` по имени (конфиг подаётся вызывающим), rebuilder/`perfectlygenericitem`-fallback при ошибке `diskLoadObject`, `m_netImageKeys`/сетевые дельты, `materialSpaces`, `Object::callScript/evalScript` (только лог).
- **Injected**: `OjWorld` (тайлы/материалы/ширина мира) для `placementValid`/`anchorsValid`/`diff`; `reads: Vec<OjRead>` для `evaluate`; `reply` для `interact`/`applyDamage`; `rand_choice` для `destroy`.
- **Отличия модели**: лояльные JSON-аксессоры (неверный тип → default вместо `JsonException`); все float-поля f64; `pfmod_f64` вместо `std::fmod` (равно для неотрицательного таймера и цикла > 0); `frames < 1` клэмпится к 1 (в C++ `clamp(..., frames-1)` — UB); неизвестное имя `direction` в `readStoredData` → left (в C++ UB); `interact` с массивом из 1 элемента → data Null (в C++ `get(1)` может бросить); `oj_json_str` для не-Str элементов лоялен; `oj_load_node_list` вне диапазона/не-Object даёт модельные тексты ошибок; `oj_destroy` возвращает план вместо создания сущностей; `oj_apply_damage` лог запроса редуцирован до `{damage,sourceEntityId,damageSourceKind}` (без `hitType/damageType/knockbackMomentum/statusEffects`); `OjState` — value-копия (иммутабельные функции).

## Изменения в ходе работы

- Черновик E220e (impl1-3, testsA/B/B2/B3/C) из `%TEMP%\opencode\E220e` собран и проверен в probe: `ok: check`, targeted 14/14.
- Интеграция в `main.blood`: блоки добавлены после E220d с CRLF-нормализацией; конфликтов имён `oj_*`/`Oj*` нет (проверено `rg`).
- Ревизия ORC: сверены ключевые участки оригинала (`StarObject.cpp:459-565,840-880,1176-1252`), расхождений с тестами не найдено; код и тесты не менялись.

## Гейты

- Probe `%TEMP%\opencode\E220e\full\probe.blood`: check ok; targeted 14/14.
- Реальный `main.blood` (2026-12-28): `blood check main.blood` → `ok: check` (exit 0); targeted `bloodbound.E220e` → picked=14, executed=14, passed=14, failed=0; full → **386/386** (372 + 14), failed=0; lint → 0 строк `: error lint` (22 452 warning, exit 1 из-за warnings); `blood build --release --opt 2 -o bloodbound.exe` → `ok: built bloodbound.main -> bloodbound.exe` (1 255 424 Б; SHA256 `c007d439696266cb716ef43b4fe868d3f00d3fc1b86dd1720d061d4f24215816` — без изменений, DCE: `oj_*` не вызываются из main); preview `--workshop D:/Steam/steamapps/workshop/content/211820` → exit 0, `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`.
- `main.blood` SHA256 `a5c06f0d2b7f86cd9debd1ae3ff80cba71506fa3b058fcd583970871f5eaa7cf`, 79 779 строк.
- Stray `.blood` в `BloodBound` нет: в рабочем дереве изменён только `main.blood` (+ пересобранный `bloodbound.exe`, игнорируется), добавлены `wiki/m15e-object-lua-wire.md` и этот отчёт.

## Не сделано / дальше

- **Независимого вердикта нет** (Codex CLI 403, шлюз `api.keyruo.com` — только пользователь может починить). Нужен отдельный верификатор (opencode/native subagent) по диапазону 76584-79779 и оригиналу `StarObject.cpp`/`StarObjectDatabase.cpp`; до ACCEPT E220e не закрыт.
- Следующие волны по recon: E220f (Monster/common controllers, `StarMonster.cpp:250-270,454-478`), E220g (Npc, `StarNpcDatabase.cpp:45-69`, `StarNpc.cpp:104-135`), E220h (роли/net deltas, `StarWorldServer.cpp:658-659,2633-2646`).
