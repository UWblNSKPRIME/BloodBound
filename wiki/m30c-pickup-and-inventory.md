# M30c — P4a-2 pickup and inventory moves

Integrated 2027-01-02: `main.blood` 165 647–166 481 (`p4p_*`/`P4p*`, 33 declarations, 9 test blocks `bloodbound.P4p`). Draft `coord/reports/P4a-2--BLOO-68--r1.md`; ORC report `PLAN--orc-p4a2--r1.md`.

- Drop scan over `P4hWorld.drops`: requested set, reset every `step % itemRequestReset`, dead clears, `DropDist` box with wrapped distance, `TakeBy` only when `itemsCanFit != 0`; the server request is `p4p_request_drop`.
- Give/pickup: a dead or full inventory leaves the drop untouched, `consumeOnPickup` is honoured, `pinv_add_items` order preserved, the remainder spawns at the player.
- Moves: LMB shift-swap, RMB take one/half/swap, action bar, Q drop, clear swap (`StarPlayer.cpp` handlers, `StarWorldClient.cpp:1445-1470,2239-2242`).

## Deferred

Drop physics, sound and the network send of the pickup (see the draft).

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P4p` | 9/9 |
| full suite | 762/762, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
