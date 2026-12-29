# E220-T1 — ver-e220f-monster — r1

**Вердикт: ACCEPT.** Блокеров в части B E220f (`impl3`: `MovementController`/`ActorMovementController`, `impl4`: `Monster`/`MonsterDatabase` и их 16 тест-блоков) не обнаружено: контракты, порядок операций, квирки оригинала и тексты ошибок (raw-формат и явные исключения `destroy`) совпадают с OpenStarbound C++, отложенные/инжектируемые зависимости честно отделены, тесты не тавтологичны и содержат контрпримеры. Выявлена одна неточность в документации (wiki/r8 ошибочно упоминают `smashable` и `health>0` в гейте `Monster::applyDamage`) и несколько мелких пробелов покрытия тестами (код при этом совпадает с C++).

Проверенный снимок: HEAD `e03761d`, рабочее дерево чистое, `main.blood` — 94 219 LF-строк (CRLF), SHA256 рабочего дерева `0cc31df86406c1e1d524cde05a5ed8d64f70069d629ebc301744b7b9f663c85a`. Проверенные диапазоны: `impl3` `83183–85287` (`mvc_*`/`amc_*`), `impl4` `85289–89530` (`mon_*`), хелперы тестов `91535–91584`, `92610–92740`, 9 тест-блоков `impl3` (`91585–92609`) и 7 тест-блоков `impl4` (`92741–94219`). Инструментальные прогоны (`blood.exe`, check/test/lint/build) по условиям задачи не запускались.

## Прочитано

- **Оригинал C++ (`OpenStarbound/source`, только чтение)**:
  - `game/StarMovementController.hpp:1-299`, `game/StarMovementController.cpp:1-1124`;
  - `game/StarActorMovementController.hpp:1-360`, `game/StarActorMovementController.cpp:1-1200`;
  - `game/StarPlatformerAStarTypes.hpp:1-151`;
  - `game/StarGameTimers.hpp:1-74`, `game/StarGameTimers.cpp:1-162`;
  - `game/StarForceRegions.hpp:1-92`, `game/StarForceRegions.cpp:1-199`;
  - `game/StarGameTypes.cpp:1-107`;
  - `game/StarCollisionBlock.hpp:9-18` (`CollisionKind`: Null=0, None=1, Platform=2, Dynamic=3, Slippery=4, Block=5);
  - `game/scripting/StarMovementControllerLuaBindings.cpp:1-90`;
  - `game/scripting/StarLuaActorMovementComponent.hpp:1-350`;
  - `game/StarMonster.hpp:1-215`, `game/StarMonster.cpp:1-885`;
  - `game/StarMonsterDatabase.hpp:1-206`, `game/StarMonsterDatabase.cpp:1-545`;
  - `game/StarDamageTypes.cpp:1-100`, `game/StarDamage.cpp:1-311`;
  - `game/StarDamageManager.hpp:1-96`, `game/StarDamageManager.cpp:1-264`;
  - `game/StarStatusController.cpp:78-135` (`diskStore`/`diskLoad`);
  - `game/StarEntityRenderingTypes.hpp:16,27`, `game/StarEntityRenderingTypes.cpp:1-100`;
  - `game/interfaces/StarEntity.hpp:34-46` (`EntityType::Monster = 7`);
  - `core/StarPeriodic.hpp:1-60`, `core/StarHash.hpp:1-50`, `core/StarString.hpp:364,485-520`;
  - `core/StarFlatHashTable.hpp:1-60,99-100,345-410,515-554`;
  - `core/StarColor.cpp:311-312,749-776`, `core/StarEncode.cpp:17-64`, `core/StarImageProcessing.cpp:265-295`;
  - `core/StarJson.cpp:180-260,320-360,425-535,1015-1075`, `core/StarJsonExtra.hpp:58,376-382`, `core/StarJsonExtra.cpp:1-330`, `core/StarPoly.hpp:360-420`.
  - Примечание: файлы `game/StarObserverStream.hpp`, `game/StarLuaActorMovementComponent.hpp` и `game/StarLuaComponents.hpp` по указанным путям отсутствуют (`StarLuaActorMovementComponent.hpp` прочитан из `game/scripting/`).
- **Blood (`main.blood`)**: `83183–85287` (`impl3`), `85289–89530` (`impl4`), `91535–92609` (хелперы и 9 тест-блоков `impl3`), `92651–94219` (хелперы и 7 тест-блоков `impl4`), а также общие хелперы: `132` (`approach_f64`), `2518–2535` (`GameTimer`/`gtimer_*`), `6695–6752` (`v2_*`, `lerp_f64`), `7630–7668` (`star_json_opt_*`), `9116–9138` (`v2_angle`, `v2_rotate`, `v2_with_angle`), `18145–18175` (`poly_reverse`, `fix_inside_out_poly`), `54406–54535` (`spt_*`), `55515–55545` (`liq_json_to_vec3b`), `58375–58470` (`pfr_*`), `75065–75095` (`pl_json_vec2f`), `76695–76730` (`oj_get*`, `oj_asset_relative`), `79878–79955` (`mo_opt_*`, `mo_str_set`).
- **Шаблон и документация**: `coord/reports/E220-T1--ver-e220e--r2.md`, `wiki/m15f-controllers-monster.md`, `coord/reports/E220-T1--orc-impl--r8.md`.

## Сверка

### Блок `impl3` — MovementController / ActorMovementController (`main.blood:83183-85287`)

| Пункт | Оригинал C++ | Blood | Результат |
|---|---|---|---|
| `MovementParameters`: 26 полей, merge, `bounceFactor` отсутствует в `toJson` | `StarMovementController.hpp:18-70`, `.cpp:15-108` | `mvc_params_from_json`/`merge`/`to_json` (`83521`); `bounceFactor` намеренно опущен в `toJson` | Совпадает (lenient JSON-парсинг задокументирован в `83195-83198` и wiki `72`) |
| `ActorJumpProfile`, `ActorMovementParameters`, `ActorMovementModifiers`, приоритет `collisionPoly`/`standingPoly`/`crouchingPoly` с fallback при `null` | `StarActorMovementController.hpp:15-145`, `.cpp:11-53,83-253,341-421` | `amc_jump_profile_*`, `amc_params_from_json` (`83680`), `amc_modifiers_*` | Совпадает (lenient JSON-парсинг и sorted unique `physicsEffectCategories` задокументированы) |
| Операции `MovementController` (`setPosition`, world limit, `setVelocity` speedLimit + wake >0.0001, `rotate` fmod 2π, `accelerate`, `force`, `approach*`, `storeState`/`loadState`, `world()`) | `StarMovementController.cpp:170-475,843-847` | `mvc_load_state` (`84048`), `mvc_set_velocity` (`84132`), операции `83983-84308` | Совпадает; тексты `MovementController not initialized!`, `No such key in Json::get("...")`, `Json not an array of size 2 in jsonToVec2F`, `Improper conversion to double from string` verbatim |
| Порядок `tickMaster` (17 шагов: zeroG → surface moving collision → rest ticks → substeps → collision seam → `nullColliding` break → sticky/bounce/axis cancel → `stickingDirection` clear → liquid → surface re-lookup → gravity/buoyancy/slopeSliding → rest short-circuit → friction lerp → `setVelocity` → force regions) | `StarMovementController.cpp:477-696,741-806` | `mvc_tick_master` (`84363`), `mvc_collision_query` (`84309`), `mvc_collision_response` (`84332`), `mvc_update_force_regions` (`84262`) | Совпадает полностью, включая `CollisionKind::Null == 0`, `Slippery == 4`, деление на `dt` (не `dtSteps`) в axis cancel, и `setVelocity` после rest-проверки |
| `tickSlave`: surface-relative position, `liquidLevel(boundBox)` без проверки `isEmpty()`, clamp `[0,1]` | `StarMovementController.cpp:698-712` | `mvc_tick_slave` (`84520`) | Совпадает |
| `ForceRegions`: Whitelist/Blacklist, `Directional`/`Radial`/`Gradient`, `positiveOnly=true` | `StarForceRegions.cpp:18-24`, `StarMovementController.cpp:741-806` | `mvc_update_force_regions` (`84262`) | Совпадает |
| `ActorMovementController` state, `storeState`/`loadState` (использует базовые `position`/`rotation`), `anchor` (`position`/`rotation`/`facingDirection` override, `exitBottomPosition`, точные ошибки) | `StarActorMovementController.cpp:480-545,1062-1086` | `amc_store_state` (`84686`), `amc_load_state` (`84696`), `amc_do_set_anchor_state` (`84734`) | Совпадает, включая отсутствие предлога `in` в `"Anchor position <pos> is disabled ActorMovementController::setAnchorState"` |
| `applyMCParameters` (poly crouch/stand, `ambulatingGroundFriction`, `ignorePlatformCollision`, оба плеча `gravityMultiplier`) | `StarActorMovementController.cpp:1005-1060` | `amc_apply_mc_parameters` (`84966`) | Совпадает |
| `amc_tick_master`: anchor branch, `movementSuppressed` (не сбрасывает `controlJumpAnyway`, но сбрасывает `controlJump`), `fallThroughSustain`, `control*` до `mvc_tick_master` (first-tick `timeStep=1/60` квирк), `liquidMovement` до `mvc_tick_master`, near-ground `polyCollision`, jump/autoJump/multiJump/jumpingSuppressed/jumpAnyway/collisionCancelled, fly air/liquid, walk/run, `ambulationWouldAccelerate`, facing priority/suppression, `groundMovement=false` сохраняет running/walking/crouching, `falling`, `canJump`, `clearControls` | `StarActorMovementController.cpp:698-990` | `amc_tick_master` (`85016`) | Совпадает полностью |
| `amc_tick_slave` + `PathController` minimal | `StarActorMovementController.cpp:992-1003,1089-1454` | `amc_tick_slave` (`85273`), `amc_path_*` | Совпадает; A* `findPath`/`move` честно помечены `Deferred` |

### Блок `impl4` — Monster / MonsterDatabase (`main.blood:85289-89530`)

| Пункт | Оригинал C++ | Blood | Результат |
|---|---|---|---|
| `MonsterDatabase` загрузка типов/частей/скиллов/цветов, дубликаты, пропуск `null`, `partParameters` файл | `StarMonsterDatabase.cpp:14-143` | `mon_db_parse_type/part/skill/colors` (`87153-87326`), `mon_db_new` (`87327`) | Совпадает; точные тексты `Repeat monster type name`, `Repeat monster part name ... for category`, `Repeat monster skill name`, `Duplicate monster colors name` обёрнуты в `Error loading monster ... '<file>': <inner>` (raw без префикса `(MonsterException) `, задокументировано в `85312-85315` и wiki `72`) |
| `mergePartParameters` (`add`/`multiply`/`merge`/`override`, case-insensitive, различие Int/Float), `mergeFinalParameters`, `chooseSkills` (оба `baseSkills`/`specialSkills` требуются при наличии хотя бы одного), `produceMonster`, `randomMonster` (string `lexicalCast<u64>` с saturation / uint), variant JSON | `StarMonsterDatabase.cpp:154-208,290-359,411-527` | `mon_merge_part_parameters` (`87455`), `mon_merge_final_parameters` (`87551`), `mon_choose_skills` (`87598`), `mon_produce_monster` (`87705`), `mon_random_monster` (`87833`) | Совпадает, включая `randFrom` до проверки `selectedParts` и пустой `dropPools` → `Null` без draw |
| `readCommonParameters`: обязательные поля, дефолты, `damageTeam % 256`, `selfDamagePoly` fallback на `*standingPoly`, `mouthOffset`/`feetOffset / 8`, `colorSwap` keep-first (`HashMap::insert`) vs `.monstercolors` overwrite (`operator[]`) | `StarMonsterDatabase.cpp:361-409`, `StarMonsterDatabase.cpp:133` | `mon_read_common_parameters` (`86744`), `mon_db_parse_colors` (`87270`) | Совпадает |
| `Monster` ctor и `createMonster` (повторный вызов `readCommonParameters` при не-Null `uniqueParameters`, `animatorZoom` не обновляется, eager `colorSwap` в `Maybe::value`, `isInteractive` default `false`, `damageOnTouch`/`aggressive` default `false`) | `StarMonster.cpp:25-73,867-869`, `StarMonsterDatabase.cpp:210-218` | `mon_new` (`88304`), `mon_create_monster` (`88413`), `mon_is_interactive` | Совпадает |
| `diskStore` ровно 14 ключей и disk-ctor (`monsterVariant` первый, `monsterLevel`/`uniqueId` opt, `team` по `contains`, 11 обязательных, `EffectEmitter` `activeSources` sorted set) | `StarMonster.cpp:75-111`, `StarStatusController.cpp:78-135` | `mon_disk_store` (`88425`), `mon_disk_load` (`88513`), `mon_status_disk_store`/`load` | Совпадает |
| `init`/`uninit` порядок Master vs Slave/Client (`behavior` не удаляется в `uninit` — точный квирк), `update` порядок Master vs Slave/Server/Client, `Periodic`, `knockout`, `shouldDie`, `shouldDestroy` | `StarMonster.cpp:125-183,353-379,448-491`, `StarPeriodic.hpp:11-55`, `StarLuaActorMovementComponent.hpp:277-284` | `mon_init` (`88710`), `mon_uninit` (`88816`), `mon_knockout` (`88907`), `mon_should_die` (`88945`), `mon_should_destroy` (`88953`), `mon_update` (`88955`) | Совпадает |
| `applyDamage` (только `inWorld()`, лог `damage` при `total > 0`, `deathDamageSourceKinds.add` при `health <= 0`), `queryHit` (`!inWorld \|\| knockedOut \|\| invulnerable`), `hitPoly`, `destroy` (выбор pool по `FlatHashTable` порядку, `getString("default")` вне `try`, `*m_monsterLevel` внутри `try` → `(InvalidMaybeAccessException)`, `(TreasureException) <msg>`, очистка `deathDamageSourceKinds`, `setNetStates` только Master) | `StarMonster.cpp:233-273,381-430` | `mon_apply_damage` (`89028`), `mon_query_hit` (`89122`), `mon_hit_poly` (`89128`), `mon_destroy` (`89058`) | Код совпадает; **неточность в wiki `44` и r8 `32`**: там написано `smashable && inWorld && health>0`, но у `Monster` нет `smashable` (артефакт из `Object`/E220e) |
| `damageSources` (base + touch + `animationDamageParts`, `Line2F` при `checkLineCollision=false` теряется, `transformVec2` сдвигает `knockback` как точку, `flipHorizontal` разворачивает poly, но сохраняет порядок точек line) | `StarMonster.cpp:279-351`, `StarPoly.hpp:391-396` | `mon_damage_sources` (`89144`) | Совпадает (включая все 3 квирка C++); `line_hit == true` честно возвращает `Deferred` |
| `interact`, `receiveMessage`, `say`/`sayPortrait`/`replaceTags`, `nametag`, `questIndicatorPosition`, `activeSkillInfo`, `makeMonsterCallbacks` | `StarMonster.cpp:527-532,562-694,800-875` | `mon_interact` (`89215`), `mon_receive_message` (`89238`), `mon_cb_*` | Совпадает |
| `FlatHashTable` порядок (`PLHasher` с sign-extend MSVC `char`, `MinCapacity=8`, `MaxFillLevel=0.7`), `parseRenderLayer`, `hexToVec4B`, `EntityDamageTeam`, `DamageSource`/`Request`/`Notification` JSON, strict `mon_actor_params_from_json` | `StarFlatHashTable.hpp:99-100,345-410,515-554`, `StarHash.hpp:19-35`, `StarEntityRenderingTypes.cpp:7-45`, `StarColor.cpp:749-776`, `StarDamageTypes.cpp:1-100`, `StarDamage.cpp:1-311` | `mon_flat_hash_order` (`85907`), `mon_parse_render_layer` (`85774`), `mon_color_from_hex` (`85816`), `mon_damage_team_from_json` (`86087`), `mon_damage_source_from_json` (`86157`) | Совпадает |

### Тесты `impl3` и `impl4` (`main.blood:91585-94219`, 16 блоков)

- `impl3` (9 блоков, `91585–92609`): `movement parameters json merge` (`91585`), `movement controller operations` (`91646`), `movement tickMaster order` (`91762`), `actor params jump profile modifiers` (`91893`), `actor controller controls and applyMCParameters` (`92000`), `actor tickMaster jump and ground sustain` (`92199`), `actor tickMaster fly ambulation facing states` (`92309`), `actor tickMaster anchor and errors` (`92437`), `collision query response and seam helpers` (`92498`).
- `impl4` (7 блоков, `92741–94219`): `monster readCommonParameters defaults overrides errors` (`92741`), `monster database load merge skills produce random` (`92852`), `monster ctor diskStore diskLoad` (`93141`), `monster init uninit update knockout callbacks` (`93363`), `monster damage query hit destroy` (`93623`), `monster interact chat nametag damageSources` (`93777`), `monster hash order enums colors damage json actorparams` (`94008`).
- Тесты проверяют реальные контракты, граничные значения и контрпримеры (отсутствие `bounceFactor`, `dt` vs `dtSteps`, first-tick `1/60`, `controlJumpAnyway` при `jumpingSuppressed`, `collisionCancelled`, `groundMovement=false` retain, `createMonster` `scale=3.0` при `animatorZoom=2.0`, eager `colorSwap`, 14 ключей `diskStore`, `behavior` после `uninit`, `Line2F` с `checkLineCollision=false`, `knockback` affine-перенос, `destroy` try/catch граница).
- Мелкие пробелы покрытия (не блокеры, код верен):
  1. `controlJump(true)` + `movementSuppressed=true` не проверено (`92368-92373` передаёт `false`).
  2. `mvc_collision_response` при `velocity_magnitude == 0` и `bounce_factor != 0` не покрыт (и в C++, и в Blood будет деление на 0).
  3. `amc_tick_master` path-ветка при `appliedForceRegion()` отложена вместе с `PathController`.

## Независимые пересчёты

Все 12 векторов пересчитаны вручную по исходникам C++ и сверены с утверждениями тестов в `main.blood` (запуск `blood test` не выполнялся).

| # | Вход | Ожидание C++ (ручной расчёт) | Факт (assertion в `main.blood`) |
|---|---|---|---|
| 1 | `mvc_tick_master` buoyancy: `liquidBuoyancy=0.8, airBuoyancy=0.2, gravityMultiplier=0.5, gravity=100, liquid=0.5, dt=1.0, pos=(10,10), vel=(0,0)` | `b = 0.8*0.5 + 0.2*0.5 = 0.5`; `g = 100*0.5*(1-0.5) = 25`; `y_pos=10.0`, `y_vel=-25.0` (`StarMovementController.cpp:646-650`) | `y_velocity ≈ -25.0`, `y_position ≈ 10.0` (`91776-91781`) — совпало |
| 2 | `mvc_tick_master` slope+rest: `slopeSlidingFactor=2, gravity=10, dt=1.0, vel=(0,-1), corr=(0,1), onGround=true, slope=(0.5,0.5)` | Axis cancel: `rv.y = min(0,-1+1)=0`; `env=(0,-10)+(-0.5,-0.5)*(0.25*2)=(-0.25,-10.25)`; rest ставится (`orig.y*g=-10<=0, \|-1+1\|=0`), затем `setVelocity` будит (`\|diff\|≈9.253>0.0001`), `restTicks=3` | `x_vel=-0.25, y_vel=-10.25, resting=false, rest_ticks=3` (`91782-91788`) — совпало |
| 3 | `mvc_tick_master` friction on ground: `airF=6, groundF=24, mass=2, dt=1/60, vel=(10,-1), g=10, floor` | `rv.y=0`, `newVel=(10,-1/6)`, `f=max(6,24)=24`, `k=clamp(24/2/60,0,1)=0.2`; `lerp(0.2,(10,-1/6),(0,0))=(8.0, -2/15)` | `x_vel=8.0, y_vel=-0.13333333333333333` (`91811-91817`) — совпало |
| 4 | `mvc_tick_master` bounce: `bounceFactor=0.5, vel=(0,-2), dt=1.0, floor` (`corr=(0,2)`) | `adj=(0,1)*(2*1)=(0,2)`; `rv=(0,-2)+(0,2)+0.5*(0,2)=(0,1)`; при `stopOnFirstBounce=true, maxMove=0.5`: `steps=5, dtSteps=0.2, corr=(0,0.4), break` | `y_vel=1.0`; с `stopOnFirstBounce`: `y_pos=10.0, corr.y=0.4` (`91834-91844`) — совпало |
| 5 | `amc_tick_master` jump start+hold: `jumpSpeed=10, force=100, initPct=0.5, hold=0.3, reJump=0.2, mass=1, dt=0.1, pos=(10,10)` | Start: `yVel=5.0, yPos=10.5, reJump=0.2, hold=0.3`; Hold: `reJump=0.1, hold=0.2, maxA=10, diff=5→yVel=10.0, yPos=11.5` (`StarActorMovementController.cpp:876-905`) | `y_vel=5→10`, `y_pos=10.5→11.5`, таймеры `0.2/0.3 → 0.1/0.2` (`92201-92227`) — совпало |
| 6 | `amc_tick_master` first-tick `timeStep` quirk: `fly=(3,4), flySpeed=8, airForce=120, mass=1, dt=0.1` | До `mvc_tick_master` `m_timeStep=1/60`: `target=(4.8,6.4)`, `maxA=120/1/60=2`, `vel=(4.8,6.4)*(2/8)=(1.2,1.6)`, перенос `(0.12,0.16)` (`StarMovementController.cpp:173`, `StarActorMovementController.cpp:832,979`) | `vel=(1.2,1.6), pos=(0.12,0.16)` (`92427-92434`) — совпало |
| 7 | `amc_tick_master` liquid jump: `minLiq=0.5, liqImp=0.5, liq=0.5, liqJumpSpeed=8, initPct=0.5, dt=0.1, pos=(10,10)` | `imp=0.5*0.5=0.25`, `jumpSpeed=8*0.75=6.0`, `yVel=6.0*0.5=3.0`, `yPos=10.3` (`StarActorMovementController.cpp:821,842,889`) | `liquid_movement=true, y_vel=3.0, y_pos=10.3` (`92283-92292`) — совпало |
| 8 | `mon_read_common_parameters`: `damageTeam=300`, `renderLayer="monster+2"`, `mouthOffset=[8,16]`, `colorSwap={"fff":"000","abc":"123456"}` | `300%256=44`, `(12<<27)+2=1610612738`, `[8,16]/8=(1,2)`, hex → `(255,255,255,255)→(0,0,0,255)` и `(170,187,204,255)→(18,52,86,255)` | Все поля совпали (`92741-92818`) |
| 9 | `mon_create_monster`: base `scale=2, animatorZoom=2, walk=5, run=20, airJ=15, liqJ=12, mass=1`, mults `1.5/2/3/0.5`, `unique={"scale":3,"scripts":["/extra.lua"]}` | `variant.scale=3.0`, `animatorZoom=2.0`, `standingPoly` ×2 → `(-2,-4)`, `walk=7.5, run=40, airJ=45, liqJ=36, mass=0.5` (`StarMonsterDatabase.cpp:210-218`, `StarMonster.cpp:55-68`) | Все поля совпали (`93083-93098`) |
| 10 | `mon_damage_sources`: `powerLevel=3, powerMult=1.5, touch=4*2, arm=5, kb=[1,2], translate(5,6), flip=true` | touch `4*2*3*1.5=36`; arm `5*3*1.5=22.5`, `transformVec2([1,2])=(6,8)`, flip → `kb=(-6,8)`, poly `[(5,6),(6,6),(6,7)] → [(-6,7),(-6,6),(-5,6)]` (`StarMonster.cpp:283-315`) | Все поля совпали (`93927-93975`) |
| 11 | `mon_flat_hash_order`: `["fire","poison"]` и `["testmon","zebra"]` (8 бакетов, `PLHasher h=h*101+c`) | `"fire"=106173422 (mod 8 = 6)`, `"poison" (mod 8 = 0)` → `["poison","fire"]` (в `destroy` побеждает `"fire"`); `"zebra" (mod 8 = 0)`, `"testmon" (mod 8 = 2)` → `["zebra","testmon"]` | `["poison","fire"]` (`94017-94018`), `["zebra","testmon"]` (`92920-92921`) — совпало |
| 12 | `mon_destroy` try/catch: `dropPool={"fire":"poolFire"}` + `["poison"]`; `dropPool="poolX"` + `level=None`; `dropPool="poolX"` + `TreasureException` | `getString("default")` вне `try` → ошибка `No such key in Json::get("default")`; `*m_monsterLevel` внутри `try` → warning `... (InvalidMaybeAccessException)`; treasure err → warning `... (TreasureException) ...` (`StarMonster.cpp:399-409`) | Все 3 ветки совпали (`93725-93740`) |

## Блокеры

Блокеров нет.

### Неблокерные замечания (документация / покрытие / стиль)

1. **Неточность документации**: `wiki/m15f-controllers-monster.md:44` и `coord/reports/E220-T1--orc-impl--r8.md:32` описывают гейт `Monster::applyDamage` как `smashable && inWorld && health>0`. В оригинале `StarMonster.cpp:250-252` и в коде `main.blood:89028-89030` проверяется только `inWorld()` (поля `smashable` у `Monster` нет). При закрытии E220f стоит поправить формулировку в wiki/r8.
2. **Дублирование парсера `ActorMovementParameters`**: `impl3` использует lenient `amc_params_from_json` (`83680`), `impl4` — strict `mon_actor_params_from_json` (`86400+`). Расхождения поведения в текущих вызовах нет, оба режима описаны в wiki `72`, но при будущих правках полей есть риск рассинхрона.
3. **Задокументированные отличия value-модели**: `f64` вместо `f32` (кроме `GameTimer` `f32`, где `gtimer_tick` считает шаг в `f64` и сужает `.to_f32()`), `pfr_rectd` хранит `f64` вместо `RectF`, `mo_str_set` сортирует `physicsEffectCategories` (в C++ `HashSet<String>`, `StarString.hpp:364`; помечено в wiki `58`), raw-тексты ошибок без `(Type) ` префикса (кроме предупреждений `destroy`), lenient-аксессоры в `mvc_*`/`amc_*`.
4. **Deferred/Injected (честно отделены, не выданы за реализованное)**: Lua VM (колбэки и ответы через seam), RNG (`MonRand`), ассеты (`/default_movement.config`, `/default_actor_movement.config`, `.monstertype/.monsterpart/.monsterskill/.monstercolors`, `/quests/quests.config:defaultIndicatorOffset`), мир/коллизии/A* (`queryCollisions`/`collisionMove`/`collisionSeparate` — E219 `mv_*`, `gravity_at`, `liquid_at`, `moving_collision_at`, `force_regions` geometry, `anchor_lookup`, `poly_collision`, `lineTileCollisionPoint`, `PathController::findPath/move`), сеть/NetElement/интерполяция/`Rebuilder`, рендер/аудио/частицы/аниматор, `TreasureDatabase`/`ItemDrop`, AI/Behavior, `DamageManager` world update, `forEachMovingCollision`.
5. **Покрытие тестами**: добавить кейс `controlJump(true)` при `movementSuppressed=true` (убедиться, что `controlJump` сбрасывается и прыжка нет) и, при необходимости, документировать поведение `bounceFactor != 0` при нулевой скорости.

## Не проверено

- Исполняемая проверка: `blood check`, `blood test`, `blood lint`, `blood build --release` и preview-запуск не выполнялись по условиям задачи (read-only аудит).
- Часть A E220f (`impl1`: `StatSet`/`StatCollection`/`StatusEffectDatabase`, `impl2`: `StatusController` и их 30 тест-блоков) — вне зоны данного отчёта.
- Реальные данные ассетов Starbound (`.monstertype`, `/default_actor_movement.config`, `/default_movement.config`, `quests.config`) и интеграция `mv_*`/`stcv_*`/`mvc_*`/`amc_*`/`mon_*` с `WorldServer`/`DamageManager`.
- Файлы `game/StarObserverStream.hpp` и `game/StarLuaComponents.hpp` (отсутствуют по указанным в задании путям).
