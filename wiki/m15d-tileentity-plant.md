---
task: E220-T1
module: M15d
slice: E220d TileEntity + Plant — material spaces, TileDamageParameters/EntityTileDamageStatus, Plant pieces JSON, validate/roots, wind/update, breakAtPosition, damageTiles, checkBroken
status: implemented by ORC, ORC gates green; opencode DeepSeek free oracle done; independent codex-ver-entity r1 covers E220a–c only (E220d вне проверки); независимый вердикт: opencode-ver-entity r1 (ext_e6163229-33a3-440f-a9f1-42975da114a9, 2026-12-28) — ACCEPT (блокирующих находок нет, только minor-замечания); Codex r2 не выполнен (sign-in/403)
source: OpenStarbound/source/game/interfaces/StarTileEntity.hpp:12-94; interfaces/StarTileEntity.cpp:21-103; game/StarMaterialTypes.hpp:9,13,28,82-84; game/StarTileDamage.hpp:18-33,39-60; game/StarTileDamage.cpp:35-146,166-328; game/StarPlant.hpp:21-54,65-174; game/StarPlant.cpp:15-37,399-412,523-536,566-604,610-740,801-940,942-1047,1049-1077; game/StarPlantDrop.hpp:16-17; core/StarJson.cpp:181-236,334-338,426-454,464-503,1016-1033; core/StarJsonExtra.cpp:30-46; core/StarJsonExtra.hpp:183-198; core/StarMathCommon.hpp:209-243; core/StarBiMap.hpp:120-125,214-221; core/StarMap.hpp:181-192; core/StarRect.hpp:303-308; base/StarWorldGeometry.hpp:157-225
blood: main.blood:74540-75661 (E220d impl: шапка 74540-74553, TileEntity 74554-74644, TileDamage/Json 74646-74955, Plant 74957-75661), 75663-76582 (helper pl_spaces3 75664-75670, 11 тест-блоков 75671-76582), всего 76 582 строки
---

# E220d/M15d — TileEntity + Plant: загрузка частей, потеря корней, ветер, отцепление сегментов

Волна E220d [E220](E220-T1--codex-rcn-15--r1.md) (секция 4, Plant; волна 86). Портирована чистая value-модель трёх слоёв оригинала:
`TileEntity` (интерфейс: материалы/жидкости по клеткам, занятость `spaces`, `position`), `TileDamageParameters` + `EntityTileDamageStatus` (JSON-факторы урона, сумма параметров с сохранением бага второго цикла, накопление/восстановление урона) и `Plant` (JSON-части, диск/сеть-независимый `diskStore`/`Plant(Json)`, `validatePieces`+`scanSpacesAndRoots`, `init`, `update`/ветер/`branchRotation`, `checkBroken`, `shouldDestroy`, `baseDamagePosition`, `breakAtPosition` с дропами по сегментам, `damageTiles`, `damagable`). Внешние зависимости (мир/тайлы, метаданные изображений, Assets, Render, Lua, сеть, RNG) инжектируются или отложены.

## Публичный контракт (priv-уровень файла)

### TileEntity (74554-74644)

| Сущность | Назначение |
|---|---|
| `TE_MAT_EMPTY=65535`, `TE_MAT_NULL=65534`, `TE_MAT_BOUNDARY=65526` | `MaterialTypes.hpp:9,13,28` |
| `TeTileDef{x,y,material}`, `TeLiquidDef{x,y,level}`, `TeWorld{w,tiles,liquids}`, `TeMatSpace{x,y,material}` | разреженная модель мира: `w <= 0` — без wrap (`WorldGeometry` с нулевой шириной) |
| `te_connectable(material) -> bool` | `isConnectableMaterial`: `!(Null ∥ Empty ∥ Boundary)` (`StarMaterialTypes.hpp:82-84`) |
| `te_xwrap(w,x) -> i64`, `te_xdiff(w,x1,x2) -> i64` | `WorldGeometry::xwrap`/`diff` (`StarMathCommon.hpp:209-232`) |
| `te_world(w,tiles,liquids)`, `te_tile`, `te_liquid`, `te_mat_space` | конструкторы |
| `te_material(w,x,y) -> i64` | `world()->material(pos, Foreground)`: x wrap, последнее определение побеждает, отсутствие → `NullMaterialId` |
| `te_liquid_level(w,x,y) -> f64` | `world()->liquidLevel(pos).level`: отсутствие → `0.0` |
| `te_any_spaces_occupied(w,tx,ty,spaces) -> bool` | `StarTileEntity.cpp:74-83`: любая клетка connectable |
| `te_all_spaces_occupied(...) -> bool` | `:85-94`: все клетки connectable; пустой список → `true` |
| `te_liquid_fill_level(...) -> f64` | `:96-103`: среднее уровней; пустой список → `0.0` (C++ NaN, см. отличия) |
| `te_position(tx,ty) -> V2` | `position() = Vec2F(tilePosition)`: `:25-27` |

Дефолты интерфейса задокументированы константами в шапке (74540-74553): `spaces/roots/materialSpaces={}`, `damageTiles=false`, `canBeDamaged=true`, `isInteractive=false`, `interactiveSpaces=spaces`, `offeredQuests/turnInQuests={}`, `persistent=true` в конструкторе.

### TileDamage (74646-74955)

| Сущность | Назначение |
|---|---|
| `TD_PROTECTED=0 … TD_TILLING=6` | `TileDamageType` (`StarTileDamage.hpp:18-33`) |
| `TdDamage{dtype,amount,harvest:u64}`, `TdFactor{dtype,amount}`, `TdParams{factors,recovery,harvest_level,effect_time,total_health}`, `TdStatus{pct,effect_time,harvested,dtype}`, `TdParamsRes{ok,text,params}` | модели значений |
| `td_type_name(t) -> Option<str>`, `td_type_id(name) -> Option<i64>` | `TileDamageTypeNames` (`StarTileDamage.cpp:35-43`); getLeft ASCII case-insensitive |
| `td_penetrating(dtype) -> bool` | `tileDamageIsPenetrating`: только `Explosive` (`:45-47`) |
| `td_damage(dtype,amount)` / `td_damage_h(dtype,amount,harvest)` | `TileDamage` ctor по умолчанию `harvestLevel=1` (`hpp:39-45`) |
| `td_params_default()`, `td_params_new(factors,recovery,harvest,effect,total)` | дефолтный ctor (всё 0, факторов нет); параметрический |
| `td_factor_get(p,dtype) -> Option<f64>` | `Map::value`-стиль: отсутствие → `None` |
| `td_params_from_json(v) -> TdParamsRes` | `TileDamageParameters(Json…)` (`:71-88`): порядок ключей `damageFactors` (required Object; ключи — имена типов через getLeft; значения `toFloat`) → `damageRecovery` (required) → `harvestLevel` (def 1) → `maximumEffectTime` (def 1.5) → `totalHealth` (def 1.0); String-конфиг → ошибка «requires Assets (deferred)» |
| `td_params_to_json(p) -> PlJRes` | `toJson` (`:136-146`): `damageFactors` (getRight), `damageRecovery`, `requiredHarvestLevel` (не `harvestLevel`!), `maximumEffectTime`, `totalHealth` |
| `td_damage_done(p,dmg) -> f64` | `:90-92`: `factors[type]*amount`, отсутствие фактора → `0.0` |
| `td_params_sum(a,b) -> TdParamsRes` | `:110-134`: recovery+recovery, total+total, harvest max, effect max; факторы — см. «квирк sum» |
| `td_status_new/reset/damage/recover/healthy/damaged/protected/dead/harvested/effect_pct` | `EntityTileDamageStatus` (`:255-328`) |

Квирк `sum` (сохранён дословно, `StarTileDamage.cpp:119-131`): первый цикл идёт по ключам A (если ключ есть в B — `sumTH/(aTH/aVal + bTH/bVal)`, иначе `aVal`), второй цикл снова по ключам A с `if (m_damages.contains(key))` (всегда истина) и **перезаписывает каждый ключ A** формулой `sumTH/(aTH/aVal + bTH/other.value(key, 0))`. Итог: для каждого ключа A → `resTH / ((aTH/aVal) + (bTH/bValOr0))`; ключи только из B отбрасываются; A-only ключ при `bTH>0` → `0.0`, при `bTH=0` → `NaN`; общий ключ при `bTH=0` → `aVal`-независимо `resTH/(aTH/aVal)` (0/0 в знаменателе только для A-only).

`EntityTileDamageStatus`: `damage` — `delta = damageDone/totalHealth`, `pct = min(1, pct+delta)`, `harvested = harvest >= required`, `dtype = damage.type`, `effect = maximumEffectTime` если `delta > 0`; `recover` — early-out при healthy или dead, `pct -= recovery*dt/totalHealth`, `effect -= dt`, при `pct <= 0` → `pct=0, effect=0, dtype=Protected` (`harvested` не трогается); `reset` — `pct=0, effect=0, harvested=false`, **`dtype` сохраняется**; `dead = pct>=1 && dtype != Protected`; `healthy = pct<=0`; `damaged = pct>0`; `protected = dtype==Protected`; `damageEffectPercentage = clamp(effect,0,1)*pct`.

### Plant (74957-75661)

| Сущность | Назначение |
|---|---|
| `PL_SCAN_THRESHOLD=0.1`; `PL_ROT_DONT=0 … PL_ROT_CROWN_LEAVES=4`; `PL_KIND_NONE=0, STEM=1, FOLIAGE=2` | `StarPlant.hpp:21-54` |
| `PlPiece{image,ox,oy,rot_type,rot_off,structural,kind,seg,flip,z,sx,sy,spaces}` | `PlantPiece` + просканированные `imageSize`/`spaces` (z не сериализуется) |
| `PlMeta{image,sx,sy,spaces}` | инжектируемые метаданные изображения: `imageSize(image)` и `imageSpaces(image, offset*TilePixels, 0.1f, flip)` |
| `PlDrop{pieces,px,py,fx,fy,description,ceiling,stem,foliage,sapling,first}` | параметры `PlantDrop` (`StarPlantDrop.cpp:23-87`; `random` не моделируется) |
| `PlState{…}` | всё состояние растения: tile/ceiling/broken/falls_when_dead/ephemeral, конфиги, pieces/scanned/updated, spaces/roots, wind_time/wind_level/in_world, bound box, metaBoundBox, dmg_params/dmg_status/dmg_x/dmg_y/dmg_event_trigger/dmg_event |
| `PlRes`, `PlPieceRes`, `PlPiecesRes`, `PlBreakRes{ok,text,broken,state,drops}`, `PlDmgRes{ok,text,breaking,state,drops}` | результаты с текстом исключения при ошибке |
| `pl_rot_name/id` | `RotationTypeNames` (getLeft case-insensitive) |
| `pl_piece(...)`, `pl_meta(image,sx,sy,spaces)` | конструкторы (spaces сортируются/дедуплицируются как `Set<Vec2I>::values()`) |
| `pl_sort_spaces(v)`, `pl_find_meta(metas,image)` | сортировка x затем y; поиск метаданных |
| `pl_read_pieces_json(v) -> PlPiecesRes` | `readPiecesFromJson` (`:835-852`): список; поля по порядку `image`→`offset` (`jsonToVec2F`)→`rotationType`→`rotationOffset`→`structuralSegment`→`kind`→`segmentIdx`→`flip`; `pieces_scanned=false`; detached-загрузка без валидации |
| `pl_write_pieces_json(pieces) -> PlJRes` | `writePiecesToJson` (`:854-867`): те же 8 ключей, канонические имена `rotationType` |
| `pl_sort_pieces(pieces)` | стабильная сортировка по `z` |
| `pl_describe(s) -> PlStrRes` | `description()` = `descriptions.getString("description")` (`:610-612`) |
| `pl_validate(s,metas) -> PlRes` | `validatePieces` + `scanSpacesAndRoots` + `calcBoundBox` (`:677-705,707-712,869-877`): `Set` начинается с `{0,0}`, объединение `piece.spaces`, сортировка, bound box; metaBoundBox = `(min-(1,1), max+(2,2))`; roots **никогда не очищаются** — добавляются `{x, -1}` (пол) или `{x, 1}` (потолок) для клеток с `y==0`; отсутствие метаданных → ошибка «Image metadata not found for '<image>'» без изменения состояния; при `pieces_scanned=true` — ранний выход |
| `pl_init(s,w,metas) -> PlRes` | `Plant::init` (`:585-589`): validate → `in_world=true` → `tile_x = xwrap(w,tile_x)` |
| `pl_load_disk(v) -> PlRes` | `Plant(Json)` (`:523-536`): десять обязательных ключей по порядку `tilePosition` (jsonToVec2I), `ceiling`, `stemDropConfig`, `foliageDropConfig`, `saplingDropConfig`, `descriptions`, `ephemeral`, `tileDamageParameters`, `fallsWhenDead`, `pieces`; detached-загрузка (`in_world=false`, без validate) |
| `pl_disk_store(s) -> PlJRes` | `diskStore` (`:399-412`): те же 10 ключей; без broken/wind/status/damage-событий |
| `pl_update(s,dt,wind_level,is_master) -> PlState` | `Plant::update` (`:723-740`): `wind_time = fmod(wind_time+dt, 628.32)`, `wind_level = wind_level`; master: `recover` при damaged; slave: при damaged и не protected `effect = damageEffectPercentage`, `wind_time += effect*10*dt`, `wind_level += effect*20`; `tickNetInterpolation` отложен |
| `pl_branch_rotation(s,x_pos,rot_off) -> f64` | `branchRotation` (`:714-721`): 0 если `!in_world` или `wind_level==0`; `copysign(0.00117, wind_level) * (sin(wind_time+rot_off+x_pos/10)*intensity - intensity/300)` |
| `pl_should_destroy(s)` | `broken ∥ pieces.empty()` (`StarPlant.cpp:650-652`) |
| `pl_primary_root(ceiling)`, `pl_ephemeral/ceiling/interp_enabled/tile_position/set_tile_position/position/spaces/roots/pieces/bound_box/meta_bound_box/interactive_bound_box` | аксессоры (`StarPlant.cpp:622-675`: `ephemeral` 622-624, `primaryRoot` 642-644, `ceiling` 646-648, `interactiveBoundBox` 673-675 — `RectF(boundBox)`) |
| `pl_damagable(s) -> PlBRes` | `:1071-1077`: не-Object `stemDropConfig` → `true`; иначе `getBool("destructable", true)` (объект с `destructable:false` → `false`; ошибка типа → текст исключения) |
| `pl_base_damage_pos(s,positions,w) -> Option<CellI>` | `:1049-1069`: `res = positions[0]`; по структурным частям/их клеткам/входным позициям: совпадение `geometry.equal(tilePosition+space, pos)` (x wrap), замена при `(res.y < pos.y) == ceiling` (пол — меньший y, включая равный=поздний; потолок — больший y, равный сохраняет ранний); пустой список → `None` |
| `pl_break_at(s,pos_x,pos_y,src_x,src_y,w,metas) -> PlBreakRes` | `:942-1047`: `internalPos = diff(pos, tile)`; выбор структурной части, покрывающей internalPos, с наименьшим `segmentIdx` (первая при равенстве); fallback — последняя структурная в порядке списка; нет структурных → no-op ok; `breakPoint` = относительная позиция, либо при непустых spaces — `((max.x+min.x)/2, !ceiling ? min.y : max.y)` юнион-квадратов части; отцепление всех частей с `seg >= pick.seg` (порядок списка сохраняется); `pieces_updated=true`; `bpI = round(bp)`; у дропов `offset -= bp`, `spaces -= bpI` (с пересортировкой), `worldSpaceBreakPoint = bp + tilePosition`, `fallVector = normalized(world - src)` (нулевой остаётся нулевым); группировка по `seg` в порядке первого появления, порядок групп реверсируется; `first=true` только у первой; `pieces_scanned=false` → `pl_validate`; ошибка `description()` или метаданных → атомарный откат (state без изменений, drops пуст) |
| `pl_check_broken(s,w,metas) -> PlBreakRes` | `:654-667`: уже broken → без изменений; если не `allSpacesOccupied(roots)`: при `fallsWhenDead` → `break_at(tilePosition, Vec2F(tilePosition))` и `broken` не ставится (возврат false даже при no-op), иначе `broken=true`; иначе если `anySpacesOccupied(spaces)` → `broken=true` |
| `pl_damage_tiles(s,positions,src_x,src_y,dmg,w,metas) -> PlDmgRes` | `:917-940`: `baseDamagePosition` → при пустом списке ошибка «baseDamagePosition called with empty positions»; `status.damage`; `dmg_x = xdiff(bp.x, tile_x)`, `dmg_y = bp.y - tile_y`; `dmg_event=true`, `dmg_event_trigger=true`; `breaking=false`; если `dead()`: `breaking=true`; при `fallsWhenDead` → `status.reset()` (dtype сохраняется) + `break_at(bp, src)`, иначе `broken=true`; возвращает state и drops |

## Карта C++ → Blood (ключевые строки)

| C++ | Blood |
|---|---|
| `interfaces/StarTileEntity.hpp:12-94`, `.cpp:21-103` | `te_*` 74554-74644 |
| `game/StarMaterialTypes.hpp:9,13,28,82-84` | `TE_MAT_*` 74555-74557, `te_connectable` 74564 |
| `game/StarTileDamage.hpp:18-33`, `.cpp:35-47` | `TD_*` 74651-74657, `td_type_name/id` 74665-74686, `td_penetrating` 74687 |
| `StarTileDamage.hpp:39-45` | `TdDamage` 74659, `td_damage`/`td_damage_h` 74688-74689 |
| `StarTileDamage.cpp:68-88` | `td_params_from_json` 74837-74878; JSON-хелперы `pl_to_*`/`pl_obj_key*`/`pl_key_*` 74727-74836 |
| `StarTileDamage.cpp:90-92,110-134,136-146` | `td_damage_done` 74902-74911, `td_params_sum` 74912-74930, `td_params_to_json` 74879-74901 |
| `StarTileDamage.cpp:255-328` | `td_status_*` 74931-74955 |
| `StarPlant.hpp:21-54` | `PL_*` 74957-74965, `PlPiece`/`PlMeta`/`PlDrop`/`PlState` 74967-74981 |
| `StarPlant.cpp:399-412` | `pl_disk_store` 75339-75358 |
| `StarPlant.cpp:523-536` | `pl_load_disk` 75294-75338 |
| `StarPlant.cpp:585-589` | `pl_init` 75284-75293 |
| `StarPlant.cpp:610-612` | `pl_describe` 75207-75208 |
| `StarPlant.cpp:622-675` | аксессоры `pl_ephemeral`/`pl_primary_root` и др. 75391-75404 |
| `StarPlant.cpp:650-652` | `pl_should_destroy` 75391 |
| `StarPlant.cpp:654-667` | `pl_check_broken` 75604-75629 |
| `StarPlant.cpp:677-712,869-877` | `pl_validate` 75222-75283 |
| `StarPlant.cpp:714-721` | `pl_branch_rotation` 75383-75390 |
| `StarPlant.cpp:723-740` | `pl_update` 75365-75382 |
| `StarPlant.cpp:835-867` | `pl_read_pieces_json` 75168-75187, `pl_read_piece` 75140-75167, `pl_write_pieces_json` 75115-75139, `pl_json_vec2f/i` 75069-75100, `pl_json_arr2f/i` 75101-75114 |
| `StarPlant.cpp:917-940` | `pl_damage_tiles` 75630-75661 |
| `StarPlant.cpp:942-1047` | `pl_break_at` 75472-75603 (+ `pl_group_add` 75443-75471) |
| `StarPlant.cpp:1049-1069` | `pl_base_damage_pos` 75415-75442 |
| `StarPlant.cpp:1071-1077` | `pl_damagable` 75408-75414 |
| `core/StarJson.cpp:181-236,426-454,464-503,1016-1033` | `pl_to_f64/i64/u64/bool/str` 74744-74774, `pl_obj_key/def` 74775-74795, `pl_key_*` 74796-74836, `star_json_type_name`/`star_json_opt_*` (существующие 7610-7671) |
| `core/StarJsonExtra.cpp:30-46`, `StarJsonExtra.hpp:183-198` | `pl_json_vec2f/i` 75069-75100, ошибка не-списка «Json type is not a array in jsonToList» |

## Отличия (документированы)

- **Мир/тайлы**: `TeWorld` — разреженный список определений (последнее побеждает); жидкости — только `liquidLevel`, без `TileEntity`-слоёв, `Foreground`-слоя, `World::material`-хуков; `w <= 0` = без wrap.
- **`te_liquid_fill_level` для пустого списка**: `0.0` вместо C++ NaN (деление 0/0 без guard).
- **Метаданные изображений**: `imageSize`/`imageSpaces(…, 0.1f, flip)` инжектируются через `PlMeta` (декодирование изображений/Assets отложено). Ошибка «Image metadata not found for '<image>'» возвращает state без изменений (в C++ частичное изменение внутри скана/исключение); `pl_break_at` при ошибке метаданных/`description()` — атомарный откат (в C++ часть состояния уже мутирована: pieces/roots/piecesUpdated).
- **`TileDamageParameters(String)`** (имя конфига в Assets, `StarTileDamage.cpp:73-75`) → ошибка «TileDamageParameters string config requires Assets (deferred)».
- **`f64` вместо `f32`** для всех float-полей (Plant/TileDamage): константы ветра `628.32`, `0.00117`, `300.0`, `10`, `20` в f64; `pl_fmod` — усечение к нулю (модуль 628.32 f64). `damageEffectPercentage` clamp — f64.
- **`std::sort` по `z`** в C++ не гарантирует стабильность; `pl_sort_pieces` — стабильная вставка (расхождение только при равных z).
- **`m_roots` не очищается**: повторный `pl_validate` после `pieces_scanned=false` добавляет дубликаты и сохраняет устаревшие корни — воспроизведено и протестировано.
- **Мёртвая ветка `else` в `breakAtPosition`** (неструктурная выбранная часть, `:999-1001`) недостижима: выбор всегда структурный; в коде сохранена для полноты.
- **Пустой `baseDamagePosition`**: C++ `starAssert`/`positions.at(0)` — фатальная ошибка/исключение; Blood возвращает ошибку-строку «baseDamagePosition called with empty positions» (`breaking=false`, state без изменений).
- **`Random::randf(-0.3,0.3)`** в `breakAtPosition` не моделируется: поля `random` у `PlDrop` нет; RNG-зависимость отложена.
- **Ошибки `Map::get` для enum-ключей** (`td_params_to_json` для неизвестного типа, `pl_write_pieces_json` для неизвестного `rotationType`): Blood печатает десятичное число (`Key '9' not found in Map::get()`), C++ `outputAny(enum)` — placeholder; для строковых ключей текст совпадает.
- **Тексты JsonException** без префикса класса (`StarJson.cpp` бросает `JsonException::format`, `what()` даёт только сообщение) — совпадает с сообщениями вида `Improper conversion to double from string`, `No such key in Json::get("key")`, `Cannot call get with key on Json type int, must be Object type`.
- **Отложены**: `World`/`WorldServer` lifecycle (`Entity::init` с миром, `updateTileEntityTiles`, `removeEntity`), `Render`/`Drawable`/`PlantsRender`, `Lua`, `Assets`, `PlantDrop` как сущность и физика, `Random`, сеть/`netStore`/`netLoad`/`DataStream`/интерполяция, `TileDamageStatus` (tile-вариант), `entityDamage`/`monster`-часть `TileEntity`-интерфейса. `TileDamageParameters::sum` растением не используется, но портирован полностью с багом.

## Тесты (11 блоков, main.blood:75671-76582; helper `pl_spaces3` 75664-75670, комментарий 75663)

- `bloodbound.E220d tile entity material spaces liquids` 75671-75735: константы материалов, `te_connectable` (включая Null/Empty/Boundary), `te_xwrap`/`te_xdiff` (wrap, w=0, половина), `te_material` (wrap, последнее определение, отсутствие → Null, Boundary/Empty), `te_liquid_level`, `te_any/all_spaces_occupied` (пустой список: any=false, all=true), `te_liquid_fill_level` (среднее, отсутствие = 0, пустой = 0.0), `te_position`.
- `bloodbound.E220d tile damage parameters json round trip` 75736-75839: имена/ids 0..6, getLeft case-insensitive, `td_penetrating` только Explosive, `td_damage` harvest=1, дефолты; парсинг `damageFactors` (порядок, int→double, `Fire`→fire), overrides (`harvestLevel:2.9`→2), null/missing опциональных → дефолты; 11 ошибок (missing keys, bad types, unknown factor name, non-object, String config); `toJson` (5 ключей, `requiredHarvestLevel`, порядок факторов), round-trip теряет harvestLevel (становится 1), ошибка неизвестного типа; `td_damage_done`.
- `bloodbound.E220d tile damage parameters sum quirk` 75840-75873: shared ключ `20/(10/5+10/10)=6.6667`, A-only `fire` перезаписан вторым циклом `20/(5+10/0)=0.0`, B-only `blockish` отброшен, recovery/harvest/effect max; `bTH=0`: shared = `5.0`, A-only = `NaN`; пустой A.
- `bloodbound.E220d entity tile damage status` 75874-75938: new/healthy/damaged/protected/dead/effect_pct; не-летальный хит (0.3, effect 1.5, harvested=false); recover (pct 0.2, effect 0.5, effect_pct 0.1; далее 0.15/0.0); harvested при harvest 5 ≥ 2; recover до ≤0 очищает pct/effect/dtype→Protected, сохраняет harvested; recover healthy/dead — no-op; летальный хит clamp 1.0; `reset` сохраняет dtype; Protected-хит до pct 1.0 (dead=false), затем non-Protected хит с delta 0 → dead; delta 0 не меняет effect; clamp effect_factor к 1.
- `bloodbound.E220d plant pieces json and disk store` 75939-76086: чтение 2 частей (case-insensitive `rotationType`, float offset, flip, z=0, sx/sy=0), пустой список; 11 ошибок полей по порядку (не-список → `jsonToList`, missing key, offset size/type, неизвестный rotationType, non-string, missing rotationOffset, bad bool/int, flip int), float kind→trunc; запись (8 ключей в порядке, канонические имена, offset-массив, значения); round-trip; ошибка записи неизвестного типа; `pl_load_disk` (10 ключей, поля, detached, dmg_params), `pl_describe` ok/ошибки; 7 ошибок/квирков загрузки (missing/bad tilePosition, ceiling, missing damageRecovery, pieces не список, null-конфиги допустимы); `pl_disk_store` (10 ключей в порядке, значения, round-trip, harvestLevel теряется → 1).
- `bloodbound.E220d plant validate scan roots and init` 76087-76181: скан 2 частей → sx/sy/spaces, union 6 клеток с `{0,0}`, сортировка x→y, bound box 0..2/0..3, metaBoundBox (-1,-1)-(4,5), interactive (0,0)-(2,3); roots {0,-1}, `pl_primary_root` пол/потолок; потолочное растение {0,1}; повторный скан добавляет дубликаты (2, затем 3 с потолком); ранний выход при `pieces_scanned=true`; 3 клетки y==0 → 3 корня по порядку x; missing meta → ошибка и state не изменён; `pl_init` (wrap 13→3, in_world, roots; ошибка → state без изменений); дефолтные аксессоры, `pl_set_tile_position` без мутации исходника, `pl_should_destroy` пустого.
- `bloodbound.E220d plant update wind and branch rotation` 76182-76234: нули при `!in_world`/windLevel 0; `wind_time`/`wind_level` после update; `branchRotation` (положительный ветер, отрицательный с `copysign` и фазой x_pos/10/rot_off); fmod 628.32 (700→71.68; 628.32→0); вне мира update двигает время, rotation 0; master recover (pct 0.4→0.3, effect 1.0→0.8) без wobble; slave wobble (`effect=0.4`, wind_time +0.8, wind_level +8); protected/healthy slave — без wobble.
- `bloodbound.E220d plant pagination helpers and sort` 76235-76250: стабильная сортировка частей по z; `pl_sort_spaces` (сортировка x→y, дедупликация).
- `bloodbound.E220d plant damagable and breakAtPosition` 76251-76380: `pl_damagable` (не-Object→true, `{}`/null→true, false, ошибка типа, список→true); растение из 4 частей (seg 0/1/2/1b), validate 9 клеток; `break_at` в (10,6): отцеплено всё, state пуст (spaces {0,0}, box 0..0), roots 1+1, 3 дропа в порядке сегментов 2,1,0 (`f`; `b,g`; `a`), `first` только у первого, breakPoint (0.5,0)→мир (10.5,5), fall vector нормализован, description/конфиги/ceiling, offset-=bp, spaces-=round(bp), y; `shouldDestroy`; разлом в (10,7) → seg 0; в (10,9) → seg 1 (b; f неструктурная), остаётся `a` (ey=2), 2 дропа (f; b,g), bp (0.5,2)→(10.5,7), fall к (0.5,-2), offset; нулевой fall vector при src==bp; fallback без покрытия → последняя структурная (b, seg 1); потолочный breakPoint max.y=5 (py 10.0); нет структурных → no-op ok; пустая description → атомарная ошибка без дропов; wrap tile_x=2, pos_x=12 → bp мира 2.5.
- `bloodbound.E220d plant check broken and should destroy` 76381-76451: поддержка корня → не сломан; пересечение только с Empty/Boundary/Null → не сломан; пересечение с материалом 3 → broken=true; уже broken остаётся; потеря корня без падения → broken=true без дропов; с `fallsWhenDead` → `break_at(tile,tile)`, broken=false, 2 дропа (b затем a), bp (10.5,5), fall (1,0); падающее без структурных частей → не ломается, 0 дропов; `shouldDestroy` (пусто/с частью/broken).
- `bloodbound.E220d plant damage tiles and base damage position` 76452-76582: `pl_base_damage_pos` (пол — меньший y, неструктурные не матчатся → positions[0], потолок — больший y, wrap X, пустой → None); не-летальный урон (pct 0.3, dtype, effect 1.5, dmg_x 0, dmg_y 1, event flags); второй хит fire (0.7); harvest 2 ≥ 2 → harvested; летальный без падения → breaking, broken=true, status сохранён (pct 1.0, harvested, dtype); летальный с падением в (10,8) → reset (pct 0, effect 0, harvested false, dtype fire сохранён), остаётся `a`, drops f затем b, bp (10.5,8), fall к (0.5,4), offset-=0.5/oy, roots 2; летальный с падением без структурных → breaking=true, pct 0, broken false, pieces 1; отсутствие description → атомарная ошибка; пустой список позиций → ошибка-дивергенция без событий; wrap X → dmg_x 0, dmg_y 1.

## Ревью

- **Oracle opencode** `ext_9d3862c3-5f9e-4568-a587-ab42625c9dc0` (`opencode/deepseek-v4.1-flash-free`, DeepSeek V4.1 Flash 1214 Free · Zen; read-only, два прохода: A–E и E–I). Подтверждено по оригиналу: `tileDamageIsPenetrating` = только Explosive; `MaterialSpace`/`TileEntity` дефолты и `allSpacesOccupied(empty)=true`; Plant без поля `supports`; `m_roots` никогда не очищается; порядок ключей `Plant(Json)` и десяти ключей `diskStore`; `readPiecesFromJson` → `jsonToList` → текст «Json type is not a array in jsonToList» (исправлено в impl после follow-up); `TileDamageParameters::toJson` пишет `requiredHarvestLevel`, из-за чего round-trip теряет harvestLevel; квирк `sum` (второй цикл по ключам A, `other.value(key,0)`, B-only отбрасываются); `EntityTileDamageStatus` (`reset` сохраняет dtype, recover до ≤0 → Protected, harvested не трогает; Protected-хит до 1.0 не убивает, следующий non-Protected хит с delta 0 убивает); `damageTiles` (base position → status.damage → dmg_x/y → event flags → dead → falling: reset+break_at, иначе broken; `breaking=true` всегда при lethal, даже если broken остался false); `baseDamagePosition` правило `(res.y < pos.y) == ceiling`; `breakAtPosition` (выбор по наименьшему seg, fallback последняя структурная, no-op без структурных, отцепление `seg >= pick.seg`, bp по AABB части, offset-=bp float, spaces-=round(bp), группы по seg реверс, `first`, нормализованный fall vector, `m_broken` не ставится, rescan); `damagable` (только Object с `destructable:false` → false); `jsonToList`/JsonException-тексты; float-константы ветра. Замечание oracle о «sum second loop is no-op» противоречит исходнику (`StarTileDamage.cpp:126-131`): второй цикл проверяет `m_damages.contains(key)` (всегда истина) и перезаписывает ключи A — верифицировано по коду и закреплено тестом.
- **Независимый вердикт по E220d — opencode-ver-entity r1** (`coord/reports/E220-T1--opencode-ver-entity--r1.md`, opencode DeepSeek V4.1 Flash 1214 Free · Zen, сессия `ext_e6163229-33a3-440f-a9f1-42975da114a9`, 2026-12-28, read-only, не автор патча/отчёта codex-ver-entity r1): **E220d ACCEPT** — блокирующих находок нет; value-модель `TileEntity` (74554-74648), `TileDamageParameters`/`EntityTileDamageStatus` (74650-74954, вкл. `sum`-квирк 74912-74928 и `requiredHarvestLevel` 74895), `Plant` pieces/disk/validate/roots/init/update/breakAtPosition/checkBroken/damageTiles (75068-75660) соответствуют C++; 11 тестов 75671-76582 существуют, проверяют реальные ветки, подгонки под неверную реализацию нет; отложенное из r4 не блокирует. Minor-замечания верификатора: (1) `w <= 0` = «без wrap» в r4/wiki — код проверяет только `w == 0` (`main.blood:74575`), для `w < 0` вызывается `pmod_i64` (в C++ ширина беззнаковая, практически значим только `w >= 0`); (2) «порядок ключей» в тестах `:75814-75820`, `:75988-76009`, `:76070-76078` — порядок вставки Blood, а не C++ (`JsonObject` — `HashMap`/`FlatHashMap`, `StarJson.hpp:18`; `m_damages` — `std::map` по enum, `StarTileDamage.cpp:75-76,136-145`), на семантику JSON не влияет, `td_params_sum` (`:74919-74926`) следует вставке Blood; (3) «PlMeta со spaces = `imageSpaces(image, offset*TilePixels, 0.1f, flip)`» — поиск метаданных идёт только по `image` (`pl_find_meta` 75209-75217, `pl_validate` 75231-75233) и не учитывает `p.ox/p.oy/p.flip`; для двух частей с одним `image` и разными offset/flip нельзя получить разные spaces, как в `StarPlant.cpp:677-690` — ограничение stub-контракта, учесть при портировании `ImageMetadataDatabase`; (4) текст ошибки `"Image metadata not found for '<image>'"` (`:75238`) — stub-текст Blood, в C++ ошибка приходит из `ImageMetadataDatabase`; (5) номера строк в теле r4 (`r4:10-11,16-32`) устарели после патча `d1a68f4` (приложение r4:70 и фактические границы верны); в wiki широкие диапазоны местами смещены на несколько строк относительно комментариев/пустых строк, функциональные строки в таблице совпадают.
- Codex-верификатор r2 (`ext_6125d3c5-7907-45d4-9452-1fb62e046f0a`) не выполнен («codex could not complete the task. Check its CLI sign-in» — шлюз 403); numes.ai-агенты (`ext_f45727bf-...`, `ext_457b8876-...`) не запустились (ошибка ключа/endpoint провайдера compatible). Прежний отчёт codex-ver-entity r1 E220d не проверял.

## Отложено

- `World`/`WorldServer` интеграция: `Entity::init(world)`, `World::windLevel`, `updateTileEntityTiles`, удаление сущности, `PlantDrop`-спавн и физика, `tileEntityBroken`-уведомления.
- `Render`/`PlantsRender`/частицы/звук, `Lua`-хуки, `Assets`/`ImageMetadataDatabase` (реальные `imageSize`/`imageSpaces`), `Root::singleton()`-базы, `Plate`/`TileEntity`-варианты `TileDamageStatus`, `entityDamage`/`monster`-часть `TileEntity`-интерфейса.
- `DataStream`/`netStore`/`netLoad`/`netGroup`/интерполяция Plant, `Random` (randf в `breakAtPosition`/рендере/PlantDrop), `VersioningDatabase`-обновления, строковый `TileDamageParameters(config)`.
- EntityFactory-ветки и волны E220e–h (Object/Lua/Wire, Monster, Npc, roles/net deltas) — отдельные слайсы.

## Верификация

- План/волны: `coord/reports/E220-T1--codex-rcn-15--r1.md` (секция 4 Plant, волна 86); предыдущие — `wiki/m15a-entity-map.md`, `wiki/m15b-entity-map-spatial.md`, `wiki/m15c-entity-factory.md`.
- Sandbox-проба вне репозитория (`%TEMP%\opencode\E220d\impl.blood` 1122 строки, `tests.blood` 920 строк; `full\probe.blood` = `main.blood` + impl + tests, `workspace.blood`/`package.blood`/`pkg\lua` из `E220c\full`): в ходе работы исправлены 3 ошибки `List { items }` (`buf<std.json.Value>` через `std.buf.new`, как в `lua_json_to_lua`), сообщение `jsonToList`, аннотации float-литералов в тестах, 5 неверных ожиданий тестов (effect_pct 0.5·0.2=0.1; 7 уникальных клеток; метаданные `g.png`; NaN только у A-only ключа sum; dtype Plantish у st4). Итог пробы: check ok, targeted 11/11, full **366/366**.
- Интеграция в `main.blood` (коммит `9db046c`, до патча `d1a68f4`): impl 74463-75584 (1122 строки), helper 75586-75592, тесты 75593-76505 (920 строк); файл **76 505** строк (было 74 461). Проверено: под `D:\Projects\BloodStarBound\BloodBound` новых `.blood`-файлов нет. После патча `d1a68f4` (сдвиг +77 в регионах E220c/E220d): impl **74540-75661**, helper **75664-75670**, тесты **75671-76582**, файл **76 582** строки.
- ORC-гейты после интеграции до патча `d1a68f4` (2026-12-28, `BLOOD_NO_VERDICT_CACHE=1`):
  - `blood check main.blood` → `ok: check` (exit 0; warning про `BloodBound\.blood` — pre-existing);
  - `blood test --engine native main.blood -k 'bloodbound.E220d'` → picked=11, executed=11, passed=11, failed=0;
  - `blood test --engine native main.blood` → **366/366** passed, failed=0 (355 + 11 E220d);
  - `blood lint main.blood` → 0 строк `: error lint` (exit 1 из-за pre-existing warning stderr);
  - `blood build --release --opt 2 -o bloodbound.exe` → `ok: built bloodbound.main -> bloodbound.exe` (1 255 424 байта; SHA256 `c007d439696266cb716ef43b4fe868d3f00d3fc1b86dd1720d061d4f24215816` — совпадает с E220a–c: `te_*`/`td_*`/`pl_*` не вызываются из main и вырезаются DCE);
  - `main.blood` SHA256 `30bd9af280335c1b5c82c1e5a6aeb69cc94f7cc01f022a86727ed6c1c85a67d0`;
  - `.\bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` → exit 0, `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`.
- **Гейты после патча `d1a68f4`** (2026-12-28, `BLOOD_NO_VERDICT_CACHE=1`; код E220d не менялся, сдвинуты только номера строк): `blood check main.blood` → `ok: check`; targeted `-k 'bloodbound.E220'` → **31/31** (E220d 11/11 в составе 31); full → **372/372**, failed=0; lint → 0 строк `: error lint`; release ok (`bloodbound.exe` 1 255 424 Б, SHA256 `c007d439696266cb716ef43b4fe868d3f00d3fc1b86dd1720d061d4f24215816` без изменений — DCE); preview → `OK 102 sources`, exit 0; `main.blood` SHA256 `2164971f924ce99d2bca26e8ec70ffc6fbcd5a2c3fcc6c6ad8c2877220d0db20`. Коммиты: E220d — `9db046c`, патч B1–B4/C1 — `d1a68f4`. Верификаторский отчёт r1 E220d не проверял; независимого ACCEPT/REJECT по E220d нет.