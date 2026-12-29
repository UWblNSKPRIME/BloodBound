# E220g / M15g — Humanoid, SpeciesDatabase, Items, ToolUser, Npc value core

Status: **implemented, awaiting independent verification** (ORC integration r10, 2026-12-29). Three disjoint parts written in parallel by IMP subagents (recon inputs in `%TEMP%/opencode/E220g/recon-*.md`) and appended to `main.blood` by ORC.

Originals: `game/StarHumanoid.cpp/.hpp`, `game/StarSpeciesDatabase.cpp/.hpp`, `game/StarItemDescriptor.cpp/.hpp`, `game/StarItem.cpp/.hpp`, `game/StarItemBag.cpp/.hpp`, `game/interfaces/Star*Item.hpp/.cpp`, `game/StarToolUser.cpp/.hpp`, `game/StarArmorWearer.cpp/.hpp`, `game/items/StarArmors.cpp`, `StarTools.cpp`, `StarCurrency.cpp`, `game/StarItemDrop.cpp/.hpp`, `game/StarItemDatabase.cpp/.hpp` (instantiation/load), `game/StarNpc.cpp/.hpp`, `game/StarNpcDatabase.cpp/.hpp`, `game/StarEmoteProcessor.cpp`, `game/StarEntitySplash.cpp`, `game/StarStatusTypes.cpp`, `game/StarSongbook.cpp`, `game/scripting/Star*LuaBindings.cpp`.

## Line map (`main.blood`, 116 189 lines)

| Part | Code | Tests |
|---|---|---|
| Part 3 — items, ToolUser, armor, tools, currency, ItemDrop, Lua bindings, Npc item glue (`eg_*`, `arm_*`, `tool_*`, `cur_*`, `tui_*`, `tu_*`, `aw_*`, `idrop_*`, `ilua_*`, `flua_*`, `npcv_*`, `NpcItemState`) | `94835-100845` | `110650-112741` (19 blocks) |
| Part 2 — Humanoid + SpeciesDatabase (`hum_*`, `humi_*`, `humtime_*`, `spdb_*`, `Hum*`, `Spdb*`) | `100846-106077` | `112742-114768` (20 blocks) |
| Part 1 — Npc + NpcDatabase (`npc_*`, `npcdb_*`, `npcv_*`, `Npc*`) | `106078-110649` | `114769-116189` (16 blocks) |

## Semantics covered

- **Humanoid** (`StarHumanoid.cpp:13-2574`): enums/names, personality, `HumIdentity` JSON + datastream, timing sequences, `loadConfig`/`loadAnimation`/`setHumanoidParameters`, identity tags (`<slot>`, `<directory>`, flipped quirks), wearables and refresh order, state/emote/dance/hand setters, `animate`/`resetAnimation`, bob/hand/head offsets, `render`/`renderPortrait`/`renderDummy` plans, particles, movement parameters, net humanoid store/load.
- **SpeciesDatabase** (`StarSpeciesDatabase.cpp`): species defs, colors/directives, humanoid config build, `createHumanoid`, `generateHumanoid` RNG order, name generator seams, tooltips.
- **Items** (`StarItemDescriptor`, `StarItem`, `StarItemBag`, `StarItemDatabase` load): descriptors, instance values/parameters, bags, stack/take/consume, rarity/type names, disk/datastream forms, `ItemDatabase` instantiation and PGI fallback.
- **Armor/Tools/Currency**: `ArmorItem` fields/directives/color options/status effects, `MiningTool`/`HarvestingTool`/`TillingTool`/`WireTool`/`BeamMiningTool`/`PaintingBeamTool`/`Flashlight`, durability status, `CurrencyItem` types and pickup sounds.
- **ToolUser/Fireable/Swingable/Beam** (`StarToolUser.cpp`, `StarFireableItem.cpp`, `StarBeamItem.cpp`): init order, cooldown/windup/fire/endFire/update, beam curve and angles, frame timing, `setItems`/tick/status/hand queries, disk/net store/load, `NetItem` delta.
- **ArmorWearer / ItemDrop**: slots, setItem/cosmetic, status effects, `setupHumanoid` 20-slot order, disk/net; drop creation, throw, take, diskStore.
- **Lua bindings model**: item/fireable callbacks logged with args; script replies injected.
- **Npc/NpcDatabase**: type loading, config merge, variants, generate variant RNG/items, `Npc` ctor/init/update/tick/damage/destroy/interact/chat, net states, disk store/load, `NpcDatabase` diskLoadNpc/rebuilder/spawn, `setItemSlot`/`getItemSlot` glue, `npc_lua_*` callbacks.

## Deferred / Injected / Divergences

- **Deferred**: real Lua VM execution of entity callbacks (logged + injected replies), asset loading (species, humanoid configs, `.dance`, emotes, item DB json, status effects, name generator), ItemDrop physics/combine/update, world/tile side effects of tools, rendering/drawables/particles counts, TreasureDatabase/ItemDrop world, networking/delta engine, NameGenerator RNG.
- **Injected seams**: `NpcAssetSeam`, `NpcGenSeam`, `NpcFuncSeam`, `NpcItemSeam`, `NpcScriptSeam`, `NpcWorld`, `SpdbAssets`, `SpdbLuaCreate`, `HumDance`, `HumArmorView`, `EgAssets`, `TuiRt`/`TuiOwner`, `TreasureReply`.
- **Divergences noted by parts**: `f64` instead of `f32` except where a part pins f32; insertion-order maps; `npcv_*` shared name between parts resolved by prefixes (part 3 uses `npcv_*` for items variant config, part 1 renamed its own to `npcv_default`/`npcv_to_json`/`npcv_variant_err`); part 3 models `DataStream` as tuple vectors; part 1 models net writes as JSON packets `{fromVersion, states}`; emote byte-vs-codepoint divergence from E186 documented by test; part 2 keeps `render`/`renderPortrait` as draw plans.
- Recon corrections confirmed against C++ by the parts are recorded in the part headers (e.g. `buildConfig` baseType override, `items` config slot arrays, `dance_cooldown` after first tick, `replaceTags` uses `<name>`).

## Tests

55 blocks, all named `bloodbound.E220g ...`: 19 (items/ToolUser/etc.) + 20 (Humanoid/Species) + 16 (Npc/NpcDatabase).

## Gates (ORC, 2026-12-29)

| Gate | Result |
|---|---|
| `blood check main.blood` | `ok: check` |
| Targeted `-k 'bloodbound.E220g'` | 55/55 passed |
| Full `blood test --engine native main.blood` | 497/497 passed |
| `blood lint main.blood` | 0 `: error lint`, 32 312 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, 851 456 B, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged vs E216p — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 116 189 lines, SHA256 `0379dc5e82a50e8f9a74c4989b9ccce193bdbf7cc7efe47c6ccc1d1701e43fb4`. Report: `coord/reports/E220-T1--orc-impl--r10.md`.

## Verification

Pending: independent verifier(s) for the three parts (not the author), expected to recompute vectors against the C++ and run `blood check`/targeted tests. Verdict history will be appended here.
