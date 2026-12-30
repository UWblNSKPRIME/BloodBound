# E221-T1 — midori-imp-e221 — r1

**Status: sandbox draft ready for ORC integration (E221a only; E221b-l scoped).** E221a is the PlayerInventory value core, a patch proposal for `main.blood` (files `/tmp/midori/e221a/parts/impl1.blood` + `tests1.blood`); sandbox check is green and the 7 targeted tests pass on the current `main.blood` snapshot. Independent verification is still required.

## Read
- Original (`OpenStarbound/source`): `game/StarPlayerInventory.hpp:41-243`; `game/StarPlayerInventory.cpp:17-40` (itemAllowedInBag/itemAllowedAsEquipment), `:42-96` (ctor config/bags/currencies/custom bar/visibility mask), `:98-100` (itemsAt), `:102-122` (stackWith), `:124-128` (takeSlot), `:130-147` (exchangeItems), `:149-173` (setItem), `:175-188` (consumeSlot), `:190-199` (slotValid), `:418-464` (armor getters, equipment(testMask), bagContents), `:630-653` (currencies), `:786-795` (equipment visibility), `:899-935` (forEveryItem/allItems/itemSummary), `:937-969` (cleanup), `:995-1054` (checkInventoryFilter), `:1056-1078` (retrieve), `:1080-1092` (swapCustomBarLinks); `game/StarInventoryTypes.hpp:9-67`; `game/StarInventoryTypes.cpp:43-79`; `game/StarItem.cpp:81-147`; `game/StarItemBag.cpp:40-44,64-70,88-97,108-112`; `game/StarItemDatabase.cpp:33-59,75-88,184-193,460-515`; `core/StarJson.cpp:181-587,1015-1065`; `core/StarMaybe.hpp:274-295`; `core/StarList.hpp:668-678`; `core/StarMultiArray.hpp:455-478`.
- Blood (`main.blood` snapshot 2026-12-30T18:50Z, 119297 lines at probe build; it has since grown to 119337 — ORC advances concurrently): E220g item core `eg_*` (`EgItem`, `EgItemDb`, `EgDesc`, `eg_idb_from_json`, `eg_idb_add_def`, `eg_item_*`, `cur_*`, `stcv_*`, `eg_j_*`), E184 `InvSlot`/`ActionBarLoc` (`invt_slot_*`, `invt_bar_*`, `main.blood:47163-47260`).
- Wiki/reports: `coord/reports/E221-T1--codex-rcn-16--r1.md`, `wiki/m15g-npc-humanoid-items.md`, `wiki/m04bp-game-types.md`, `docs/WORKFLOW.md`, `CREW.md`.

## Wave split

Reason for choosing the PlayerInventory core as E221a instead of the recon's descriptor/address wave: E220g already ported `ItemDescriptor`/`Item`/`ItemBag`/`ItemDatabase`/`ToolUser`/armor/`ItemDrop`, and E184 already ported `InventoryTypes` (`InvSlot`, `ActionBarLoc`), so the descriptor/address layer already exists and the next closed unit is the PlayerInventory value core.

Collision check against `main.blood` (119297 lines): `pinv_`/`Pinv` = 0 hits; `t221a_` = 0 hits; 93 impl top-level definitions and 8 test helpers all carry `pinv_`/`Pinv`/`t221a_` prefixes and have 0 exact-word hits.

| Wave | Bounded original area | Blood prefix | Test prefix | Dependencies | Deferred / seams |
|---|---|---|---|---|---|
| **E221a** (this draft) | `StarPlayerInventory.cpp:17-40` (allowed checks), `:42-96` (ctor), `:98-100,102-122,124-128,130-147,149-173,175-188,190-199`, `:418-464`, `:630-653`, `:786-795`, `:899-935` (forEveryItem/allItems/itemSummary), `:937-969` (cleanup), `:995-1054`, `:1056-1078`, `:1080-1092`, `:782-784` (pullOverflow); `StarInventoryTypes.hpp:9-67`; `StarItem.cpp:81-147`; `StarItemBag.cpp:64-70,88-97,108-112`; `StarItemDatabase.cpp:33-59,184-193`; `StarJson.cpp:181-587,1015-1065` | `pinv_` / `Pinv*` | `bloodbound.E221a` | E220g `EgItem*`, E184 `InvSlot`/`ActionBarLoc`, `stcv_*` JSON errors, `apath_str_cmp`, `cur_type`/`cur_total_value`, `eg_item_safe_two_handed` | net elements/ctor registration (`:64-92`), load/store snapshots, addItems/addToBags/itemsCanFit/consumeItems/takeItems/availableItems/normalizeBag, swap/action bar/custom bar mutators, condense/sort, Player state/update/glue, item subclasses -> E221b-l |
| **E221b** | `StarPlayerInventory.cpp:201-416` (addItems, addToBags, itemsCanFit, hasItem, hasCountOfItem, removeItems, consumeItems, takeItems, availableItems, normalizeBag), `StarItemDatabase.cpp:75-88` (normalizeBag) | `pinv_` | `bloodbound.E221b` | E221a | action-bar auto-add seam (`autoAddToCustomBar` E221c); overflow list semantics from E221d |
| **E221c** | `StarPlayerInventory.cpp:549-628` (custom bar primary/secondary, selected action bar, essential items, swap return slot), `:655-780` (autoAddToCustomBar, action bar links, swap/action bar mutators), `:1080-1101` | `pinv_` | `bloodbound.E221c` | E221a, E221b | — |
| **E221d** | `StarPlayerInventory.cpp:466-547` (condense/sort), `:782-784` (pullOverflow uses load overflow), `:797-897` (load/store snapshots, inventoryLoadOverflow) | `pinv_` | `bloodbound.E221d` | E221a, E221b | pointer-identity link remap in sortBag |
| **E221e** | `StarPlayerInventory.cpp:975-993` (netStore/writeNetDelta), `:1103-1178` (netElementsNeedLoad/Store) | `pinv_` | `bloodbound.E221e` | E221a, E221d | NetElementData compatibility versions (`HeadCosmetic` > 9) |
| **E221f** | `game/StarConsumableItem.cpp:9-108`, `game/StarThrownItem.cpp:10-50` | `pinv_` / `Pinv*` | `bloodbound.E221f` | E221a | item subclass dispatch in `ItemDatabase` |
| **E221g** | `game/StarActiveItem.cpp:1-571` | `pinv_` | `bloodbound.E221g` | E221a | — |
| **E221h** | `game/StarPlayer.cpp:47-430,2120-2480,2612-2660,2961-3015` (state/identity/lifecycle) | `ply_` | `bloodbound.E221h` | E221a-g | client/world glue |
| **E221i** | `StarPlayer.cpp:888-1182,1771-1986` (update master/slave, controls/state changes) | `ply_` | `bloodbound.E221i` | E221h | — |
| **E221j** | `StarPlayer.cpp:432-887,1184-1770,1987-2118,2262-2268,2481-2610,2661-2960` (query/pickup/render glue) | `ply_` | `bloodbound.E221j` | E221h, E221i | — |
| **E221k** | `game/StarPlayerStorage.cpp:15-326` | `pst_` | `bloodbound.E221k` | E221h | — |
| **E221l** | integration/deferred wiring (recon E221h) | — | — | E221a-k | — |

## Comparison

| Item | Original | Blood (E221a draft) | Result |
|---|---|---|---|
| Ctor config | `config.get("itemBags")`, bags sorted by `getInt("priority", 0)` with `bags.get(a)` comparator (only evaluated for >=2 bags), `getUInt("size")`, `currencies.config` keys -> 0, `getUInt("customBarGroups"/"customBarIndexes")` (`StarPlayerInventory.cpp:42-58`) | `pinv_new` reads `itemBags` via `eg_j_get`/`eg_j_to_object`/`sc_obj_pairs`, stable insertion sort over priorities, inserts bags sorted by name (`pinv_bags_insert`) keeping `bag_order` as the priority order, currencies in injected config order, `custom_bar` = groups*indexes empty links, mask `0xFFFFFFFF` (`pinv_new` :296-371) | match; one-bag priority read is still evaluated for `size` and preserved error text from `eg_j_uint_req`/`eg_j_int_def` |
| Ctor error texts | `Json::get` missing `No such key in Json::get("...")`; non-object `Cannot call get with key on Json type <t>, must be Object type`; `toObject`/`toUInt` conversion texts (`StarJson.cpp:181-587`) | `eg_j_get`/`stcv_key_err`/`eg_j_to_object`/`eg_j_to_uint` reproduce all texts; tests assert e1-e10 | match |
| `itemAllowedInBag` | null item -> true; else `checkInventoryFilter` (`:17-24`) | `pinv_item_allowed_in_bag` :555-559 (`pinv_bool_res_ok(true)` for `.None`) | match |
| `itemAllowedAsEquipment` | Head/HeadCosmetic -> HeadArmor; Chest..; Legs..; Back..; else `is<ArmorItem>` (`:26-40`) | `pinv_item_allowed_as_equipment` :560-571 (slots 0/4,1/5,2/6,3/7; else any armor type incl. 99) | match |
| `checkInventoryFilter` | item `inventoryFilters` named/default, then global config named/default; typeWhitelist/Blacklist by `ItemTypeNames`, tagWhitelist/Blacklist (inclusive), categoryWhitelist/Blacklist via jsonToStringSet; `getArray` on non-array throws; non-string tag -> `Cannot convert from int to string` (`:995-1054`) | `pinv_check_inventory_filter` :451-554 with `pinv_item_type_name` :437-450 (MapException `Key '21' not found in Map::get()` for GrapplingHook 21), `eg_j_to_array` `Improper conversion to JsonArray from string`; tests assert exact texts (tw1, e3, e4, tg1-5, ct1-4, tb1-2) | match |
| `retrieve` | equipment/bag/swap/trash; clears empty items; missing bag throws `ItemException::format("Invalid inventory slot {}", jsonFromInventorySlot(slot))`; out-of-range bag throws `out of range list::at(N)`; unknown bag name (`*m_bags.ptr` returns null, else falls through to throw) (`:1056-1078`) | `pinv_retrieve` :572-635 normalizes bag location `& 255` (`BagSlot.second` u8), `pinv_invalid_slot_err` uses `invt_slot_to_json(...).encode()` = `{"type":...,"location":...}`, `OutOfRangeException` text `out of range list::at(${loc})` (`star_list.hpp:670`) | match (JSON key order is Blood insertion order vs C++ FlatHashMap hash order; documented divergence) |
| `itemsAt` / `slotValid` / `bagContents` | delegates (`:98-100`, `:190-199`, `:461-464`) | `pinv_items_at`, `pinv_slot_valid`, `pinv_bag_contents` :667-686 | match |
| `stackWith` | equipment: if empty and allowed -> `m_equipment[slot] = take(1)`; else retrieve: existing stacks with incoming, then store remainder; returns leftover or null (`:102-122`) | `pinv_stack_with` :698-737; `eg_item_take` take(1) / take(count), `eg_item_stackable_with` + `eg_item_stack_with`; test w0-w10 | match (verified 80+30 -> 100+10 leftover, 100-max stack, params mismatch does not stack, equipment 1-per-slot, out-of-range error, swap) |
| `takeSlot` | resets `swapReturnSlot` only for SwapSlot; `take(retrieve(slot))` | `pinv_take_slot` :687-697 | match |
| `exchangeItems` | filters bags; equipment checks `secondItems->count() > 1` (deref null -> UB) and allowed; swaps then `swapCustomBarLinks` (`:130-147`) | `pinv_exchange_items` :754-803; NULL ItemPtr at count() -> `NullDeref` flagged error (documented UB divergence); swaps via `pinv_slot_store` and rewrites custom bar links; tests ex1, eq0-eq6 | match on all defined paths |
| `setItem` | CurrencyItem -> `m_currencies[type] += totalValue()`; equipment allowed; swap; trash; else bag `setItem` (null bag UB; bag at() clears empty) (`:149-173`) | `pinv_set_item` :811-859; currency uses `pinv_cur_add_plain` wrapping u64; missing bag -> `NullDeref` `Null ItemBagPtr for bag '<name>' in PlayerInventory::setItem`; `pinv_cur_ensure` creates unknown currency key; tests si1-si5, currencies | match (vec-identity via value copy documented) |
| `consumeSlot` | count 0 -> true; null -> false; `consume` then clear if empty (`:175-188`) | `pinv_consume_slot` :860-882 | match (c0-c4) |
| Armor getters / equipment(testMask) | typed `as<HeadArmor>` etc, `equipment` applies visibility mask then `as<ArmorItem>` (`:418-459`) | `pinv_*_armor`/`pinv_*_cosmetic` :887-901, `pinv_equipment` :906-913, `pinv_is_armor_type` :883-886, `pinv_equipment_visibility`/`set_equipment_visibility` :902-925 (`>> (u8)slot & 1`, mask `|=`/`&~`) | match |
| Currencies | `availableCurrencies`, `currency` (value default 0), `addCurrency` wraps to `highest` then caps `getUInt("playerMax", highest)`, `consumeCurrency` subtract or false, `m_currencies[unknown]` inserts 0 (`:630-653`) | `pinv_available_currencies`, `pinv_currency`, `pinv_add_currency` (wrap to 18446744073709551615, `eg_j_uint_def` `playerMax`), `pinv_consume_currency`; unknown key inserts 0; tests ac1-ac7, cc0-cc2 | match |
| `forEveryItem` / `allItems` / `itemSummary` | equipment map order; bags map (name-sorted, since `std::map`) inner slot order; swap; trash; BagSlot second `u8` narrowing; summary sorted `std::map<String,uint64>` | `pinv_for_every_item` :977-1012 emits equipment in slot-sorted order, bags in name-sorted `inv.bags` order (not `bag_order` priority order), location `si & 255`, swap, trash; clears empty bag slots; `pinv_all_items` :1013-1020; `pinv_item_summary` :1021-1066 insertion-sorts names by byte order via `apath_str_cmp`; test fe rows, big-bag 256 -> 0, sm 5 rows | match |
| `cleanup` | bag cleanup, clear empty equipment/swap/trash, custom bar links: retrieve primary/secondary, reset if gone, reset secondary if primary or secondary two-handed (`:937-969`) | `pinv_cleanup` :1075-1132 invokes retrieve per link (propagating error), resets primary/secondary, `eg_item_safe_two_handed` both checks; tests c0-c3, c2r invalid slot error | match |
| `pullOverflow` | `std::move(m_inventoryLoadOverflow)` leaving empty (`:782-784`) | `pinv_pull_overflow` :1133-1138 returns list and empties | match |
| `swapCustomBarLinks` | swap equal to a/b in both link halves (`:1080-1092`) | `pinv_swap_custom_bar_links` :738-753 with normalized slot equality | match |
| `essentialItem`/`setEssentialItem` | map get/set (`:608-628`) | `pinv_essential_item`, `pinv_set_essential_item` :967-975 (key presence preserved in `Vec<(i64, Option<EgItem>)>`) | match |

## Independent recomputations

Reference values were derived directly from `StarPlayerInventory.cpp` / `StarJson.cpp` / `StarItem.cpp` by hand (no Blood implementation used); all are asserted in `tests1.blood` and pass. Line refs point to `tests1.blood`.

| Input | Expected | Blood actual | Method / original |
|---|---|---|---|
| ctor bags `{main:4(p10), objects:2(p5), extra:1}` | `bags` = extra(1), main(4), objects(2) (name-sorted storage); `bag_order` = extra, objects, main (priority); 6 custom-bar links; mask `0xFFFFFFFF`; currencies money 0, pixels 0 | pass (test 1, `tests1.blood:50-99`) | read `:42-96` |
| ctor null/`{}`/`[]`/`{main:{}}`/`"x"` size/`customBarGroups` missing/single-bag bad priority/2-bag bad priority/null priority | texts `Cannot call get with key on Json type null, must be Object type`; `No such key in Json::get("itemBags")`; `Improper conversion to JsonObject from array`; `No such key in Json::get("size")`; `Improper conversion to unsigned int from string`; missing customBarGroups/Indexes; single-bag bad priority OK; 2-bag bad priority `Improper conversion to int from string`; null priority -> 0 order a,b; non-object bag `Cannot call get with key on Json type int, must be Object type` | pass (test 1) | `StarJson.cpp:426-531,1026-1037`; `:42-58` |
| equipment slot check for hat/chest/legs/back/stone on slots 0..8,19,99 | hat: 0,4,8,19,99 true; hat 1,5 false; chest 1,5,0 false-true; legs 2,6; back 3,7; stone all false; None any true | pass (test 2, `tests1.blood:100-179`) | `:26-40` |
| filters: typeWhitelist/Blacklist, tagWhitelist `["b","z"]` -> true, `["z"]` -> false, `[]` -> false, tagBlacklist `["a"]` false / `["z"]` true, categoryWhitelist, categoryBlacklist, item `inventoryFilters` main/default, global fallback, `filtbad` non-object filters -> global main `headarmor` rejects generic; `typeWhitelist:[1]` no match no throw | all asserted as above | pass (test 2) | `:995-1054`; `StarJson.cpp:220-234,327-331,382-386,526-573` |
| error texts: hook type 21 -> `MapException` `Key '21' not found in Map::get()`; `typeWhitelist:"generic"` -> `Improper conversion to JsonArray from string`; `tagWhitelist:[1,"b"]` -> `Cannot convert from int to string` | exact strings | pass (test 3, `tests1.blood:180-215`) | `StarItemDatabase.cpp:33-59,184-193`; `StarJson.cpp:226-234,327-331` |
| `retrieve`/`slotValid`: bag main slot 4 invalid; missing bag; bag location 255 (`u8`) invalid; equipment slot 0 stored; swap/trash stored; `retrieve` clears zero-count items | valid true for swap/trash/main 0-3, false main 4/nope/255 | pass (test 4, `tests1.blood:216-302`) | `:190-199,1056-1078` |
| `stackWith` vectors: None/0 -> None; 150 into empty max-100 -> 100 stored; then 1; 80+30 -> 100 + leftover 10; params mismatch stays 80 + 5; equipment 1 (hat) then hat2 leftover; equipment slot 1 stone not allowed leaves slot key empty; bad bag -> ItemException; slot 4 -> OutOfRange `out of range list::at(4)`; swap 1; takeSlot; exchange including custom bar link rewrite, filter rejection, NullDeref, two different armor slots rejected (`count > 1`/wrong type), swap/trash; consumeSlot 0/count/missing/over | all asserted | pass (test 5, `tests1.blood:303-423`) | `StarItem.cpp:81-147`; `:102-188`; `StarItemBag.cpp:108-112`; `StarPlayerInventory.cpp:130-147` |
| currencies: add 600+600 cap 1000; wrap 18446744073709551610+10 -> max; unknown `bogus` add -> JsonException `No such key in Json::get("bogus")` with inserted 0; consume 400 / 601; `playerMax:"x"` error; `playerMax:null` default; setItem pixel 10/30/200 -> 10/30/2000; pixel2 10 -> pixels 9 after wrap base; availableCurrencies | all asserted | pass (test 6, `tests1.blood:424-475`) | `:149-173,630-653`; `StarJson.cpp:464-501` |
| iteration: 3 equipment + 3 bag items + swap + trash -> 8 entries in equipment(0,3,4), bag extra 0, main 0, main 2, swap, trash order; summary sorted dirt 3, stone 9 (plus armor rows in 5-row variant); zero-count equipment/swap/trash kept by forEveryItem in that run; cleanup clears them; cleanup custom bar links (0->0,1; 1->2,None; 2->3,None; 3->0,None); invalid link `nope` error text `Invalid inventory slot {"type":"nope","location":0}`; link to empty equipment slot 5 creates equipment entry then clears link; swapCustomBarLinks; pullOverflow; bag 257 slot 256 -> BagSlot location 0 | all asserted | pass (test 7, `tests1.blood:476-589`) | `:899-969,1080-1092,782-784` |

## Commands

Probe: `/tmp/midori/e221a/probe` (`package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from BloodBound; exactly one root `.blood` file: `probe.blood` = `main.blood` + `parts/impl1.blood` + `\n` + `parts/tests1.blood`). All heavy runs via the Captain slot wrapper.

| Command | Result |
|---|---|
| `cat /d/Projects/BloodStarBound/BloodBound/main.blood /tmp/midori/e221a/parts/impl1.blood > probe/probe.blood; echo >> probe/probe.blood; cat /tmp/midori/e221a/parts/tests1.blood >> probe/probe.blood` (from `/tmp/midori/e221a`, main.blood 119297 lines) | probe 121025 lines |
| `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" check probe.blood` (cwd `probe/`) | `ok: check`, exit 0 (`/tmp/midori/e221a/check5.log`) |
| `... blood.exe test --engine native probe.blood -k 'bloodbound.E221a'` | `ok listed=0 picked=7 executed=7 passed=7 failed=0 skipped=0 refused=0`, exit 0 (`/tmp/midori/e221a/test5.log`) |
| Full native suite `... blood.exe test --engine native probe.blood` (attempt against the earlier 116537 snapshot) | exit 137 (killed; no output captured; likely machine sleep/archival). Optional for a draft per CREW.md; ORC runs the full suite on integration. |

Notes: `probe.blood` was built from the 119297-line `main.blood` snapshot (SHA256 `7a1c298b1f9ab37504439cecd4d3c210850fea658be03d5c008ad51af9ea795e` is the 119337-line version at check time; the probe build at 119297 was ok). Parts: `impl1.blood` 1138 lines, SHA256 `9d39f4d526fc20996098cacd81f3414ac0c13fdee31f41afb03a5f544edde290`; `tests1.blood` 589 lines, SHA256 `5660b1f13677080c0f722902dcfa68625f0d18960f9f6ad24f438dd553f17a1c`. Integration: append `impl1.blood` then `tests1.blood` to `main.blood` (forward references allowed, no new imports; reuses E220g `EgItem`/`EgItemDb`/`eg_*` and E184 `InvSlot`/`invt_*`). Reproduce:
```bash
# from /tmp/midori/e221a
cp /d/Projects/BloodStarBound/BloodBound/main.blood probe/probe.blood
cat parts/impl1.blood >> probe/probe.blood && echo >> probe/probe.blood && cat parts/tests1.blood >> probe/probe.blood
W=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
B="/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe"
cd probe
bash $W "$B" check probe.blood
bash $W "$B" test --engine native probe.blood -k 'bloodbound.E221a'
```

## Deferred / risks

- **Deferred (E221b)**: `addItems`/`addToBags`/`itemsCanFit`/`hasItem`/`hasCountOfItem`/`consumeItems`/`takeItems`/`availableItems` + `normalizeBag` (`StarPlayerInventory.cpp:201-416`; `StarItemDatabase.cpp:75-88`).
- **Deferred (E221c)**: swap slot/action-bar mutators, custom bar links and `autoAddToCustomBar` (`:549-628,655-780,1080-1101`).
- **Deferred (E221d)**: condense/sort and load/store snapshots (`:466-547,797-897`); pointer-identity link remap in `sortBag`.
- **Deferred (E221e)**: net elements/netStore/writeNetDelta/netElementsNeedLoad/Store (`:975-993,1103-1178`), compatibility version 9.
- **Deferred (E221f-l)**: ConsumableItem/ThrownItem, ActiveItem, Player state/update/queries, PlayerStorage, integration.
- **Injected seams (explicit)**: `PinvConfig` (`player_inventory` JSON, `currencies_config` JSON, `inventory_filters` JSON, `pickup_to_action_bar` bool) instead of Root singleton; item constructors via `EgItemDb`; `inv` value returned in every result so callers thread state; `swap_return_slot` is a field on `Pinv` for E221c.
- **Documented divergences**:
  - ItemPtr shared identity modeled by value (`Option<EgItem>`); pointer-identity and aliasing effects (e.g. `take` returning a clone vs shared pointer) are not visible in the value model; `sortBag` link remap deferred to E221d.
  - C++ `StringMap`/`HashMap`/`JsonObject` iteration order is hash-dependent: `currencies` keeps injected config order; `equipment` is kept sorted by slot key (std::map); `bags` sorted by name (std::map); `bag_order` holds priority order separately.
  - Ctor bag priority sort: C++ result only feeds `std::map` insertions, so priority order is unobservable; Blood keeps `bag_order` and preserves `getInt` error behavior (single-bag comparator never runs).
  - `BagSlot.second` is `uint8_t`: E184 `InvSlot` stores `i64`; `pinv_slot_norm` applies `& 255` at every slot boundary, matching `jsonToInventorySlot` truncation and `forEveryItem` narrowing; JSON error slot text uses `invt_slot_to_json(...).encode()` with Blood insertion order `{"type":..,"location":..}` (C++ `FlatHashMap` order may differ).
  - UB sites converted to flagged `NullDeref` errors: `setItem` missing bag (`m_bags[name]->setItem`), `exchangeItems` `secondItems->count()` on empty ItemPtr; tests assert `NullDeref`.
  - `exchangeItems` on two empty/one-empty equipment slots returns the `NullDeref` error rather than crashing.
  - `apath_str_cmp` byte order used for `std::map<String,uint64_t>` summary sort; matches `std::map` default `less<String>` for ASCII names.
- **Not run**: full native suite against this probe (exit 137 on the optional attempt); independent VER (recompute filter error texts, ctor error paths, exchange/equipment vectors, summary ordering, mutation probe such as changing `pinv_item_allowed_as_equipment` slot 99 to false).
- **No independent verification yet**: author tests pass (7/7), but ORC should assign a VER pass.

## Next step

1. ORC: append `impl1.blood` (1138 lines) + `tests1.blood` (589 lines) to `main.blood` after E220g/E184 blocks (they are declared `priv`, no new imports), then rerun `blood check`, targeted `-k 'bloodbound.E221a'`, full native suite, lint, release build.
2. Independent VER: recompute JSON error texts and ctor order, allowed-as-equipment table, filter matrix (type/tag/category/whitelist/blacklist + item vs global fallback), stack/take/exchange/consume vectors, currency wrap/cap, summary/forEveryItem ordering with 256-slot narrowing; run a mutation probe (e.g. drop the `& 255` normalization or change `exchangeItems` allowed check and confirm a test fails).
3. Then claim E221b (addItems/addToBags/itemsCanFit/consumeItems/takeItems/availableItems + normalizeBag), E221c (swap/action bar/custom bar), E221d (condense/sort + load/store), E221e (net elements), E221f-g (ConsumableItem/ThrownItem, ActiveItem), E221h-k (Player/PlayerStorage), E221l (integration).
