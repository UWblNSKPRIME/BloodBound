# E221-T1 — midori-imp-e221c — r1

**Status: sandbox draft ready for ORC integration (E221c, custom bar / action bar / swap-slot wiring).** Additive `pinv_*`/`Pinv*` parts on top of the integrated E221a/E221b `Pinv` layer, plus two small wiring edits in the E221b block (`pinv_add_items` material branch, `pinv_add_to_bags` auto-add call site). Probe `blood check` is `ok`; targeted `bloodbound.E221c` is 8/8; `bloodbound.E221a`+`E221b`+`E221c` regression is 23/23 on `main.blood` (144,030 lines, SHA256 `d9bd376f…`). Independent verification still required.

## Read
- Original (`OpenStarbound/source`, read-only):
  - `game/StarPlayerInventory.cpp:553-581` (`shiftSwap`), `:583-614` (`clearSwap`), `:616-618` (`swapSlotItem`, already E221a), `:620-629` (`setSwapSlotItem`), `:658-677` (`customBarPrimarySlot`/`customBarSecondarySlot`), `:679-702` (`setCustomBarPrimarySlot`/`setCustomBarSecondarySlot`), `:704-713` (`addToCustomBar`), `:715-725` (`customBarGroup`/`setCustomBarGroup`/`customBarGroups`/`customBarIndexes`), `:727-733` (`selectedActionBarLocation`/`selectActionBarLocation`), `:735-748` (`primaryHeldItem`), `:750-763` (`secondaryHeldItem`), `:765-776` (`primaryHeldSlot`/`secondaryHeldSlot`), `:1094-1102` (`autoAddToCustomBar`)
  - `game/StarPlayerInventory.cpp:201-231` (`addItems` MaterialItem primary stack), `:233-255` (`addToBags` auto-add call), `:995-1054` (`checkInventoryFilter`, already E221a), `:1056-1078` (`retrieve`), `:1080-1092` (`swapCustomBarLinks`)
  - `game/StarItemBag.cpp:147-166` (`ItemBag::swapItems`), `:88-97` (`at` cleanup)
  - `game/StarItem.cpp:81-147` (`Item::setCount`/`stackableWith`/`couldStack`/`stackWith`/`consume`/`take`), `game/StarItem.hpp:173-177` (`itemSafeCount`/`itemSafeTwoHanded`)
  - `core/StarMultiArray.hpp:290-304` (`at` out-of-bounds text), `core/StarArray.hpp:232-241` (index array print `[g, i]`), `core/StarMaybe.hpp` (`Maybe::take`)
- Blood: `main.blood` 144,030 lines (SHA256 `d9bd376fabb4a4ff3009c674006cdd6162d5ba86d17b9166bf3c3db0c439c1f4`), E221a block `121374-122470` (`Pinv`, `pinv_retrieve`, `pinv_slot_store`, `pinv_stack_with`, `pinv_swap_custom_bar_links`, `pinv_check_inventory_filter`), E221b block `138823-139420` (`PinvBag`, `pinv_add_items`, `pinv_add_to_bags`, `pinv_auto_add_to_custom_bar` stub at `139038-139040`), E184 `InvSlot`/`ActionBarLoc` (`47163-47265`), `invt_slot_*`/`invt_bar_*` helpers.
- Wiki/reports: `wiki/m16s-player-inventory.md`, `coord/reports/E221-T1--midori-imp-e221b--r1.md`, `coord/reports/E221-T1--midori-ver-drafts--r3.md`.

## What changed
Parts (append `impl1.blood` then `tests1.blood` to `main.blood`; forward references only; no new imports):

- `/tmp/midori/e221c/parts/impl1.blood` (475 lines, SHA256 `82d4c96a0c1ad8f289558e2c1d151c21d3558cd69d63b51392bdab7f2b064d2c`; 32 top-level names, all `pinv_`/`Pinv*`, **0 collisions** against `main.blood`):
  - Geometry helpers: `PinvLinkRes`, `pinv_optslot_res_ok`/`_err`, `pinv_link_res_err`, `pinv_cbar_shape` (`customBarGroups`/`customBarIndexes` from `cfg.player_inventory` — the same JSON `pinv_new` read), `pinv_cbar_flat`, `pinv_cbar_oob_err`, `pinv_cbar_link_at`.
  - Custom bar API: `pinv_custom_bar_primary_slot`, `pinv_custom_bar_secondary_slot`, `pinv_set_custom_bar_primary_slot`, `pinv_set_custom_bar_secondary_slot`, `pinv_add_to_custom_bar`, `pinv_custom_bar_groups`, `pinv_custom_bar_indexes`, `pinv_custom_bar_group`, `pinv_set_custom_bar_group`, `pinv_selected_action_bar_location`, `pinv_select_action_bar_location`.
  - Held items: `PinvHeldProbe`, `pinv_primary_held_probe` (returns the item + source: swap/essential/custom-bar slot), `pinv_primary_held_item`, `pinv_secondary_held_item`, `pinv_primary_held_slot`, `pinv_secondary_held_slot`.
  - Wiring hooks: `pinv_cbar_auto_add` (real `autoAddToCustomBar`), `pinv_material_primary_stack` (`addItems` MaterialItem primary branch with custom-bar write-back), `pinv_set_swap_slot_item`.
  - Swap/equipment: `pinv_bag_swap_items` (`ItemBag::swapItems`), `pinv_shift_swap`, `pinv_clear_swap`.
- `/tmp/midori/e221c/parts/tests1.blood` (496 lines, SHA256 `4059bc31d108156af31df3355e89cc92b0dcc42ab43c1677d6aa2f9180a58316`; helpers `t221c_idb`/`t221c_cfg`/`t221c_link`, 8 test blocks `bloodbound.E221c …`).

### Required integration edits (2 small edits in the E221b block; the probe applies exactly these)
1. `main.blood:139076-139088` (`pinv_add_items` MaterialItem branch) — replace the inline swap/essential `if/else if` chain (lines `139076-139088`, from `if inv.swap_slot is .Some(primary) {` through its closing `}`) with:
   ```
           let ms = pinv_material_primary_stack(inv.clone(), .Some(items.clone()))
           if ms.ok == false { return pinv_item_res_err(ms.etype.clone(), ms.err.clone(), ms.inv.clone()) }
           inv = ms.inv.clone()
           if ms.item is .None { return pinv_item_res_ok(inv.clone(), .None) }
           items = ms.item ?? items
   ```
   (keeping the outer `if items.item_type == EG_IT_MATERIAL {` and its existing `if items.count == 0u64 { return ... }` line). Net replacement: lines `139076-139088` -> those 5 lines.
2. `main.blood:139123` (`pinv_add_to_bags` auto-add call) — replace
   ```
                           inv = pinv_auto_add_to_custom_bar(inv.clone(), invt_slot_bag(bname.clone(), (i & 255u64).to_i64()))
   ```
   with
   ```
                           let aa = pinv_cbar_auto_add(inv.clone(), invt_slot_bag(bname.clone(), (i & 255u64).to_i64()), idb.clone())
                           if aa.ok == false { return pinv_item_res_err(aa.etype.clone(), aa.err.clone(), aa.inv.clone()) }
                           inv = aa.inv.clone()
   ```
   The no-op stub `pinv_auto_add_to_custom_bar` (`139037-139040`) and its `// Deferred (E221c)` comment then have no callers; ORC may delete them or leave them.

## Comparison
| Item | Original | Blood (E221c draft) | Result |
|---|---|---|---|
| `customBarPrimarySlot`/`Secondary` (`:658-663`) | `m_customBar.at(m_customBarGroup, idx).first/second`; out-of-range -> `MultiArrayException("Out of bounds on MultiArray::at([g, i])")` (`StarMultiArray.hpp:290-304`, `StarArray.hpp:232-241`) | `pinv_custom_bar_primary_slot`/`secondary`: masked `uint8` index, `pinv_cbar_link_at`, exact error text | match |
| `setCustomBarPrimarySlot` (`:665-677`) | null/empty `itemsAt(*slot)` -> slot cleared; `slot && cbl.second == slot` -> swap first/second; else first = slot | `pinv_set_custom_bar_primary_slot`: normalize, retrieve (clean), swap on matching secondary, else store; retrieves with invalid slot propagate `ItemException` | match |
| `setCustomBarSecondarySlot` (`:679-695`) | `itemsAt` null or `itemSafeTwoHanded` -> slot cleared; matching primary and single-handed -> swap; else second = slot and clear primary if two-handed | `pinv_set_custom_bar_secondary_slot`: same order, two-handed checks, same swap/clear | match |
| `addToCustomBar` (`:697-706`) | loop `j < size(1)`, first link with both null gets `first = slot`, `break` | `pinv_add_to_custom_bar` | match |
| `customBarGroup`/`setCustomBarGroup`/groups/indexes (`:708-721`) | `uint8_t` returns (truncation), no validation on set | `pinv_custom_bar_group`/`groups`/`indexes` mask `& 255`; set stores `& 255` | match |
| `selectedActionBarLocation`/`selectActionBarLocation` (`:727-733`) | get/set `m_selectedActionBar` | `pinv_selected_action_bar_location`/`pinv_select_action_bar_location` | match |
| `primaryHeldItem` (`:735-748`) | swap -> essential `m_essential.value(key)` -> custom selection `at(group, idx).first` -> `itemsAt`; `at` can throw `MultiArrayException`, `itemsAt` `ItemException`/`OutOfRange` | `pinv_primary_held_probe` + `pinv_primary_held_item`; returns errors through `PinvItemRes` | match |
| `secondaryHeldItem` (`:750-763`) | `{}` if primary two-handed, swap non-null, selection empty or essential; `{}` if cbl.first two-handed; else `itemsAt(cbl.second)` | `pinv_secondary_held_item`: same checks; does NOT reject a two-handed secondary item (original does not either) | match |
| `primaryHeldSlot` (`:765-769`) | swap -> `SwapSlot`; custom selection -> `customBarPrimarySlot`; else `{}` | `pinv_primary_held_slot` | match |
| `secondaryHeldSlot` (`:771-776`) | swap or two-handed primary -> `{}`; custom selection -> `customBarSecondarySlot`; else `{}`; does not inspect secondary item | `pinv_secondary_held_slot` | match |
| `autoAddToCustomBar` (`:1094-1102`) | `pickupToActionBar` gate; `itemsAt(slot)` non-empty; `checkInventoryFilter(items, "autoAddToCustomBar")`; `addToCustomBar(slot)` | `pinv_cbar_auto_add` over `PinvConfig.pickup_to_action_bar` + `pinv_check_inventory_filter`; Json filter errors propagate | match |
| `setSwapSlotItem` (`:620-629`) | currency -> `addCurrency(currencyType, totalValue())`, swap = {}; else swap = items then `autoAddToCustomBar(SwapSlot())` | `pinv_set_swap_slot_item`; currency errors propagate; non-currency auto-add via `pinv_cbar_auto_add` | match |
| `shiftSwap` equipment (`:553-563`) | `itemAllowedAsEquipment(m_swapSlot, es)`; `equipSlot = m_equipment[es]` (inserts null entry); count <= 1 -> swap pointers + `swapCustomBarLinks(SwapSlot, slot)`; else if equip count == 0 -> `equipSlot = m_swapSlot->take(1)` (Item::take: clone setCount, source decremented) | `pinv_shift_swap` same branches (`pinv_eq_set` inserts entry, `eg_item_take` take) | match |
| `shiftSwap` trash (`:564-566`) | swap pointers + `swapCustomBarLinks(SwapSlot, TrashSlot)` | same | match |
| `shiftSwap` bag (`:567-572`) | `itemAllowedInBag(m_swapSlot, bagType)`; `m_bags[bagType]->swapItems(BS, m_swapSlot)` (operator[] inserts empty bag); `swapCustomBarLinks(SwapSlot, slot)` | `pinv_item_allowed_in_bag` + `pinv_bag_swap_items` (inserts empty `PinvBag` then `out of range list::at(N)` when bag missing); links swapped | match |
| `ItemBag::swapItems` (`StarItemBag.cpp:147-166`) | empty/null swap: return stored, slot null; stored present: `stackWith` true -> stored updated + return leftover (count-0 item stays non-null), false -> exchange; empty slot: store swap, return null | `pinv_bag_swap_items` reproduces all three plus the `at(pos)` cleanup and count-0 `Some` leftover | match incl. count-0 truthiness |
| `shiftSwap` tail (`:574-579`) | `!m_swapSlot` -> return slot {}; else return slot = slot (unconditional, even if the slot action did not apply) | `pinv_shift_swap` tail with `Some(_)` truthiness | match |
| `clearSwap` (`:583-614`) | return slot (taken) then equipment Head/Chest/Legs/Back then `m_bags.keys()` order; `trySlot` skips when swap null, stacks via `stackWith`, swaps links when swap became null; `tryBag` breaks when swap null or bag disallowed; returns `!m_swapSlot` | `pinv_clear_swap`; return slot consumed whenever present; bag slot index narrowed `i & 255` like `BagSlot.second`; filter errors propagate | match |
| `addItems` MaterialItem (`:221-227`) | `if (primary = primaryHeldItem()) primary->stackWith(items); if (items->empty()) return {};` | `pinv_material_primary_stack`: probe, stack into swap/essential/custom-bar slot with write-back (`pinv_slot_store` for slot), leftover or none | match |

## Independent recomputations
Hand-derived from the original functions above (not from Blood output) and asserted in `tests1.blood`; all 8 blocks pass.

| Input | Expected | Blood actual | Method / original |
|---|---|---|---|
| fresh `t221b_cfg` (2 groups × 3 indexes), set/add links | groups 2, indexes 3, group 0; `addToCustomBar` fills (0,0),(0,1),(0,2); 4th write ignored; group 1 fills (1,0) only | pass | `:697-721`, MultiArray shape |
| custom index 3 / group 2 | `MultiArrayException` `Out of bounds on MultiArray::at([0, 3])` / `([2, 0])` | pass | `StarMultiArray.hpp:290-304` |
| set primary to empty slot | link cleared | pass | `:669-670` |
| primary = secondary slot | links swap (both directions) | pass | `:672-675`, `:687-691` |
| primary = two-handed, set secondary | secondary set, primary cleared | pass | `:694-697` |
| secondary candidate two-handed | link stays clear | pass | `:683-685` |
| pickupToActionBar true, add stone 5 then dirt 3 | links (0,0)=extra0, (0,1)=main0 | pass | `:1094-1102`, `:247-248` |
| pickupToActionBar false | no link | pass | `:1095-1096` |
| autoAddToCustomBar typeBlacklist generic | placed in extra0, no link | pass | `:1099-1100` |
| autoAddToCustomBar typeWhitelist string | `JsonException` `Improper conversion to JsonArray from string` | pass | `StarJson.cpp`, `:1005` |
| auto-add on missing bag | `ItemException` | pass | `retrieve` |
| empty selection | primary/secondary item and slots all null | pass | `:735-776` |
| essential selection (item 4) | primary = 4, primary slot null, secondary null | pass | `:739-740,765-769` |
| custom link (wood7, dirt3) | primary wood7@main0, secondary dirt3@main1 | pass | `:742-747,755-763` |
| swap slot stone5 over custom selection | primary = stone5@swap, secondary null | pass | `:736,752` |
| link (sword, dirt) | secondary held item null (primary two-handed), secondary slot null; primary item sword | pass | `:752,770-773` |
| link (wood, sword) | secondary held item = sword (original does not re-check), secondary slot main2 | pass | `:755-763,774-775` |
| link (null, dirt) | primary null, secondary dirt | pass | `:742-746,760-761` |
| selection index 3 | `MultiArrayException` `[0, 3]` | pass | as above |
| link primary missing bag | `ItemException` | pass | `retrieve` |
| custom-bar primary wood50, add wood30 | main0 80, main1 20, link kept | pass | `:221-227,742-747` |
| custom-bar primary wood90, add wood25 | main0 100, leftover 15 -> extra0 | pass | stack then addToBags |
| swap wood50 + custom selection, add wood20 | swap 70, main0 unchanged 50 | pass | `:736` precedes custom |
| essential wood50, add wood20 | essential 70 | pass | `:739-740` |
| no primary, add wood30 | extra0 30; direct helper returns leftover 12 | pass | `:221-224` |
| empty swap + shiftSwap(equipment 0) with hat | swap = hat, equipment0 null, swap_return = eq0, link swap -> eq0 | pass | `:553-563,574-579`; `swapCustomBarLinks` `:1080-1092` |
| shiftSwap eq0 again | hat back to equipment0, swap null, return slot null | pass | same |
| swap stone5, shiftSwap(eq0) | no change, swap_return = eq0 | pass | `:574-579` |
| swap hat×2, shiftSwap(eq0 empty) | equipment0 hat1, swap hat1 | pass | `:559-561`, `StarItem::take` |
| swap stone5 / trash dirt3 | swap dirt3, trash stone5, link swap -> trash | pass | `:564-566` |
| empty slot bag, swap stone5 | extra0 stone5, swap null, return null | pass | `StarItemBag.cpp:151-153` |
| swap dirt3 into extra0 stone5 | extra0 dirt3, swap stone5, return extra0 | pass | `StarItemBag.cpp:157-160` |
| swap stone5 into extra0 stone30 | extra0 35, swap `Some` count 0, return extra0 | pass | `StarItemBag.cpp:157-160`, `Item::stackWith` |
| empty swap into extra0 stone35 | swap stone35, extra0 null, link swap -> extra0 | pass | `StarItemBag.cpp:151-153` |
| swap stone5 into extra filtered (whitelist headarmor) | unchanged, return extra0 | pass | `:568,574-579` |
| swap stone5 into extra malformed filter | `JsonException` `Improper conversion to JsonArray from string` | pass | `:17-24,1005` |
| swap stone5 into missing bag "nope" 0 | `OutOfRangeException` `out of range list::at(0)`, empty bag inserted | pass | `StarPlayerInventory.cpp:570`, `StarItemBag.cpp:148` |
| swap wood5, return slot main0 wood50 | main0 55, swap null, return null | pass | `:583-614` |
| swap hat1, no return slot | equipment0 hat, swap null | pass | `:593-596` |
| swap stone20, return none | extra0 (first bag, empty) 20, main1 50 unchanged | pass | `:598-610` |
| swap stone90; bag a [95, 95] | a0 100, a1 100, swap 80, false | pass | `:601-610` |
| swap stone5; default typeBlacklist generic | false, swap unchanged | pass | `:604-606` |
| swap null + return slot extra0 | return slot consumed, true | pass | `:592` |
| swap stone5; extra malformed filter | `JsonException` | pass | `:604` |
| setSwapSlotItem pixel×3 | money 30, swap null, no link | pass | `:620-623`, `StarCurrency.cpp` |
| setSwapSlotItem stone5 (pickup true) | swap stone5, link (0,0)=swap | pass | `:624-627` |
| setSwapSlotItem stone5 (pickup false) | swap stone5, no link | pass | `:1095` |
| setSwapSlotItem null | swap null | pass | `:625` |

## Commands
Probe `/tmp/midori/e221c/probe` (`package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from E221b probe; single root `.blood` = `main.blood` + the two wiring edits + `impl1.blood` + blank + `tests1.blood`, built by `/tmp/midori/e221c/build_probe.py`). All heavy runs through the Captain lock wrapper with `"/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe"`.

| Command | Result |
|---|---|
| probe build from `main.blood` 144,030 lines (`d9bd376f…`) | probe 144,995 lines, SHA256 `9bc3d8b9b2e5de83cde1d0f42354f7171615ce9b6c6330d7e1387f2efb002a2b` |
| `… blood.exe check probe.blood` | `ok: check`, exit 0 |
| `… blood.exe test --engine native probe.blood -k 'bloodbound.E221c'` | `picked=8 executed=8 passed=8 failed=0 skipped=0` |
| `… blood.exe test --engine native probe.blood -k 'bloodbound.E221a' -k 'bloodbound.E221b' -k 'bloodbound.E221c'` | `picked=23 executed=23 passed=23 failed=0` |
| collision scan: 32 new top-level names, `grep -cw` vs `main.blood` | 0 collisions |

## Deferred / risks
- **Deferred (E221d)**: `condenseBagStacks`, `sortBag`, `load`/`store`, `pullOverflow` integration.
- **Deferred (E221e)**: net store/delta, `netElementsNeedLoad`/`Store` (no-op on custom bar links until then).
- **Deferred (E221h/i/j/l)**: `setPlayer`, `blankInventory`, update/glue/storage; `swapSlotItem` accessor remains E221a's `pinv_swap_slot_item`.
- **Divergence (geometry)**: E221a's `Pinv` does not persist `m_customBar.size(0)/size(1)`, so `pinv_cbar_shape` re-reads `customBarGroups`/`customBarIndexes` from `cfg.player_inventory` (same JSON `pinv_new` validated). If a caller builds `Pinv` without that config, geometry reads 0 and all custom-bar accesses report out-of-range; no current caller does.
- **Divergence (errors as values)**: original `customBar*Slot`, `set*Slot`, `addToCustomBar`, `primaryHeldItem`, `secondaryHeldItem`, `heldSlot`, `shiftSwap`, `setSwapSlotItem` can throw (`MultiArrayException`, `ItemException`, `OutOfRangeException`, `JsonException`); the model returns them in result structs instead of throwing.
- **Divergence (count-0 item truthiness)**: `shiftSwap` stacking fully into a bag leaves `swap_slot = Some(count 0)` and sets `swap_return_slot = Some(slot)`, mirroring the original non-null `ItemPtr` (`!m_swapSlot` false); the model keeps `Some` rather than collapsing to `None`, so later `retrieve` cleans it to `None`.
- **Quirk preserved**: `secondaryHeldItem` returns a two-handed secondary item when the primary link is single-handed or empty (the original only checks `cbl.first`, `:755-757`); `cleanup()` enforces the invariant elsewhere.
- **Integration dependency**: the two edits above are mandatory; without edit 2 `autoAddToCustomBar` stays a no-op and without edit 1 the `addItems` custom-bar primary branch is absent, failing the wiring vectors.

## Next step
1. ORC: apply the two wiring edits above in the E221b block, then append `impl1.blood` (475 lines) + `tests1.blood` (496 lines) to `main.blood`; rerun `blood check`, targeted `-k 'bloodbound.E221c'`, full native suite, lint, release build.
2. Independent VER: recompute the swap-slot count-0 case, `shiftSwap` equipment-truthiness branches, `clearSwap` return-slot consumption, `setCustomBarSecondarySlot` two-handed clear, and run a mutation probe (e.g. flip `pinv_cbar_link_at` bounds check, drop `swapCustomBarLinks` in `pinv_shift_swap`, or make `pinv_cbar_auto_add` ignore `pickup_to_action_bar`).
3. Then claim E221d (condense/sort + load/store snapshots).
