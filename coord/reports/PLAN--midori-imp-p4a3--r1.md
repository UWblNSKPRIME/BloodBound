# PLAN — midori-imp-p4a3 (BLOO-70) — r1

**Status: sandbox draft ready for ORC integration (P4a-3 only).** Crafting driver over the integrated `idb_*` recipe core and `pinv_*` inventory core: a FIFO craft queue with per-order timers, ingredient consumption, output into the inventory and refusal without ingredients. Probe `blood check` is `ok` and 10/10 targeted `bloodbound.P4c` tests pass on the current `main.blood` snapshot (167 281 lines, SHA256 `315d98c1…`).

## Read
- Original:
  - `frontend/StarCraftingInterface.cpp`: `268-271` (`update`: `while (m_crafting && m_craftTimer.wrapTick()) craft(min(m_count, craftCount))`), `292-301` (`updateCraftButtons`: `canMakeRecipe(normalizedBag, availableCurrencies)`), `428-480` (`updateAvailableRecipes`, not ported UI), `506-542` (`consumeIngredients`: currency/item re-check then `consumeCurrency`/`consumeItems(descriptor count*count, matchInputParameters)`), `544-551` (`stopCrafting`), `553-560` (`toggleCraft`: timed start vs immediate `craft(m_count)`), `563-594` (`craft`: `consumeIngredients` -> `item(output.singular().multiply(remaining))` loop, `remaining -= crafted->count()`, `giveItem`, `m_count -= count`, stop at 0), `736-744` (`maxCraft`: `min(maxCraftableInBag, m_maxSpinCount)`).
  - `game/StarItemDatabase.cpp`: `296-316` (`maxCraftableInBag`), `355-386` (`parseRecipe`: `duration` defaults to `defaultCraftDuration`, currency items folded into `currencyInputs`).
  - `game/StarPlayerInventory.cpp:309-416` (`consumeItems`, `availableItems`), `game/StarPlayer.cpp:1315-1318` (`giveItem` -> pickup, spill dropped in world).
  - `game/StarGameTimers.cpp:13-22` (`GameTimer::tick` uses `approach(0, timer, dt)`; `wrapTick` resets to full after firing).
- Blood (`main.blood` 167 281 lines): `Recipe` `4979`; `idb_parse_recipe` `5059`; `idb_can_make` `5269`; `idb_max_craftable` `5308`; `idb_get_count` `5265`; `idb_recipe_duration` `20646`; `idb_make_recipe` `28004`; `eg_idb_item` `97386`; `Pinv` `121227`; `pinv_available_items` `139150`; `pinv_consume_items` `139001`; `pinv_consume_currency` `122127`; `pinv_add_items` `138843`.
- Wiki/reports: `coord/reports/PLAN--orc-p4--r1.md` (P4a-3 scope, Injected seams), `wiki/m16s-player-inventory.md`, `coord/reports/E221-T1--midori-imp-e221b--r1.md`.

## What changed
Parts (append `impl1.blood`, then `tests1.blood` to `main.blood`; forward references only, no new imports):

- `/tmp/midori/p4a3/parts/impl1.blood` (292 lines, 23 top-level definitions, all `p4c_*`/`P4c*`):
  - `P4cCraft` driver state: `inv` (`Pinv`), `idb` (`EgItemDb`), `queue: Vec<P4cOrder>` (recipe, remaining units, timer), `active`, `craft_count` (`craftCount` setting, default 1), `max_spin` (`maxSpinCount`, default 1000), `disable_timer` (`disableTimer`), `spill: Vec<EgItem>` (leftover items `giveItem` would drop in the world). `P4C_QUEUE_MAX = 64`.
  - `p4c_recipe_from_cfg(db, cfg, defaults)` — `idb_parse_recipe` + `idb_recipe_duration` fallback (`StarItemDatabase.cpp:372`).
  - `p4c_bag`/`p4c_currs` — `pinv_available_items().entries` and `pinv_available_currencies` in the `Vec<ScDef>` shape `idb_can_make`/`idb_max_craftable` consume; `p4c_can_make`, `p4c_max_craftable` (clamped by `max_spin`).
  - `p4c_consume_ingredients(inv, recipe, count)` — checks currency inputs (`availableCurrencies < p.second * count`) then inputs (`idb_get_count(normalizedBag, input, recipe.match_params) < input.count * count`); on any shortfall returns `InsufficientIngredients` with need/have and leaves the inventory untouched; then consumes currencies `p.second > 0` via `pinv_consume_currency` and inputs via `pinv_consume_items(desc count*count, match_params)`.
  - `p4c_craft_head(craft, count)` — `consumeIngredients`, then the `item(output.singular().multiply(remaining))` loop through `eg_idb_item` (count clamped by `maxStack`), `pinv_add_items` per produced stack, leftover to `spill`, head `remaining -= count` and pop/reset timer.
  - `p4c_enqueue(recipe, count)` — refuses `count == 0` (`BadCount`), full queue (`QueueFull`), `!p4c_can_make` (`InsufficientIngredients`, the `updateCraftButtons` gate); timed orders (`duration > 0 && !disable_timer`) join the FIFO; zero-duration orders craft at once when the queue was empty.
  - `p4c_tick(dt)` — `while (active && queue)`: instant head crafts its whole `remaining`; timed head ticks `timer = max(0, timer - dt)`, on 0 resets to `recipe.duration` and crafts `min(remaining, craft_count)`; loops again with the same `dt` like the original `while (wrapTick())`; negative `dt` -> `BadDelta`.
  - `p4c_stop`/`p4c_start`/`p4c_clear`, `p4c_set_craft_count`/`p4c_set_disable_timer`/`p4c_set_max_spin`.
- `/tmp/midori/p4a3/parts/tests1.blood` (294 lines, 10 tests `bloodbound.P4c …`, helpers `t4c_*`).

Collision check: 33 new top-level names (`p4c_*`, `P4c*`, `P4C_QUEUE_MAX`, `t4c_*`), 0 exact-word hits in `main.blood` before this wave; no `p4c_`/`P4c` hits in sibling parts (`/tmp/midori/p4a1,p4a2,p4b1,p4b2/parts`).

## Comparison
| Item | Original | Blood (P4a-3 draft) | Result |
|---|---|---|---|
| Recipe config + duration | `parseRecipe`: `config.getFloat("duration", defaultCraftDuration)` (`StarItemDatabase.cpp:371-372`) | `p4c_recipe_from_cfg` = `idb_parse_recipe` then `idb_recipe_duration(cfg, defaults)` | match |
| Craftable gate | `updateCraftButtons`: `canMakeRecipe(recipe, availableItems(), availableCurrencies())` (`:292-301`) | `p4c_can_make` -> `idb_can_make` over `p4c_bag`/`p4c_currs`; `p4c_enqueue` refuses otherwise | match (the null-recipe case has no analog: an order always carries a recipe) |
| Max craft | `maxCraft` = `min(maxCraftableInBag(bag, currs, recipe), m_maxSpinCount)` (`:736-744`, `StarItemDatabase.cpp:302-316`) | `p4c_max_craftable` = `min(idb_max_craftable(...), max_spin)` | match; admin branch Deferred |
| Ingredient re-check | `consumeIngredients` currencies `availableCurrencies.value(p.first) < p.second * count`, inputs `getCountOfItem(normalizedBag, input, matchInputParameters) < input.count() * count` (`:510-523`) | same order and arithmetic in `p4c_consume_ingredients`; any shortfall -> `InsufficientIngredients`, inventory unchanged | match |
| Consumption | currencies `if (p.second > 0) consumeCurrency(p.first, p.second*count)`; inputs `if (count > 0) consumeItems(ItemDescriptor(name, count*cnt, params), matchInputParameters)` (`:526-532`) | `pinv_consume_currency` / `pinv_consume_items` with the same descriptors, currency first then inputs | match |
| Output loop | `remaining = output.count * count`; `item(output.singular().multiply(remaining))`; `remaining -= crafted->count()`; `giveItem(crafted)` (`:580-592`) | same loop with `eg_idb_item` (clamps to `maxStack`, same as `Item::setCount`), `pinv_add_items`, leftover -> `spill` | match; world drop of spill Deferred |
| Timer loop | `update`: `while (m_crafting && m_craftTimer.wrapTick()) craft(min(m_count, craftCount))` (`:268-271`); `GameTimer::tick` = `approach(0, timer, dt)`; wrap resets to full (`StarGameTimers.cpp:13-22`) | `p4c_tick`: `timer = max(0, timer - dt)`, fire at 0, reset to `recipe.duration`, craft `min(remaining, craft_count)`, re-tick with the same `dt` while active | match (a `dt` >= duration fires several batches per call, as the original loop does) |
| Start | `toggleCraft`: `duration > 0 && !disableTimer` -> `m_craftTimer = GameTimer(duration)`; else `craft(m_count)` at once (`:553-560`) | `p4c_enqueue`: timed -> FIFO order with full timer; zero duration or `disable_timer` -> immediate `p4c_craft_head(count)` | match |
| Stop / restart | `stopCrafting` sets `m_crafting = false` (`:544-551`); `toggleCraft` re-creates the timer at full duration | `p4c_stop` sets `active = false` and resets the head timer; `p4c_start` sets `active = true` with a full timer | match |
| Count bookkeeping | `m_count -= count; if (m_count <= 0) { m_count = 1; stopCrafting(); }` (`:596-600`) | head `remaining -= count`; pop at 0, next order starts with a full timer, queue empty -> `active = false` | match on one order; queue is the P4a-3 extension |
| Queue | single selected recipe + count in the pane | FIFO `queue` capped at 64; orders run one after another, refusal stops the queue processing (`active = false`) but keeps the unfinished order | extension requested by the wave brief |
| `giveItem` spill | `pickupItems` leftover -> `ItemDrop::createRandomizedDrop` (`StarPlayer.cpp:1315-1318`) | leftover appended to `P4cCraft.spill` | Deferred: world drop spawn (P4a-1 `P4d_*`/`wsv_*` seam) |

## Independent recomputations
All expected values hand-derived from the original functions above and asserted in `tests1.blood`:

| Input | Expected | Blood actual | Method / original |
|---|---|---|---|
| instant recipe wood 1 -> torch, count 2, wood 5 | wood 3, torch 2, queue empty, inactive | pass (`instant recipe consumes inputs and adds output`) | `:553-594` |
| same, enqueue count 5 with wood 3 | `InsufficientIngredients` `Insufficient item 'wood' for recipe 'torch': need 5, have 3`, unchanged | pass | `:510-523` |
| instant recipe with empty inventory | `InsufficientIngredients` `Recipe 'torch' cannot be made with the available items and currencies` | pass | `:292-301` |
| count 0 | `BadCount`, unchanged | pass | `craft(0)` would consume 0 and stop |
| timed recipe wood 2 -> plank, duration 2, count 3, wood 5; ticks of 1.0 | tick1 timer 1.0 no craft; tick2 wood 3/plank 1 remaining 2 timer 1.0; tick3 wood 1/plank 2 remaining 1 timer 1.0; tick4 refusal need 2 have 1, inactive, order kept; tick 10 no change | pass (`timed recipe waits and refuses when ingredients run out`) | `:268-271`, `:563-594` |
| queue A(wood 2 -> plank 2, dur 1) + B(stone 1 -> torch, dur 2), wood 4 + stone 2 | tick 1.0: A done (wood 2, plank 2), B timer 1.0; tick 1.0: B done (stone 1, torch 1), queue empty inactive | pass (`queue runs orders in sequence`) | timer loop + FIFO order |
| instant wood 1 -> torch (maxStack 20), count 25, wood 25 | wood 0, torch 25 as slot0 20 + slot1 5, no spill | pass (`batch clamps output to maxStack`) | `:580-592` + `eg_item_set_count` clamp |
| currency recipe money 20 + stone 1 -> plank, money 50, stone 2, count 2 | money 10, stone 0, plank 2 | pass (`currency inputs consumed and missing refused`) | `:506-542` |
| then enqueue count 1 with money 10 | `Recipe 'plank' cannot be made…`, money 10, plank 2 | pass | `:292-301` |
| timed currency recipe, money 50, stone 5, craft_count 3, count 3 | tick 1.0: `Insufficient currency 'money' for recipe 'plank': need 60, have 50`, money 50, stone 5, plank 0, order kept (remaining 3), inactive | pass | `:510-523` + batch `min(m_count, craftCount)` |
| config `pixel 2 + wood 1 -> plank` with defaults `defaultCraftDuration 2.5` | duration 2.5, `curr_ins` money 20, inputs wood 1; with `disable_timer` crafts at once (money 25->5, wood 1->0, plank 1) | pass | `StarItemDatabase.cpp:355-386`, `:553-560` |
| maxCraftable wood 5 / wood 1 / free recipe | 2 / 0 / 1000 (max_spin), can_make true/false/true; max_spin 1 -> 1 | pass (`max craftable and can make`) | `StarItemDatabase.cpp:302-316`, `:736-744` |
| 64 enqueues then one more | 64 accepted, 65th `QueueFull`, queue stays 64 | pass (`queue bound refuses the sixty fifth order`) | bounded queue rule |
| duration 4, tick 3.0, stop, tick 5.0, start, tick 3.0, tick 1.0 | stop holds inventory, start restores full 4.0 timer, craft only after the fresh 4.0; clear empties the queue | pass (`stop and start reset the craft timer`) | `:544-560` |
| craft_count 2, wood 1 -> plank dur 1, count 5, ticks 0.6 | no craft at 0.4 left; 2 crafted per fire; 2; then min(1,2)=1; wood 0 plank 5 | pass (`craft count crafts a batch per timer wrap`) | `:268-271` |
| craft_count 2, wood 1, count 3 | tick 1.0: batch needs 2 wood, have 1 -> refusal, unchanged, order kept | pass | `:268-271`, `:510-523` |
| disable_timer on duration 2 recipe, count 2 | crafts at once (wood 4->2, torch 2), queue empty inactive | pass (`disable timer crafts immediately and queued instant order runs`) | `:553-560` |
| timed A + instant B queued behind, tick 1.0 | A done in tick, B instant fires in the same tick, torch 1, queue empty | pass | `:268-271`, `:553-560` |

## Commands
Probe `/tmp/midori/p4a3/probe` (`package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from BloodBound; single root `.blood` = `main.blood` + `impl1.blood` + blank + `tests1.blood`). All heavy runs via `blood-run.sh` with `"/d/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"`.

| Command | Result |
|---|---|
| probe build from `main.blood` 167 281 lines (`315d98c1…`) | probe 167 868 lines, SHA256 `46f87987de0efe70bf2fdff5dc5d2308ab7b62c69571d3534855b0b50164587a` |
| `… blood.exe check probe.blood` | `ok: check`, exit 0 |
| `… blood.exe test --engine native probe.blood -k 'bloodbound.P4c'` | `ok listed=0 picked=10 executed=10 passed=10 failed=0 skipped=0 refused=0`, exit 0 |
| `bun scripts/check-comments.mjs impl1.blood tests1.blood` (run from the parts dir) | 0 findings, exit 0 |
| `bun scripts/playable.mjs parts …/impl1.blood …/tests1.blood` (run from BloodBound) | both `ok`, exit 0 |
| name collision scan (33 names, `grep -w` in `main.blood`) | 0 collisions |
| Parts | `impl1.blood` 292 lines SHA256 `d9f443a5476b8c73995a35f710cf6bfe04a484529b26b8c71d96fc949ca1fdb0`; `tests1.blood` 294 lines SHA256 `b4a26d2e105c3f979a55c3395a9bf399616b44064721e70ab231777beb44b252` |

Reproduce:
```bash
# from /tmp/midori/p4a3
cp /d/Projects/BloodStarBound/BloodBound/main.blood probe/probe.blood
cat parts/impl1.blood >> probe/probe.blood && echo >> probe/probe.blood && cat parts/tests1.blood >> probe/probe.blood
W=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
B="/d/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
cd probe
bash "$W" "$B" check probe.blood
bash "$W" "$B" test --engine native probe.blood -k 'bloodbound.P4c'
cd ../parts && bun "D:/Projects/BloodStarBound/BloodBound/scripts/check-comments.mjs" impl1.blood tests1.blood
```

## Deferred / risks
- **Deferred (world drop)**: leftover items from `pinv_add_items` go to `P4cCraft.spill`; spawning them as `ItemDrop` (P4a-1 `p4d_*`/`wsv_*`) is not wired.
- **Deferred (player side)**: `m_blueprints->markAsRead(recipe.output.singular())`, `recipe.collectables` (`addCollectable`), `triggerPickupEvents` (learn blueprints, radio, cinematic, quests, statistics), `refreshItems`, crafting audio (`craftingSound`), `updateAvailableRecipes`/`updateCraftButtons` UI refresh, `btnUpgrade`/printer paths, `m_maxSpinCount` admin branch (`isAdmin` -> `maxSpinCount`), `craftingSound` stop in `stopCrafting`.
- **Deferred (seed/level)**: `eg_idb_item` is called with `level`/`seed` None and no builder outcomes, as `ItemDatabase::item(descriptor)` does for crafted output; mod builders that need the directory/config outcomes run through the existing `eg_idb_item` fallback.
- **Divergence**: `p4c_stop` resets the head timer to the full duration (the original keeps `m_craftTimer` until `toggleCraft` recreates it; the observable restart timer is the same).
- **Divergence**: original `craft()` for a recipe with no inputs is limited by ingredients only; the driver mirrors it (`idb_max_craftable` returns `u64::MAX`, clamped by `max_spin`).
- **Divergence**: products such as `input.count * count` and `p.second * count` rely on Blood's default integer overflow behaviour (same shape as `idb_parse_recipe`); absurd counts overflow instead of C++ release wrap.
- **Not run**: lint, release build, full native suite (optional for a draft; ORC runs them on integration).
- **No independent verification yet**: author tests only (10/10). ORC should assign a VER pass (recompute the timer loop, the batch refusal, the maxStack output loop; mutation probes: drop the batch re-check in `p4c_consume_ingredients`, change `min(remaining, craft_count)` to `remaining`, drop the timer reset at wrap).

## Next step
1. ORC: append `impl1.blood` (292 lines) + `tests1.blood` (294 lines) to `main.blood`; no new imports; rerun `blood check`, targeted `-k 'bloodbound.P4c'`, full native suite, lint, release build.
2. Independent VER: check the comparison table rows for the timer loop, the batch refusal and the maxStack output loop, run the mutation probes listed above.
3. Integration after P4a-1/P4a-2: wire `P4cCraft.spill` to the drop list and call the driver from the player update tick.
