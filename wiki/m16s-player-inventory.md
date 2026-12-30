# E221a / M16s — PlayerInventory value core

Status: **implemented, awaiting independent verification** (ORC integration r1 2026-12-30). Draft by BLOO-7 (`E221-T1--midori-imp-e221--r1.md`), comment-cleaned by BLOO-20 (`E221-T1--midori-comments--r1.md`), draft-verified ACCEPT by BLOO-19 (`E221-T1--midori-ver-drafts--r2.md`). Report: `coord/reports/E221-T1--orc-impl--r1.md`.

Originals: `game/StarPlayerInventory.hpp` (41-243), `game/StarPlayerInventory.cpp` (17-40, 42-96, 98-100, 102-122, 124-128, 130-147, 149-173, 175-188, 190-199, 418-464, 630-653, 782-784, 786-795, 899-935, 937-969, 995-1054, 1056-1078, 1080-1092), `game/StarInventoryTypes.hpp` (9-67), `game/StarInventoryTypes.cpp` (43-79), `game/StarItem.cpp` (81-147), `game/StarItemBag.cpp` (40-44, 64-70, 88-97, 108-112), `game/StarItemDatabase.cpp` (33-59, 75-88, 184-193, 460-515), `core/StarJson.cpp` (181-587, 1015-1065), `core/StarMaybe.hpp` (274-295), `core/StarList.hpp` (668-678), `core/StarMultiArray.hpp` (455-478).

Wave split: E221a (this wave, `pinv_`/`Pinv*`), E221b add/consume/take/available/normalizeBag, E221c custom bar/action bar, E221d condense/sort/load/store snapshots, E221e net store/delta, E221f consumable/thrown items, E221g active item, E221h `ply_` player state/lifecycle, E221i player update master/slave, E221j query/pickup/render glue, E221k player storage, E221l integration wiring.

## Line map (`main.blood`, 123 591 lines)

| Part | Code | Tests |
|---|---|---|
| `pinv_*` / `Pinv*` PlayerInventory value core | `121871-123005` | 7 blocks `123056-123591` |

## Semantics covered

- **Constructor config** (`StarPlayerInventory.cpp:42-96`): `itemBags` sorted by priority (stable insertion sort, `bag_order` keeps priority order), currencies from config keys -> 0, custom bar groups*indexes empty links, visibility mask `0xFFFFFFFF`; JSON error texts from `eg_j_*`/`stcv_*`.
- **Allowed checks** (`:17-40`, `:995-1054`): `itemAllowedInBag` (null item true), `itemAllowedAsEquipment` slot-to-type map, `checkInventoryFilter` item/global named+default filters, type/tag/category whitelists and blacklists, exact error texts (`Key '21' not found in Map::get()`, `Improper conversion to JsonArray from string`).
- **Slots and retrieval** (`:98-100`, `:124-128`, `:130-147`, `:149-173`, `:175-188`, `:190-199`, `:418-464`, `:1056-1078`): `itemsAt`, `takeSlot`, `exchangeItems`, `setItem`, `consumeSlot`, `slotValid`, armor getters, `equipment(testMask)`, `bagContents`, `retrieve` with `Invalid inventory slot {...}` / `out of range list::at(N)` errors.
- **Stacking and currency** (`:102-122`, `:630-653`): `stackWith`, currency wrap/cap errors.
- **Iteration and maintenance** (`:786-795`, `:899-935`, `:937-969`, `:1080-1092`): `forEveryItem`, `allItems`, `itemSummary`, `cleanup`, `swapCustomBarLinks`.

## Injected / deferred / divergences

- **Deferred** (waves b–l): add/addItems/addToBags/itemsCanFit/consumeItems/takeItems/availableItems/normalizeBag; custom bar and action bar mutators; condense/sort and load/store snapshots; net store/delta; item subclasses; Player state/lifecycle/update/glue; player storage; integration wiring.
- **Injected**: item access via `EgItem*` (E220g), `InvSlot`/`ActionBarLoc` (E184), `stcv_*` JSON errors, `apath_str_cmp`, `cur_type`/`cur_total_value`, `eg_item_safe_two_handed`.
- **Divergences**: JSON key order in generated error text is Blood insertion order (C++ FlatHashMap hash order); one-bag priority read still evaluated for `size`.

## Tests

7 blocks `bloodbound.E221a ...`: constructor config and bags; allowed equipment and bag filters; filter errors; retrieve slot valid and accessors; stack take exchange consume; currencies wrap cap errors; iteration summary cleanup and links.

## Gates (ORC, 2026-12-30, r1)

| Gate | Result |
|---|---|
| `blood check main.blood` | `ok: check` |
| Targeted `-k 'bloodbound.E221a'` | 7/7 passed |
| Full `blood test --engine native main.blood` | 532/532 passed |
| `blood lint main.blood` | 0 `: error lint`, 33 704 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 123 591 lines, SHA256 `02d7d459e968901de180dcf9c44a026178920333763ba293f0cc1d027f93d9f7`. Append-only (0 collisions checked before append).

## Verification

- Draft verification: `coord/reports/E221-T1--midori-ver-drafts--r2.md` (ACCEPT, 0 blockers; code integrated in `4d46a3f` equals the draft with comment cleanup).
- Independent wave verification: pending.
