# PLAN — orc P5 scoping — r1 (G1: unmodified mods work in the game)

Plan §P5: "**P5 · G1, неизменённые моды работают в игре** — после P4, 6–14 волн на порядок загрузки, контексты и вызовы Lua, хранение, реальные сценарии и исправления по ним. **Проверка** — `bun scripts/playable.mjs mods --matrix g1`." D4: "играет с неизменённым набором модов; у каждого проверен свой игровой эффект, порядок патчей и отсутствие неожиданных ошибок Lua".

## What already exists in `main.blood` (168 719 lines, `fa73512`)

| piece | symbols | note |
|---|---|---|
| Asset layer and patching (E218) | `live_*`, `live_json_v2`, `live_asset`, `e218c_live_*` | open sources, resolve an asset after `.patch`/`.patchlist`/`.patch.lua`, `LiveAssets` source list |
| Load plan for source scripts (E218) | `pord_plan_loads`, `pord_run`, `pord_scripts_for`, `pord_attach_patch`, `pord_apply_json` | the value core that emits onLoad per source then postLoad as a second pass (`StarAssets.cpp:150-151,417-424`) — tested on fixtures, not yet driven from the exe over real sources |
| Source discovery (E218) | `wsd_*` (workshop items, hidden entries, dir index, collecting paths) | workshop/root discovery and the source order used by `--mods` / `--workshop` |
| Lua 5.3 runtime (E216f) | `lua53x_host`, `lua53x_prelude`, `_bb` table | the real 5.3 VM, patch execution and the host bridge |
| Lua entity context (E217b/c) | `luab_*`, `LuaEntityContext` | 96 entity methods and the host reply seam |
| World Lua bindings (P3a-4) | `p3l_host`, `world.*` | the world context routed through the same host bridge |
| Entity / species / item data (E220g, E221b) | `npc_*`, `idb_*`, `pinv_*` | item and NPC databases the mods patch |
| Playable harness | `baseline` r1, `title` r2, `persist` r1 scenarios | no `mods` scenario yet |

Missing for P5: the live run of the load plan against the real `--mods`/`--workshop` sources in the exe, the remaining `assets.*` host ops the mod scripts call (today `assets.bytes/erase/exists/json/origin/patch`), pak replacement and source reopen, a reference diagnostic for a deliberately broken control mod, the mod matrix harness, and the recorded per-mod evidence (id, version, hash, dependencies, order, scenario, expected/actual, errors, saved effect).

## Proposed P5 wave split

| wave | scope | links to | author ask |
|---|---|---|---|
| **P5a-1** | Live load plan: run `pord_plan_loads`/`pord_run` over the real sources of the exe (`--mods` repeated, `--workshop`, `--steam-mods`, `--clean`) inside the open sequence, run the loading scripts through the real Lua 5.3 host with the context they expect, and report the executed plan. Compare a clean profile and conflicting sources. | E218 `pord_*`, E216f `lua53x_*`, `wsd_*` | wave draft (driver + value core, headless) |
| **P5a-2** | Remaining `assets.*` host ops the loading scripts call (`assets.assetSources`, `assets.source`, `assets.addPath`, `assets.setConfigurationPath` and whatever the real mod scripts hit), added to `_bb.host` next to the existing six; a script that calls an unknown op must fail with the original's message. | P5a-1, `_bb` table | wave draft |
| **P5a-3** | Pak replacement and source reopen: re-open a source after it is replaced mid-load, and the patch planner's conflict diagnostics (`pord_*` order, `.patchlist` entries, duplicate patch names) including one deliberately broken control mod reported the way the original reports it. | P5a-1, `pord_*` | wave draft (value core + cases) |
| **P5b-1** | Mod matrix harness: `bun scripts/playable.mjs mods --matrix g1` — for each approved mod record id, version, hash, dependencies, order, scenario, expected and actual effect, errors and the saved effect; compare against the clean game and the original. Two fractions published: mods passed / in the fixed set, scenarios passed / in the fixed set. | P5a-1..3, `playable.mjs` | wave draft (harness + report) |
| **P5b-2** | Fixed mod set scenarios: a JSON patch mod, a Lua-patch mod, an image-change mod, an item script and an object script mod, a world scenario mod, plus the previously problematic `pkg/lua` example (G1), each run standalone, with its dependencies and in an approved joint profile. | P5b-1 | wave draft (scenarios + fixtures) |

Dependencies: P5a-1 first; P5a-2 and P5a-3 after it in parallel; P5b-1 after P5a-1 (it can start against fixtures); P5b-2 last. P5 can start as soon as P4a-4 lands; nothing in P5 needs P6.

## Acceptable Injected seams

- **Assets**: `LiveAssets` from E218c is the only asset source; the loading scripts see the patched JSON through `live_json_v2` (with the `btj_*` limits).
- **Transport**: none needed in P5a; the Lua host is the accepted `lua53x_host`/`_bb.host` bridge and the entity context is the accepted `LuaEntityContext`.
- **Filesystem**: `std.sys.Fs` only, over real `--mods`/`--workshop` directories; test mod sets live under the harness run directory or a temp directory, never in the Steam profile.
- **Time**: no wall-clock dependence in the load plan; script time comes from the same seam as `os.time`.
- **Harness**: a new `playable.mjs mods` scenario may drive the exe with new CLI flags (as `--title-run`/`--persist-run` did) and read the small logs it writes (bounded writers stay in force).
- **Fixtures**: fabricated tiny mods (one script, one patch, one image) are acceptable for the plan order; the approved real mods from the owner's workshop set are required for the matrix.

## Not acceptable as Injected

- Running the load plan in a test-only copy that the exe itself does not use (the live path must go through the same `pord_*` plan the tests exercise).
- A synthetic mod format instead of `modinfo` / `.patchlist` / `.patch` / `.patch.lua` as the originals define them.
- Script calls that bypass the real host bridge or the real Lua 5.3 runtime.
- Suppressing a mod's Lua error instead of reporting it as the original does.
- Counting a mod as passed when only its assets resolve — the scenario must show the in-game effect (item/object/world change) and the saved effect.

## Author asks (in order)

1. **P5a-1** live load plan over the real sources (medium).
2. **P5a-2** remaining `assets.*` host ops (small–medium).
3. **P5a-3** pak reopen and planner conflict diagnostics with the broken control mod (medium).
4. **P5b-1** `playable.mjs mods --matrix g1` harness (medium).
5. **P5b-2** the fixed mod set scenarios (large; needs the owner's approved mod list).

**Owner decisions**: which mods and which joint profiles make up the fixed G1 set (P5b-2), and whether the matrix runs against the owner's real workshop directory or a copied subset.
