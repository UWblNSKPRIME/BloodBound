# E221-T1 — midori-imp-e221b — r1

**Status: sandbox draft ready for ORC integration (E221b only).** Implements `PlayerInventory::addItems`/`addToBags`/`itemsCanFit`/`hasItem`/`hasCountOfItem`/`consumeItems`/`takeItems`/`availableItems` and `ItemDatabase::normalizeBag` over the integrated E221a `Pinv`/`pinv_*` value core. Probe `blood check` is `ok` and 8/8 targeted `bloodbound.E221b` tests pass on the current `main.blood` snapshot (SHA256 `bae7e5ef…`). Independent verification still required.

## Read
- Original (`OpenStarbound/source`):
  - `game/StarPlayerInventory.cpp:201-231` (`addItems`), `:233-255` (`addToBags`), `:257-283` (`itemsCanFit`), `:285-287` (`hasItem`), `:289-307` (`hasCountOfItem`), `:309-400` (`consumeItems`), `:402-412` (`takeItems`), `:414-416` (`availableItems`)
  - `game/StarPlayerInventory.cpp:735-748` (`primaryHeldItem`, swap/essential branches consumed by `addItems`), `:1094-1102` (`autoAddToCustomBar`, seam), `:418-435` (armor getters), `:630-653` (currencies)
  - `game/StarItemBag.cpp:88-97` (`at` const_cast cleanup), `:108-112` (`setItem`), `:169-178` (`consumeItems(pos,count)`), `:180-206` (`consumeItems(descriptor,exact)`), `:208-216` (`available`), `:218-221` + `:232-262` (`itemsCanFit`/`itemsFitWhere`), `:285-304` (`stackItems`), `:347-356` (`stackTransfer`), `:358-381` (`bestSlotAvailable`); header `game/StarItemBag.hpp:63-88,108-113`
  - `game/StarItemDatabase.cpp:75-88` (`normalizeBag`)
  - `game/StarItem.cpp:81-147` (`setCount`/`stackableWith`/`couldStack`/`stackWith`/`matches`/`consume`/`take`); `game/StarItemDescriptor.cpp:8-98` (`singular`/`withCount`/`multiply`/`operator==`); `game/items/StarCurrency.cpp:7-40` (`currencyType`/`totalValue`)
  - `core/StarAlgorithm.hpp:323-330` (`take(T&)` move-reset used as `take(items)` at `StarPlayerInventory.cpp:247`), `core/StarException.hpp:63-75` (`starAssert` is a no-op outside `STAR_DEBUG`)
- Blood: `main.blood` snapshot 138157 lines (SHA256 `bae7e5ef0d803dcb255eb335faceaaeab20be7abb6128cb4683727832601a28b`) with E221a integrated at `main.blood:121819-123046` (`Pinv`, `PinvBag`, `pinv_*`); E220g `EgItem` (`main.blood:95632-95679`) and helpers (`eg_item_take`/`eg_item_stack_with`/`eg_item_consume`/`eg_item_matches_desc`, `:96229-96301`); E184 `InvSlot`/`ActionBarLoc` (`main.blood:47200-47260`).
- Reports/wiki: `coord/reports/E221-T1--midori-imp-e221--r1.md` (wave split, E221a), `coord/reports/E221-T1--codex-rcn-16--r1.md`, `docs/WORKFLOW.md`, `CREW.md`.

## What changed
Parts (append `impl1.blood`, then `tests1.blood` to `main.blood`; forward references only, no new imports):

- `/tmp/midori/e221b/parts/impl1.blood` (539 lines; 26 top-level definitions, all `pinv_*`/`Pinv*`):
  - `PinvBag` helpers mirroring `ItemBag`: `pinv_bag_at_clean`, `pinv_bag_stack_transfer`, `pinv_bag_best_slot`, `pinv_bag_stack_items`, `pinv_bag_items_can_fit`, `pinv_bag_available`, `pinv_bag_consume_pos`, `pinv_bag_consume_desc`, `pinv_bag_set_item`.
  - `pinv_add_items` (`:201-231`: empty/currency/4 armor slots/`MaterialItem` primary-held stack/`addToBags`), `pinv_add_to_bags` (`:233-255`: name-sorted bags, filter check, `stackItems`, first empty slot via `take(items)` = move-reset, `autoAddToCustomBar` seam).
  - `pinv_items_can_fit` + `PinvFitRes` (`:257-283`); `pinv_has_count_of_item`/`pinv_has_item` (`:285-307`); `pinv_consume_items` (`:309-400`: bag availability computed with default `exactMatch=false`, bags consumed with requested `exactMatch`, equipment over-consumption loop, swap, trash); `pinv_take_items` + `PinvTakeRes` (`:402-412`); `pinv_available_items`/`pinv_normalize_bag`/`pinv_norm_add` + `PinvNormRes` (`StarItemDatabase.cpp:75-88`).
  - `pinv_auto_add_to_custom_bar` (no-op seam, `:1094-1102`), `pinv_wadd`/`pinv_wsub` (`@overflow(wrap)`), `pinv_u64_in`.
- `/tmp/midori/e221b/parts/tests1.blood` (545 lines; 14 `t221b_*` helpers and 8 tests `bloodbound.E221b …`).

Collision check against `main.blood` (prior to this wave): every new `pinv_*`/`Pinv*`/`t221b_*`/`pinv_bag_cfg_obj` name has 0 exact-word hits (checked all 40 top-level names; `grep -cw`).

## Comparison
| Item | Original | Blood (E221b draft) | Result |
|---|---|---|---|
| `addItems` empty/currency | null or `empty()` -> null; currency -> `addCurrency(currencyType, totalValue())`, null (`:201-209`) | `pinv_add_items`: `.None`/count 0 -> `.None`; `item_type == EG_IT_CURRENCY` -> `pinv_add_currency(cur_type, cur_total_value)` (`@overflow(wrap)` multiply), JsonException propagates with the inserted-0 currency entry kept | match |
| `addItems` equipment | `is<HeadArmor>`/Chest/Legs/Back + `!headArmor()` etc -> `m_equipment[slot] = items->take(1)` (`:212-219`) | slot 0/1/2/3 via `eg_item_take(items,1)`; `pinv_head_armor` is `Some` even for count 0 (`as<HeadArmor>` non-null) | match |
| `addItems` material primary | `is<MaterialItem>` && `primaryHeldItem()` -> `primary->stackWith(items)`; empty leftover returns null (`:221-227`) | swap-slot and essential-item branches of `primaryHeldItem` (`:735-748`) stack in place (`eg_item_stack_with`), writing back to `swap_slot`/`essential`; custom-bar branch Deferred to E221c | match on wired branches; custom-bar primary Deferred |
| `addItems` -> bags | `addToBags(std::move(items))` (`:230`) | `pinv_add_to_bags` | match |
| `addToBags` | null/empty -> null; iterate `m_bags` (`std::map` name order): `itemAllowedInBag` -> `stackItems` (stacksOnly, no empty slots) -> if null `break`; find first `!at(i)` slot, `setItem(i, take(items))` (move-reset to null), `autoAddToCustomBar`, `break` inner; leftover returned (`:233-255`) | name-sorted `inv.bags`; same stop/continue control flow: after placement `cur` becomes `.None`, next bag's filter check runs on null (`itemAllowedInBag(null)` true) then `stackItems(null)` returns null and breaks; leftover carried across bags; first empty slot `eg_item_take(left, highest)` reproduces `Item::take`'s `setCount` maxStack clamp (50 of 150 lost) | match incl. quirks |
| `itemsCanFit` | null/empty 0; Currency -> count; armor empty slots ++; each allowed bag `itemsCanFit`; `min(canFit, count)` (`:257-283`) | `pinv_items_can_fit`: same order, bag loop updates bags (cleanup mutation persists as in `ItemBag::at` `const_cast`), filter errors propagate (`PinvFitRes`) | match |
| `hasItem` / `hasCountOfItem` | `descriptor.singular()`; swap, trash, equipment by `matches(one, exact)`, bags `available(one, exact)`; `hasItem = count >= descriptor.count()` (`:285-307`) | `pinv_has_count_of_item` (wrapping u64 adds), `pinv_has_item` | match |
| `consumeItems` | count 0 -> true; bag availability uses default `exactMatch=false` (`:317`); equipment/swap/trash use `exactMatch`; total < count -> false; bags in name order `min(leftover, avail)` and `consumeItems(one.multiply(q), exact)`; equipment loop uses non-decremented `quantity` (`:352-368`); swap/trash via `quantity -= toConsume`; `starAssert`s (`:347,361,366,379,393,398`) | `pinv_consume_items`: same computations; release `starAssert` no-op so the exact-mismatch bag consume and the equipment `leftoverQuantity` wrap do not abort; both original release quirks reproduced | match (debug-abort divergence documented) |
| `takeItems` | `hasCount >= count \|\| (takePartial && hasCount > 0)` -> `withCount(min(count, hasCount))`, `consumeItems` (result ignored), return descriptor; else default descriptor (`:402-412`) | `pinv_take_items` + `PinvTakeRes`; default descriptor `eg_desc_null()` (`""`, count 0, `{}`) | match |
| `availableItems` / `normalizeBag` | `normalizeBag(allItems())`: skip null; `[ItemDescriptor(name,1)] += count`; if `!parameters().toObject().empty()` also `[ItemDescriptor(name,1,parameters)] += count` (`StarItemDatabase.cpp:75-88`, `StarPlayerInventory.cpp:414-416`) | `pinv_for_every_item`/`pinv_all_items` then `pinv_normalize_bag`; base key `{}` params, params key only for non-empty object params; key identity via `eg_desc_equal` (structural Json equality); deterministic insertion order (C++ HashMap order is hash-dependent) | match modulo HashMap order divergence |
| `PinvBag` | `ItemBag::at` clears empty items on every access (`:92-97`), `available` iterates raw `m_items` without cleaning (`:208-216`), `itemsFitWhere` empty-slot `stackTransfer` returns `from->count()` (`:350-351`), `bestSlotAvailable` stackable-first then empty (`:358-381`) | mirrored exactly; `pinv_bag_available` guards `descriptor.count()==0` (C++ div-by-zero UB, unreachable from singular-only callers) | match |

## Independent recomputations
All hand-derived from the original functions above (no Blood output used to pick expectations) and asserted in `tests1.blood`:

| Input | Expected | Blood actual | Method / original |
|---|---|---|---|
| addItems stone 5 into empty config (bags sorted extra(1), main(4), objects(2)) | extra slot 0 = stone 5, main empty, leftover none | pass (`addItems bags and take clamp`) | `:233-252`; `std::map` order |
| addItems stone 150 into 1-slot bag, maxStack 100 | slot 0 = 100, leftover none (50 lost: `Item::take` `setCount` clamp, `StarItem.cpp:134-147`) | pass | `:247` + `StarItem.cpp:139` |
| extra 20 + main 50, add 30 | extra 50, main 50 | pass | `:241` stacks first |
| extra 50 + main 50, add 80 | extra 100, main 80 (leftover 30 carried to next bag) | pass | `:241-251` |
| main size 2 (slot0 90), add 20 | slot0 100, slot1 10 | pass | stack then first empty slot |
| main size 1 (slot0 90), add 30 | slot0 100, leftover 20 | pass | no empty slot -> return leftover |
| a 95 + b 95, add 20 | a 100, b 100, leftover 10 | pass | leftover carried across bags |
| addItems pixel×3 (money value 10) | money 30, no bag items | pass (`currency and equipment`) | `:206-209`, `StarCurrency.cpp:39-40` |
| addItems pixel×200 with playerMax 1000 | money 1000 | pass | `:642-645` cap |
| currencies config `{}` + pixel | JsonException `No such key in Json::get("money")`, money 0 inserted | pass | `:640-645` |
| hat ×1 empty inv | equipment slot 0 hat 1, bags empty | pass | `:212-213` |
| hat2 with hat in head | extra slot 0 hat2 | pass | `:212` condition false -> bags |
| chest/legs/back | slots 1/2/3 | pass | `:214-219` |
| hat ×2 | equipment 1, extra slot 0 hat 1 | pass | `take(1)` then bags |
| head slot hat count 0 + hat ×1 | bag gets hat 1, equipment stays 0 (pointer non-null) | pass | `as<HeadArmor>` `:418-420` |
| swap wood 50 + addItems wood 30 (material) | swap 80, bags empty | pass (`material primary and filters`) | `:221-227,735-737` |
| swap wood 100 + add wood 10 | swap 100, extra slot 0 wood 10 | pass | `stackWith` room 0 |
| swap wood 90 + add wood 25 | swap 100, extra 15 | pass | |
| essential(1) wood 50 + add wood 20 | essential(1) 70, bags empty | pass | `:739-740` |
| swap stone 5 + add wood 10 | swap 5, extra 10 | pass | non-stackable |
| swap stone 5 + add stone 10 | swap 5, extra 10 (bags only for MaterialItem) | pass | `:221` |
| bags a(blacklist headarmor), b(whitelist headarmor), c; hat in head; add hat2 | a empty, b hat2, c empty | pass | `:237-239` |
| first bag `typeWhitelist:"generic"` | JsonException `Improper conversion to JsonArray from string`, nothing placed | pass | `:17-24,995-1054` |
| ghost item name | ItemException `No such item 'ghost'` | pass | `StarItemDatabase.cpp:184-193` |
| itemsCanFit empty inv stone 10 / 150 / pixel 7 | 10 / 150 / 7 | pass (`itemsCanFit`) | `:257-283`, `:218-262` |
| itemsCanFit hat 1 / hat 2 empty inv | 1 / 2 (equipment +1, each empty slot returns from->count()) | pass | `StarItemBag.cpp:350-351` |
| single bag slot0 stone 90, stone 20 | 10 | pass | room 100-90 |
| slot0 stone100, stone 20 | 0 | pass | no transfer |
| slot0 stone{a:1} 90, stone{} 20 | 0 (params mismatch, no empty slot) | pass | `stackableWith` params |
| bag a rejects generic | 0 | pass | filter allowed check |
| filter error | JsonException `Improper conversion to JsonArray from string` | pass | |
| zero-count item in slot0, stone 3 | 3 and slot0 cleaned to null | pass | `:92-97` |
| hasCountOfItem stone, exact false / true | 29 / 22 (equip 4 + extra 5 + main 10 + swap 3 + params item 7) | pass (`hasItem and count`) | `:289-307` |
| descriptor stone 5 params {a:1}, exact true / false | 7 / 29 | pass | `available` name-only vs params |
| hasItem 22 true / 23 false / 0 true / nope false | all | pass | `:285-287` |
| zero-count item in bag | 24 (drops 5) | pass | |
| consume items stone 1 of 122 | extra 29, rest unchanged, true | pass (`consumeItems`) | `:309-400` bag order |
| consume 60 | extra cleared, main slot0 cleared, slot1 40, swap/trash/equip unchanged | pass | bag consume first slot 20 then 10 |
| consume 123 | false, no change | pass | `totalAvailable < count` |
| consume 122 | all bags cleared, equipment/swap/trash left as Some count 0 | pass | `Item::consume` does not null items |
| consume count 0 / null descriptor | true, no change | pass | `:310-311` |
| consume dirt 3 with 2 available | false | pass | |
| consume stone{} 5 exact=true, bag holds stone{a:1} 10 | returns true, nothing consumed (release starAssert no-op) | pass | `:317` vs `:345` |
| equipment slot0 stone 1, slot3 stone 5, consume 4 | slot0 0, slot3 1 (over-consume quirk, back slot takes min(5,4)=4) | pass | `:358` quantity not decremented |
| equipment slot0 stone 4, consume 2 | slot0 2 | pass | |
| swap 10 + trash 5, consume 12 | swap 0, trash 3 | pass | `:370-396` |
| exact=true matching params consume 4 of 10 | 6 left | pass | |
| takeItems stone 5 of 122 | desc stone 5 `{}`, extra 25 | pass (`takeItems`) | `:402-412` |
| takeItems stone 200 partial=false | default descriptor `""`/0/`{}`, no change | pass | |
| takeItems stone 200 partial=true | desc count 122, inventory emptied (count 0 items in equip/swap/trash) | pass | |
| takeItems count 0 | desc stone 0, no change | pass | `withCount(0)` |
| takeItems partial with 0 available | default descriptor | pass | |
| takeItems null descriptor count 1 | default descriptor | pass | |
| exact params take 4 of 10 | desc 4, 6 left | pass | |
| exact plain stone 4 when only 1 plain + 10 params-a:1 | default descriptor (params filter) | pass | `hasCountOfItem exact` |
| exact plain stone 1 with 1 plain in main + 10 params-a:1 in extra | desc 1, nothing consumed (bag-consume exact fail), main 1, extra 10 | pass | `:317` quirk |
| normalizeBag: equip stone 4, extra stone 5, main stone{a:1} 7, main dirt 2, swap stone 3, trash dirt 2 | entries `stone{}` 19, `stone{a:1}` 7, `dirt{}` 4 (len 3) | pass (`availableItems normalizeBag`) | `StarItemDatabase.cpp:75-88` |
| params variants {a:1}×7 + {a:1}×5 + {a:1,b:2}×3 | base 15, {a:1} 12, {a:1,b:2} 3 | pass | base key accumulates with param key |
| zero-count slot + stone 2 | 1 entry count 2 | pass | `forEveryItem` cleanup |

## Commands
Probe `/tmp/midori/e221b/probe` (`package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from BloodBound; single root `.blood` = `main.blood` + `impl1.blood` + blank + `tests1.blood`). All heavy runs via `blood-run.sh` with `"/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe"`.

| Command | Result |
|---|---|
| probe build from `main.blood` 138157 lines (`bae7e5ef…`) | probe 138835 lines, SHA256 `a21570ea6a116e2befc6d47c3b30e57e291f778f4438f0a3f5190d29922d5491` |
| `… blood.exe check probe.blood` | `ok: check`, exit 0 |
| `… blood.exe test --engine native probe.blood -k 'bloodbound.E221b'` | `ok listed=0 picked=8 executed=8 passed=8 failed=0 skipped=0 refused=0`, exit 0 |
| Parts | `impl1.blood` 539 lines SHA256 `b2a2b3d0b9d8b1e4ecee0f44e2754426cc75b846ad3b7607a19a4f79324c02a0`; `tests1.blood` 545 lines SHA256 `d0047f480f04ace836174b00f0149668ce8315ba5fa344ab0ba26eb1c50547e1` |

Reproduce:
```bash
# from /tmp/midori/e221b
cp /d/Projects/BloodStarBound/BloodBound/main.blood probe/probe.blood
cat parts/impl1.blood >> probe/probe.blood && echo >> probe/probe.blood && cat parts/tests1.blood >> probe/probe.blood
W=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
B="/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe"
cd probe
bash "$W" "$B" check probe.blood
bash "$W" "$B" test --engine native probe.blood -k 'bloodbound.E221b'
```

## Deferred / risks
- **Deferred (E221c)**: `autoAddToCustomBar` (`StarPlayerInventory.cpp:1094-1102`) is the no-op seam `pinv_auto_add_to_custom_bar`; `primaryHeldItem` custom-bar branch (`:742-747`) returns no held item because E221a's `Pinv` does not retain custom-bar groups/indexes geometry (swap and essential branches are wired). Custom-bar mutators, selected action bar, swap return slot remain E221c.
- **Deferred (E221d)**: load overflow (`pullOverflow` semantics unchanged from E221a).
- **Divergence**: `starAssert` compiled out in release (`core/StarException.hpp:72-75`): the exactMatch bag-consume mismatch (`:317` vs `:345`) and the equipment `leftoverQuantity` wrap (`:358,366`) proceed silently as in the release original; debug builds would abort at those asserts.
- **Divergence**: `normalizeBag` returns deterministic insertion-order `(SDesc, u64)` entries; C++ `HashMap<ItemDescriptor,uint64_t>` iteration order is hash-dependent. Key equality is structural (`eg_desc_equal`), key descriptor count is 1.
- **Divergence**: `pinv_bag_available` returns 0 when `descriptor.count()==0` (C++ integer division by zero UB; unreachable from the singular-only callers here).
- **Not run**: lint, release build, full native suite (optional for a draft; ORC runs them on integration).
- **No independent verification yet**: author tests only (8/8). ORC should assign a VER pass (recompute `addItems`/`consumeItems` quirks, bag placement order, normalizeBag merge vectors; mutation probe such as removing the `exactMatch=false` availability at `:317` or the `Item::take` maxStack clamp).

## Next step
1. ORC: append `impl1.blood` (539 lines) + `tests1.blood` (545 lines) to `main.blood` after the E221a block (`main.blood:121819-123046`); no new imports; rerun `blood check`, targeted `-k 'bloodbound.E221b'`, full native suite, lint, release build.
2. Independent VER: verify the comparison table, the release `starAssert` quirks, and run a mutation probe on `pinv_bag_available` (force `exactMatch=true`) and on `pinv_add_to_bags` (drop the first-empty-slot scan).
3. Then claim E221c (custom bar / action bar / `autoAddToCustomBar` / `primaryHeldItem` custom-bar branch).
