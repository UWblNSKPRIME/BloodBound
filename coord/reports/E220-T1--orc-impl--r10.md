# E220-T1 — orc-impl — r10 (E220g integration: Npc, Humanoid/Species, Items/ToolUser)

**Verdict: WIP (implementation report).** Three parallel IMP parts for E220g are integrated into `main.blood`; independent verification has not run yet.

## Read

- Original: `game/StarNpc.cpp/.hpp`, `game/StarNpcDatabase.cpp/.hpp`, `game/StarHumanoid.cpp/.hpp`, `game/StarSpeciesDatabase.cpp/.hpp`, `game/StarItemDescriptor.cpp`, `game/StarItem.cpp`, `game/StarItemBag.cpp`, `game/StarItemDatabase.cpp`, `game/interfaces/Star*Item.*`, `game/StarToolUser.cpp`, `game/StarArmorWearer.cpp`, `game/items/StarArmors.cpp`, `StarTools.cpp`, `StarCurrency.cpp`, `game/StarItemDrop.cpp`, `game/scripting/Star*LuaBindings.cpp`, `game/StarEmoteProcessor.cpp`, `game/StarEntitySplash.cpp`, `game/StarStatusTypes.cpp`, `game/StarSongbook.cpp`.
- Blood: `main.blood:94835-116189` (new parts + tests), `wiki/m15g-npc-humanoid-items.md`.
- Recon/reports: `%TEMP%/opencode/E220g/recon-npc.md`, `recon-humanoid.md`, `recon-items-tooluser.md`; `coord/reports/E220-T1--orc-impl--r9.md`.

## What changed

- Part 3 (items/ToolUser/armor/tools/currency/ItemDrop/Lua bindings/Npc item glue), part 2 (Humanoid + SpeciesDatabase), part 1 (Npc + NpcDatabase) appended to `main.blood` in dependency-neutral order (Blood allows forward references); tests appended after code.
- 55 new test blocks (`bloodbound.E220g ...`): 19 + 20 + 16.
- Line map: part 3 `94835-100845`, part 2 `100846-106077`, part 1 `106078-110649`; tests `110650-116189`.
- `main.blood`: 116 189 lines, SHA256 `0379dc5e82a50e8f9a74c4989b9ccce193bdbf7cc7efe47c6ccc1d1701e43fb4`.

## Comparison with the recon contracts

| Part | Impl report | Tests | Notes |
|---|---|---|---|
| 3 (items/ToolUser) | subagent 11: 6009 impl lines, 19 blocks | 19/19 in probe and 19/19 integrated | fixed `flua_call` fire-mode literals, `eg_bag_stack_items` count-0 normalization, `jsonToVec2F` errors, `tu_net_read_delta` descriptor/params rule |
| 2 (Humanoid/Species) | subagent 12: 5230 impl lines, 20 blocks | 20/20 in probe and 20/20 integrated | recon corrections: `humanoidAnimationTags` value replaces only `<directory>`; `renderPortrait` FullNude clears tags; render order `alt..., primary...`; emote byte-vs-codepoint E186 divergence kept |
| 1 (Npc/NpcDatabase) | subagent 13: 4570 impl lines, 16 blocks | 16/16 in probe (also 33/33 with tests2) and 16/16 integrated | recon corrections: `buildConfig` baseType override, `items` slot arrays, `dance_cooldown` after first tick, `replaceTags` uses `<name>`; names colliding with part 3 renamed (`npc_item_slot_set/get`, `npc_light_sources_all`, `npc_static_random_idx`, `npc_shared_tick`, `npcv_variant_err`) |

No name collisions between the three parts and `main.blood` (checked over `fn`/`struct`/`const`/`enum`).

## Commands

| Command | Result |
|---|---|
| `blood check main.blood` | `ok: check` |
| `blood test --engine native main.blood -k 'bloodbound.E220g'` | 55/55 passed |
| `blood test --engine native main.blood` | 497/497 passed |
| `blood lint main.blood` | 0 `: error lint`, 32 312 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, 851 456 B, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged vs E216p — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

## Independent recomputations

Part probes recomputed the C++ vectors independently (per IMP reports: 19/19, 20/20, 16/16 in isolated probes; 55/55 after integration). ORC did not re-derive vectors; that is the verifiers' job.

## Deferred / risks

- All three parts defer real Lua VM execution (callbacks logged with injected replies), asset loading, world/tile side effects, rendering, networking and physics; seams are listed in `wiki/m15g-npc-humanoid-items.md`.
- Part 1 net writes are a JSON packet model `{fromVersion, states}`, part 3 uses tuple vectors for DataStream; both are documented divergences to check at verification.
- The release binary SHA is unchanged because `main` does not reach the new value models (DCE), not because the code was dropped.

## Next step

Independent verification of the three parts (two verifiers: part 1 + part 2, part 3; or three), then close E220g on ACCEPT; next wave E220h (world master/slave/net deltas) per `coord/tasks.json` E220-T1.
