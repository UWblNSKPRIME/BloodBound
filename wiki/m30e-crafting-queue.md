# M30e — P4a-3 crafting queue, ingredient consumption and refusals

Integrated 2027-01-02: `main.blood` 167 282–167 867 (`p4c_*`/`P4c*`, 10 test blocks `bloodbound.P4c`). Draft `coord/reports/PLAN--midori-imp-p4a3--r1.md`; ORC report `PLAN--orc-p4a3--r1.md`.

- `P4cCraft` sits on `idb_*` and `pinv_*`: a FIFO queue of at most 64 orders (recipe + remaining + timer). `p4c_enqueue` refuses when `idb_can_make` is false; zero duration or `disable_timer` completes at once. `p4c_tick(dt)` counts down with the game timer, batches `min(remaining, craft_count)` per turn, and loops like `while (wrapTick())`.
- `p4c_consume_ingredients` spends currency first, then items by need/have (`pinv_consume_currency`, `pinv_consume_items`); the result goes through `eg_idb_item` (maxStack clamp) and `pinv_add_items`. Without ingredients the call returns `InsufficientIngredients` with need/have, the inventory is untouched and the queue stalls. `p4c_recipe_from_cfg` reads a recipe from config; `p4c_max_craftable` clamps with `max_spin`.

## Deferred

Spill drops (kept in `P4cCraft.spill`), blueprint learning, sound and UI.

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P4c` | 10/10 |
| full suite | 777/777, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
