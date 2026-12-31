# E221-T1 (E221c) — midori-ver-drafts — r5

**Verdict: ACCEPT.** E221c (`5472d27`, lines `144021..144991`) is integrated code-identical to the reported draft; the two edits it makes to the E221b block (`pinv_add_items` material branch → `pinv_material_primary_stack`, `pinv_add_to_bags` → `pinv_cbar_auto_add` with error propagation, `pinv_auto_add_to_custom_bar` removed) are the wiring the original needs and behave as `StarPlayerInventory.cpp` does. Its 8 tests plus E221a/E221b and my own independent E221c vectors pass.

## State verified

- Commit `5472d27`; `git show 5472d27:main.blood` = 146,201 lines (LF blob SHA-256 `77064bc025bea39e8d2e5676bcd44c22d840aedaa2e506660b28c38454cdfd99`; ORC's `6dba48f5…` is the CRLF working copy — same line count).
- E221c block `144021..144991` (971 lines: impl `144021..144496`, tests `144497..144991`); draft `/tmp/midori/e221c/parts/impl1.blood` (475 lines, `82d4c96a…4d2c`) + `tests1.blood` (496 lines, `4059bc31…8316`). Non-comment code lines 878 = 878 identical.
- E221b edits (`git show 5472d27 -- main.blood` hunks 1–3): exactly the three described changes, no other edits.

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| `autoAddToCustomBar` | `StarPlayerInventory.cpp:1094-1102`: skip when `!pickupToActionBar`; `itemsAt(slot)`; if item present and non-empty and `checkInventoryFilter(items, "autoAddToCustomBar")` → `addToCustomBar(slot)`; a filter JsonException propagates out of `addToBags` | `pinv_cbar_auto_add` `144287-144306` | Match; the r4 E221b seam now propagates the filter error instead of silently ignoring it. |
| `addToCustomBar` | `:701-708`: scan `j` in `0..size(1)` of the current group; first link with `!first && !second` gets `first = slot`; none → no-op | `pinv_add_to_custom_bar` `144152-144171` | Match. |
| `primaryHeldItem` | `:735-748`: swap slot → essential (when `EssentialItem`) → `customBar.at(group, idx).first`'s item via `itemsAt` | `pinv_primary_held_probe` `144196-144233`, used by `pinv_material_primary_stack` `144472-144495` | Match; the material stack writes through the custom-bar slot back into the bag, as the shared `ItemPtr` does in C++. |
| `shiftSwap` | `:549-580`: equipment (allowed-as-equipment; count ≤ 1 → swap with slot + `swapCustomBarLinks`; else empty slot → `take(1)`), trash swap + links, bag (allowed → `swapItems` + links); then `m_swapReturnSlot = slot` or empty | `pinv_shift_swap` `144370-144414` | Match. |
| `clearSwap` | `:582-614`: drain `m_swapReturnSlot` then Head/Chest/Legs/Back then bags in name order via `stackWith`; each success relinks `SwapSlot()`; returns `!m_swapSlot` | `pinv_clear_swap` `144416-144470` | Match. |
| `setSwapSlotItem` | `:612-622`: currency → `addCurrency` + clear; else assign + `autoAddToCustomBar(SwapSlot())` | `pinv_set_swap_slot_item` `144308-144329` | Match. |
| Custom-bar accessors | `:658-727`: `customBarPrimarySlot/SecondarySlot` read `at(group, idx)`; setters normalise, `retrieve` the slot (empty → None), swap on self-assignment (secondary also clears when the primary is two-handed) | `pinv_custom_bar_*`, `pinv_set_custom_bar_*_slot` `144071-144151` | Match; out-of-range uses the `MultiArray::at([g, i])` text. |

## Independent vectors (my test, probe `probe_w4i`)

Test `bloodbound.E221c independent checks`:

| Vector | Expected (hand-derived) | Result |
|---|---|---|
| `pickupToActionBar = true`, add stone ×5 to empty inv | extra.slot0 = 5; custom-bar link (0,0) primary = BagSlot(extra, 0), secondary None | pass |
| `pickupToActionBar = false`, same add | link (0,0) stays empty | pass |
| wood 30 in extra.slot0, custom bar primary (0,0) = that bag slot, select custom bar 0, add wood ×20 | extra.slot0 = 50 (stacks through the custom-bar primary), no leftover | pass |
| swap slot = axe 1, main.slot0 = stone 5, `shiftSwap(BagSlot(main,0))` | swap = stone 5, main.slot0 = axe 1 | pass |

## Commands

Probe `/tmp/midori/ver-drafts/r4/probe_w4/` = committed `5472d27` `main.blood` + package files; `probe_w4i` = `probe_w4` + my tests (`indep_w4.blood`, `indep_w2.blood`).

| Command | Result |
|---|---|
| `check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E221c' -k 'bloodbound.E227c' -k 'bloodbound.E221b'` (w4) | `picked=21 executed=21 passed=21 failed=0` (E221c 8/8, E221b 8/8, E227c 5/5) |
| `test --engine native probe.blood -k 'bloodbound.E221'` (w4i) | `picked=26 executed=26 passed=26 failed=0` (E221a+E221b+E221c plus my 3 tests) |

## Deferred (unchanged)

NetElement serialisation of the custom bar, UI drag/drop, `autoAddToCustomBar` runtime configuration file.

## Next step

No change requested for E221c.
