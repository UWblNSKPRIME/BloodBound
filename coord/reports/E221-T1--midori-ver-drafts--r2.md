# E221-T1 — midori-ver-drafts — r2

**Verdict: ACCEPT.** The E221a PlayerInventory value core reproduces its hashes, passes `check` and its 7 targeted tests here, my own independent vector test passes, and the code already integrated in `main.blood` (commit `4d46a3f`, before HEAD `707eced`) is the draft with only comment cleanup.

Verified draft: `/tmp/midori/e221a/parts/impl1.blood` (1,138 lines, SHA-256 `9d39f4d5…e290`) + `tests1.blood` (589 lines, SHA-256 `5660b1f1…7a1c`); probe 121,025 lines (SHA-256 `2d431aae…0fe7`) = `main.blood` snapshot `e5893950…4af2` (119,297 lines) + parts. Hashes match the report.

## Read
- Original: `game/StarPlayerInventory.cpp:17-40,42-58,98-100,102-122,124-128,130-147,149-173,175-188,190-199,418-464,630-653,786-795,899-935,937-969,995-1054,1056-1078,1080-1092`; `game/StarInventoryTypes.hpp:9-30`; `game/StarItem.cpp:81-147`; `game/StarItemBag.cpp:64-70,88-97,108-112`.
- Blood (probe): `impl1.blood:296-371` (`pinv_new`), `:451-559` (filter + allowed checks), `:560-571` (`pinv_item_allowed_as_equipment`), `:572-635` (`pinv_retrieve`), `:698-737` (`pinv_stack_with`), `:811-859` (`pinv_set_item`), `:927-960` (currencies), `:977-1066` (iteration/summary).
- Integrated: `git show 4d46a3f:main.blood` lines 121870+ (impl) and 123006+ (tests).

## Comparison
| Item | Original | Blood draft | Result |
|---|---|---|---|
| Equipment slot mapping | `StarInventoryTypes.hpp:9-30` (Head 0 … BackCosmetic 7); `StarPlayerInventory.cpp:26-40` | `pinv_item_allowed_as_equipment` `:560-571` | Match: Head/HeadCosmetic(0,4), Chest/ChestCosmetic(1,5), Legs/LegsCosmetic(2,6), Back/BackCosmetic(3,7); any other slot → any armor type; null item → true. |
| Currency add/cap/consume | `StarPlayerInventory.cpp:630-653`: wrap to `highest`, cap `min(playerMax, newTotal)`, `consumeCurrency` subtract or false, `m_currencies[unknown]` inserts 0 | `pinv_add_currency` `:934-950`, `pinv_consume_currency` `:951-960` | Match on my independent vectors below. |
| Ctor bags/currencies/custom bar | `:42-96` | `pinv_new` `:296-371` | Match: bags stored name-sorted with `bag_order` priority order; single-bag bad priority never read (comparator only for ≥2); currencies keep config order; mask `0xFFFFFFFF`. |
| `checkInventoryFilter`, error texts | `:995-1054`; `StarJson.cpp:181-587` | `pinv_check_inventory_filter` `:451-554` | Match on worker tests (whitelist/blacklist, item vs global fallback, exact error texts). |
| `stackWith` / `takeSlot` / `exchangeItems` / `setItem` / `consumeSlot` | `:102-188` | `:687-882`, `:738-803` | Match on worker tests; UB sites (`ItemPtr` null in `exchangeItems`, missing bag in `setItem`) returned as `NullDeref` errors (documented). |
| `forEveryItem` / `itemSummary` / `cleanup` / `pullOverflow` / custom bar links | `:782-784,899-969,1080-1092` | `:977-1138` | Match: equipment slot order, bags name-sorted, `u8` location narrowing, summary byte order. |

## Independent recomputations

My own test `bloodbound.E221a independent vectors` (`/tmp/midori/ver-drafts/e221a/indep_test.blood`), values derived from `StarPlayerInventory.cpp:26-40,630-653`:

| Input | Expected (from C++) | Blood actual | Result |
|---|---|---|---|
| `money` has `playerMax` 1000; add 1001 | 1000 | 1000 | pass |
| consume 1001 when 1000 | `false`, stays 1000 | equal | pass |
| consume 1000 when 1000 | `true`, 0 | equal | pass |
| consume unknown `nope` 1 | `false`, key inserted with 0 | equal | pass |
| hat at slot 4 (HeadCosmetic) / 5 (ChestCosmetic) | true / false | equal | pass |
| chest at slot 5 / 0 | true / false | equal | pass |
| legs at 6 / back at 7 | true / true | equal | pass |
| stone at 19 (else branch, not armor) | false | equal | pass |
| empty item at 12 | true | equal | pass |

## Commands

All via the lock wrapper.

| Command | Result |
|---|---|
| worker probe `/tmp/midori/ver-drafts/e221a/probe`: `check probe.blood` | `ok: check`, exit 0 |
| same: `test --engine native probe.blood -k 'bloodbound.E221a'` | `picked=7 executed=7 passed=7 failed=0`, exit 0 |
| `probe_i` (probe + my independent test): `check` + same filter | `check_exit=0`; `picked=8 executed=8 passed=8 failed=0`, exit 0 |
| `diff` integrated `git show 4d46a3f:main.blood` impl vs draft | only 3 comment lines removed; tests chunk identical to the draft (0 non-comment diff lines) |

## Deferred / risks
- Non-blocking: documented divergences hold (value-copy items, JSON key order via insertion order, `NullDeref` for C++ UB, summary sort by byte order, `bag_order` unobservable in C++).
- E221a was integrated in `4d46a3f` (the task brief said only E217a was integrated); the integrated region matches the draft.
- Remaining waves E221b–l unchanged.

## Next step
ORC already integrated E221a (4d46a3f); no action needed for this slice.
