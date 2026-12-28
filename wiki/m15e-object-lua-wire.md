---
task: E220-T1
module: M15e
slice: E220e Object + ObjectDatabase + Lua/Wire value core — JSON merge/query, orientations/anchors/spaces, Object ctor/configValue/init/uninit/update, break/damage/destroy drop plan, wire nodes/evaluate, interact, stored data/diskLoad
status: 0617542 corrected in 368b3ee (5 fixes) and r7 (B1–B3 from ver-e220e r1: damageTeam null/team reset, case-insensitive TeamTypeNames, direction present-null affinity); ver-e220e r1 REJECT fixed, r2 re-verification pending
source: OpenStarbound/source/game/StarObject.cpp:27-134,136-154,156-278,330-337,347-429,459-565,687-770,772-889,906-926,1160-1252,1427-1437; game/StarObjectDatabase.cpp:34-105,117-317,386-428,454-601; core/StarJson.cpp:1038-1066; core/StarJson.hpp:330-363; core/StarJsonExtra.hpp:297-316; core/StarJsonExtra.cpp:7-15,212-226; core/StarAssetPath.cpp:129-136; game/scripting/StarLuaComponents.hpp:148-188,273-411; core/StarPeriodic.hpp; game/StarWiring.hpp; game/StarDamage.cpp:244-281; game/StarDamageTypes.hpp:13-14; game/StarGameTypes.hpp:16-20,62-65,121-131; game/StarInteractionTypes.hpp:36-46
blood: main.blood:76584-78327 (E220e impl: impl1 76584-77119, impl2 77121-77552, impl3 77554-78327), 78329-79876 (21 тест-блок), всего 79 876 строк
---

# E220e/M15e — Object + ObjectDatabase + Lua/Wire: value core

Волна E220e [E220](../coord/reports/E220-T1--codex-rcn-15--r1.md) (секция 4, Object; волна 87). Портирована чистая value-модель `Object`/`ObjectDatabase` без ассетов, Lua VM, мира и сети: JSON-слияние и запросы конфигурации, разбор ориентаций/якорей/пространств, конструктор объекта из конфига и параметров, `configValue`, `init`/`uninit`, `update` (кадры/таймер/скриптовый тик), урон/поломка/уничтожение с планом дропа, проводные узлы (`addNodeConnection`/`removeNodeConnection`/`evaluate`), `interact`, `writeStoredData`/`readStoredData`/`diskStore`/`diskLoadObject`. Внешние зависимости (Assets/fetchJson, декодирование изображений, звук/частицы/аниматор, Lua VM, World/удаление сущностей, TreasureDatabase, DataStream/сеть, рендер, ClientEntityMode) отложены или инжектируются через `OjWorld`/`reply`/`reads`.

## Публичный контракт (priv-уровень файла)

### JSON merge / query / conversion (76599-76748)

| Сущность | Назначение |
|---|---|
| `oj_json_merge_nulling(base, merger)` | `jsonMerge` (`StarJson.cpp:1038-1066`): Object+Object — рекурсивно по ключам merger; `Null` в merger удаляет ключ; не-Object merger заменяет значение целиком |
| `oj_json_merge_query_impl(key, layers)` | `jsonMergeQueryImpl` (`StarJson.hpp:340-351`): свёртка слоёв с конца к началу; не-Null не-Object значение побеждает; иначе `jsonMerge(base.query(key, Null), value)`; отсутствующий ключ = `Null` |
| `oj_json_merge_query_def(key, def, layers)` | `jsonMergeQueryDef`: результат `Null` → `def` |
| `oj_val_bool/f64/i64/u64/str`, `oj_get_*` | лояльные аксессоры: отсутствие/`Null`/неверный тип → default (в C++ неверный тип бросает `JsonException`; см. отличия) |
| `oj_json_str(v)` | `Json::toString`-подобное приведение (Str/Bool/Number → строка) |
| `oj_contains/oj_get` | наличие/чтение ключа Object без исключения |
| `oj_asset_relative(source, given)` | `AssetPath::relativeTo` (`StarAssetPath.cpp:129-136`): ведущий `/` — абсолютный, иначе каталог source до последнего `/` включительно + given |
| `oj_team_from_name(s)` | `TeamTypeNames` (`StarDamageTypes.cpp:19-27`, `EnumMap` с `CaseInsensitiveStringCompare`, `StarBiMap.hpp:120-125,218-221`, `StarString.cpp:181-190`): friendly=1 … assistant=8, сравнение без учёта регистра (`ef_ci_eq`), неизвестное → 0 (`Null`; в C++ `MapException`) |
| `oj_dir_name`, `oj_icon_in/out`, `oj_red` | `"left"/"right"`, `/interface/wires/inbound.png`, `/interface/wires/outbound.png`, красный цвет узла по умолчанию |

### Значения и мир-заглушка (76751-76871)

| Сущность | Назначение |
|---|---|
| `OJ_DIR_IN=0, OJ_DIR_OUT=1, OJ_LEFT=0, OJ_RIGHT=1, OJ_HIT=0, OJ_KILL=4, OJ_NPOS=-1, OJ_LAYER_FG=0, OJ_LAYER_BG=1, OJ_TEAM_NULL=0, OJ_TEAM_ENVIRONMENT=6` | константы модели |
| `OjConn{ex,ey,node}`, `OjNode{x,y,color,icon,connections,state}`, `OjCall{name,args}`, `OjKV{k,v}`, `OjAnchor{layer,x,y,tilled,soil,has_mat,mat_name}`, `OjTile{x,y,layer,material,tilled,soil,occupied,protected}`, `OjMatId{name,id}`, `OjWorld{w,tiles,mat_ids}`, `OjRect{x1,y1,x2,y2}`, `OjInteractAction{action,entity_id,data}`, `OjNotif{...}`, `OjRead{ex,ey,node,level}`, `OjDropPlan{kind,pool,opt_index,opt_items,obj_name,obj_params,obj_uses_params}` | модели значений |
| `OjState{name,config,parameters,orients,orient_index,health,broken,unbreakable,interactive,smashable,smash_on_break,has_object_item,retain_params,dmg_material_kind,dmg_team_type,dmg_team,smash_drop_options,break_drop_options,entity_id,tile_x,tile_y,direction,unique_id,image_keys,input_nodes,output_nodes,scripts,script_delta,script_counter,script_storage,script_log,script_initialized,is_master,in_world,anim_timer,current_frame,dmg_status,dmg_params,biome_placed}` | всё состояние объекта |
| `OjStateRes{ok,text,state}`, `OjAnchorsRes{ok,text,anchors}`, `OjWireRes{ok,text,state}` | результаты с текстом ошибки |
| `oj_otile/oj_otile_full/oj_world/oj_world_tile/oj_world_material/oj_world_mat_name_id` | разреженный мир: x-wrap через `te_xwrap`, последнее определение побеждает, отсутствие → `TE_MAT_NULL` |
| `oj_fdiff(w,x1,x2)` | `WorldGeometry::diff` (`StarWorldGeometry.hpp:210-227`): x через `pfmod_f64` + половина ширины, y — обычная разность; `w <= 0` — без wrap |

### Ориентации, якоря, размещение (76873-77114)

| Сущность | Назначение |
|---|---|
| `oj_parse_orientations(list)` | `parseOrientations` (`StarObjectDatabase.cpp:117-317`): `dualImage` → две ориентации (left с `flipImages=true`, right); `leftImage` → left/right с `image`; иначе как есть; не-List → пусто |
| `oj_orient_spaces(o)` | `spaces`: явный список `jsonToVec2I` (невалидные пропускаются); отсутствие → `{(0,0)}`; пустой явный список → пусто; `spaceScan` по метаданным изображения отложен |
| `oj_bb_of_spaces(spaces)` | `RectI::boundBoxOfPoints`; пустой список → `(INT_MAX,INT_MAX,INT_MIN,INT_MIN)` (`RectI::null`) |
| `oj_orient_anchors(o)` | `parseOrientations` anchor-секция (`:220-262`): `anchors` типы `left/bottom/right/top/background` выводятся из рёбер boundBox (`left` x==min → x-1, `bottom` y==min → y-1, `right` x==max → x+1, `top` y==max → y+1, `background` все клетки в BG); `bgAnchors`/`fgAnchors` — явные пары; неизвестный тип → ошибка `Unknown anchor type: <t>`; `requireTilledAnchors`/`requireSoilAnchors`/`anchorMaterial` переносятся на каждый якорь |
| `oj_o_frames/oj_o_cycle/oj_o_dir_affinity/oj_o_interactive_spaces` | `frames` (def 1), `animationCycle` (def 1.0), `direction` (`StarObjectDatabase.cpp:264-265`): ключа нет → `None`; ключ есть и `Null` → `Some(Left)` (`getString("direction","left")` для Null даёт def, `StarJson.cpp:327-332,505-510`); строка → `Some(Left/Right)` без учёта регистра; неизвестная строка → лояльно `Some(Left)` (в C++ `MapException`); `interactiveSpaces` (List → `Some`, иначе `None`) |
| `oj_placement_valid(w,pos,spaces)` | `ObjectOrientation::placementValid` (`StarObjectDatabase.cpp:34-44`): без мира → false; каждая клетка FG не occupied и не protected |
| `oj_anchors_valid_raw(world,pos,anchors,anchor_any)` | `anchorsValid` (`:46-83`): пустой список → true; якорь валиден если материал connectable, tilled/soil при требовании, `anchorMaterial` совпадает по имени (нет имени в мире → невалиден); `anchorAny=false` — первый невалидный → false; иначе нужен хотя бы один валидный |
| `oj_find_valid_orientation(orients,w,pos,dir)` | `findValidOrientation` (`:85-105`): сначала проход по совпадению `direction` affinity, затем общий проход; `NPos` если нет |

### Конструктор и configValue (77117-77546)

| Сущность | Назначение |
|---|---|
| `oj_parse_scripts(v,path)` | строки скриптов, приведённые `oj_asset_relative` к пути объекта |
| `oj_parse_nodes(nodes_json,cfgs_json,dir)` | `inputNodes`/`outputNodes`: пары позиций `jsonToVec2I`; цвет из `*NodesConfig[i].color` (def `[255,0,0]`, ошибка парсинга → красный); иконка из конфига или `/interface/wires/inbound.png` / `outbound.png`; `state=false`, связи пусты |
| `oj_parse_drop_options(v,is_break)` | группы дропа: List из List; для `breakDropOptions` пустой набор → одна пустая группа |
| `oj_dmg_params(config)` | `damageTable` Object → `td_params_from_json`; строка/путь (включая дефолт `/objects/defaultParameters.config:damageTable`) отложена; `health`/`harvestLevel` верхнего уровня переопределяют `total_health`/`harvest_level` |
| `oj_new(path,config,parameters)` | `Object(ObjectConfigConstPtr, Json)` (`StarObject.cpp:27-134`): `customOrientations` сливаются в СЫРЫЕ записи ориентаций до `parseOrientations`; `color`/`imageKeys` через merge-query слоёв `[config, parameters]`; `health` (def 1), `smashable` (def false), `smashOnBreak` (def = raw smashable), `unbreakable` = config-unbreakable ∥ query, при config-unbreakable `smashable=false`; `hasObjectItem` (def true), `retainObjectParametersInItem` (def false), `damageMaterialKind` (def `solid`), `damageTeam` (`type` def environment, `team` def 0; имя `type` без учёта регистра; `type:null`/неизвестное → Environment=6 и **`team=0`** — как `setTeam(EntityDamageTeam(Environment))` в `StarObject.cpp:65-69`), `interactive` = `interactAction` non-Null ∥ непустые `offeredQuests`/`turnInQuests`, `uniqueId` (Str → Some), узлы, скрипты, drop-опции, `biomePlaced`, `dmg_params` |
| `oj_current_orient(st)` | ориентация по индексу или `None` (индекс вне диапазона = нет ориентации) |
| `oj_config_value(st,name,def)` | `Object::configValue` (`StarObject.cpp:687-692`): `jsonMergeQueryDef(name, def, config, [orientation.config], parameters)` |
| `oj_set_orientation_index/oj_set_tile_position/oj_set_direction` | сырые сеттеры net-состояния |
| `oj_image_key/oj_set_image_key` | локальная карта `imageKeys` (добавление/замена); `m_netImageKeys` не моделируется |
| `oj_apply_affinity(st)` | `directionAffinity`: при наличии `direction` у текущей ориентации направление перезаписывается |
| `oj_init(st,path,w,entity_id,master,tx,ty)` | `Object::init` (`StarObject.cpp:156-257`), value-редукция: id/master/in_world/tile; выбор ориентации при `NPos` + affinity; master: `color`/`imageKeys`/`scripts`/`scriptDelta` (def 5) из `configValue`, `script_initialized=true`, лог `init` при непустых скриптах; `tile_x = te_xwrap(w.w, tile_x)` |
| `oj_uninit(st)` | master с инициализированным контекстом и скриптами логирует `uninit`, сбрасывает `script_initialized`, `in_world=false` |
| `oj_script_update_ready/oj_script_set_delta/oj_script_log_call/oj_call/oj_script_tick` | `Periodic` (`StarPeriodic.hpp`): `setStepCount` клэмпит счётчик в `[0, delta-1]` (delta 0 → 0); `tick`: при `counter==0` → `counter=delta-1` и вызов `update(delta*dt)`, иначе декремент; `LuaBaseComponent::invoke`-заглушка: колбэк считается присутствующим при `script_initialized && scripts.len()>0`, ответ инжектируется вызывающим |

### Пространства, объём, поломка, урон, уничтожение, update (77548-77859)

| Сущность | Назначение |
|---|---|
| `oj_update_orientation(st,w)` | `Object::updateOrientation` (`StarObject.cpp:347-355`): `findValidOrientation` + affinity |
| `oj_set_tile_position_full(st,w,x,y)` | `Object::setTilePosition` (`:330-337`): только при изменении позиции; при `in_world` пересчёт ориентации |
| `oj_spaces/oj_anchor_positions/oj_roots` | `spaces()`; `anchorPositions()` = якорь + tilePosition (`:357-366`); `roots()` только при `rooting=true`, якоря относительно origin (`:379-388`) |
| `oj_volume/oj_interactive_bound_box/oj_rect_null` | `volume()` (`:906-915`) = `RectF(boundBox)` с max+1, без ориентации `(0,0,1,1)`; `interactiveBoundBox` (`:1205-1213`) = тот же прямоугольник или `RectF::null()` (`±DBL_MAX`) |
| `oj_is_interactive/oj_interactive_spaces/oj_biome_placed` | `interactiveSpaces` (`:1238-1244`): `orientation.interactiveSpaces` если задан, иначе `spaces()` |
| `oj_can_be_damaged/oj_can_query_hit` | `!unbreakable`; `queryHit`-гейт (`:1160-1163`): `smashable && in_world && health>0 && !unbreakable` (пересечение hitPoly отложено) |
| `oj_break_object(st,smash)` | `broken=true`; при `smash` `health=0` |
| `oj_check_broken(st,world)` | `Object::checkBroken` (`:472-483`): уже broken/unbreakable — no-op; без ориентации → broken; без мира якоря невалидны → broken; иначе `anchorsValid` |
| `oj_should_destroy(st)` | `broken ∥ health <= 0` (`:485-487`) |
| `oj_damage_tiles(st,dmg)` | `Object::damageTiles` (`:459-466`): unbreakable → false; `td_status_damage`; `dead` → `broken=true`; возвращает `broken` |
| `oj_hit_type_name/oj_notif_json/oj_notif_to_json/oj_notifs_to_json` | `DamageNotification::toJson` (`StarDamage.cpp:272-281`): `sourceEntityId,targetEntityId,position,damageDealt,healthLost,hitType,damageSourceKind,targetMaterialKind`; имена `Hit/StrongHit/WeakHit/ShieldHit/Kill` |
| `oj_apply_damage(st,src_id,damage,kind,reply)` | `Object::applyDamage` (`StarObject.cpp:1176-1203`): гейт `smashable && in_world && health>0`; лог `applyDamageRequest` с редуцированным запросом `{damage,sourceEntityId,damageSourceKind}`; при ответе скрипта (`Some(ns)`) — сумма `healthLost`, `health -= min(health,total)`, вернуть ответ; иначе `dmg=min(health,damage)`, `health-=dmg`, уведомление с `hitType = Kill если health<=0 иначе Hit`, `dealt=damage` (не клэмпится), `lost=dmg` |
| `oj_destroy(st,rand_choice)` | `Object::destroy` (`:489-531`): `doSmash = health<=0 ∥ configValue("smashOnBreak", smash_on_break)`; не-master → пустой план; master логирует `die(health<=0)`; ветки плана: `kind 1` пул (`smashDropPool`/`breakDropPool` non-empty), `kind 2` группа опций (`rand_choice % groups`), `kind 3` предмет объекта при break и `hasObjectItem` (`retainObjectParametersInItem` → параметры минус `owner` + `scriptStorage`); звук/частицы/treasure отложены |
| `oj_update(st,dt)` | `Object::update` (`:391-429`), master: `td_status_recover`, кадр `clamp(floor(timer/cycle*frames),0,frames-1)` через `setImageKey("frame",...)` при смене, `anim_timer = pfmod_f64(anim_timer+dt, cycle)`, `oj_script_tick`; не в мире — no-op; не-master — no-op (клиентский аниматор отложен) |

### Проводка, interact, stored data (77860-78321)

| Сущность | Назначение |
|---|---|
| `oj_node_count/pos/state/icon/color/connections` | доступ к узлам входа/выхода по индексу (`Option`, вне диапазона → `None`) |
| `oj_conns_append/oj_conns_remove/oj_conns_contains/oj_conn_eq` | `List::update` (добавить только если нет) и `List::remove` (удалить все равные) |
| `oj_add_node_connection(st,dir,idx,conn)` | `Object::addNodeConnection` (`:819-844`): пустой список узлов → `ok=false` с точным текстом `Tried to add wire connection to input/output node on object with no input/output nodes` без колбэка; индекс вне диапазона → `ok=false`; иначе append (дубликат игнорируется, но колбэк всё равно вызывается) + лог `onNodeConnectionChange` |
| `oj_remove_node_connection(st,dir,idx,conn)` | `:846-857`: индекс вне диапазона → `ok=false`; иначе remove + лог `onNodeConnectionChange` (даже если связи не было) |
| `oj_read_level(reads,c)` | инжектируемый `WireCoordinator::readInputConnection`: первое совпадение `(ex,ey,node)` даёт `level`, иначе `false` |
| `oj_evaluate(st,reads)` | `Object::evaluate` (`:859-874`): для каждого входа OR по связям; при изменении `state` — лог `onInputNodeChange {node:i, level:nextState}` ровно один раз на фронт изменения; выходные узлы не трогаются |
| `oj_interact(st,w,src_x,src_y,source_id,reply)` | `Object::interact` (`:1219-1236`): `diff = geometry.diff(sourcePosition, position())` (x wrap, y обычная разность); лог `onInteraction {source:[dx,dy], sourceId}`; `reply`: `Some(Null)` → пустое действие (отмена), `Some(Str)` → action + свой `entity_id` + Null data, `Some(List)` → `[action, data]` (отсутствующая data = Null), прочие → пустое; `None`/не вызван → `configValue("interactAction")` (Null → пустое) + `interactData` |
| `oj_write_stored_data(st)` | `Object::writeStoredData` (`:733-770`): ключи `uniqueId` (None → Null), `tilePosition`, `orientationIndex` (NPos → Null), `direction`, `scriptStorage`, `interactive`, `inputWireNodes`, `outputWireNodes` (`[{connections:[[[x,y],node],...], state}]`) |
| `oj_disk_store(st)` | `Object::diskStore` (`:136-138`): writeStoredData + `name` + `parameters` |
| `oj_read_stored_data(st,disk)` | `Object::readStoredData` (`:698-731`): атомарно (ошибка → исходное состояние); порядок `uniqueId` (optString) → `tilePosition` → `orientationIndex` (Null → NPos, Int/Float → значение) → `direction` (getString; без учёта регистра, неизвестный ключ даёт ошибку) → `interactive` (отсутствие/Null → `configValue("interactAction")` non-Null) → `scriptStorage` (отсутствие/Null → `{}`) → `inputWireNodes` → `outputWireNodes`; списки узлов: `diskStore.getArray`, на каждый существующий узел `connections` (пары `[jsonToVec2I, toUInt]`) и `state`; лишние/недостающие записи диска игнорируются; точные тексты Json/JsonExtra ошибок |
| `oj_load_disk(disk,path,config)` | `ObjectDatabase::diskLoadObject` редукция (`StarObjectDatabase.cpp:386-428`): `name`/`parameters` обязательны; для `perfectlygenericitem` с `parameters.genericItemStorage` новый store = он; `createObject(newStore.name,newStore.parameters)` → `readStoredData(newStore)`; rebuilder/fallback отложены |

## Ключевые факты (сверено с C++)

- **Один вызов на фронт входа** (`StarObject.cpp:861-874`): `evaluate` сравнивает `in.state` с OR по `readInputConnection`; `onInputNodeChange {node, level}` вызывается только при изменении. Повторные те же `reads` колбэк не вызывают; первое совпадение `reads` побеждает; пустой `reads` → false; без скриптов состояние меняется, но лог пуст. Закреплено тестом `object wire nodes evaluate` (79245-79370).
- **Поломка vs смерть** (`StarObject.cpp:459-496,489-531`): `checkBroken` ставит `broken` при отсутствии валидных якорей/ориентации (кроме unbreakable); `damageTiles` ставит `broken` при `dead` статусе; `shouldDestroy = broken || health<=0`. `destroy` различает ветки по `doSmash = health<=0 || configValue("smashOnBreak", ...)`: smash-ветка (`smashDropPool`/`smashDropOptions`) и break-ветка (`breakDropPool`/`breakDropOptions`/предмет объекта с `retainObjectParametersInItem`); `die(health<=0)` вызывается до ветвления; не-master не получает план. Тесты `object tile damage break gates` (78918-79076) и `object destroy drop plan` (79161-79244).
- **applyDamage** (`StarObject.cpp:1176-1203`): гейт `smashable && inWorld && health>0`; при ответе Lua сумма `healthLost` клэмпится здоровьем, возвращается ответ скрипта; без ответа `damageDealt` остаётся исходным `damage`, `healthLost = min(health, damage)`, `hitType = Kill` при `health<=0`; `unbreakable` не блокирует `applyDamage` (в C++ нет такого гейта). Тест `object apply damage notifications` (79077-79160).
- **interact** (`StarObject.cpp:1219-1236`): `diff` через `geometry().diff` (x wrap); `Some(Null)` отменяет действие; строка → action+entityId+Null; массив → `[action,data]`; при отсутствии результата — `configValue("interactAction")`/`interactData`. Тест `object interact` (79371-79455).
- **stored data** (`StarObject.cpp:698-770`): `writeStoredData` пишет `uniqueId` как Null при отсутствии, `orientationIndex` как Null при NPos, узлы `[{connections:[[[x,y],node],...],state}]`; `readStoredData` в фасаде Blood атомарен, порядок ошибок: `uniqueId` → `tilePosition` → `orientationIndex` → `direction` → `interactive` → `scriptStorage` → `inputWireNodes` → `outputWireNodes`; `connections` парсятся до `state`; `diskLoadObject` для `perfectlygenericitem` подменяет store на `parameters.genericItemStorage`. Тесты `object stored data roundtrip and errors` (79456-79711) и `object disk load` (79712-79779).
- **configValue** (`StarObject.cpp:687-692`): слои `config`, `[orientation.config]`, `parameters`; `customOrientations` сливаются в сырые ориентации до `dualImage`/`leftImage`-разворота; `unbreakable` в config форсирует `smashable=false`, `unbreakable` только в parameters — нет; `smashOnBreak` по умолчанию берёт сырой `smashable`. Тесты `object new defaults and config` (78573-78705), `object config value and image keys` (78792-78852), `object init uninit affinity scripts` (78706-78791).

## Отличия / Deferred / Injected

- **Отложено (Deferred)**: `Assets::fetchJson` (включая строковый `damageTable` и дефолтный `/objects/defaultParameters.config:damageTable`), декодирование изображений и `imageMetadataDatabase->imageSpaces` (явные `spaces` используются как есть), звук/частицы/аниматор/свет/жидкости/эмиссионные таймеры, Lua VM и реальные результаты колбэков (лог + инжектируемый `reply`), `World`/`WorldServer`/удаление сущностей/`ItemDrop`/`TreasureDatabase`, `Random::randFrom` (инжектируемый `rand_choice`), `DataStream`/сеть/интерполяция, рендер, `ClientEntityMode`, `queryHit`-пересечение hitPoly, `ObjectDatabase`-скан ассетов и `createObject` по имени (конфиг подаётся вызывающим), rebuilder/`perfectlygenericitem`-fallback при ошибке `diskLoadObject`, `m_netImageKeys`/сетевые дельты, `materialSpaces`, `Object::callScript/evalScript` (только лог); периферийные поля `readConfig` (`price`, `scannable`, `printable`, `race`, `category`, `colonyTags`, `statusEffects`, `touchDamageConfig`, `keepAlive`) не моделируются.
- **Injected**: `OjWorld` (тайлы/материалы/ширина мира) для `placementValid`/`anchorsValid`/`diff`; `reads: Vec<OjRead>` для `evaluate`; `reply` для `interact`/`applyDamage`; `rand_choice` для `destroy`.
- **Отличия модели**: лояльные JSON-аксессоры (неверный тип → default вместо `JsonException`); хранение в f64, расчёт урона и здоровья в f32; `pfmod_f64` вместо `std::fmod` (равно для неотрицательного таймера и цикла > 0); `frames < 1` клэмпится к 1 (в C++ `clamp(..., frames-1)` — UB); `interact` с массивом из 1 элемента → data Null (в C++ `get(1)` может бросить); `oj_json_str` для не-Str элементов лоялен; `oj_load_node_list` вне диапазона/не-Object даёт модельные тексты ошибок; `oj_destroy` возвращает план вместо создания сущностей; `oj_apply_damage` лог запроса редуцирован до `{damage,sourceEntityId,damageSourceKind}` (без `hitType/damageType/knockbackMomentum/statusEffects`); `OjState` — value-копия (иммутабельные функции).

## Тесты и векторы (main.blood:78329-79876, 21 блок)

| Блок | Строки | Покрытие |
|---|---|---|
| `bloodbound.E220e object json merge and query` | 78339-78407 | jsonMerge nulling/override, merge-query слои, def, лояльные аксессоры, optUInt wrap, relativeTo |
| `bloodbound.E220e object orientations anchors spaces` | 78408-78482 | dualImage/leftImage, spaces/default/empty, boundBox, все типы якорей, bg/fg, ошибка типа, interactiveSpaces, frames/cycle |
| `bloodbound.E220e object placement anchors valid orientation` | 78483-78578 | placementValid (нет мира/occupied/protected), anchorsValid (connectable/tilled/soil/anchorMaterial/bg/anchorAny), findValidOrientation (affinity → общий проход, NPos) |
| `bloodbound.E220e object new defaults and config` | 78579-78711 | дефолты, unbreakable/smashable/smashOnBreak, damageTeam, color/imageKeys, customOrientations, interactive, drop-опции, damageTable/health/harvestLevel, biomePlaced |
| `bloodbound.E220e object init uninit affinity scripts` | 78712-78797 | выбор ориентации/affinity, x-wrap, master color/imageKeys/scripts/scriptDelta, non-master, uninit |
| `bloodbound.E220e object config value and image keys` | 78798-78858 | configValue слои, Null/false, индекс вне диапазона, setImageKey, дефолтный color |
| `bloodbound.E220e object update frames and script tick` | 78859-78923 | кадры/таймер, Periodic delta 5, delta 0, setStepCount clamp, non-master |
| `bloodbound.E220e object tile damage break gates` | 78924-79082 | damageTiles/статус/восстановление, lethal → broken, unbreakable, canBeDamaged/canQueryHit, breakObject/shouldDestroy, checkBroken, setTilePosition |
| `bloodbound.E220e object apply damage notifications` | 79083-79166 | hit/kill, клэмп healthLost, гейты, ответ скрипта (сумма), non-master, unbreakable |
| `bloodbound.E220e object destroy drop plan` | 79167-79250 | die(health<=0), smash/break ветки, пулы, группы опций, предмет объекта/retain, hasObjectItem, smashOnBreak из params, health 0 |
| `bloodbound.E220e object wire nodes evaluate` | 79251-79376 | add/remove/дубликаты/индексы/пустые списки, колбэки, evaluate OR/фронты/первое совпадение/пустые reads/без скриптов |
| `bloodbound.E220e object interact` | 79377-79461 | fallback configValue, wrap diff, Some(Null/Str/Array/прочее), слои orientation/params, non-master |
| `bloodbound.E220e object stored data roundtrip and errors` | 79462-79717 | writeStoredData ключи, round-trip, ошибки всех полей и порядок, атомарность, короткие/лишние массивы, 0 узлов |
| `bloodbound.E220e object disk load` | 79718-79787 | diskLoadObject round-trip, perfectlygenericitem/genericItemStorage, ошибки name/parameters/inner store, состояние при ошибке readStoredData |
| `bloodbound.E220e regression direction lookup and error precedence` | 79788-79796 | регистр/ошибка `direction` в `readStoredData` раньше `interactive` |
| `bloodbound.E220e regression stored orientation before interactive default` | 79797-79805 | сохранённая ориентация выбирается до дефолта `interactive` |
| `bloodbound.E220e regression invalid store preserves unique binding` | 79806-79812 | ошибка после чтения `uniqueId` возвращает исходное состояние |
| `bloodbound.E220e regression disk null versus absent and inner name type` | 79813-79823 | `parameters:null` vs отсутствие ключа; тип `name` внутри `genericItemStorage` |
| `bloodbound.E220e regression float damage kill and script accumulation` | 79824-79843 | f32-урон/здоровье, Kill при 0.99999999, поэлементное f32-суммирование `healthLost` |
| `bloodbound.E220e regression damage team null resets team and case insensitive type` | 79844-79855 | `type:null,team:5` → Environment, team 0; `Enemy`/`ENVIRONMENT`/`pAsSiVe` без учёта регистра |
| `bloodbound.E220e regression orientation direction null affinity` | 79856-79876 | `direction:null` → `Some(Left)` и выбор ориентации 0; отсутствие → `None`; `RiGhT`; неизвестное → лояльно left |

## Верификация

- **До исправлений, коммит 0617542 (2026-12-28, main.blood 79 779 строк)**: `blood check main.blood` → `ok: check` (exit 0); targeted `bloodbound.E220e` → picked=14, executed=14, passed=14, failed=0; full → **386/386** (372 + 14), failed=0; lint → 0 строк `: error lint` (22 452 warning, exit 1 из-за warnings); `blood build --release --opt 2 -o bloodbound.exe` → `ok: built bloodbound.main -> bloodbound.exe` (1 255 424 Б, SHA256 `c007d439696266cb716ef43b4fe868d3f00d3fc1b86dd1720d061d4f24215816` — без изменений, DCE: `oj_*` не вызываются из main); preview `--workshop D:/Steam/steamapps/workshop/content/211820` → exit 0, `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`. SHA256 рабочего дерева (CRLF) `a5c06f0d…`; git-блоб (LF) `f80df785…` — расхождение SHA в r5 объясняется CRLF/LF нормализацией git.
- **Sandbox probe** (`%TEMP%\opencode\E220e\full\probe.blood`): check ok, targeted 14/14.
- **После 368b3ee (5 исправлений r6)**: check ok, targeted `bloodbound.E220e` 19/19, full 391/391, lint 0 ошибок (22 452 warning), release ok, preview OK 102 sources exit 0; main.blood 79 836 строк, SHA256 `5bd7362794126a3064a54922c1a599ac957782b31f40338f34fff818d5c8cfd2`.
- **После r7 (B1–B3 из ver-e220e r1, 2026-12-28)**: `blood check main.blood` → `ok: check` (exit 0); targeted `bloodbound.E220e` → picked=21, executed=21, passed=21, failed=0; full → **393/393** (391 + 2), failed=0; lint → 0 строк `: error lint` (22 461 warning, exit 1 из-за warnings); `blood build --release --opt 2 -o bloodbound.exe` → `ok: built bloodbound.main -> bloodbound.exe` (1 255 424 Б, SHA256 `c007d439696266cb716ef43b4fe868d3f00d3fc1b86dd1720d061d4f24215816` — без изменений, DCE); preview → exit 0, `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`; main.blood 79 876 строк, SHA256 рабочего дерева (CRLF) `17d773510c48063f2088ebb9f21edc9130fc8eaaf15fc52be4b7488f1441b223`.
- **Независимая проверка**: ver-e220e r1 (2026-12-28, отчёт `coord/reports/E220-T1--ver-e220e--r1.md`) — **REJECT** по B1–B3 (обязательные векторы 1–7 и 19/19 тестов сошлись; дельта 368b3ee признана верной). B1–B3 исправлены в r7, ожидается ver-e220e r2.

## Исправления r7 (B1–B3 из ver-e220e r1)

- **B1** `oj_new` (`main.blood:77303-77314`): при `damageTeam.type == Null` (в т.ч. `"null"`) тип становится Environment и `dmg_team = 0u64` — как `setTeam(EntityDamageTeam(TeamType::Environment))` (`StarObject.cpp:65-69`, `StarObjectDatabase.cpp:533-537`, `StarDamageTypes.hpp:42`).
- **B2** `oj_team_from_name` (`main.blood:76734-76744`): сравнение через `ef_ci_eq` — `TeamTypeNames` это `EnumMap` с `CaseInsensitiveStringCompare` (`StarBiMap.hpp:120-125,218-221`, `StarString.cpp:181-190`); `"Enemy"` → 2, `"ENVIRONMENT"` → 6.
- **B3** `oj_o_dir_affinity` (`main.blood:77022-77028`): отсутствие ключа `direction` → `None`; присутствующий `Null` → `Some(Left)` (`getString("direction","left")` для Null даёт def, `StarJson.cpp:327-332,505-510`); строка без учёта регистра; неизвестная строка — лояльно `Some(Left)` (в C++ `MapException`, `StarObjectDatabase.cpp:264-265`).
- Регрессии: `bloodbound.E220e regression damage team null resets team and case insensitive type` (79844-79855) и `bloodbound.E220e regression orientation direction null affinity` (79856-79876).
## Исправления 368b3ee от 28 декабря 2026 года

Проверка типов прошла. Пять новых тестов прошли по отдельности, E220e 19/19, полный прогон 391/391. Lint выявил 0 ошибок и 22 452 предупреждения. Release собран, Workshop загрузил 102 источника и ресурсы заголовка, код выхода 0.

В main.blood:78200-78280 направление читается без учёта регистра, а значение interactive по умолчанию определяется после выбора сохранённой ориентации. При ошибке возвращается исходный объект вместе с его uniqueId. В C++ неудачный экземпляр отбрасывается. См. StarObject.cpp:597-602,687-706, StarObjectDatabase.cpp:386-398 и StarBiMap.hpp:122-125,218-221. В main.blood:78303-78321 проверяются имя и параметры вложенной записи. Явный null для parameters допустим по StarObject.cpp:27-30.

В main.blood:77284,77716-77756 урон и здоровье округляются как float на каждом шаге по StarDamage.hpp:81-84,109-114 и StarObject.cpp:1176-1203. При здоровье 1 урон 0.99999999 теперь даёт Kill. [Контрпримеры и результаты](../coord/reports/E220-T1--orc-impl--r6.md).
