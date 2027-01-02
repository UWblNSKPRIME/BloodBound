# P4a-2 + P4b-2 — midori-ver-drafts — r1 (pickup and inventory moves; player and universe storage)

**Verdict: ACCEPT with one behavioural finding.** At `6d8a5dc` the appended block (`main.blood:165647..167281`, 1,635 lines, append-only) carries both waves. The pickup scan, the request/give/spill flow and the inventory/action-bar moves mirror the originals in order and in the boundary values; the player/universe storage layer mirrors `StarPlayerStorage` and `StarUniverseServer` metadata, quarantine and ordering rules. The 22 `bloodbound.P4` tests pass on a probe of the committed blob and the full suite is 762/762 headless. One divergence has a counterexample: `p4u_store_list_by_name` filters by prefix where the original filters by substring.

## State verified

- Commit `6d8a5dcae4cec05b4568e5daf592b797be34e7f2`; LF blob `f8b40d657211605a662638e0b7ade7bbf1ad1c47aa259c8c1f0629e691d472ab`, 167,281 lines (ORC reported the CRLF hash `315d98c1…`, as every wave).
- `git diff b83c251 6d8a5dc --numstat -- main.blood` = 1,635 added / 0 removed, one hunk; `package.blood`/`vendor/` unchanged.
- P4a-2 `165647..166481`: 39 declarations (`P4pPlayer`, `p4p_pickup_scan`, `p4p_request_drop`, `p4p_give_item`, `p4p_click_left/right`, `p4p_bar_*`, `p4p_drop_item`, `p4p_clear_swap`, fixtures) and 9 tests at `:166119`, `:166166`, `:166196`, `:166230`, `:166271`, `:166313`, `:166354`, `:166370`, `:166442`.
- P4b-2 `166482..167281`: 60 declarations (`p4u_store_*`, `p4u_*_view(s)`, `p4u_ship_*`, `p4u_universe_*`, `p4u_temp_worlds_*`, `p4u_ctx_*`, `p4u_quarantine`, `p4u_kind_of`, `p4u_dir_index`, fixtures) and 5 tests at `:167023`, `:167104`, `:167152`, `:167183`, `:167243`.

## Commands (all `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe of the committed blob, compiler 0.0.30)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P4'` | `ok listed=0 picked=22 executed=22 passed=22 failed=0 skipped=0 refused=0` (P4h 4 + P4s 4 + P4p 9 + P4u 5) |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=762 executed=762 passed=762 failed=0 skipped=0 refused=0`, exit 0, 78 s |
| counterexample probe, `-k 'bloodbound.P4pverify'` | 1 test, **fails** `0 != 1` — see Findings |

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| Drop scan | `StarWorldClient.cpp:1447-1470`: dead → clear and stop; `step % itemRequestReset == 0` → clear; box of `DropDist/2`; `canTake && !requested && distSquared < DropDist²` → add to requested, then `itemsCanHold != 0` → `takeBy(entityId, latency/1000)` + packet | `p4p_pickup_scan` `:165732` | Match; test 1 checks the take, the 50 ms age, the repeated-scan suppression and the step-100 reset, test 3 checks the full-inventory case (requested, not taken) and the dead case. |
| Pickup / give | `StarPlayer.cpp:1295-1318`: dead or `itemsCanFit == 0` → item returned unchanged; `triggerPickupEvents` then `addItems`, leftover returned; `giveItem` spawns a randomized drop for the leftover | `p4p_pickup_items` `:165697`, `p4p_give_item` `:165719` | Match; tests 2 and 3 pin the spill count (40 of 50), the inventory fill to 100 and the new drop id 2. |
| Pickup event | `StarPlayer.cpp:1318-1355`: `consumeOnPickup` → `consume(count)`; statistics event `{itemName, count, category}` | `p4p_trigger_pickup_events` `:165686` | Match; the `eventCategory` instance override on the statistics event is not modelled (uses `item.category`). |
| Drop item / clear swap | `StarPlayer.cpp:802-815` (`canUseTool`, primary then secondary held slot, `throwDrop` with velocity and aim direction); `:1378-1389` (`clearSwap` drops when the swap cannot be re-bagged) | `p4p_drop_item` `:165825`, `p4p_clear_swap` `:165807` | Match; test 9 pins the throw velocity 20/0, intangible 0.1, mode `INTANGIBLE` and the spilled swap item. |
| Right click | `frontend/StarInventory.cpp:70-110`: swap empty/empty-or-stackable → `count = couldStack` or `maxStack`, shift → `max(1, min(count, count/2))`, else 1, take and stack or set swap; else equipment/trash/bag placement of one | `p4p_click_right` `:165874` | Match; tests 4 and 5 cover split by 1, shift half, merge, non-stackable swap blocked, equipment accept/refuse, trash. The `AugmentItem` branch is Deferred as declared. |
| Left click | `frontend/StarInventory.cpp:42-66`: shift branch defers to panes/merchant/container; otherwise `shiftSwap` | `p4p_click_left` `:165939` | Match; the shift branch records `defer:shiftClick:<slot>` in the event list (asserted in test 6). |
| Action bar | `frontend/StarActionBar.cpp:120-156` wheel index math, `:172-188` select/deselect memory, `:307-345` click/right-click/group swap | `p4p_bar_wheel` `:166005`, `p4p_bar_select`, `p4p_bar_deselect`, `p4p_bar_click`, `p4p_bar_click_right`, `p4p_bar_next_group` | Match; test 8 exercises every branch including the `Empty` selection wrap to `total - 1`. |
| Player store open | `StarPlayerStorage.cpp:15-96`: `clearPlayerFiles` deletes non-directories; `.player` files read, duplicate uuid skipped, unreadable skipped; `metadata.order` moves uuids to the back | `p4u_store_open` `:166669` | Match; test 1 pins the duplicate collapse to one, the bad file skip, the short-uuid skip and the clear-then-empty sequence. |
| Save / metadata | `StarPlayerStorage.cpp:159-179` unchanged data is not rewritten; `:306-324` metadata `order` array written beside the players; `:270-273` move-to-front | `p4u_store_save` `:166718`, `p4u_store_write_metadata` `:166731`, `p4u_store_move_to_front` `:166749` | Match; test 1 pins the atomic write failure keeping "Ann", and test 2 pins the order array and reload order. |
| Ship world | `StarPlayerStorage.cpp:242-268`: `<uuid>.shipworld` chunk set, empty update is a no-op, missing file → empty | `p4u_ship_world/load/save` `:166824` | Match over the P4b-1 chunk directory; test 3 covers save, reload, diff update and the missing case. |
| Universe files | `StarUniverseServer.cpp:1601-1607` settings + time, `:1611-1634` quarantine `<file>.<epoch_ms>.fail` and defaults, `:1723-1761` temp world index, `:1587-1589,2275-2281` `<uuid>.clientcontext` with quarantine | `p4u_universe_save/load_settings` `:166854`, `p4u_temp_worlds_save/load` `:166886`, `p4u_ctx_save/load` `:166938`, `p4u_quarantine` `:166847` | Match; test 4 pins the `.1700000000000.fail` names and the defaults after a bad file. |
| Character list | `StarPlayerStorage.cpp:138-156`: `Text::stripEscapeCodes(name).toLower()`, empty match or `rfind(cleanMatch) != NPos` (substring), skipped uuid honoured | `p4u_store_list_by_name` `:166806` | **Diverges** — prefix instead of substring; see Findings. |

## Findings

**1. `p4u_store_list_by_name` filters by prefix, the original by substring (non-blocking, one-line fix).**
`StarPlayerStorage.cpp:149` matches with `cleanName.utf8().rfind(cleanMatch.utf8()) != NPos`, i.e. the search text may occur anywhere in the name. `p4u_store_list_by_name` (`main.blood:166815`) uses `starts_with_str(clean, needle)`. Counterexample (own probe, `-k 'bloodbound.P4pverify'`): a store holding a character named "Anna" and a search for `"nn"` returns 0 where upstream returns 1 (`fail cases=1: 0 != 1`). The author's test only searches `"ann"`, which is a prefix of both matching names, so it cannot tell the two rules apart. Fix: `contains_str(clean, needle)` and a test with a mid-name query. The escape-code strip (`Text::stripEscapeCodes`) is also absent, but names here carry no escapes.

## Injected / Deferred (as reported, confirmed in the block)

- Injected: `P4hWorld.drops` as the world drop list, `Pinv` as the inventory, `P4pPlayer` carrying `entity_id`/`dead`; `p2a_ctx_default` and `uset_from_json`/`uset_to_json` for the universe payloads; `VDb` for versioned-json ids.
- Deferred: drop motion and physics, pickup sound, shift-click merchant/container/panes, augment items, active-item refresh (P4a-2); player backup cycle, `diskLoadEntity` validation of a loaded player (uuid mismatch check), unindexed `.tempworld` deletion on `loadTempWorldIndex` (P4b-2).

## Notes (non-blocking)

- `p4u_store_open` keeps the first file of a duplicate uuid exactly like the original's `insert` test, but iterates `std.sys.Fs.list` order, which is filesystem order; upstream uses `File::dirList` order too, so both are order-dependent for duplicates.
- `p4p_pickup_scan` guards `request_reset > 0`; the original divides by the configured value directly (a 0 in config would fault upstream).
- Not re-run by me: lint, release build, preview, `check-comments`, `playable.mjs`.

## Next step

Recommend a one-line fix wave for the name search (`contains_str`) with a mid-name test; everything else in P4a-2 and P4b-2 is accepted as integrated.
