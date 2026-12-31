# E221-T1 — orc-impl — r3 (E221c append + wiring edits)

**Scope.** Append the E221c custom-bar / action-bar / swap-slot draft and apply the two in-block edits it requires (`coord/reports/E221-T1--midori-imp-e221c--r1.md`).

## In-place edits to the E221b block

1. `pinv_add_items` MaterialItem branch now calls `pinv_material_primary_stack(inv, .Some(items))` and propagates its error, replacing the inline swap/essential stack chain (StarPlayerInventory.cpp:221-227 via primaryHeldItem :735-748).
2. `pinv_add_to_bags` auto-add now calls `pinv_cbar_auto_add(inv, slot, idb)` with error propagation; the no-op stub `pinv_auto_add_to_custom_bar` was removed.

## Append

- `main.blood` 144021–144992: impl 144021–144494 (`pinv_cbar_*`, `pinv_custom_bar_*`, `pinv_primary_held_*`, `pinv_secondary_held_*`, `pinv_set_swap_slot_item`, `pinv_bag_swap_items`, `pinv_shift_swap`, `pinv_clear_swap`, `pinv_material_primary_stack`, `pinv_cbar_auto_add`), tests 144497–144992 (8 blocks `bloodbound.E221c`).
- 32 new top-level names, 0 collisions.

## Gates (blood 0.0.28, cache `.blood-0.0.28\cache`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.E221c` | 8/8 |
| targeted `bloodbound.E221` (a+b+c) | 23/23 |
| full suite | 645/645 passed, failed=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build | ok |
| preview | exit 0, `OK 102 sources` |
