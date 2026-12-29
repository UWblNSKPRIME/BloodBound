# E220-T1 — ver-e220g-items — r1

**Verdict: REJECT.** E220g part 3 (`main.blood:94835-100845`: items, `ItemDescriptor`, `ItemBag`, `ItemDatabase`, `FireableItem`/`SwingableItem`/`BeamItem`, `ToolUser`, `ArmorWearer`/armor items, tools/currency, `ItemDrop`, Lua binding models, Npc item glue) compiles and its 19 test blocks pass, but independent comparison against OpenStarbound C++ finds two hard behavioral divergences in the tool/beam model: `BeamItem::update` computes `beam_dest` with `floor`/`floor(x+0.5)` instead of C++ `std::round`/`centerOfTile` (B1), and `WireTool::fire` inverts the `WireConnector::SwingResult` test and omits the admin/tool-range gate (B2). Additional divergences exist in tool fire gating (B3), error text (B4, B5), color parsing (B6), armor directives (B7), `ItemDrop::throwDrop` zero-direction velocity (B8), and `ItemDrop::diskStore` epoch timers (B9).

Verified snapshot: `main.blood` 116189 lines, SHA256 `0379dc5e82a50e8f9a74c4989b9ccce193bdbf7cc7efe47c6ccc1d1701e43fb4` (matches task). Checked part 3 code `94835-100845` and its 19 test blocks `110650-112741`. Independent counterexample vectors were derived from C++ and Blood source comparison; they were not executed as new Blood test files because the verifier was permitted to write only this report.

## Read

- **Blood (`main.blood`)**: `94835-100845` (part 3: descriptor/item/bag/itemdb, fireable/swingable/beam/ToolUser, armor/armorwearer, tools/currency, ItemDrop, Lua binding models, Npc item glue), tests `110650-112741` (19 `bloodbound.E220g` blocks: descriptor spec and errors; descriptor ops json ds versioned; item constructor and instance values; item stack take consume; bag operations and quirks; bag condense fit stack; bag json diskstore stream; itemdb instantiate fallback; fireable swingable beam tui; tooluser tick branches; tooluser setItems disk net; tooluser hand queries; armor item fields; armorwearer slots status setup; tools durability currency; itemdrop creation; npc items config rng; npc set get destroy tick disk; lua bindings).
- **Original C++ (`OpenStarbound/source`)**: `game/StarItemDescriptor.cpp/.hpp`; `game/StarItem.cpp/.hpp`; `game/StarItemBag.cpp/.hpp`; `game/StarItemDatabase.cpp/.hpp`; `game/interfaces/StarFireableItem.cpp/.hpp`; `game/interfaces/StarSwingableItem.cpp/.hpp`; `game/interfaces/StarBeamItem.cpp`; `game/items/StarToolUserItem.cpp`; `game/items/StarTools.cpp`; `game/items/StarCurrency.cpp`; `game/items/StarArmors.cpp/.hpp`; `game/StarToolUser.cpp/.hpp`; `game/StarArmorWearer.cpp/.hpp`; `game/StarItemDrop.cpp/.hpp`; `game/scripting/StarItemLuaBindings.cpp`; `game/scripting/StarFireableItemLuaBindings.cpp`; `game/StarNpc.cpp` (item glue); `game/StarNpcDatabase.cpp` (items/variant sections); `core/StarJson.cpp/.hpp`; `core/StarJsonExtra.cpp`; `core/StarColor.cpp`; `core/StarEncode.cpp`; `core/StarDirectives.cpp/.hpp`; `core/StarImageProcessing.cpp`; `core/StarVersioningDatabase.cpp`; `core/StarGameTimers.cpp`; `core/StarStaticRandom.hpp`; `core/StarWiring.hpp`; `core/StarInventoryTypes.cpp`; `core/StarException_windows.cpp`; `core/StarMaybe.hpp`; `core/StarVector.hpp`; `core/StarMathCommon.hpp`; `core/StarGameTypes.hpp`; `core/StarNetElementBasicFields.hpp`; `core/StarIODevice.cpp`; `core/StarDataStream*.cpp/.hpp`; `game/StarMovementController.cpp/.hpp`.
- **Docs/reports**: `wiki/m15g-npc-humanoid-items.md`, `coord/reports/E220-T1--orc-impl--r10.md`, recon `/tmp/opencode/E220g/recon-items-tooluser.md`.

## Comparison

| Area | Original C++ | Blood | Result |
|---|---|---|---|
| `ItemDescriptor` parse (`String`/array/object/null), `parameters`/`data` fallback, count/uint casts, errors | `StarItemDescriptor.cpp:8-40`, `StarJson.cpp:334-338,396-399,485-493,1016-1036` | `94835-95020` | Matches, including Null count defaulting to 1 via `getInt(key,def)` `p && *p` and `["stone",-1]` wrapping to `u64::MAX` |
| `ItemDescriptor` ops (`singular`, `withCount`, `multiply`, `applyParameters`, `matches`, `toJson`, `diskStore`, ds stream, versioned upgrade) | `StarItemDescriptor.cpp:42-160`, `StarVersioningDatabase.cpp:97-100,189-209,272-292` | `95020-95270` | Matches; `eg_desc_load_store` unregistered `"Item"` error order differs (deferred note) |
| `Item` ctor defaults/overrides, `instanceValue*`, `setInstanceValue`, `instanceValues`, `stackableWith`, `stackWith`, `consume`, `take`, `price`, `pickupSound`, `itemTags` | `StarItem.cpp:11-75,81-197,279-301` | `95900-96550` | Matches; `eg_j_arr_def` treats explicit JSON `null` as missing for `pickupSounds`/`itemTags` (deferred) |
| `ItemBag` add/take/swap/consume/put/available/condense/fit/resize/clear/cleanup/at/takeAll/stackItems/json/ds | `StarItemBag.cpp:14-360`, `StarItemBag.hpp` | `98100-98480` | Matches on tested vectors; out-of-range `setItem`/`putItems` return instead of throw, `resize` 4096-step cap, `stackItems` count 0 cleanup differ (deferred) |
| `ItemDatabase` load/instantiate/fallback PGI/unwrap/rebuild/`loadItem`/diskLoad | `StarItemDatabase.cpp:14-786` | `98480-98720` | Matches |
| `FireableItem` params/init/fire/endFire/update/triggerCooldown/windup/fireableParam; `SwingableItem` params/`getAngle` | `StarFireableItem.cpp:10-270`, `StarSwingableItem.cpp:1-55` | `95900-96100`, `97500-97640` | Matches (cooldown f32 rounding and script parse timing are minor deferred notes) |
| `BeamItem` init/update/getAngle/drawables/range | `StarBeamItem.cpp:14-130`, `StarGameTypes.hpp:164-167`, `StarVector.hpp:305-313` | `97640-97695` | **B1 divergence**: TileGroup uses `floor` instead of `round`; Object uses `floor(x+0.5)` instead of `centerOfTile = floor(x)+0.5` |
| `ToolUser` tick/fire branches/init/uninit/setItems/suppress/diskStore/diskLoad/hand queries/net elements/readDelta/beamGunRadius | `StarToolUser.cpp:30-840`, `StarTools.cpp:184-735` | `97100-99560` | **B2 divergence** in WireTool fire; **B3** missing `is_admin || in_tool_range` gates in 4 tools; **B4/B5** wrong error text; otherwise matches |
| `ArmorItem` fields/status effects/directives/colorOptions/mask/frames; `ArmorWearer` slots/setItem/setupHumanoid/statusEffects/effects/diskStore/diskLoad/reset | `StarArmors.cpp:20-160`, `StarArmorWearer.cpp:31-212`, `StarDirectives.cpp:145-239` | `96540-97100`, `99600-99940` | **B7 divergence** in `Directives` `+` flip and `"?"` emptiness; other fields/slots/effects/setup match |
| `MiningTool`/`HarvestingTool`/`TillingTool`/`BeamMiningTool`/`PaintingBeamTool`/`Flashlight`/`WireTool` durability, scaleRate, colors, light sources; `CurrencyItem` | `StarTools.cpp:13-735`, `StarCurrency.cpp:7-42` | `96700-97100`, `97750-97900` | Matches except B2/B3; `colorNumbers`/`lightColor` use B6 color parser |
| `ItemDrop` ctor/createRandomizedDrop/throwDrop/canTake/take/takeBy/diskStore/age timers | `StarItemDrop.cpp:19-135,415-447`, `StarGameTimers.cpp:119-145` | `99940-100103` | **B8** zero-direction velocity; **B9** EpochTimer JSON; defaults/clientEntityMode validation deferred |
| Npc item glue (`setItemSlot`, `getItemSlot`, `initItems`, `destroy` drop plan, `diskStore`/`diskLoad` fragments, `tickShared`, `damageSources`, `lightSources`, variant items JSON/RNG, `staticRandomFrom`) | `StarNpc.cpp`, `StarNpcDatabase.cpp:102-174,275-359` | `100360-100845` | Matches; `matchColorIndices` read ordering and non-object `touchDamage` error deferred |
| Lua binding models (`Item` 25 callbacks, `FireableItem` 16 callbacks) | `StarItemLuaBindings.cpp:1-246`, `StarFireableItemLuaBindings.cpp:1-168` | `100105-100360` | Matches except **B4** `ownerFullEnergy` Maybe error text; drawables/pickupQuestTemplates return `[]` documented deferred |

## Independent recomputations

Expected values below are hand-derived from the cited C++ lines. "Blood actual" is the passing assertion in the named `bloodbound.E220g` test (all 55 E220g blocks passed in the recorded run), or the Blood source expression for divergences.

| Group | Input | Expected from C++ (hand recompute) | Blood actual | Method |
|---|---|---|---|---|
| Descriptor | `["stone",7,{"a":1}]` | name `stone`, count 7, params `{"a":1}` (`StarItemDescriptor.cpp:17-20`) | same (`110756-110757`) | C++ source + passing assert |
| Descriptor | `["stone",null]` | array `getInt(1,1)`: element exists and is Null, `p->toInt()` throws `Improper conversion to int from null` (`StarJson.cpp:396-399`, `334-338`) | same error (`110758`) | C++ source + passing assert |
| Descriptor | `{"name":"stone","count":null}` | `getInt("count",1)`: `p && *p` false for Null → default 1 (`StarJson.cpp:485-493`, `StarJson.hpp:244-247`) | count 1, ok (`110785`) | C++ source + passing assert |
| Descriptor | `["stone",-1]` | `getInt(1,1)` = int64 -1 → `m_count` uint64_t = 18446744073709551615 (`StarItemDescriptor.cpp:19`) | same (`110765`) | C++ source + passing assert |
| Item/Bag/DB | stone70 + stone50 `stackWith` | `couldStack = min(100-70,50)=30`; self 100, other 20; second call 0 → false (`StarItem.cpp:97-115`) | 100/20 true, then false (`110923-110926`) | C++ source + passing assert |
| Item/Bag/DB | overfilled count 150, `take(120)` | `takeCount=120`; original `m_count=30`; clone `setCount(120)` clamps to maxStack 100 → 100 (`StarItem.cpp:134-148,81-87`) | original 30, taken 100 (`110943-110945`) | C++ source + passing assert |
| Item/Bag/DB | bag `[70,70,30]` resize to 1 | takeLast 30 stacks into slot0→100; next takeLast 70 cannot fit → lost `[70]`; result `[100]` (`StarItemBag.cpp:44-56,264-283`) | `[100]`, lost 70 (`111086-111088`) | C++ source + passing assert |
| Item/Bag/DB | instantiate `["ghost",1,{"a":1}]` | fallback `perfectlygenericitem`; log `Could not instantiate item '[ghost, 1, {"a":1}]'. Key 'ghost' not found in Map::get()`; `genericItemStorage={"name":"ghost","parameters":{"a":1}}` (`StarItemDatabase.cpp`) | same (`111308-111315`) | C++ source + passing assert |
| Fireable/Swing/Beam | cgun windup 0.5, fireTime 1.0, fire(Primary,edge) | cooldown = 1.0-0.5 = 0.5; `fireTimer = windup+cooldown = 1.0`; `fireWhenReady/startWhenReady=true` (`StarFireableItem.cpp:87-103,251-267`) | fire_timer 1.0, mode Primary (`111386-111388`) | C++ source + passing assert |
| Fireable/Swing/Beam | cgun update 0.25 after fire | timeFiring 0.25; fireTimer 0.75; `startTriggered` invoked; `fireTriggered` not yet since 0.75 > cooldown 0.5 (`StarFireableItem.cpp:165-204`) | 0.25/0.75, startTriggered present, fireTriggered absent (`111389-111391`) | C++ source + passing assert |
| Fireable/Swing/Beam | miner ready, `getAngle(0)` | ready → `-pi/2 ≈ -1.5707963`; coolingDown without `coolingDownAngle` → `-pi/2` (`StarSwingableItem.cpp:27-48`) | both ≈ `-1.5707963` (`111378-111383`) | C++ source + passing assert |
| Fireable/Swing/Beam | wire BeamItem, aim (5,2), pos (0,0), facing right | origin (0,0); Wire dest = (5,2); ctrl2 = dest*0.5 = (2.5,1.0); ctrl1 = (5,2)*0.5*0.5 = (1.25,0.5) (`StarBeamItem.cpp:63-96`) | dest (5,2), ctrl1 (1.25,0.5), ctrl2 (2.5,1.0) (`111456-111460`) | C++ source + passing assert |
| Fireable/Swing/Beam | BeamMiningTool (Object end), aim (5.0,2.0), pos (0,0) | `centerOfTile = floor(aim)+0.5 = (5.5,2.5)`; dest = (5.5,2.5) (`StarBeamItem.cpp:73-74`, `StarGameTypes.hpp:164-167`) | `(aim+0.5).floor() = (5,2)`; dest (5.0,2.0) (`97654-97657`) | C++ vs Blood source comparison (**B1**) |
| Fireable/Swing/Beam | BeamItem TileGroup, aim (5.7,2.3), pos (0,0) | `aimPosition().round()` = `std::round` half away from zero = (6,2); dest (6,2) (`StarVector.hpp:305-313`, `StarMathCommon.hpp:28`, `StarBeamItem.cpp:69-70`) | `floor` = (5,2); dest (5,2) (`97645-97649`) | C++ vs Blood source comparison (**B1**) |
| ToolUser/Armor | cgun one-handed beginPrimaryFire + tick 0.1 | update(Primary) then fire(Primary, edge=true) → fire_timer 1.0, mode Primary, attemptedFire log (`StarToolUser.cpp:373-455`) | fire_timer 1.0, mode Primary, attemptedFire (`111480-111485`) | C++ source + passing assert |
| ToolUser/Armor | setItems(ctwo two-handed, shield) from cgun/cgun2 | two-handed drops alt; old primary differs → fire flags cleared; init primary triggers cooldown → fire_timer 0.5 (`StarToolUser.cpp:558-610,768-789`) | alt None, flags false, fire_timer 0.5, init/triggerCooldown logs (`111586-111590`) | C++ source + passing assert |
| ToolUser/Armor | new ArmorWearer | 20 slots; slots 4..19 cosmetic; names head/chest/legs/back/headCosmetic..cosmetic12; disk keys headItem..cosmetic12Item (`StarArmorWearer.cpp:156-197`, `StarInventoryTypes.cpp`) | same (`111878-111890`) | C++ source + passing assert |
| ToolUser/Armor | head slot0 statusEffects [protection], cosmetic [health], visible | `statusEffects(true)` = cosmetic only = 1; `statusEffects(false)` = status + cosmetic = 2 (`StarArmorWearer.cpp:199-212`) | 1 and 2 (`111945-111947`) | C++ source + passing assert |
| ToolUser/Armor | no directives/colorOptions, flipDirectives `+flipy` | `Directives("?")` parses to empty → `stringPtr()` null → `m_flipDirectives = Directives("+flipy")` → buildString `+flipy` (`StarArmors.cpp:29-45`, `StarDirectives.cpp:145-176,204-217`) | `?flipy` (`111846-111848`, code `96585-96594`) | C++ vs Blood source comparison (**B7**) |
| ToolUser/Armor | explicit directives `?`, colorOptions `["a"]`, colorIndex 0 | `Directives("?")` empty → operator bool false → replaced `?` + `a` = `?a` (`StarArmors.cpp:29-35`, `StarDirectives.cpp:233-239`) | raw len 1 → stays `?` (`96569`) | C++ vs Blood source comparison (**B7**) |
| Tools/Currency | miner durability 10, durabilityHit 2.5 | `clamp(1 - 2.5/10, 0, 1) = 0.75` (`StarTools.cpp:130-133`) | 0.75 (`112050`) | C++ source + passing assert |
| Tools/Currency | miner_over durabilityHit 20, changeDurability(-5) | hit clamp(15,0,10)=10 → status 0; not repairable → consume(1) count 0 + break sound (`StarTools.cpp:141-147`) | count 0, one `sound:` (`112058-112060`) | C++ source + passing assert |
| Tools/Currency | beamer2 scaleRate 2; beamer3 scaleRate `"2"` | 4/2=2, 0.15/2=0.075; string not Float-convertible → unchanged 4, 0.15 (`StarTools.cpp:326-346`) | 2 / ≈0.075 and 4 / 0.15 (`112068-112078`) | C++ source + passing assert |
| Tools/Currency | pixel value 10: count 100, 101, 10001 | totalValue 1000; count≤100 small `a`; 101≤medium(10000) medium missing → Item pickupSound; 10001>medium → large `big` (`StarCurrency.cpp:16-40`) | 1000, `a`, `pop`/`Empty container in randFrom`, `big` (`112101-112124`) | C++ source + passing assert |
| ItemDrop | angle 0, pos (10,20), dist 2, speed 10 | offset (2,0); pos (10+2/8,20)=(10.25,20); vel (20,0); eternal false; mode Available (`StarItemDrop.cpp:19-33`) | same (`112179-112181`) | C++ source + passing assert |
| ItemDrop | angle 0.125 (pi/4), dist 2, speed 10 | offset ≈(1.41421356,1.41421356); pos ≈(10.1767767,20.1767767); vel ≈(14.1421356,14.1421356) (`StarItemDrop.cpp:26-29`) | matches within asserted bounds (`112183-112186`) | C++ source + passing assert |
| ItemDrop | throwDrop item, pos (1,2), vel (3,4), direction (0,0) | `if (direction != Vec2F())` false → `setVelocity` skipped → velocity stays NetElement initial (0,0) (`StarItemDrop.cpp:46-61`, `StarNetElementBasicFields.hpp:56`) | vel (3,4) (`100042-100047`, test `112209-112213`) | C++ vs Blood source comparison (**B8**) |
| ItemDrop | diskStore `dropAge`/`ageItemsTimer` | `EpochTimer::toJson()` = `{"lastEpochTime": null, "elapsedTime": 0.0}` (`StarItemDrop.cpp:119-129`, `StarGameTimers.cpp:125-128`) | plain `0.0` (`100100-100101`) | C++ vs Blood source comparison (**B9**) |
| Npc glue | levels `[[0,hat],[10,betterhat]]`, level 9/10/0/5 | last pair with level >= first element: 9→hat, 10→betterhat, 0→hat, 5→hat (`StarNpcDatabase.cpp:128-135`) | same (`112277-112283`) | C++ source + passing assert |
| Npc glue | override/species/default selection | override wins; override null → species; species null → default; empty/missing items → none (`StarNpcDatabase.cpp:122-125`) | s/h/d/none/none (`112285-112292`) | C++ source + passing assert |
| Npc glue | destroy drop plan: poolA, reply [sword], pos (10,20), angle 0 | log invoke:die, createTreasure:poolA:5, addEntity:drop:0; drop pos (10.25,20), vel (20,0), mode Available, eternal false (`StarNpc.cpp` destroy + `StarItemDrop.cpp:19-33`) | same (`112441-112451`) | C++ source + passing assert |
| Npc glue | init items two-handed primary + alt, both orders | two-handed primary drops alt; log order toolsInit, armor setup, loadConfig, setBodyHidden:false, setItemSlot:alt:true, setItemSlot:primary:true (25 entries) (`StarNpc.cpp` init) | same (`112407-112411`) | C++ source + passing assert |
| Npc glue | diskStore keys with variant items/armor/tools/dropPools | keys order npcVariant, armor, tools, dropPools; variant items only `primary`; armor headItem; tools primaryHandItem (`StarNpc.cpp` diskStore) | same (`112505-112517`) | C++ source + passing assert |
| Lua | stone70 item callbacks name/count/maxStack/empty | `stone`, 70, 100, false (`StarItemLuaBindings.cpp`) | same (`112582-112585`) | C++ source + passing assert |
| Lua | setCount(150) on stone70 (maxStack 100) | `m_count=min(150,100)=100`; returns `150-100=50` (`StarItem.cpp:81-87`) | count 100, return 50 (`112587-112588`) | C++ source + passing assert |
| Lua | consume(71)/consume(70) on stone70 | 71→false count 70; 70→true count 0 (`StarItem.cpp:125-132`) | same (`112590-112594`) | C++ source + passing assert |
| Lua | price stone3 (price 10) | `m_price * count = 10*3 = 30` (`StarItem.cpp:195-197`) | 30 (`112607`) | C++ source + passing assert |
| Lua | fire callback `"Alt"`, none, `"alt"`, `"Bogus"` | equalsIgnoreCase Alt→Alt; absent→Primary; lowercase alt→Alt; Bogus→`Invalid fire mode specified! Must be 'Primary' or 'Alt'` (`StarFireableItemLuaBindings.cpp:43-57`) | same (`112650-112660`) | C++ source + passing assert |
| Lua | ownerFullEnergy with no energy resource | `InvalidMaybeAccessException()` what() = `(InvalidMaybeAccessException)` (`StarMaybe.hpp:8,227`, `StarException_windows.cpp:170-187`) | `InvalidMaybeAccessException` without parens (`100283`) | C++ vs Blood source comparison (**B4**) |

## Commands

| Command | Result |
|---|---|
| snapshot verification (`main.blood` line count, SHA256) | 116189 lines; `0379dc5e82a50e8f9a74c4989b9ccce193bdbf7cc7efe47c6ccc1d1701e43fb4` matches task |
| `BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-cache'; PATH="/d/Apps/LLVM/bin:$PATH"; "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" check main.blood` (cwd `D:\Projects\BloodStarBound\BloodBound`) | `ok: check`, exit 0, 27.5 s |
| same env, `blood.exe test --engine native main.blood -k 'bloodbound.E220g'` | `ok listed=0 picked=55 executed=55 passed=55 failed=0 skipped=0 refused=0`, exit 0, 46.6 s |
| new counterexample Blood test files | not run: verifier allowed to write only this report; B1–B9 are static source comparisons with hand-recomputed C++ expectations |

## Findings

**B1. `BeamItem::update` computes wrong `beam_dest` for TileGroup and Object end types.**
- Input: owner position `(0,0)`, aim `(5.7,2.3)`, end type TileGroup → expected `aimPosition().round()` = `(6,2)`, dest `(6,2)`; Blood uses `.floor()` = `(5,2)`, dest `(5,2)`.
- Input: owner position `(0,0)`, aim `(5.0,2.0)`, end type Object (used by `BeamMiningTool` and `PaintingBeamTool`, `beam_end_type_override=OBJECT`) → expected `centerOfTile(aim)` = `Vec2F(floor(aim)) + Vec2F::filled(0.5)` = `(5.5,2.5)`, dest `(5.5,2.5)`; Blood uses `(aim+0.5).floor()` = `(5,2)`, dest `(5.0,2.0)`.
- Original: `game/interfaces/StarBeamItem.cpp:69-74`; `core/StarVector.hpp:305-313`; `core/StarMathCommon.hpp:28` (`using std::round`); `game/StarGameTypes.hpp:164-167`.
- Blood: `main.blood:97645-97658` (TileGroup at `97645-97649`, Object at `97653-97657`).
- Coverage gap: the beam test (`111348-111470`) only exercises the Wire branch (`111456-111460`), so both errors are undetected.

**B2. `WireTool::fire` inverts `SwingResult` and omits `isAdmin() || inToolRange()`.**
- Input: initialized owner with `wire_connector_present=true`, `wire_swing_result=0` (Connect), `is_admin=false`, `in_tool_range=true`, ready wire item → expected C++ fires (`Connect` branch: strike sound + `FireableItem::fire`), Blood condition `wire_swing_result != 0` is false → does not fire.
- Input: same but `wire_swing_result=3` (Nothing) → expected C++ does not fire; Blood `3 != 0` is true → fires.
- Input: `wire_swing_result=1` (Mismatch) or `2` (Protected), `is_admin=false`, `in_tool_range=false` → expected C++ does not fire (gate fails); Blood fires because `is_admin/in_tool_range` is not checked.
- Original: `game/items/StarTools.cpp:295-316`; enum `game/StarWiring.hpp:55-60` (`Connect=0, Mismatch=1, Protected=2, Nothing=3`).
- Blood: `main.blood:97800-97805` (`owner.wire_swing_result != 0i64`); `wire_swing_result` defaults to 0 at `97194`, tests never set it or call `tui_fire` on wire.

**B3. Missing `isAdmin() || inToolRange()` gating (and uninitialized-owner error behavior) in four tool fire paths.**
- Input: owner with `has_owner=true`, `world_used=true`, `is_admin=false`, `in_tool_range=false`, ready tool → expected C++ does not call `FireableItem::fire`; Blood calls `tui_fire_base` for `HARVESTINGTOOL` (`97786-97791`), `TILLINGTOOL` (`97793-97798`), `BEAMMININGTOOL` (`97807-97812`), `PAINTINGBEAMTOOL` primary (`97830-97834`). Only `MININGTOOL` checks the gate (`97771`).
- Original: `game/items/StarTools.cpp:184-201` (Harvesting), `538-583` (Tilling), `407-498` (BeamMining), `693-729` (PaintingBeam primary).
- Also C++ calls `owner()`/`world()` which throw `Not initialized in ToolUserItem::owner`/`::world` when uninitialized; Blood silently skips via `has_owner`/`world_has`. NPC contexts always have `inToolRange()==true`, `isAdmin()==false`, so this matters for injected `TuOwner` flags and tool contract fidelity.

**B4. `ownerFullEnergy` returns wrong `InvalidMaybeAccessException` text.**
- Input: initialized tool user whose status controller has no energy resource (`Maybe` Nothing) → C++ `InvalidMaybeAccessException().what()` is `(InvalidMaybeAccessException)` (type name wrapped in parentheses by `StarException::what()`); Blood returns `InvalidMaybeAccessException` without parentheses.
- Original: `core/StarMaybe.hpp:8,227`; `core/StarException_windows.cpp:170-187`; `game/scripting/StarFireableItemLuaBindings.cpp:142-144`.
- Blood: `main.blood:100281-100284`.

**B5. `tu_net_read_delta` invents a non-C++ EOF error string.**
- Input: empty or truncated `NetItem` delta byte stream → C++ `ds.read<uint8_t>()` reads via `readFull` and throws `EofException` with what() `(EofException) Failed to read full buffer in readFull, eof reached.`; Blood returns `Unexpected end of stream in NetItem::readNetDelta`.
- Original: `game/StarToolUser.cpp:696-729`; `core/StarIODevice.cpp:19-29`; `core/StarDataStreamDevices.cpp:40,126,176`.
- Blood: `main.blood:99543-99544`; test `111729` asserts the invented text.

**B6. `eg_color_from_json` supports only 5 case-sensitive named colors and rejects invalid hex nibbles.**
- Input: `"orange"`, `"White"`, `"clear"`, `"cornflowerblue"` → C++ `NamedColors` has 20 case-insensitive entries (`red, orange, yellow, green, blue, indigo, violet, black, white, magenta, darkmagenta, cyan, darkcyan, cornflowerblue, gray, lightgray, darkgray, darkgreen, pink, clear`) and resolves them; Blood supports only `white/black/red/green/blue`, case-sensitive, and returns `Named color <x> not found`.
- Input: `"#zz"` (or `"#12zz34"`) → C++ `hexDecode`/`nibbleDecode` silently treat non-hex characters as 0; Blood returns `Improper size N for hex string '...' in Color::hexToVec4B`.
- Original: `core/StarColor.cpp:30-51,220-231,310-312,749-774`; `core/StarEncode.cpp:17-64`.
- Blood: `main.blood:95346-95427` (`eg_color_from_json`, named checks `95413-95417`, hex `95375-95411`); used by `Flashlight` lightColor (`96950`) and `PaintingBeamTool` colorNumbers (`97029`).

**B7. Armor `Directives` `+` flip and `"?"` emptiness modeled on raw string length instead of parsed directives.**
- Input: item with no `directives`/`colorOptions` (default `[""]`) and `flipDirectives: "+flipy"` → C++ `m_directives = Directives("?" + "")` parses to empty; `m_directives.stringPtr()` is null; `m_flipDirectives = Directives("+flipy")`; `directives(true)` builds `+flipy`. Blood checks raw `a.directives.len() > 0` (`"?"`), prepends, and returns `?flipy` (asserted at `111846-111848`).
- Input: explicit `directives: "?"`, `colorOptions: ["a"]`, `colorIndex: 0` → C++ `Directives("?")` is empty (`operator bool` false) → replaced with `?` + `a` = `?a`; Blood raw length is 1 → keeps `?`.
- Original: `game/items/StarArmors.cpp:29-45`; `core/StarDirectives.cpp:145-176,204-217,233-239`.
- Blood: `main.blood:96569,96585-96594,96650`.

**B8. `ItemDrop::throwDrop` with zero direction sets passed velocity instead of leaving velocity zero.**
- Input: item sword, pos `(1,2)`, velocity `(3,4)`, direction `(0,0)` → C++ skips `setVelocity` because `direction == Vec2F()`; fresh `MovementController` velocity is `(0,0)` (NetElement values default `T()`); Blood sets `vel=(3,4)`. Test `112209-112213` asserts `3,4`.
- Original: `game/StarItemDrop.cpp:46-61`; `game/StarMovementController.cpp:170-182,265-267`; `core/StarNetElementBasicFields.hpp:56`.
- Blood: `main.blood:100042-100047`.

**B9. `ItemDrop::diskStore` writes `dropAge`/`ageItemsTimer` as plain numbers instead of `EpochTimer` objects.**
- Input: any ItemDrop state → C++ writes `{"lastEpochTime": null, "elapsedTime": 0.0}` (or elapsed value); Blood writes `0.0`/plain f64. C++ disk ctor expects `EpochTimer(diskStore.get("dropAge"))` with `elapsedTime` key.
- Original: `game/StarItemDrop.cpp:88-101,119-129`; `game/StarGameTimers.cpp:119-128`.
- Blood: `main.blood:100093-100102`; test `112236` checks only key names, not values.

## Deferred / risks

- `eg_j_arr_def` treats explicit JSON `null` as missing for `pickupSounds`/`itemTags`; C++ `Item::m_config.get("pickupSounds", JsonArray{})` returns Null when present-null, and `jsonToStringSet(Null)` throws `Improper conversion to JsonArray from null` (`main.blood:95041-95048` vs `StarItem.cpp:58,283`).
- `eg_bag_put_items` out-of-range pos returns items instead of throwing; `eg_bag_set_item` out-of-range returns false instead of throwing; `eg_bag_resize` 4096-step guard truncates shrink >4096 slots; `eg_bag_stack_items` count 0 cleans the bag where C++ returns immediately (`main.blood:98120-98190,98303` vs `StarItemBag.cpp:44-56,108-133,285-304`; C++ `at()` throws `out of range list::at(N)`).
- `eg_desc_load_store` unregistered `"Item"`: C++ `versionedJsonCurrent` throws MapException `Key 'Item' not found in Map::get()` before `updateVersionedJson`'s unregistered-identifier error; Blood returns the latter (`main.blood:95255-95258`).
- `idrop_new` ignores `toString` errors and unknown `ClientEntityMode` validation; C++ `ClientEntityModeNames.getLeft` throws `Key 'bogus' not found in Map::get()` (`main.blood:99962-99972` vs `StarItemDrop.cpp:85`). `idrop_create_randomized_drop`/`idrop_throw_drop` default missing `idconfig` keys to `2.0/10.0/20.0/0.1` instead of C++ `getFloat` throwing `No such key in Json::get(...)` (`main.blood:99992-99995,100032-100035`).
- `ItemDrop` uses `owning_entity = -1` as NullEntityId sentinel; C++ `NullEntityId = 0` (`core/StarGameTypes.hpp:121`), so serialized/observable owning entity differs.
- `Item::take`/`ItemDrop::take`/`takeBy` clamping returned count to maxStack (Blood models the C++ quirk; only observable for overfilled items).
- `aw_net_load` updates `needs_store`/`needs_sync` only when `lr.changed`; C++ `needsStore |= needsSync |= changed` (`main.blood:99880-99900`).
- `FireableItem` default cooldown subtraction not f32-rounded when `cooldown` key absent (`main.blood:95923-95925`); scripts parsed at construction vs `init` (`95947-95954`); `tu_net_elements_store` `primary_time_firing_net` not f32-rounded (`99466`).
- `Color` components stored as f64 vs C++ f32 (`eg_color_from_json`); `star_json` map ordering is insertion order vs C++ `StringMap` HashMap (documented).
- `npcv_items_from_config` reads `matchColorIndices` after RNG draws; C++ reads it before the loop (`main.blood:100417` vs `StarNpcDatabase.cpp:136-137`) — affects only invalid-config error/RNG ordering. Npc `touchDamageConfig` non-object `contains` error and `outputException` cause chain not modeled.
- `ArmorWearer::setupHumanoid` `movement_parameters_changed=false` when `!anyNeedsSync` is a documented UB divergence; `Item` drawables/`pickupQuestTemplates` return `[]` documented deferred.
- Tests do not cover: BeamItem TileGroup/Object dest, WireTool `tui_fire` SwingResult values, non-mining tool range gating, `ownerFullEnergy` missing-resource error, truncated net delta EOF text, named colors beyond 5/hex invalid nibbles, armor `"?"`/flip `+` edge cases, throwDrop zero direction, ItemDrop epoch timer JSON.

## Next step

Fix B1–B9 in `main.blood`, add minimal counterexample tests for each (especially BeamMiningTool/PaintingBeamTool Object and TileGroup dest, WireTool SwingResult 0/1/2/3 with admin/range, non-mining tool fire gating, ownerFullEnergy Maybe error, truncated net delta, color names/hex, armor directives, throwDrop zero direction, ItemDrop diskStore EpochTimer), then run `blood check main.blood` and `blood test --engine native main.blood -k 'bloodbound.E220g'` and submit r2 for independent verification.
