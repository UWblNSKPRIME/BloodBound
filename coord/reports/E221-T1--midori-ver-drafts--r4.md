# E221-T1 (E221b) — midori-ver-drafts — r4 (N1 fix confirmation)

**Verdict: ACCEPT — N1 closed.** The `1766a66` fix makes the E221b over-maxStack placement match `StarPlayerInventory.cpp:247`: my r3 counterexample now yields 150 instead of 100, and the rest of my independent E221b vectors still pass.

## What changed (diff of `1766a66`)

- `pinv_add_to_bags` (now `main.blood:139093`): the empty-slot path is `let st = pinv_bag_set_item(bag.clone(), i.clone(), .Some(left.clone()))` — the whole `left` item goes into the slot, no `eg_item_take` / `eg_item_set_count` clamp, `cur` cleared afterwards. This is `pair.second->setItem(i, take(items))` in the original (`take` = `StarAlgorithm.hpp:327-331` move-reset).
- Golden vector updated: `bloodbound.E221b addItems bags and take clamp` (`main.blood:139456-139457`) now expects `extra.slot0 == 150` and the comment cites the original line.

## Verification run

Probe `/tmp/midori/ver-drafts/r4/probe_w3i/` = committed `1766a66` `main.blood` (144,030 lines, LF blob SHA-256 `d70c223a…2037`) + my r3 independent tests (`indep_w2.blood`: `bloodbound.E221b independent checks` + the counterexample test `bloodbound.E221b overstack divergence`, which asserts `150`).

| Command | Result |
|---|---|
| `check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E221b'` | `picked=10 executed=10 passed=10 failed=0` — 8 integrated E221b tests + my 2 tests, including the 150 counterexample |

The counterexample test `addItems(stone ×150, maxStack 100)` → `extra.slot0 = 150`, leftover null. My other independent E221b vectors (45/+70 → 100/15, hasCount 115, canFit 130, consume 50 → 50/15, take 100 partial → descriptor 65 and emptied slots, normalizeBag 7/7/7, u64 wrap → 4) still pass.

## Next step

No change requested for E221b.
