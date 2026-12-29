# E220-T1 — orc-impl — r11 (E220g blockers from independent r1 verification)

**Verdict: WIP (implementation report).** All blockers from the two independent r1 verifier reports (items part: B1–B9; Npc/Humanoid part: B1–B3, D4, D5) are fixed in `main.blood` with one counterexample regression test per finding; independent re-verification (r2) has not run yet.

## Read

- Original: `game/interfaces/StarBeamItem.cpp:55-100`, `core/StarVector.hpp:300-320`, `core/StarMathCommon.hpp:20-35`, `game/StarGameTypes.hpp:158-170`, `game/items/StarTools.cpp:45-125,180-205,235-320,400-500,530-600,685-735`, `game/interfaces/StarToolUserItem.cpp:1-60`, `game/StarWiring.hpp:50-70`, `game/StarArmors.cpp:1-70`, `core/StarDirectives.cpp:50-75,145-245`, `game/StarItemDrop.cpp:40-135`, `game/StarGameTimers.cpp:115-150`, `core/StarColor.cpp:1-80,215-240,740-785`, `core/StarEncode.cpp:1-70`, `core/StarJsonExtra.cpp:200-235`, `core/StarJson.cpp:390-424,484-524`, `core/StarString.cpp:20-50,736-749,998-1035`, `core/StarBiMap.hpp:100-130,219-231`, `core/StarString.hpp:350-380`, `game/StarHumanoid.cpp:13-115,470-512,1715-1725`, `game/StarEmoteProcessor.cpp:1-60`, `game/StarSpeciesDatabase.cpp:160-180`, `game/StarNpcDatabase.cpp:60-115,215-250,296-360`, `game/StarNpc.cpp:840-855`, `game/StarQuestDescriptor.cpp:200-250`, `game/StarQuestDescriptor.hpp:100-130`.
- Blood: `main.blood` parts 3 (`94835-100822`), 2 (`100823-106054`), 1 (`106055-110617`), tests (`110618-116378`).
- Reports: `coord/reports/E220-T1--ver-e220g-items--r1.md`, `coord/reports/E220-T1--ver-e220g-npc-hum--r1.md`.

## Fixes per blocker

| Blocker | Fix in `main.blood` | Regression test |
|---|---|---|
| Items B1 — `BeamItem::update` dest math | TileGroup uses `std.f64.round(aim)` (half away from zero); Object uses `centerOfTile = floor(aim) + 0.5` (`tui_update_beam`) | `r2 blocker regressions`: TileGroup aim `(5.7,2.3)` → `(6,2)`, `(-2.5,-0.5)` → `(-3,-1)`; Object aim `(5.0,2.0)` → `(5.5,2.5)` |
| Items B2 — `WireTool::fire` | Gate `is_admin || in_tool_range`; fire on `wire_swing_result != 3` (Connect 0, Mismatch 1, Protected 2); no fire on Nothing 3; no connector/world → skip; uninitialized → `Not initialized in ToolUserItem::owner` | SwingResult 0/1/2 fire, 3 no fire, range false no fire, admin true fires, connector false no fire, dead owner error |
| Items B3 — tool fire gating | Added `is_admin || in_tool_range` gate to Harvesting, Tilling, BeamMining, PaintingBeam primary; `world_used`/`world_has` honored; uninitialized owner errors match C++ call order (`owner` for Harvesting/Tilling/Wire, `world` for BeamMining/PaintingBeam; MiningTool stays no-op via `initialized()`; PaintingBeam Alt branch cycles before owner checks) | Range false/admin true/world_used false/world_has false for all four tools; dead owner errors per tool; miner no-op; painter Alt cycles on dead owner |
| Items B4 — `ownerFullEnergy` Maybe error | Error text is `(InvalidMaybeAccessException)` | Owner with energy resource lacking max → error `(InvalidMaybeAccessException)` |
| Items B5 — net delta EOF text | `(EofException) Failed to read full buffer in readFull, eof reached.`; test expectation corrected | Empty and truncated delta streams assert the EofException text |
| Items B6 — `eg_color_from_json` | String branch delegates to `color_from_hex` (after stripping `#`, non-hex nibbles decode 0) / `color_from_name` (20 named colors, ASCII case-insensitive); errors `Improper size N for hex string '<rest>' in Color::hexToVec4B` and `Named color <name> not found`; removed unused `eg_hex_val`/`eg_hex_nibble` | `orange`, `White`, `clear`, `cornflowerblue`, `#zzzzzz`, `#zzz`, `#zz` error, `nope` error |
| Items B7 — armor Directives | Added `arm_directives_nonempty` (all `?`/empty = empty Directives); `arm_build` stores `""` for empty directives and `""` flip; `+` flip joins only when parsed directives non-empty; explicit `"?"` is replaced by `?` + color option; corrected d16a/d16c expectations | d16a `""`, d16b `?flipx`, d16c flip `+flipy`, d16d `?b`, d16e explicit `?` + `["a"]` → `?a`, `??` + `+flipy` → flip `+flipy`, `?flipx` + `+flipy` → `?flipxflipy` |
| Items B8 — `throwDrop` zero direction | Zero direction leaves fresh velocity `(0,0)`; test expectation corrected | `td1` asserts `vel_x == 0.0 && vel_y == 0.0` |
| Items B9 — `ItemDrop::diskStore` timers | New `idrop_epoch_json`: `{"lastEpochTime":null,"elapsedTime":<value>}` for `dropAge` and `ageItemsTimer` | Zero-state and `drop_age=1.25, age_items_timer=0.5` JSON shapes |
| Part 2 B1 — EnumMap case-insensitive | `hum_state_from_name`, `hum_emote_frame_base_from_name`, `hum_gender_from_name`, `hum_direction_from_name`, `hum_portrait_from_name`, E186 `humemote_from_name` use `ef_ci_eq` (ASCII A–Z fold) | Mixed-case helper tests, `humi_from_json({"gender":"FEMALE"})`, mixed-case emote binding, `makeDummy` direction `Right`, loadAnimation `Walk`/`Blabber`/`Head` keys, SpeciesDatabase `gender.name = "Male"`; corrected tests 113336/113338/114597/114600/114613 |
| Part 1 B2 — typed default getters on null | `npc_jget_str_def/bool_def/f64_def/uint_def/int_def/obj_def/arr_def` return the default when the key is present with explicit JSON `null`; untyped `npc_jget_def` and array-index getters unchanged | Direct helper checks for all 7 + untyped `npc_jget_def` returns Null; `npc_identity_from_json` null strings; `npc_item_desc_from_json` null count/parameters; generate with null `disableWornArmor`/`levelVariance`/`persistent`; `clientEntityMode:null`; `overrideNetPoly:null` |
| Part 1 B3 — `npc_json_to_color` | Delegates to `hum_json_to_color` (C++ `Color(String)` semantics) | `#ff0000`, `red`, `#ff0`, `#12345` error, `nope` error, identity color `red` |
| Part 1 D4 — JSON `statusControllerSettings` default | `npc_read_variant_core` takes `scs_json_default`; JSON path uses untyped `npc_jget_def(..., Null)`, generate/binary paths stay required | JSON variant read on config without key succeeds with `Null`; generate on same config fails `No such key in Json::get("statusControllerSettings")` |
| Part 1 D5 — `setOfferedQuests` raw | Documented raw JSON storage and deferred `QuestArcDescriptor::fromJson` parsing in the part 1 header comment and wiki; test no longer asserts a non-C++ `{"arc":"a"}` acceptance (uses valid string descriptor `"quest1"`) | Existing test updated + r2 block asserts `"quest1"` pass-through |

## Commands

| Command | Result |
|---|---|
| `blood check main.blood` | `ok: check`, exit 0 |
| `blood test --engine native main.blood -k 'bloodbound.E220g'` | 56/56 passed (55 prior + `r2 blocker regressions`) |
| `blood test --engine native main.blood` | 498/498 passed |
| `blood lint main.blood` | 0 `: error lint`, 32 448 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, 851 456 B, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 116 378 lines, SHA256 `1faa60fc099d7cd786a860ae4cdaf573ab2900e7716f4b3202f79d219c1d443a`.

## Deferred / risks

- Non-blocking r1 remarks remain deferred: `eg_j_arr_def` null handling for item pickupSounds/itemTags, bag out-of-range/throw differences, versioned wrapper error order, `idrop_new` clientEntityMode validation and idconfig defaults, owning_entity sentinel, armorwearer net flags, f32 rounding, part 1 directives all-`?` normalization, byte-vs-codepoint emote detection, invalid-enum fallbacks, `hum_str_replace` UTF-8, `scalenearest` prefix parsing, error-text models for UB/empty wrap.
- `QuestArcDescriptor::fromJson` parsing/serialization of `offeredQuests` stays deferred with the quest subsystem (raw JSON stored).

## Next step

Independent r2 verification of the three E220g parts (items; Npc; Humanoid/Species) on snapshot `1faa60fc…`; on ACCEPT close E220g and start E220h (world master/slave/net deltas).
