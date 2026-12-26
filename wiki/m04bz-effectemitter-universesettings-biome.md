# E194/M04bz — EffectEmitter + UniverseSettings + Biome models

Originals (read in full): `StarEffectEmitter.hpp` (42) + `.cpp` (111), `StarUniverseSettings.hpp` (50) + `.cpp` (107), `StarBiome.hpp` (60) + `.cpp` (95).

## EffectEmitter (fefx_*, EffectSourceM, FefxParticleM)

- State facade over NetElementGroup: `new_sources`/`active_sources` are upstream `Set<pair<String,String>>` → lexicographic sorted unique `Vec<(position, source)>`; `positions` map; `direction` (Left=0, Right=1 per StarGameTypes.hpp:16-19, ctor Right); `base_velocity`; `renders` flag.
- `fefx_tick(master, expired_flags, suggested, factory)`: master → active = newSources, newSources cleared; otherwise pending new sources → `"EffectEmitters can only be added to the master entity."` (cpp:38-39). When `renders`: drop expired (own flag + injected parallel flags), tick each (injected suggestedSpawnLocation per source), build current set in source order, mark `stopped` for entries not active, append factory instances for active entries missing from current (injected `Option<EffectSourceM>` outcomes, None → default instance from the entry; upstream would look up effectSourceDatabase).
- `fefx_render(particles, sounds)`: sets renders=true; empty sources short-circuits. Per source: position from `positions` map on spawnLocation (missing key → (0,0) placeholder, upstream throws), Left flips (`flip=true`, x of position/velocity/finalVelocity negated), then velocity/finalVelocity += baseVelocity, position += pos; sounds forwarded as injected per-source counts; returns (state, transformed particles, audio count, postRender count = sources len).
- `fefx_to_json` → `{"activeSources":[{position, source}…]}` sorted; `fefx_from_json` re-sorts via set add. `fefx_reset` clears sources/newSources/activeSources.

## UniverseSettings (uset_*, FlagActM, USetM)

- Action kind 0 = PlaceDungeonFlagAction (dungeonId/targetInstance/targetPosition). `uset_parse_action`: unknown type → `"Unsupported universe flag action type {t}"`. `uset_load_flag_actions` parses injected `/universeflags.config` json, error aborts with empty map.
- `uset_new(cfg)` / `uset_from_json(json, cfg)`: uuid kept as raw string (hex formatting not modelled), flags from array via E184 StrSet, pending empty.
- `uset_set_flag`: only NEW flags act (add bool). Logs `"Universe flags set to {flags}"` (join approximated ", ") then appends configured actions; flag absent from config map → `"No actions configured for universe flag {flag}"`; flag present with empty actions → no second log (test oracle corrected flag2→flag3).
- `uset_pull_pending` → Some(actions) + drained / None. `uset_current_actions` concat per flags order. `uset_current_actions_for_instance`: upstream `maybe(flag).value()` would throw for missing flag; model skips missing, filters kind 0 + targetInstance equal. `uset_reset_flags` clears flags only (pending kept). `uset_to_json` → {uuid, flags array}.

## Biome (biome_*, biomepl_*, BiomeM, BiomePlM)

- Children not modelled: BiomeItemDistribution (StarBiomePlacement), SpawnProfile, Parallax, AmbientNoisesDescription. `itemDistributions` kept as raw Json list; `biomepl_first_tree(p, injected)` takes injected TreeVariant outcome (None → None). `spawnProfile`/`parallax`/`ambientNoises`/`musicTrack` raw `Option<Json>` (present key → Some), toJson emits Null for absent (upstream emits default SpawnProfile json / Json() nulls).
- `biomepl_from_json`: grassMod/ceilingGrassMod uint, densities f32. `biomepl_to_json`: 5 keys in cpp order.
- `biome_new`: mainBlock EmptyMaterialId=65535, hue 0, materialHue 0, NoModId 0. `biome_from_json`: baseName/description/mainBlock/subBlocks(uint list)/ores([uint,float] pairs)/hueShift/materialHueShift/surfacePlaceables/undergroundPlaceables; missing scalar keys default instead of throwing. `biome_to_json`: 13 keys in cpp:76-91 order.

Gate: 257/257 native, check ok, build ok, audit 41 names 0 unref.
