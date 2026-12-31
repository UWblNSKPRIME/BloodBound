# E221-T1 — orc-impl — r2 (N1 fix)

**Scope.** Fix the low-severity divergence N1 from `coord/reports/E221-T1--midori-ver-drafts--r3.md` in the integrated E221b block.

## Finding and fix

`pinv_add_to_bags` (`main.blood:139093`) took the empty-slot path through `eg_item_take(left, u64::MAX)` → `eg_item_set_count`, clamping the moved stack to `maxStack`. `StarPlayerInventory.cpp:247` moves the whole `ItemPtr` (`take(items)` is `StarAlgorithm.hpp:327-331`, not `Item::take`), so the full count lands in the slot.

The empty-slot branch now calls `pinv_bag_set_item(bag, i, .Some(left.clone()))` directly. The golden vector in `bloodbound.E221b ...` (was `tests1.blood:95-96`) now asserts `addItems(stone x150)` with `maxStack = 100` stores 150, matching the original.

## Gates (blood 0.0.28)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.E221b` | 8/8 |
| full suite | 632/632 passed, failed=0 |
| `blood lint main.blood` | 0 `: error lint` |
