# E193/M04by — StatisticsDatabase + PlayerTech + PlayerDeployment models

Originals (read in full): `OpenStarbound/source/game/StarStatisticsDatabase.hpp` (49) + `.cpp` (94), `StarPlayerTech.hpp` (44) + `.cpp` (100), `StarPlayerDeployment.hpp` (45) + `.cpp` (102).

## StatisticsDatabase (statsdb_*)

- `StatsDbM`: `event_paths` / `achievement_paths` insertion-ordered name→file pairs, `stat_achievements` stat→Vec<achievement>.
- `statsdb_build(events, achievements)` — events/achievements are `(file, Option<Json>)` pairs (asset json load injected: `None` = load failed). Event names from `eventName`, dup log `"Event {n} defined twice, second time from {f}"` else registered. Achievement names from `name`; dup log `"Achievement {n} defined twice, second time from {f}"` — and triggers are STILL appended after logging (upstream cpp:30-37 has no else), so a duplicate achievement name appears twice in `stat_achievements`. Triggers: `stat.toString()` per element (Str raw; Opt int via `num_i64_str`). Model log details for failures are injected text (`missing eventName`, `missing name`, `asset load failed`).
- `statsdb_event(db, name, loaded)` / `statsdb_achievement(db, name, loaded)`: None when name unknown or injected load failed; parses eventName/scripts (list) or name/triggers/scripts. LRU cache not observable → not modelled.
- `statsdb_all_achievements` = path keys insertion order; `statsdb_achievements_for_stat` = list or empty.

## PlayerTech (ptech_*, strset_remove)

- `PlayerTechM{available, enabled, equipped: Vec<(slot, tech)>}`; `ptech_from_json(json, db)`: string sets from `availableTechs`/`enabledTechs`; `equippedTechs` object keys are slot names via E190 `techtype_from_name` (unknown slot skipped — upstream would throw), values kept only if `techdb_contains` else logged `"Unequipping unknown tech {t} from slot {s}"`.
- `ptech_to_json`: available/enabled arrays, equippedTechs object slot-name→tech (note: strset preserves insertion order of adds).
- `ptech_enable` fails `"Enabling tech module {m} when not available"`; `ptech_equip` fails `"Equipping tech module {m} when not enabled"` then sets `equipped[tech.type]=module` (replaces existing slot entry), unknown tech → `techdb_tech_error`; `ptech_disable` unequips + removes from enabled; `ptech_make_unavailable` disables + removes from available; `ptech_unequip` removes all matching entries; `ptech_tech_modules` = equipped values order.

## PlayerDeployment (pdeploy_*)

- `PDeployM{deploying, deployed, config, storage, scripts, update_delta, callbacks}`. Model state only; Lua animation/message/storable components and world are injected outcomes.
- `pdeploy_new(config)`: flags false, storage `{}`, delta 10, no callbacks/scripts. `pdeploy_init`: if deploying → deployed=true & deploying=false else deployed=false (cpp:30-35); scripts from config `scripts` list, `scriptDelta` default 10, callbacks `player`, `status`, `config` registered in that order.
- `pdeploy_disk_load(store)` sets storage = `scriptStorage` (default `{}`); `pdeploy_disk_store` returns `{"scriptStorage": ...}`.
- `pdeploy_uninit` clears callbacks only (flags kept, cpp:65-71). `pdeploy_can_deploy` = injected invoke<bool>("canDeploy") outcome (None→false). `pdeploy_teleport_out` = injected invoke success. `pdeploy_receive_message` = injected handleMessage outcome. `pdeploy_update` no observable state change (injected script update).
- `pdeploy_render_counts(draw, part, aud)` passes through injected counts (drawables translated, particles and audios forwarded), `pdeploy_render_light_sources` passes through injected light count.

Gate: 256/256 native, check ok, build ok, audit 43 names 0 unref.
