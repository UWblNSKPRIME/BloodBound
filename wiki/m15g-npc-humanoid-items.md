# E220g / M15g — Humanoid, SpeciesDatabase, Items, ToolUser, Npc value core

Status: **CLOSED ACCEPT (2026-12-29)** — items part ACCEPT (ver-e220g-items r2), Npc/Humanoid part ACCEPT (ver-e220g-npc-hum r3, R1 fixed in r12) (ORC integration r10 2026-12-29; blocker fixes r11 2026-12-29; r12 R1 fix 2026-12-29). Three disjoint parts written in parallel by IMP subagents (recon inputs in `%TEMP%/opencode/E220g/recon-*.md`) and appended to `main.blood` by ORC. Independent r1 verification: items part REJECT (B1–B9), Npc/Humanoid part REJECT (part 2 B1; part 1 B2, B3; divergences D4, D5) — all fixed in r11 (report `coord/reports/E220-T1--orc-impl--r11.md`). r2 verdicts: items part ACCEPT, Npc/Humanoid part REJECT for part 1 only (R1: untyped `innateStatusEffects`/`dropPools` get sites over-applied `npc_jget_arr_def`) — fixed in r12 (report `coord/reports/E220-T1--orc-impl--r12.md`). r3 verdict: **ACCEPT** (report `coord/reports/E220-T1--ver-e220g-npc-hum--r3.md`) — R1 fix verified, 4 regression assertions discriminating via mutation probes, part 2/part 3 unchanged since `c4bdbee`, gates check ok / targeted 56/56 / full 498/498. E220g closed ACCEPT; next wave E220h.

Originals: `game/StarHumanoid.cpp/.hpp`, `game/StarSpeciesDatabase.cpp/.hpp`, `game/StarItemDescriptor.cpp/.hpp`, `game/StarItem.cpp/.hpp`, `game/StarItemBag.cpp/.hpp`, `game/interfaces/Star*Item.hpp/.cpp`, `game/StarToolUser.cpp/.hpp`, `game/StarArmorWearer.cpp/.hpp`, `game/items/StarArmors.cpp`, `StarTools.cpp`, `StarCurrency.cpp`, `game/StarItemDrop.cpp/.hpp`, `game/StarItemDatabase.cpp/.hpp` (instantiation/load), `game/StarNpc.cpp/.hpp`, `game/StarNpcDatabase.cpp/.hpp`, `game/StarEmoteProcessor.cpp`, `game/StarEntitySplash.cpp`, `game/StarStatusTypes.cpp`, `game/StarSongbook.cpp`, `game/scripting/Star*LuaBindings.cpp`, `game/StarQuestDescriptor.cpp/.hpp`.

## Line map (`main.blood`, 116 393 lines)

| Part | Code | Tests |
|---|---|---|
| Part 3 — items, ToolUser, armor, tools, currency, ItemDrop, Lua bindings, Npc item glue (`eg_*`, `arm_*`, `tool_*`, `cur_*`, `tui_*`, `tu_*`, `aw_*`, `idrop_*`, `ilua_*`, `flua_*`, `npcv_*`, `NpcItemState`) | `94835-100822` | `110618-112723` (19 blocks) |
| Part 2 — Humanoid + SpeciesDatabase (`hum_*`, `humi_*`, `humtime_*`, `spdb_*`, `Hum*`, `Spdb*`) | `100823-106054` | `112724-114750` (20 blocks) |
| Part 1 — Npc + NpcDatabase (`npc_*`, `npcdb_*`, `npcv_*`, `Npc*`) | `106055-110617` | `114751-116172` (16 blocks) |
| r2 blocker regressions (all three parts) + r12 R1 assertions | — | `116173-116393` (1 block) |

## Semantics covered

- **Humanoid** (`StarHumanoid.cpp:13-2574`): enums/names, personality, `HumIdentity` JSON + datastream, timing sequences, `loadConfig`/`loadAnimation`/`setHumanoidParameters`, identity tags (`<slot>`, `<directory>`, flipped quirks), wearables and refresh order, state/emote/dance/hand setters, `animate`/`resetAnimation`, bob/hand/head offsets, `render`/`renderPortrait`/`renderDummy` plans, particles, movement parameters, net humanoid store/load.
- **SpeciesDatabase** (`StarSpeciesDatabase.cpp`): species defs, colors/directives, humanoid config build, `createHumanoid`, `generateHumanoid` RNG order, name generator seams, tooltips.
- **Items** (`StarItemDescriptor`, `StarItem`, `StarItemBag`, `StarItemDatabase` load): descriptors, instance values/parameters, bags, stack/take/consume, rarity/type names, disk/datastream forms, `ItemDatabase` instantiation and PGI fallback.
- **Armor/Tools/Currency**: `ArmorItem` fields/directives/color options/status effects, `MiningTool`/`HarvestingTool`/`TillingTool`/`WireTool`/`BeamMiningTool`/`PaintingBeamTool`/`Flashlight`, durability status, `CurrencyItem` types and pickup sounds.
- **ToolUser/Fireable/Swingable/Beam** (`StarToolUser.cpp`, `StarFireableItem.cpp`, `StarBeamItem.cpp`): init order, cooldown/windup/fire/endFire/update, beam curve and angles, frame timing, `setItems`/tick/status/hand queries, disk/net store/load, `NetItem` delta.
- **ArmorWearer / ItemDrop**: slots, setItem/cosmetic, status effects, `setupHumanoid` 20-slot order, disk/net; drop creation, throw, take, diskStore.
- **Lua bindings model**: item/fireable callbacks logged with args; script replies injected.
- **Npc/NpcDatabase**: type loading, config merge, variants, generate variant RNG/items, `Npc` ctor/init/update/tick/damage/destroy/interact/chat, net states, disk store/load, `NpcDatabase` diskLoadNpc/rebuilder/spawn, `setItemSlot`/`getItemSlot` glue, `npc_lua_*` callbacks.

## r1 verification findings fixed in r11

| Finding | Fix |
|---|---|
| Items B1 `BeamItem::update` dest math | TileGroup `std::round` (half away from zero); Object `centerOfTile = floor + 0.5` |
| Items B2 `WireTool::fire` | `is_admin \|\| in_tool_range` gate; fire on SwingResult Connect/Mismatch/Protected (`!= Nothing 3`), not on Nothing; connector/world/uninitialized handling |
| Items B3 tool fire gating | `is_admin \|\| in_tool_range` added to Harvesting/Tilling/BeamMining/PaintingBeam primary; uninitialized owner errors match C++ `owner()`/`world()` call order; MiningTool no-op when uninitialized; PaintingBeam Alt cycles before owner checks |
| Items B4 `ownerFullEnergy` Maybe error | `(InvalidMaybeAccessException)` with parentheses |
| Items B5 net delta EOF text | `(EofException) Failed to read full buffer in readFull, eof reached.` |
| Items B6 `eg_color_from_json` | C++ `Color(String)`: 20 named colors ASCII case-insensitive, `#` hex 3/4/6/8 with non-hex nibbles → 0, error texts `Improper size N for hex string '<rest>' in Color::hexToVec4B` / `Named color <name> not found` |
| Items B7 armor Directives | All-`?`/empty parses to empty (`""`); explicit `"?"` replaced by `?` + color option; `+` flip joins only when parsed directives non-empty; flip raw string stored as built |
| Items B8 `ItemDrop::throwDrop` zero direction | Leaves velocity `(0,0)` (does not copy passed velocity) |
| Items B9 `ItemDrop::diskStore` timers | `dropAge`/`ageItemsTimer` are EpochTimer JSON objects `{"lastEpochTime":null,"elapsedTime":<value>}` |
| Part 2 B1 EnumMap lookups | ASCII case-insensitive (`ef_ci_eq`) for state/emote frame base/gender/direction/portrait names and E186 `humemote_from_name` (covers identity, loadAnimation keys, makeDummy direction, createHumanoid `gender.name`, EmoteProcessor bindings) |
| Part 1 B2 typed default getters | `npc_jget_*_def` return default on explicit JSON `null` (C++ `getX(key,def)`); untyped `npc_jget_def` and array-index getters unchanged |
| Part 1 B3 `npc_json_to_color` | Delegates to `hum_json_to_color` (`Color(String)` semantics) |
| Part 1 D4 JSON `statusControllerSettings` | JSON read path defaults to `Null`; generate/binary paths remain required |
| Part 1 D5 `setOfferedQuests` | Raw JSON storage documented in header/wiki; `QuestArcDescriptor::fromJson` parsing/serialization deferred with quest subsystem; test uses valid string descriptor `"quest1"` |

## r2 verification findings fixed in r12

| Finding | Fix |
|---|---|
| Part 1 R1 — untyped `innateStatusEffects` / `dropPools` get sites | `npcdb_innate_effects` uses untyped `npc_jget_def(..., npc_empty_arr())` + `mon_j_to_array` error propagation; generate and core read `dropPools` use untyped `npc_jget_def(..., npc_empty_arr())` so `npc_jto_string_list` throws `Improper conversion to JsonArray from null` on explicit `null` (C++ `StarNpcDatabase.cpp:111,161,250,261,336,347`). Typed `npc_jget_*_def` helpers keep null->default semantics. Four regression assertions added in the r2 block (`116380-116393`): generate + JSON read with `innateStatusEffects:null` and `dropPools:null`. |

## Deferred / Injected / Divergences

- **Deferred**: real Lua VM execution of entity callbacks (logged + injected replies), asset loading (species, humanoid configs, `.dance`, emotes, item DB json, status effects, name generator), ItemDrop physics/combine/update, world/tile side effects of tools, rendering/drawables/particles counts, TreasureDatabase/ItemDrop world, networking/delta engine, NameGenerator RNG, `QuestArcDescriptor::fromJson` parsing/serialization for `offeredQuests` (raw JSON stored).
- **Injected seams**: `NpcAssetSeam`, `NpcGenSeam`, `NpcFuncSeam`, `NpcItemSeam`, `NpcScriptSeam`, `NpcWorld`, `SpdbAssets`, `SpdbLuaCreate`, `HumDance`, `HumArmorView`, `EgAssets`, `TuiRt`/`TuOwner`, `TreasureReply`.
- **Divergences noted by parts**: `f64` instead of `f32` except where a part pins f32; insertion-order maps; `npcv_*` shared name between parts resolved by prefixes (part 3 uses `npcv_*` for items variant config, part 1 renamed its own to `npcv_default`/`npcv_to_json`/`npcv_variant_err`); part 3 models `DataStream` as tuple vectors; part 1 models net writes as JSON packets `{fromVersion, states}`; emote byte-vs-codepoint divergence from E186 documented by test; part 2 keeps `render`/`renderPortrait` as draw plans.
- **Non-blocking r2 remark**: no test for array-index getters on `null` elements (`npc_jget_arr_int_def([null],0,7)` / `npc_jget_arr_obj_def([null],0,{})`); code path unchanged, matches C++ `StarJson.cpp:390-424`.
- **Non-blocking r1 remarks still deferred**: `eg_j_arr_def` null handling for item `pickupSounds`/`itemTags`; bag out-of-range/throw differences; versioned wrapper error order; `idrop_new` clientEntityMode validation and idconfig defaults; `owning_entity` sentinel; `aw_net_load` flags; f32 rounding of cooldowns; part 1 directives all-`?` normalization; byte-vs-codepoint emote detection; invalid-enum fallbacks; `hum_str_replace` UTF-8; `scalenearest` prefix parsing; error-text models for UB/empty wrap.
- Recon corrections confirmed against C++ by the parts are recorded in the part headers (e.g. `buildConfig` baseType override, `items` config slot arrays, `dance_cooldown` after first tick, `replaceTags` uses `<name>`).

## Tests

56 blocks, all named `bloodbound.E220g ...`: 19 (items/ToolUser/etc.) + 20 (Humanoid/Species) + 16 (Npc/NpcDatabase) + 1 `r2 blocker regressions` (all r1 blockers with counterexample vectors + 4 r12 R1 assertions).

## Gates (ORC, 2026-12-29, r12)

| Gate | Result |
|---|---|
| `blood check main.blood` | `ok: check` |
| Targeted `-k 'bloodbound.E220g'` | 56/56 passed |
| Full `blood test --engine native main.blood` | 498/498 passed |
| `blood lint main.blood` | 0 `: error lint`, 32 463 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, 851 456 B, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged vs E216p — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 116 393 lines, SHA256 `c6232bee206a5388788694e843dc46d2e28be9115fa930060249886733b1aa28`. Reports: `coord/reports/E220-T1--orc-impl--r10.md`, `coord/reports/E220-T1--orc-impl--r11.md`, `coord/reports/E220-T1--orc-impl--r12.md`.

## Verification

- **r1** (snapshot 116 189 lines, SHA256 `0379dc5e…`): `coord/reports/E220-T1--ver-e220g-items--r1.md` — **REJECT** (B1–B9); `coord/reports/E220-T1--ver-e220g-npc-hum--r1.md` — **REJECT** (part 2 B1; part 1 B2, B3, D4, D5).
- **r2** (snapshot `1faa60fc…`): `coord/reports/E220-T1--ver-e220g-items--r2.md` — **ACCEPT** (items B1–B9 fixed, 26/26 counterexample tests fail on `ba33319`, pass on `c4bdbee`); `coord/reports/E220-T1--ver-e220g-npc-hum--r2.md` — **REJECT part 1 only (R1)**, part 2 B1 and part 1 B2/B3/D4/D5 verified fixed. R1 fixed in r12 (snapshot `c6232bee…`).
- **r3** (snapshot `c6232bee…`): `coord/reports/E220-T1--ver-e220g-npc-hum--r3.md` — **ACCEPT**. R1 fix matches C++ untyped `get(key, JsonArray())` semantics at generate/JSON read/binary read; typed helpers, untyped `npc_jget_def` and array-index getters keep C++ contracts; four new assertions fail on r11 mutation probes and pass on `3f474dc`; part 3/part 2 code and old tests unchanged since `c4bdbee`; gates check ok, targeted 56/56, full 498/498, lint 0 errors (32 463 warnings), preview OK 102 sources. Non-blocking: binary-read dedicated assertion and array-index-null tests still absent; prior deferrals stand. **E220g closed ACCEPT.**
