# P4a-2 — BLOO-68 — r1 (pickup of world drops into the inventory and inventory moves / click semantics)

**Verdict: draft parts ready (value core, headless).** Wave P4a-2 of `coord/reports/PLAN--orc-p4--r1.md`:
`blood check` ok, `bloodbound.P4p` 9/9, 0 collisions, 0 comment findings. Prefix `p4p_` / `P4p*`.

## 1. What / where

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/p4a2/parts/impl1.blood` | 418 | 33 definitions, prefix `p4p_` / `P4p*` |
| `/tmp/midori/p4a2/parts/tests1.blood` | 417 | 9 tests `bloodbound.P4p …` + `p4p_t_*` helpers |

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`.
Snapshot: `main.blood` 165 646 lines (working tree with P4a-1 `p4h_*` integrated), SHA256
`99d95a58454e5f8c164afcf1038d8069704630926944ff3622d66a63cfdf54cf`; probe 166 482 lines.
Collisions `p4p_|P4p|P4P_` against `main.blood`: **0**. Parts SHA256: impl
`601fddae0240aa7f63db16f1a1e0258ca70a502d17ff82675ca7dd560e831b10`, tests
`ad98ec2e6fb56907429e9edf94b743fded56a4efa2dbd4aeaca96e0ba2843e37`.
No repo file except this report was touched; main.blood/coord/wiki/git untouched.

### Sources read

`OpenStarbound/source`: `game/StarWorldClient.cpp` (1445-1470 drop scan, 2239-2242
`tryGiveMainPlayerItem`), `game/StarWorldServer.cpp` (565-571 `RequestDropPacket`),
`game/StarPlayer.cpp` (802-815 `dropItem`, 1291-1316 `itemsCanHold`/`pickupItems`/`giveItem`,
1318-1355 `triggerPickupEvents`, 1378-1389 `clearSwap`), `game/StarItemDrop.cpp` (405-435
`canTake`/`takeBy`/`take`), `game/StarPlayerInventory.cpp` (201-255 `addItems`/`addToBags`,
553-614 `shiftSwap`/`clearSwap`, 600-629 `swapSlotItem`/`setSwapSlotItem`, 735-776 held items),
`game/StarItem.cpp` (75-150 `setCount`/`stackableWith`/`couldStack`/`stackWith`/`take`),
`frontend/StarInventory.cpp` (42-110 left/right click), `frontend/StarActionBar.cpp`
(120-215 wheel/deselect/menu keys, 307-345 bar clicks and group swap).

Blood reused (no edits): P4a-1 `P4hWorld.drops` / `p4h_spawn_drop` / `idrop_can_take` /
`idrop_take_by` / `idrop_throw_drop` / `p4h_t_world`; E221a-c `pinv_items_at`, `pinv_slot_store`,
`pinv_set_item`, `pinv_take_slot`, `pinv_exchange_items`, `pinv_set_swap_slot_item`,
`pinv_shift_swap`, `pinv_clear_swap`, `pinv_stack_with`, `pinv_add_items`, `pinv_items_can_fit`,
custom-bar and held-item API, `pinv_item_allowed_in_bag`/`pinv_item_allowed_as_equipment`;
E220g `eg_item_iv`/`eg_item_take`/`eg_item_stack_with`/`eg_item_could_stack`/`eg_item_consume`;
E184 `InvSlot`/`ActionBarLoc`/`invt_slot_*`/`invt_bar_*`/`invt_slot_format`; `wg_point_diff`;
`em_entity`; `p3s_spec_at`/`p3s_srv_add_entity`.

### How a drop gets into the inventory (order)

1. **Client scan** `p4p_pickup_scan` (`StarWorldClient.cpp:1447-1470`): when the player is dead the
   requested set is cleared and nothing is picked; `step % itemRequestReset == 0` also clears it.
   Otherwise each drop in `world.drops` in insertion order is a candidate when `canTake()`
   (mode Available, no owner, non-empty item), not in `requested`, inside the `DropDist` box
   (plain rect, as the entity-map query) and its wrapped distance squared is `< DropDist²`.
   The id is **added to the requested set first**, then `itemsCanFit(item) != 0` decides whether
   `takeBy(player, latency/1000)` runs (drop → Taken, owning entity = player, `drop_age = latency/s`,
   persistent false) and a `request:<id>` event is emitted. A full inventory therefore marks the
   drop requested but leaves it Available and sends no request.
2. **Server** `p4p_request_drop` (`StarWorldServer.cpp:565-571`): the drop entity must exist in
   `wsv.map` as `EF_TYPE_ITEM_DROP` and its state must still `canTake()`; `takeBy(player, 0)`
   yields the item, the server event is `give:<name>:<count>`. Otherwise nothing (second request on
   the same drop is a no-op).
3. **Client hand-over** `p4p_give_item` (`StarWorldClient.cpp:2239-2242` + `StarPlayer.cpp:1314-1318`):
   `p4p_pickup_items` → if dead or `itemsCanFit == 0` the item is returned untouched; otherwise
   `triggerPickupEvents` runs first (`consumeOnPickup` truthy consumes the whole stack, the
   statistics event `pickup:<name>:<count>:<category>` is emitted), then `pinv_add_items`
   (currency → money, empty armor slot, material into the primary held item, then bags in
   name-sorted order: stack into existing stacks, then first empty slot in the first allowed bag).
   Any leftover is **spilled as a new randomized drop at the player position** through
   `p4h_spawn_drop` (`spill:<id>:<name>:<count>`); a stack the inventory can partly take is split
   this way (90 stone + a 50 stack → 100 kept, 40 dropped at the player). Armor, currency and
   primary-held stacking quirks are E221b's and unchanged.
4. **Pickups without a world drop** (`Player::giveItem` / `GiveItemPacket`) use the same
   `p4p_give_item` path.

### Moves supported

| Gesture / source | Function | Behaviour |
|---|---|---|
| left click slot (`StarInventory.cpp:63`) | `p4p_click_left(slot, false)` | `pinv_shift_swap`: swap↔slot exchange / stack / take, equipment, trash, bag with filters and link swap |
| shift + left click | `p4p_click_left(slot, true)` | merchant/container/pane transfer Deferred; records `defer:shiftClick:<slot>` and changes nothing |
| right click with an item in the slot (`StarInventory.cpp:70-98`) | `p4p_click_right(slot, shift)` | if no swap item, or the swap item is empty, or the swap item can stack with the slot item: take 1 (shift: `max(1, min(room, count/2))`) from the slot into the swap slot (stacks onto the held item); augment branch Deferred; otherwise no change |
| right click on an empty equipment / trash / bag slot with a swap item | `p4p_click_right` | one item from the swap slot is placed if allowed (`itemAllowedAsEquipment` / trash / `itemAllowedInBag`), the swap item keeps its reduced count (count-0 object stays, as upstream) |
| swap to a slot directly | `pinv_exchange_items` (E221a) | two-slot exchange used for direct moves across bags |
| action bar left click (`StarActionBar.cpp:307-319`) | `p4p_bar_click` | empty swap → select custom bar index; swap item → link its `SwapSlot` as primary (or secondary when one-handed) and `clearSwap` back into the bags, links follow the item |
| action bar right click (`:321-334`) | `p4p_bar_click_right` | only while the inventory pane is open: clear the primary (or the primary when it is two-handed) or the secondary link |
| mouse wheel (`:120-156`) | `p4p_bar_wheel` | custom[0..cbi/2), essential[0..4), custom[cbi/2..cbi) cyclic order; empty selection starts at custom 0 / last |
| number / essential keys (`:172-181`) | `p4p_bar_select` | select custom index or essential item |
| deselect-hands toggle (`:183-188`) | `p4p_bar_deselect` | remembers the previous location, clears, restores on the second press |
| change bar group (`:340-342`) | `p4p_bar_next_group` | next custom bar group modulo count (guarded for 0 groups) |
| Q drop held item (`StarPlayer.cpp:802-815`) | `p4p_drop_item` | primary, then secondary held slot: take the whole slot and spawn `idrop_throw_drop` at the player aimed along `geometry.diff(aim, player)` (speed 20, intangible 0.1 from config defaults) |
| clear swap (`StarPlayer.cpp:1378-1389`) | `p4p_clear_swap` | `pinv_clear_swap`; if the swap item cannot be placed it is taken out and dropped at the player |

## 2. Comparison

| Item | Original | Blood | Result |
|---|---|---|---|
| drop reach | `query<ItemDrop>(rect ± DropDist/2)` and `distSquared < DropDist²` with `geometry.diff` | box test on raw coordinates + `wg_point_diff` squared | match |
| requested set | added before `itemsCanHold`, reset every `itemRequestReset` steps, cleared while dead | same order, `step % request_reset`, dead clears | match |
| local take | `itemDrop->takeBy(entityId, latency/1000)` when `itemsCanFit != 0` | `idrop_take_by(st, entity, latency/1000)` | match |
| server request | `drop->isMaster() && canTake()` → `takeBy(playerId)` → `GiveItemPacket(taken->descriptor())` | entity type check + `canTake` + `idrop_take_by(st, player, 0)` → `give:` event | master flag not modelled (server drops are always master) |
| pickup order | dead/null/`itemsCanFit == 0` → return items; `triggerPickupEvents`; sound; `addItems` | same, without sound | match |
| `consumeOnPickup` | `if (auto consume = instanceValue("consumeOnPickup")) if (consume.toBool()) item->consume(item->count())` | `.Bool { value: true }` pattern, `eg_item_consume` whole count | match (truthy non-bool JSON is not coerced to bool) |
| statistics event | `recordEvent("item", {itemName, count, category})` | `pickup:<name>:<count>:<category>` string | match modulo string form |
| spill | `tryGiveMainPlayerItem`: `pickupItems` leftover → `ItemDrop::createRandomizedDrop(leftover->descriptor(), player position)` | `p4h_spawn_drop` at the given position | match |
| left click | `inventory->shiftSwap(BagSlot(...))` | `pinv_shift_swap` | match (E221c) |
| right click split | `count = swap ? couldStack(slotItem) : maxStack`; shift `max(1, min(count, count/2))`; else 1; `slotItem->take(count)` into swap | same with `eg_item_could_stack`/`eg_item_take`/`eg_item_stack_with` | match |
| right click place | empty slot + swap: equipment allowed / trash / bag allowed → `setItem(slot, swapSlot->take(1))` | same via `p4p_swap_to_slot` | match |
| bar click | `customBarPrimarySlot(index, SwapSlot())` (two-handed or primary) then `inventory->clearSwap()`; else select index | `p4p_bar_click` | match |
| bar right click | inventory pane open: clear primary when `primary || twoHanded(itemsAt(primarySlot))`, else secondary | same | match |
| wheel | index mapping with `pmod(index ± 1, cbi + 4)`, null selection → 0 / last | `p4p_bar_wheel` | match |
| drop item | primary then secondary held slot, `throwDrop(item, pos, velocity, aim-pos)` | `p4p_drop_item` over `idrop_throw_drop` | `canUseTool()` is an input flag (E221g) |
| clear swap | `clearSwap()`; false → `takeSlot(SwapSlot)` → randomized drop at player | `p4p_clear_swap` | match |

## 3. Independent vectors (`parts/tests1.blood`)

World 20×50 from `p4h_t_world` (seed 5), player entity 1, inventory from `t221b_cfg` (bags
extra(1), main(4), objects(2); 2×3 custom bar) or a single `main` bag; item db = `t3_tool_idb` +
`wood`, `potion` (`consumeOnPickup`, category `meds`), `ghostcap` (category `trash`).

| Test | Input | Expected | Actual |
|---|---|---|---|
| `P4p drop scan requests in-reach drops and the server hands them over` | drops stone×3 at (5,25) and dirt×1 at (5,30), player (5,25), DropDist 2, latency 50 ms, step 1 | scan: requested [1], drop 1 Taken/owned by 1/`drop_age` 0.05, drop 2 still takeable, event `request:1`; rescan with the same set → no new event; step 100 = reset → requested empty; server: taken stone×3, `give:stone:3`, second request and unknown id → none; give: extra slot 0 stone×3, `pickup:stone:3:`, `itemsCanHold(stone×7)` = 7 | matches |
| `P4p partial pickup spills the rest at the player` | main(1) with stone 90, drop stone 50 at the player | `itemsCanHold` 10; scan requests; server gives 50; pickup keeps 100, spill 40, drop id 2 spawned at the player with stone 40, takeable, event `spill:2:stone:40` | matches |
| `P4p full inventory leaves the drop in the world` | main(1) with stone 100, drop dirt 5 at the player | scan adds id 1 to requested but drop stays Available/unowned (no takeBy), no events; dead player → requested empty; give with a full inventory → spill dirt 5, drop 2 spawned, `spill:2:dirt:5`, main unchanged; dead pickup returns the same stack | matches |
| `P4p right click splits and merges stacks into the swap slot` | extra0 stone 10 | right click → swap stone 1 / slot 9; again → 2 / 8; shift right click → swap 6 / slot 4 (`min(room 98, 8/2)`); different item (dirt 5) → no change; empty swap + dirt 5 → swap dirt 1 / slot 4; shift right click → swap 3 / slot 2 | matches |
| `P4p right click on an empty slot places one from the swap` | swap stone 5; swap hat 1; swap stone 2 | bag extra0 → stone 1, swap 4; head slot → hat 1, swap Some count 0; chest slot with stone 2 → unchanged; trash → stone 1, swap 1 | matches |
| `P4p left click moves items through the swap slot between slots and bags` | extra0 stone 5, main0 dirt 3 | click extra0 → swap stone 5, extra0 empty; click main0 → main0 stone 5, swap dirt 3; click empty main1 → main1 dirt 3, swap empty; shift click main0 → unchanged + `defer:shiftClick:InventorySlot{type: main, location: 0}`; click main0 → swap stone 5, main0 empty; exchange extra0↔main1 → extra0 dirt 3, main1 empty | matches |
| `P4p pickup consumes on pickup and records the event` | potion×2 (`consumeOnPickup`), ghostcap×3 | potion consumed before add → nothing in bags, spill none, `pickup:potion:0:meds`; ghostcap → extra0 ghostcap 3, `pickup:ghostcap:3:trash` | matches |
| `P4p action bar click links the held swap item and selection moves` | extra0 stone 5 + swap stone 5; custom bar 2×3 | bar click (0,1) → link primary = extra0, swap empty, extra0 stone 10; right click with pane open → link cleared, with pane closed → unchanged; click with empty swap selects custom 0; wheel down → essential 0 → essential 1, up → essential 0 → custom 0; wheel from empty selection up → custom 2, down → custom 0; deselect → prev custom 0 and empty, second press restores; group 0 → 1 → 0; key select custom 2 / essential 3 | matches |
| `P4p drop item and clear swap spill into the world` | custom bar primary = extra0 stone 5, aim (7,25), pos (5,25); swap dirt 5 with a full single-slot bag | `canUseTool=false` → no change; `canUseTool=true` → 1 drop, item stone 5, mode Intangible, intangible 0.1, velocity (20, 0), extra0 empty, entity map size 1; clear swap on the full bag → swap empty, drop dirt 5 spawned, main unchanged | matches |

## 4. Commands (probe `/tmp/midori/p4a2/probe/`, lock wrapper, compiler 0.0.30)

```bash
cd /tmp/midori/p4a2/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
bash $B "$C" check probe.blood                                          # ok: check
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy \
  bash $B "$C" test --engine native probe.blood -k 'bloodbound.P4p'     # 9/9
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy \
  bash $B "$C" test --engine native probe.blood -k 'bloodbound.P4h'     # 4/4
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy \
  bash $B "$C" test --engine native probe.blood -k 'bloodbound.E221'    # 23/23
bun D:/Projects/BloodStarBound/BloodBound/scripts/check-comments.mjs \
  C:/Users/freska/AppData/Local/Temp/midori/p4a2/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p4a2/parts/tests1.blood     # 0 findings
bun D:/Projects/BloodStarBound/BloodBound/scripts/playable.mjs parts \
  /tmp/midori/p4a2/parts/impl1.blood /tmp/midori/p4a2/parts/tests1.blood # ok / ok
grep -cE 'p4p_|P4p|P4P_' D:/Projects/BloodStarBound/BloodBound/main.blood # 0
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` |
| targeted `-k 'bloodbound.P4p'` | `listed=0 picked=9 executed=9 passed=9 failed=0 skipped=0 refused=0` |
| regression `-k 'bloodbound.P4h'` | 4/4 |
| regression `-k 'bloodbound.E221'` | 23/23 |
| collisions `p4p_|P4p|P4P_` in `main.blood` | 0 |
| `check-comments.mjs` on both parts | 0 findings |
| `playable.mjs parts` | ok / ok |

No full suite, no lint, no release build (append-only, no existing block edited; ORC runs them on
integration). Tests are silent: value models only, no window, audio, file or socket.

## 5. Deferred / Injected / Divergence

- **Deferred**: drop physics/motion and the `updateTaken` magnet flight (`ItemDrop::update`,
  `m_mode → Dead` at `pickupDistance`), pickup sound and pitch, the item-pickup message, drop
  combination (`combineChance`/`combineRadius`), aging (`ageItem`), item drop scripts
  (`canTake` script hook), the `AugmentItem` branch of right click, shift-click into a merchant,
  an open container or another pane (P4a-3/P4a-4), middle-click `ObjectItem` interact
  (`P4a-4`), `containers` `ContainerInteractor`, the active-item refresh after drop/clear swap
  (`endPrimaryFire`/`refreshItems`, E221g), `Player::dropSelectedItems`/`dropEverything`
  (filtered bulk drop), item tooltips and the swap-slot link cursor, `m_startupHiddenEntities`
  and net packets (`RequestDropPacket`/`GiveItemPacket` travel as event strings), `Player::isDead`
  state source (an input flag).
- **Injected**: the world drop list is `P4hWorld.drops` (P4a-1) and the inventory is `Pinv`
  (E221a-c); `idrop_*`/`idrop_throw_drop`/`p4h_spawn_drop` are the drop value core; the item db and
  configs come from `P4hWorld`; a phantom "server" world is the same `P4hWorld` value the tests
  copy the way the real client/server hold separate copies of a drop; the game tick that decides
  `step`/`requested` is supplied by the caller.
- **Divergence**: the client scan iterates `world.drops` in insertion order instead of the
  entity-map query order; the owner/master flag of a drop is not modelled (every drop in
  `drops` is treated as master on the server side); `consumeOnPickup` only accepts a JSON boolean
  `true` (C++ `toBool` coerces numbers/strings); the statistics event and the other events are
  recorded as strings in `world.events`; `p4p_bar_wheel` needs `customBarIndexes/2` integer
  division of the configured indexes (same as C++ `uint8_t`), and 0 groups skip the group swap
  instead of dividing by zero.
- **Risks**: `P4pPlayer` embeds `P4hWorld` and `Pinv` by value, so every gesture copies the grid
  and the bags (fine for the value model, not for a hot client loop); production wiring must feed
  the real player position/aim/velocity and the live tick step into `p4p_pickup_scan`,
  `p4p_drop_item` and `p4p_give_item`.

## 6. Next step

ORC (BLOO-2): append `/tmp/midori/p4a2/parts/impl1.blood` then `tests1.blood` to `main.blood`
(append-only, 0 `p4p_/P4p/P4P_` collisions on snapshot `99d95a58…`, 165 646 lines), run `check`,
`test -k 'bloodbound.P4p'`, full `test`, `lint`, release build/preview. P4a-3 (craft queue) and
P4a-4 (place/interact) can now move items through these clicks and take outputs of crafting
through `p4p_give_item`; the container/merchant shift-click belongs to P4a-4.
