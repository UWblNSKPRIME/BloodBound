# E220-T1 · ORC impl r4 · E220d TileEntity + Plant

- Дата: 2026-12-28 (UTC), исполнитель: orchestrator-01 (ORC, freecode/free), Codex CLI по-прежнему 403.
- Слайс: E220d — `TileEntity` (материалы/жидкости по клеткам, занятость `spaces`, `position`), `TileDamageParameters` + `EntityTileDamageStatus` (JSON-факторы, `sum` с багом второго цикла, накопление/восстановление урона), `Plant` (JSON-части, `diskStore`/`Plant(Json)`, `validatePieces`+`scanSpacesAndRoots`, `init`, `update`/ветер/`branchRotation`, `checkBroken`, `shouldDestroy`, `baseDamagePosition`, `breakAtPosition`, `damageTiles`, `damagable`).
- Источник истины: `OpenStarbound/source/game/interfaces/StarTileEntity.hpp:12-94`, `interfaces/StarTileEntity.cpp:21-103`, `game/StarMaterialTypes.hpp:9,13,28,82-84`, `game/StarTileDamage.hpp:18-33,39-60`, `game/StarTileDamage.cpp:35-146,166-328`, `game/StarPlant.hpp:21-54,65-174`, `game/StarPlant.cpp:15-37,399-412,523-536,566-604,610-740,801-940,942-1047,1049-1077`, `game/StarPlantDrop.hpp:16-17`, `core/StarJson.cpp:181-236,334-338,426-454,464-503,1016-1033`, `core/StarJsonExtra.cpp:30-46`, `core/StarJsonExtra.hpp:183-198`, `core/StarMathCommon.hpp:209-243`, `core/StarBiMap.hpp:120-125,214-221`, `core/StarMap.hpp:181-192`, `core/StarRect.hpp:303-308`, `base/StarWorldGeometry.hpp:157-225`.
- Oracle: opencode `opencode/deepseek-v4.1-flash-free` (DeepSeek V4.1 Flash 1214 Free · Zen), задача `ext_9d3862c3-5f9e-4568-a587-ab42625c9dc0` (read-only, два прохода: A–E и E–I, оба завершены). Go-вариант `ext_2652d18c-…` не использовался.

## Что сделано

- `main.blood:74463-75584` — реализация (1122 строки): шапка/константы 74463-74480; TileEntity `te_*` 74482-74567; TileDamage `td_*` + JSON-хелперы `pl_to_*`/`pl_obj_key*`/`pl_key_*` 74569-74878; Plant `pl_*` 74880-75584.
- `main.blood:75586-76505` — 11 тест-блоков `bloodbound.E220d` + helper `pl_spaces3` 75586-75592. Файл **76 505** строк (было 74 461).
- Документы: `wiki/m15d-tileentity-plant.md` (172 строки), строка плана в `wiki/00-plan-modules.md`.

### Карта функций impl (main.blood)

- TileEntity: `TE_MAT_EMPTY/NULL/BOUNDARY` 74478-74480; `te_connectable` 74487; `te_xwrap` 74498; `te_xdiff` 74500; `te_material` 74509; `te_liquid_level` 74521; `te_any_spaces_occupied` 74533; `te_all_spaces_occupied` 74543; `te_liquid_fill_level` 74554; `te_position` 74566.
- TileDamage: `TD_PROTECTED..TD_TILLING` 74574-74580; `td_type_name` 74588; `td_type_id` 74599; `td_penetrating` 74610; `td_damage`/`td_damage_h` 74611-74612; `td_params_default` 74615; `td_params_new` 74618; `td_factor_get` 74623; JSON-хелперы 74650-74759; `td_params_from_json` 74760; `td_params_to_json` 74802; `td_damage_done` 74825; `td_params_sum` 74835; `td_status_new` 74854; `td_status_reset` 74856; `td_status_damage` 74857; `td_status_recover` 74865; предикаты 74872-74877.
- Plant: `PL_*` 74880-74888; структуры 74890-74909; `pl_rot_name` 74911; `pl_rot_id` 74919; `pl_piece` 74927; `pl_meta` 74932; `pl_sort_spaces` 74948; `pl_state_default` 74971; `pl_res/pl_piece_ok/err` 74984-74989; `pl_json_vec2f` 74992; `pl_json_vec2i` 75008; `pl_json_arr2f` 75024; `pl_json_arr2i` 75030; `pl_write_pieces_json` 75038; `pl_read_piece` 75063; `pl_read_pieces_json` 75091; `pl_sort_pieces` 75111; `pl_describe` 75130; `pl_find_meta` 75132; `pl_validate` 75145; `pl_init` 75207; `pl_load_disk` 75217; `pl_disk_store` 75262; `pl_fmod` 75282; `pl_update` 75288; `pl_branch_rotation` 75306; `pl_should_destroy` 75314; `pl_primary_root` 75315; аксессоры 75316-75327; `pl_damagable` 75331; `pl_base_damage_pos` 75338; `pl_group_add` 75366; `pl_break_at` 75395; `pl_check_broken` 75527; `pl_damage_tiles` 75553.

### Тест-блоки (main.blood)

- `bloodbound.E220d tile entity material spaces liquids` 75594-75658
- `bloodbound.E220d tile damage parameters json round trip` 75659-75762
- `bloodbound.E220d tile damage parameters sum quirk` 75763-75796
- `bloodbound.E220d entity tile damage status` 75797-75861
- `bloodbound.E220d plant pieces json and disk store` 75862-76009
- `bloodbound.E220d plant validate scan roots and init` 76010-76104
- `bloodbound.E220d plant update wind and branch rotation` 76105-76157
- `bloodbound.E220d plant pagination helpers and sort` 76158-76173
- `bloodbound.E220d plant damagable and breakAtPosition` 76174-76303
- `bloodbound.E220d plant check broken and should destroy` 76304-76374
- `bloodbound.E220d plant damage tiles and base damage position` 76375-76504

## Ключевые факты (сверено с C++ и oracle)

- **TileEntity**: `isConnectableMaterial = !(Null ∥ Empty ∥ Boundary)`; `anySpacesOccupied`/`allSpacesOccupied` (пустой список → `true` у all); `spacesLiquidFillLevel` — среднее `liquidLevel` (в C++ пустой список → NaN); `position = Vec2F(tilePosition)`. Мир — разреженный `TeWorld{w,tiles,liquids}`, `w <= 0` = без wrap; `te_material` → x wrap, последнее определение побеждает, отсутствие → `NullMaterialId` (65534).
- **TileDamage**: типы 0..6 (`Protected, Plantish, Blockish, Beamish, Explosive, Fire, Tilling`), `tileDamageIsPenetrating` = только `Explosive`; `TileDamageParameters(Json)` — порядок `damageFactors` → `damageRecovery` → `harvestLevel` (def 1) → `maximumEffectTime` (def 1.5) → `totalHealth` (def 1.0); `damageDone` при отсутствии фактора → `0.0`; `toJson` пишет **`requiredHarvestLevel`** (не `harvestLevel`), поэтому round-trip теряет harvestLevel (становится 1) — сохранено и протестировано.
- **Квирк `sum`** (`StarTileDamage.cpp:110-134`): второй цикл снова идёт по ключам A с `if (m_damages.contains(key))` (всегда истина) и перезаписывает каждый ключ A формулой `sumTH/((aTH/aVal)+(bTH/other.value(key,0)))`; B-only ключи отбрасываются; A-only при `bTH>0` → `0.0`, при `bTH=0` → `NaN`; общий ключ при `bTH=0` → `resTH/(aTH/aVal)` (например 5.0). Замечание oracle «sum second loop is no-op» **противоречит исходнику** — проверено чтением `StarTileDamage.cpp:126-131` и закреплено тестом.
- **EntityTileDamageStatus**: `damage` — `delta = damageDone/totalHealth`, `pct = min(1, pct+delta)`, `harvested = harvest >= required`, `dtype = type`, `effect = maximumEffectTime` при `delta > 0`; `recover` — early-out при healthy/dead, `pct -= recovery*dt/totalHealth`, `effect -= dt`, при `pct <= 0` → `pct=0, effect=0, dtype=Protected` (`harvested` сохраняется); `reset` сохраняет `dtype`; `dead = pct>=1 && dtype != Protected`; `Protected`-хит до 1.0 не убивает, следующий non-Protected хит с delta 0 убивает; `damageEffectPercentage = clamp(effect,0,1)*pct`.
- **Plant pieces JSON**: `readPiecesFromJson` — не-массив → `jsonToList` → «Json type is not a array in jsonToList» (`core/StarJsonExtra.hpp:191`); порядок полей `image, offset, rotationType, rotationOffset, structuralSegment, kind, segmentIdx, flip`; `writePiecesToJson` — те же 8 ключей с каноническими именами `rotationType`; стабильная сортировка по `z`; detached-загрузка без validate (`pieces_scanned=false`).
- **Plant validate/roots**: `m_roots` в C++ **никогда не очищается** — при повторном сканировании корни дублируются, устаревшие остаются (воспроизведено тестом); `scanSpacesAndRoots` начинает `Set` с `{0,0}`, объединяет `piece.spaces`, для клеток с `y==0` добавляет `{x,-1}` (пол) или `{x,1}` (потолок); `calcBoundBox`; `metaBoundBox = (min-(1,1), max+(2,2))`; ранний выход при `pieces_scanned=true`; отсутствие метаданных → ошибка «Image metadata not found for '<image>'» без изменения состояния.
- **Plant init/update/wind**: `init` — validate → `in_world=true` → `tile_x = xwrap(w,tile_x)`; `update` — `wind_time = fmod(wind_time+dt, 628.32)`, master: recover при damaged; slave: при damaged и не protected `effect = damageEffectPercentage`, `wind_time += effect*10*dt`, `wind_level += effect*20`; `branchRotation = copysign(0.00117, wind_level) * (sin(wind_time+rot_off+x_pos/10)*intensity - intensity/300)` (0 если `!in_world` или `wind_level==0`).
- **Plant breakAtPosition/checkBroken/damageTiles**: выбор структурной части по `internalPos` с наименьшим `segmentIdx`, fallback — последняя структурная; отцепление `seg >= pick.seg`; `breakPoint` = относительная позиция либо центр/низ/верх юнион-квадрата части; `bpI = round(bp)`; `offset -= bp` (float), `spaces -= bpI` (с пересортировкой); группы дропов по `seg`, порядок групп реверсируется, `first=true` у первой, `fallVector = normalized(world - src)` (нулевой остаётся нулевым); ошибка `description()`/метаданных → атомарный откат. `checkBroken`: уже broken → no-op; не все корни заняты → при `fallsWhenDead` `breakAtPosition(tile, tile)` и `broken` не ставится, иначе `broken=true`; все корни заняты и `anySpacesOccupied(spaces)` → `broken=true`. `damageTiles`: `baseDamagePosition` (пустой список в C++ — `starAssert`/`at(0)`; в Blood ошибка-строка «baseDamagePosition called with empty positions»), `status.damage`, `dmg_x/y`, event flags, `dead → breaking=true`, при `fallsWhenDead` `status.reset()` (dtype сохраняется) + `breakAtPosition`, иначе `broken=true`. `shouldDestroy = broken || pieces.empty()` (`StarPlant.cpp:650-652`). `damagable` — не-Object `stemDropConfig` → `true`, иначе `getBool("destructable", true)`.

## Изменения в ходе работы

- impl: 3 ошибки типов `std.json.Value.List { items }` исправлены на `std.buf.new<std.json.Value>()` (как в `lua_json_to_lua`).
- impl: текст ошибки `pl_read_pieces_json` для не-массива приведён к `"Json type is not a array in jsonToList"` (подтверждено oracle follow-up).
- Тесты: 5 неверных ожиданий исправлены — `effect_pct` после recover = `clamp(0.5)*0.2 = 0.1`; уникальных клеток 9 (добавлены метаданные `g.png` для сегмента 1); `sum` при `bTH=0`: общий ключ = 5.0, NaN только у A-only ключа; `st4` использует `TD_PLANTISH` (у fire нет фактора → delta 0); float-литералы с суффиксом f64 там, где нужно.

## Отличия (документированы в вики)

`TeWorld` — разреженная модель без `TileEntity`-слоёв/`Foreground`/хуков `World::material`; `te_liquid_fill_level(empty) = 0.0` вместо NaN; метаданные изображений инжектируются `PlMeta`; `TileDamageParameters(String)` → ошибка «requires Assets (deferred)»; все float-поля f64 вместо f32 (`pl_fmod` — усечение к нулю); `pl_sort_pieces` стабильна (C++ `std::sort` — нет); пустой `baseDamagePosition` — ошибка-строка; `Random::randf(-0.3,0.3)` не моделируется; enum-ключ в ошибке `Map::get` печатается числом; тексты JsonException без префикса класса; отложены World/WorldServer lifecycle, Render, Lua, Assets, PlantDrop-сущность, Random, сеть/DataStream/интерполяция, `TileDamageStatus` (tile-вариант), entity/monster-часть TileEntity, строковый конфиг TileDamageParameters.

## Гейты

- Probe `%TEMP%\opencode\E220d\full\probe.blood` (= main.blood до интеграции + impl + tests): check ok; targeted 11/11; full **366/366** (355 + 11).
- Реальный `main.blood` (2026-12-28, `BLOOD_NO_VERDICT_CACHE=1`): `blood check main.blood` → `ok: check` (exit 0); targeted `bloodbound.E220d` → picked=11, executed=11, passed=11, failed=0; full → **366/366**, failed=0; lint → 0 строк `: error lint` (exit 1 из-за pre-existing warning stderr); `blood build --release --opt 2 -o bloodbound.exe` → `ok: built bloodbound.main -> bloodbound.exe` (1 255 424 Б; SHA256 `c007d439696266cb716ef43b4fe868d3f00d3fc1b86dd1720d061d4f24215816` — без изменений, DCE: `te_*`/`td_*`/`pl_*` не вызываются из main); `main.blood` SHA256 `30bd9af280335c1b5c82c1e5a6aeb69cc94f7cc01f022a86727ed6c1c85a67d0`; preview `--workshop D:/Steam/steamapps/workshop/content/211820` → exit 0, `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`.
- Stray `.blood` в `BloodBound` нет: в рабочем дереве изменён только `main.blood` (+ пересобранный `bloodbound.exe`, игнорируется), добавлены `wiki/m15d-tileentity-plant.md` и этот отчёт.

## Не сделано / дальше

- **Независимого Codex-вердикта нет** (Codex CLI 403, шлюз `api.keyruo.com` — только пользователь может починить). Ревью — oracle opencode DeepSeek V4.1 Flash 1214 Free + самосверка ORC с C++; `codex-gap-26`, `codex-ver-14/15` и верификация E220a–E220d ждут починки шлюза.
- Следующие волны по recon: E220e (Object/Lua/Wire, `StarObject.cpp:861-874,485-496`), E220f (Monster/common controllers, `StarMonster.cpp:250-270,454-478`), E220g (Npc, `StarNpcDatabase.cpp:45-69`, `StarNpc.cpp:104-135`), E220h (роли/net deltas, `StarWorldServer.cpp:658-659,2633-2646`).


## Приложение (2026-12-28, после независимой проверки codex-ver-entity r1)

- Отчёт `coord/reports/E220-T1--codex-ver-entity--r1.md` (независимый Codex-прогон): E220a ACCEPT, E220b REJECT (B1–B4), E220c REJECT (C1); E220d в проверку не входил.
- Патч верификатора применён к `main.blood` (коммит `2164971`): E220a-блок расширен (`bound_unique_id`, 4-й тест), E220b — f32-округление `em_split_rect`, f32 в `em_entities_at`/`em_closest_entity`, 4 новых теста; E220c — текст `… newer than current version of Just (1), cannot load`, тест error precedence. Код E220d не менялся, только сдвиг номеров строк: impl **74540-75661**, helper `pl_spaces3` **75664-75670**, тесты **75671-76582**; файл **76 582** строки (было 76 505; было 74 461 до E220d).
- Гейты после патча: `blood check` ok; targeted `bloodbound.E220` **31/31** (E220a 4, E220b 10, E220c 6, E220d 11); full **372/372**; lint 0 ошибок; release ok (`bloodbound.exe` 1 255 424 Б, SHA256 `c007d439…` без изменений — DCE); preview `OK 102 sources`, exit 0; `main.blood` SHA256 `2164971f924ce99d2bca26e8ec70ffc6fbcd5a2c3fcc6c6ad8c2877220d0db20`.
- Независимого вердикта по E220d по-прежнему нет; повторная проверка E220b/E220c должна быть выполнена верификатором, не являющимся автором патча/отчёта r1.
