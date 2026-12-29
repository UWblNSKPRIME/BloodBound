# E220-T1 — orc-impl — r12 (E220g r2 verification: R1 regression fixed in part 1)

**Verdict: WIP (implementation report).** r2 independent verification accepted part 3 (items) and confirmed part 2 and the r1 findings fixed; it rejected part 1 for one regression (R1) introduced by the r11 B2 fix. R1 is fixed in `main.blood` with four regression assertions; independent r3 verification of the part 1 fix is pending.

## Read

- Reports: `coord/reports/E220-T1--ver-e220g-items--r2.md` (ACCEPT), `coord/reports/E220-T1--ver-e220g-npc-hum--r2.md` (REJECT part 1 R1 only), `coord/reports/E220-T1--orc-impl--r11.md`.
- Original: `OpenStarbound/source/game/StarNpcDatabase.cpp:103-115,155-165,240-265,326-350`; `core/StarJson.cpp:227-234,390-424,464-524`; `core/StarJsonExtra.cpp:289-294`.
- Blood: `npcdb_innate_effects` (`main.blood:107129-107149`), generate `dropPools` (`107416`), core read `dropPools` (`107498`), r2 regression block tail (`116173-116393`).

## R1 regression and fix

R1: the r11 B2 change made `npc_jget_arr_def` return the default on explicit JSON `null`. That matches C++ typed getters (`getArray(key, def)`), but the helper was also used at C++ **untyped** `config.get(key, JsonArray())` sites:

| Call site | C++ | r11 behavior | r12 fix |
|---|---|---|---|
| `innateStatusEffects` — `npcdb_innate_effects` (`107131`) | `config.get("innateStatusEffects", JsonArray()).toArray()` (`StarNpcDatabase.cpp:111,250,336`): present `null` returns `Null`, `.toArray()` throws `Improper conversion to JsonArray from null` | returned `[]` and succeeded | untyped `npc_jget_def(config, "innateStatusEffects", npc_empty_arr())` + `mon_j_to_array(arr.val)` with error propagation; `null` now errors with the same text |
| `dropPools` — `npcdb_generate_variant` (`107416`) and `npc_read_variant_core` (`107498`) | `jsonToStringList(config.get("dropPools", JsonArray{}))` (`StarNpcDatabase.cpp:161,261,347`): present `null` -> `jsonToStringList(Null)` throws `Improper conversion to JsonArray from null` | returned `[]` and succeeded | untyped `npc_jget_def(config, "dropPools", npc_empty_arr())`; the following `npc_jto_string_list(dp.val)` throws `Improper conversion to JsonArray from null` |

Typed `npc_jget_*_def` helpers keep the C++ typed-getter null semantics; untyped `npc_jget_def` and array-index getters are unchanged.

Regression assertions appended to `bloodbound.E220g r2 blocker regressions` (`116380-116393`): generate and JSON read with `innateStatusEffects: null` and `dropPools: null`, each asserting `ok == false`, `etype == "JsonException"`, `text == "Improper conversion to JsonArray from null"`.

## Commands

| Command | Result |
|---|---|
| `blood check main.blood` | `ok: check`, exit 0 |
| `blood test --engine native main.blood -k 'bloodbound.E220g'` | 56/56 passed (the four R1 assertions are inside the existing r2 block) |
| `blood test --engine native main.blood` | 498/498 passed |
| `blood lint main.blood` | 0 `: error lint`, 32 463 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, 851 456 B, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 116 393 lines, SHA256 `c6232bee206a5388788694e843dc46d2e28be9115fa930060249886733b1aa28`.

## Verification status

- **r2 items** (snapshot `1faa60fc…`): **ACCEPT** — all items B1–B9 fixed, 26/26 counterexample tests fail on `ba33319` and pass on `c4bdbee` (`coord/reports/E220-T1--ver-e220g-items--r2.md`). Part 3 code is unchanged since `c4bdbee`.
- **r2 npc-hum** (snapshot `1faa60fc…`): **REJECT part 1 only (R1)**; part 2 B1, part 1 B2/B3/D4/D5 verified fixed (`coord/reports/E220-T1--ver-e220g-npc-hum--r2.md`). Part 2 code is unchanged since `c4bdbee`.
- **r3** (pending): independent re-verification of the R1 fix on snapshot `c6232bee…`, part 1 only.

## Deferred / risks

- r2 non-blocking remark: no test for array-index getters on `null` elements (`npc_jget_arr_int_def([null],0,7)` / `npc_jget_arr_obj_def([null],0,{})` error `Improper conversion to int from null` / `Improper conversion to JsonArray from null`); code path unchanged and matches C++ `StarJson.cpp:390-424`.
- Prior r1 non-blocking remarks remain deferred (see wiki `m15g`).

## Next step

Independent r3 verification of E220g part 1 R1 fix on snapshot `c6232bee…`; on ACCEPT close E220g (items r2 ACCEPT + npc/hum r3 ACCEPT) and start E220h (world master/slave/net deltas, `StarWorldServer.cpp:658-659, 2633-2646`).
