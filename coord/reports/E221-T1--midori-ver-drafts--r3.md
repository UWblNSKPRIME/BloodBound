# E221-T1 (E221b) — midori-ver-drafts — r3

**Verdict: ACCEPT with one reported divergence (N1, low).** E221b (`c78596a`, lines `138886..139969`) is integrated code-identical to the draft, its 8 tests pass, and the transfer logic matches `StarPlayerInventory.cpp:201-416` and `StarItemBag.cpp`/`StarItemDatabase.cpp` on review. **N1:** the empty-slot placement in `addToBags` clamps the stack to `maxStack` and drops the excess, but the original moves the whole item pointer (`take(items)` from `StarAlgorithm.hpp:327-331`, not `Item::take`), so a 150-count stack over a 100 max lands as 150 in the original and 100 (50 lost) in the model. The golden test at `tests1.blood:95-96` encodes the clamp, so the suite cannot see it.

## State verified

- Commit `c78596a`; `git show c78596a:main.blood` = 142,403 lines (LF blob SHA-256 `6e9d3652…0208`).
- E221b block `138886..139969` (1,084 lines); draft `/tmp/midori/e221b/parts/impl1.blood` (539 lines, SHA-256 `b2a2b3d0…02a0`) + `tests1.blood` (545 lines, SHA-256 `d0047f48…47e1`). Non-comment code lines 979 = 976 + the 3 trailing lines my first slice cut (full block matches exactly).

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| `addItems` | `:201-231`: null/empty → null; currency → `addCurrency(type, totalValue())`; armor slots Head/Chest/Legs/Back when empty; MaterialItem stacks into `primaryHeldItem()` (swap / essential / custom-bar); else `addToBags` | `pinv_add_items` `139106-139155` | Match on the wired branches; custom-bar primary is documented Deferred (E221c). |
| `addToBags` | `:233-255`: `if (!items || items->empty())` → null; `m_bags` in name order; `itemAllowedInBag(null) == true` (`:17-24`); `stackItems`; first `!at(i)` slot → `setItem(i, take(items))` (move-reset; `at()` clears empty items, `StarItemBag.cpp:92-97`); `autoAddToCustomBar`; leftover returned | `pinv_add_to_bags` `139156-139197` | Control flow, bag order and cleanup match. Placement count diverges — N1. |
| `itemsCanFit` | `:257-283` + `StarItemBag.cpp:218-262,347-381`: equipment empty-slot increments, bags where allowed, `min(canFit, count)`; empty slot `stackTransfer(null, from) = from->count()`; `bestSlotAvailable` stackable-first | `pinv_items_can_fit` `139212-139238`, `pinv_bag_items_can_fit` `138996-139022` | Match; `itemsCanFit(stone 150)` = 150 on both sides (so the model's own clamp is inconsistent with its own `itemsCanFit`). |
| `hasItem` / `hasCountOfItem` | `:285-307`: swap/trash/equipment by `matches(one, exact)`, bags `available(one, exact)` (`count/descriptor.count()`, `one` = singular so ÷1) | `pinv_has_count_of_item` / `pinv_has_item` | Match; sums wrap with `pinv_wadd`. |
| `consumeItems` | `:309-400`: bag availability computed with default `exactMatch=false` (`:317`), bags consumed with `exactMatch`, equipment loop uses non-decremented `quantity` (over-consume quirk `:352-368`), swap/trash `leftoverCount -= min(...)` | `pinv_consume_items` `139271-139367` | Match, including the release `starAssert` no-op quirks. |
| `takeItems` | `:402-412`: `hasCount >= count || (takePartial && hasCount > 0)` → `withCount(min)` + `consumeItems`, else default descriptor | `pinv_take_items` | Match. |
| `availableItems` / `normalizeBag` | `:414-416`, `StarItemDatabase.cpp:75-88`: skip null; `[name,1] += count`; if params object non-empty also `[name,1,params] += count`; unsigned wrap | `pinv_normalize_bag` `139396-139419`, `pinv_norm_add` | Match (wrap verified; C++ `HashMap` order is unspecified, the model keeps insertion order). |

## N1 — over-maxStack placement (counterexample)

- Original: `StarPlayerInventory.cpp:247` `pair.second->setItem(i, take(items));` — `take` is `template <typename T> T take(T& t)` (`core/StarAlgorithm.hpp:327-331`), i.e. move-reset of the `ItemPtr`; `ItemBag::setItem` (`StarItemBag.cpp:108-112`) assigns the slot directly; nothing calls `Item::setCount`, so a 150-count stack goes in as 150.
- Model: `pinv_add_to_bags` `139180` calls `eg_item_take(left, 18446744073709551615u64)`, and `eg_item_take` (`95871-95880`) routes through `eg_item_set_count(..., false)` (`95824-95829`), which clamps to `maxStack`; the remainder is discarded (not returned as leftover).
- Counterexample test (`probe_w2i`, my test `bloodbound.E221b overstack divergence`): fresh inventory (bags extra(1)/main(4)/objects(2)), `pinv_add_items(inv, stone ×150)` with `stone.maxStack = 100`:
  - original: leftover null, `extra.slot[0].count == 150`;
  - model: leftover null, `extra.slot[0].count == 100` (50 lost).
  - Run output: `fail cases=1: … (probe.blood:142456) 100 != 150`.
- The integrated test `bloodbound.E221b addItems bags and take clamp` (`tests1.blood:95-96`: "Item::take clamps the taken clone to maxStack while clearing the source: 150 -> 100, 50 lost") asserts the clamped value, so it passes on the wrong behaviour.
- Suggested fix: in the empty-slot path store `left` unchanged (`pinv_bag_set_item(bag, i, .Some(left))`) and clear `cur`, and update that test vector to 150. Severity: low — only reachable when a caller hands `addItems` a stack above the item's `maxStack` (normal item construction clamps).

## Independent vectors (my test, probe_w2i)

Test `bloodbound.E221b independent checks` (all pass):

| Vector | Expected (hand-derived) | Result |
|---|---|---|
| add 45 stone to empty inv | extra.slot0 = 45, main empty (bags iterate name order) | pass |
| add 70 more | extra.slot0 = 100, main.slot0 = 15, no leftover | pass |
| `hasCountOfItem(stone,1,false)` | 115 | pass |
| `itemsCanFit(stone 130)` | 130 | pass |
| `consumeItems(stone 50)` | extra 50, main 15 | pass |
| `takeItems(stone 100, partial)` | descriptor stone ×65, both slots empty (None) | pass |
| `availableItems` on dirt 3 + stone{a:1} 7 + dirt 4 | 3 entries: dirt{} 7, stone{} 7, stone{a:1} 7 | pass |
| `normalizeBag([dirt ×(2^64−6), dirt ×10])` | 1 entry, count 4 (u64 wrap) | pass |

## Commands

Probe `/tmp/midori/ver-drafts/r4/probe_w2/` = committed wave-2 `main.blood` + package files; `probe_w2i` = `probe_w2` + `indep_w2.blood`.

| Command | Result |
|---|---|
| `check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E217b' -k 'bloodbound.E227b' -k 'bloodbound.E221b' -k 'bloodbound.E222b'` (w2) | `picked=28 executed=28 passed=28 failed=0` (E221b 8/8) |
| `test --engine native probe.blood -k 'bloodbound.E221b' -k 'bloodbound.E222b'` (w2i) | `picked=21 executed=21 passed=20 failed=1` — only the N1 counterexample test |

## Next step

ORC: fix the `pinv_add_to_bags` empty-slot placement (store the full item) and its golden vector; everything else in E221b is accepted.
