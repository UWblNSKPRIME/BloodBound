# E220-T1 — ver-e220g-npc-hum — r3 · 29 December 2026

**Verdict: ACCEPT.** The single r2 blocker (R1) is fixed in part 1: `innateStatusEffects` and `dropPools` now use C++ untyped `Json::get(key, JsonArray())` semantics at generate, JSON read and binary read, while typed `npc_jget_*_def` helpers, untyped `npc_jget_def` and array-index getters keep their C++ contracts. Part 2 and part 3 code and all existing tests are unchanged since `c4bdbee`. No blocking divergence remains in part 1; E220g is ready to close (items r2 ACCEPT + npc/hum r3 ACCEPT).

Checked snapshot: `main.blood` 116 393 lines, SHA256 `c6232bee206a5388788694e843dc46d2e28be9115fa930060249886733b1aa28`, git HEAD `3f474dc` (branch `main`), working tree clean. `git diff --stat c4bdbee..3f474dc -- main.blood`: `1 file changed, 20 insertions(+), 5 deletions(-)`. C++ expectations are derived by reading `OpenStarbound/source`; the C++ engine was not run. No tracked file was modified; this report is the only write (scratch probes lived under `~/.capy/work/ver-e220g-r3-mut*`).

## Read

- **Process/reports/wiki**: `AGENTS.md`, `docs/WORKFLOW.md`, `coord/reports/E220-T1--ver-e220g-npc-hum--r2.md`, `coord/reports/E220-T1--orc-impl--r12.md`, `wiki/m15g-npc-humanoid-items.md`, `git diff c4bdbee..3f474dc -- main.blood`.
- **C++ originals**: `game/StarNpcDatabase.cpp:59-71,95-175,176-275,296-360`; `core/StarJson.cpp:30-47,100-150,215-260,385-430,455-530,845-860,1016-1036`; `core/StarJsonExtra.cpp:289-294`.
- **Blood**: helpers `npc_jget_def` `106173-106178`, `npc_jget_*_def` `106198-106283`, `npc_jget_arr_def` `106276-106283`, index getters `106284-106320`, `npc_jto_string_list` `106321-106336`, `npc_conv_err` `106159-106164`, `npc_key_err` `106147-106149`, `spt_to_array` `54475-54480`, `mon_j_to_array` `86027-86031`, `npc_empty_arr` `107125-107128`; part 1 `npcdb_innate_effects` `107129-107149`, `npcdb_generate_variant` `107181-107447` (dropPools `107413-107420`), `npc_read_variant_core` `107449-107515` (dropPools `107495-107502`), `npcdb_read_variant_json` `107517-107564`, `npcdb_read_variant` `107596-107680`, `levelVariance` `107194-107196`, net-state model `110350-110385`; part 3 `eg_j_get_def` `94925-94931`, `eg_j_str_list` `94901-94917`, `npcv_items_from_config` dropPools `100459-100462`; tests r2 block tail `116340-116393`.

## Commands

Run from `D:/Projects/BloodStarBound/BloodBound` with `BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-cache'` and `/d/Apps/LLVM/bin` prepended to `PATH`.

| Command | Result |
|---|---|
| `blood.exe check main.blood` | `ok: check`, exit 0 |
| `blood.exe test --engine native main.blood -k 'bloodbound.E220g'` | `ok listed=0 picked=56 executed=56 passed=56 failed=0 skipped=0 refused=0`, exit 0 |
| `blood.exe test --engine native main.blood` | `ok listed=0 picked=498 executed=498 passed=498 failed=0 skipped=0 refused=0`, exit 0 |
| `blood.exe lint main.blood` | exit 1 (warnings only), 0 `: error lint`, 32 463 `: warning lint` |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources, resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png` |
| `sha256sum bloodbound.exe` | `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c`, 851 456 B (existing untracked artifact matches r12 record; not rebuilt) |

Each Blood command also printed the harmless `warning: ignoring "D:/Projects/BloodStarBound/BloodBound\\.blood" for the workspace store; default stores live in the user cache`.

**Mutation probes** (scratch copies of `main.blood` under `~/.capy/work/ver-e220g-r3-mut{,2,3}`, never touching tracked files; targeted run `blood test --engine native probe.blood -k 'bloodbound.E220g r2 blocker regressions'`):

| Mutation (r11 code restored at the named sites) | Result |
|---|---|
| All three sites reverted to `npc_jget_arr_def` (`107131`, `107416`, `107498`) | exit 1: `fail cases=1: assert failed ... (probe.blood:116382)` = main `116384` (`gie.ok == false`), `true != false` |
| Only the two `dropPools` sites reverted (`107416`, `107498`) | exit 1: `fail cases=1: assert failed ... (probe.blood:116390)` (`gdp.ok == false`), `true != false` |
| Only read-core `dropPools` reverted (`107498`) | exit 1: `fail cases=1: assert failed ... (probe.blood:116392)` (`rjdp.ok == false`), `true != false` |

The four new assertions therefore fail on `c4bdbee` (r11) code and pass on `3f474dc` (full and targeted runs above). The second R1 assertion (`rjie`) shares `npcdb_innate_effects` with the first (`gie`), which the first probe empirically broke.

## Comparison — R1 fix vs C++ originals

| Area | C++ original | Blood (3f474dc) | Result |
|---|---|---|---|
| `innateStatusEffects` — generate | `StarNpcDatabase.cpp:111`: `config.get("innateStatusEffects", JsonArray()).toArray().transformed(jsonToPersistentStatusEffect)`; untyped `Json::get(key, def)` returns present `Null` (`StarJson.cpp:464-468`), `.toArray()` throws `Improper conversion to JsonArray from null` (`StarJson.cpp:227-229`, type name `StarJson.cpp:30-47`) | `npcdb_innate_effects` `107131` uses untyped `npc_jget_def` (`106173-106178`); `mon_j_to_array` `107133-107134` calls `spt_to_array` (`54475-54480`) which returns `Improper conversion to JsonArray from null`; error propagated as `JsonException` to generate caller `107313-107315` | **Fixed.** Explicit `null` now errors with the exact C++ text; missing key still defaults to `npc_empty_arr()` (`107125-107128`); valid arrays convert element-by-element unchanged (`107135-107143`) |
| `innateStatusEffects` — binary read and JSON read | `StarNpcDatabase.cpp:249-250` (binary, `config = buildConfig(...)` at `:213`) and `:335-336` (JSON, `config = buildConfig(...)` at `:304`), same untyped get + `.toArray()` | Both paths call `npc_read_variant_core` `107489-107491` -> `npcdb_innate_effects` `107131-107134` (binary caller `107679`, JSON caller `107564`) | **Fixed.** Both paths error on explicit `null`, default on missing key, pass valid arrays |
| `dropPools` — generate | `StarNpcDatabase.cpp:161`: `jsonToStringList(config.get("dropPools", JsonArray{}))`; untyped get returns present `Null`; `jsonToStringList` (`StarJsonExtra.cpp:289-294`) -> `iterateArray()` -> `arrayPtr()` (`StarJson.cpp:243-246`) throws `Improper conversion to JsonArray from null` | `107416-107420`: untyped `npc_jget_def` returns `Null`; `npc_jto_string_list` (`106321-106336`) rejects non-array via `npc_conv_err` (`106159-106164`) -> `Improper conversion to JsonArray from null`; propagated as `JsonException` at `107417` | **Fixed.** Exact error text and type; missing key -> `[]`; valid arrays -> same string list as before |
| `dropPools` — binary read and JSON read | `StarNpcDatabase.cpp:261` (binary) and `:347` (JSON), both `jsonToStringList(config.get("dropPools", JsonArray{}))` | Shared `npc_read_variant_core` `107498-107502` (called by binary `107679` and JSON `107564`) | **Fixed.** Both paths match C++ |
| Missing key | Untyped `get(key, def)` returns `def` (`StarJson.cpp:464-468`): `JsonArray()` / `JsonArray{}` | `npc_jget_def` returns `npc_empty_arr()`; `mon_j_to_array` / `npc_jto_string_list` succeed on `[]` | **Match.** Unchanged from pre-r12; exercised by all existing generate/read tests whose base config omits `innateStatusEffects` (e.g. `116359-116364`) |
| Valid array | Untyped `get` returns the present array; `.toArray()` / `iterateArray()` convert it | `npc_jget_def` returns the present value; `mon_j_to_array` / `npc_jto_string_list` convert it exactly as the old `npc_jget_arr_def` did for non-null values | **Match.** Existing tests `115005`, `115010`, `115099`, `115106` pass |
| Non-null non-array (e.g. string/int) | `Improper conversion to JsonArray from <type>` (`StarJson.cpp:227-229,243-246`) | Same text from `spt_to_array` and `npc_conv_err`; unchanged by r12 | **Match.** Part 3 test `112319-112320` also asserts `"Improper conversion to JsonArray from string"` |
| Non-object config | `ptr(key)` throws `Cannot call get with key on Json type <type>, must be Object type` (`StarJson.cpp:1026-1036`) | `npc_jget_def` `106174` -> `npc_key_err` `106147-106149` with the same text | **Match** |
| Typed helpers `npc_jget_*_def` | `getBool/getInt/getUInt/getFloat/getDouble/getString/getArray/getObject(key, def)` use `if (p && *p)`, and `operator bool()` is `!isNull()` (`StarJson.cpp:484-524,850-856`) -> default on present `null` | `106198-106283` return `def` on missing key or `.Null`; untouched by the `c4bdbee..3f474dc` diff | **Match.** `levelVariance` `107196` (C++ typed `getArray("levelVariance", {0,0})` at `StarNpcDatabase.cpp:59`) keeps default-on-null |
| Untyped `npc_jget_def` and array-index getters | Untyped `get(key, def)` returns present `Null` (`StarJson.cpp:464-468`); index getters `getX(index, def)` have no null check (`StarJson.cpp:390-424`) -> present `null` element throws conversion error | `npc_jget_def` `106173-106178` unchanged; `npc_jget_arr_int_def` / `npc_jget_arr_obj_def` `106314-106320` unchanged (`mon_j_to_i64` / `mon_j_to_object` on `Null` error) | **Match.** No lines in `106167-106320` appear in the diff |
| Other `npc_jget_arr_def` sites | `levelVariance` typed (above); net-state JSON packet model has no C++ JSON counterpart | `107196` typed contract; `110352/110358/110377` internal net-state model (guards with `is .List`); test `116333` typed contract | **Match / unchanged** |
| Part 3 `npcv_items_from_config` `dropPools` | `StarNpcDatabase.cpp:161` untyped `get("dropPools", JsonArray{})` | `100459-100462` uses untyped `eg_j_get_def` (`94925-94931`, returns present `Null`) + `eg_j_str_list` (`94901-94917`) -> `Improper conversion to JsonArray from null` | **Match.** Part 3 code unchanged since `c4bdbee` |

## Independent recomputations and coverage checks

| Vector / check | Expected (from C++) | Blood actual |
|---|---|---|
| `npcdb_generate_variant` with `innateStatusEffects: null` | `ok=false`, `etype=JsonException`, `text="Improper conversion to JsonArray from null"` | Matches; assertion `116384` passes on `3f474dc`, fails on r11-mutated probe (`true != false`) |
| `npcdb_read_variant_json` with `innateStatusEffects: null` | Same error | Matches; assertion `116386` passes; shares `npcdb_innate_effects` with the empirically failed generate assertion |
| `npcdb_generate_variant` with `dropPools: null` | Same error (`jsonToStringList` -> `iterateArray` -> `arrayPtr`) | Matches; assertion `116390` passes, fails on r11-mutated probe (`true != false`) |
| `npcdb_read_variant_json` with `dropPools: null` | Same error | Matches; assertion `116392` passes, fails when only read-core site `107498` is reverted |
| Binary `npcdb_read_variant` with `innateStatusEffects: null` or `dropPools: null` | Same error (`StarNpcDatabase.cpp:250,261` via `buildConfig` at `:213`) | Shared `npc_read_variant_core` `107489-107491,107498-107502`; no dedicated assertion, verified by code reading |
| Missing `innateStatusEffects` / `dropPools` | Default empty array, success | Code: `npc_jget_def` -> `npc_empty_arr()`, conversions succeed. Existing generate/read tests using `npct_cfg_base()` (no `innateStatusEffects`) pass |
| Valid arrays (`115005-115010`, `115099-115106`) | Parsed persistent effects / string list | Existing assertions pass in targeted and full runs |
| Typed getters on `null` (`116319-116332`) and untyped `npc_jget_def` (`116333-116334`) | Typed -> defaults; untyped -> `Null` | Pass in targeted and full runs; helper code untouched by r12 |

## Unchanged-scope checks since `c4bdbee`

- **Part 3 code `94835-100822`**: SHA256 of lines `94835-100822` identical in `c4bdbee` and `3f474dc` (`8e388c6adae5972c04d9f61e7c85b2f9c013d77d8ef4660bf949d4cfbafd7469`).
- **Part 2 code `100823-106054`**: SHA256 identical (`94f79d4d7bdecd84a3eafa84d0ebe6831a0923088d7cd0ce929af288794dae3c`).
- **Existing tests `110618-116377` (old) = `110620-116379` (new)**: SHA256 identical (`2fe84bdef9a5ffe66611f89fa47334689e2fa47bf5621c6e007daa31b5a92f9e`). Only 13 lines appended at `116380-116392` (comment + 4 two-line assertions) before the closing brace at `116393`.
- **Part 1 changes**: `git diff c4bdbee..3f474dc -- main.blood` contains only `107131-107138` (innate effects), `107416` (generate dropPools), `107498` (read-core dropPools) and the appended tests.

## Non-blocking remarks

- The four new assertions cover generate and JSON read; the binary read (`npcdb_read_variant`, `107596`) shares `npc_read_variant_core` and is therefore fixed by construction, but has no dedicated assertion (same gap noted for D4 in r2).
- The r2 report cites `107414`/`107496` for the `dropPools` sites; after the two added lines in `npcdb_innate_effects` the current lines are `107416`/`107498` (same call sites).
- Array-index getters on explicit `null` elements (`npc_jget_arr_int_def` / `npc_jget_arr_obj_def`) still have no test; code is unchanged and matches `StarJson.cpp:390-424`.
- Prior r1/r2 non-blocking deferrals remain as documented in `wiki/m15g-npc-humanoid-items.md` (D5 raw `offeredQuests` storage, net-state JSON packet model, etc.); none are touched by r12.

## Next step

- ORC: close E220g (items r2 ACCEPT, npc/hum r3 ACCEPT) per `docs/WORKFLOW.md` §9, update `coord/tasks.json`, wiki verification section, dashboard, commit and push; then start E220h.
