# P4a-3 + P4b-3 + P4b-2 fix — midori-ver-drafts — r1 (crafting queue; persist scenario; name search fix)

**Verdict: ACCEPT.** At `fa73512` (HEAD of the wave; `04dea93` is its parent) the append carries the crafting driver `p4c_*` (`main.blood:167294..167879`, 10 `bloodbound.P4c` tests) and the persist scenario `p4z_*` (`:167880..168717`, 5 `bloodbound.P4z` tests) plus the `--persist-run` wiring in `live_args`, and the P4b-2 finding is fixed: `p4u_store_list_by_name` now matches substrings and the selection test carries mid-name queries. The 37 `bloodbound.P4` tests pass on a probe of the committed blob and the full suite is 777/777 headless.

## State verified

- Commit `fa73512` (`fix: p4u character name search matches substrings; file the P4a/P4b verifications`), parent `04dea93`; main.blood at both `fa73512` and current `HEAD` (`343547c` docs commit) is the same LF blob `4fac97a7cadb7787de35959dca2eccdb7e88c6550bccdf63a612270faccd808b`, **168,717 lines** (ORC's message said 168,719; my `git show fa73512:main.blood | tr -d '\r' | wc -l` and the same on `HEAD` both read 168,717).
- `git diff 6d8a5dc 04dea93 -- main.blood` = 1,434 added / 1 removed: four small `live_args` hunks (local, help line, option parse, session branch before the Json fallback) plus the append `167294..168718`; `scripts/playable.mjs` +95/−4 (the `persist` scenario r1 and `runCheck(check, runDir, timeoutMs, seed)`).
- `git diff 04dea93 fa73512 -- main.blood` = one line in `p4u_store_list_by_name` (`starts_with_str` → `contains_str`) and three new assertions in the `bloodbound.P4u` selection test (`"nn"` 2, `"a"` 2, `"nna"` 1).
- P4a-3 `167294..167879`: queue, `p4c_recipe_from_cfg`, `p4c_consume_ingredients`, `p4c_craft_head`, `p4c_enqueue`, `p4c_tick`, stop/start/clear; tests at `:167640`, `:167662`, `:167687`, `:167710`, `:167727`, `:167771`, `:167786`, `:167802`, `:167829`, `:167855`.
- P4b-3 `167880..168717`: profile fixtures, `p4z_play`, `p4z_reopen`, `p4z_clean`, `p4z_repeat`, `p4z_error`, `p4z_persist_session`; tests at `:168593`, `:168627`, `:168646`, `:168659`, `:168679`.

## Commands (all `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe of the `fa73512` blob, compiler 0.0.30)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P4'` | `ok listed=0 picked=37 executed=37 passed=37 failed=0 skipped=0 refused=0` (P4h 4 + P4s 4 + P4p 9 + P4u 5 + P4c 10 + P4z 5) |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=777 executed=777 passed=777 failed=0 skipped=0 refused=0`, exit 0, 113 s |

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| Recipe parse | `StarItemDatabase.cpp:355-386`: currency `input` entries fold into `currencyInputs`, duration falls back to `/items/defaultParameters.config:defaultCraftDuration` | `p4c_recipe_from_cfg` `:167349` over `idb_parse_recipe` + `idb_recipe_duration` | Match; test 5 pins the pixel→money fold and the 2.5 default duration. |
| `consumeIngredients` | `StarCraftingInterface.cpp:506-542`: currency need = rate × count, item need = count × count over the normalized bag, then consume currencies only when `> 0` and items only when `count > 0` | `p4c_consume_ingredients` `:167397` | Match, including the zero skips; tests 1, 2 and 5 pin the exact refusal texts and that the inventory is untouched on refusal. |
| `craft(count)` | `:563-594`: consume or `stopCrafting()`; `remaining = output.count × count`; loop `item(remaining)` → subtract crafted count → `giveItem`; `m_count` clamp and stop when done | `p4c_craft_head` `:167463` | Match; test 4 pins the maxStack clamp (20 + 5) and empty spill. |
| `toggleCraft` | `:553-560`: timed recipe → crafting with timer = duration; zero duration or `disableTimer` → craft at once | `p4c_enqueue` `:167518` | Match plus a 64-order FIFO queue (see Notes); tests 1, 5, 9, 10. |
| `update(dt)` | `:268-271`: `while (m_crafting && m_craftTimer.wrapTick()) craft(min(m_count, craftCount))` | `p4c_tick` `:167542` | Match; test 10 pins the batch per wrap and the partial timer carry, test 2 the refinement to timer 0 → fail → `active = false` keeping `remaining`. |
| `maxCraftable` / `canCraft` | `StarItemDatabase.cpp:296-316` | `p4c_max_craftable` `:167391` capped by `max_spin` 1000 | Match; test 6 pins 2, the 1 clamp and 1000 for a free recipe. |
| Persist scenario | `StarPlayerStorage.cpp:159-174` (unchanged data not rewritten), `StarWorldStorage.cpp:394-404` (sector unload flush) | `p4z_play` → `p4z_leave` + `p4s_exit_save` + `p4u_store_save/close`, then `p4z_reopen` snapshot compare | Scenario test over the P4b-1/P4b-2 layers; tests 1–4 pin the leave, the reopen equality, the clean control and the blocked-write retention. |
| `--persist-run DIR` | — | `live_args` hunks (help line, `--persist-run` parse, branch after the title block) calling `p4z_persist_session` and returning its exit code (0 ok, 1 step fail, 2 bad request) | Match; test 5 drives every step through `request.json` plus the unknown-step refusal. |
| Name search fix | `StarPlayerStorage.cpp:149` substring (`rfind != NPos`) | `p4u_store_list_by_name` now `contains_str` (`main.blood:166815`), test asserts `"nn"` 2, `"a"` 2, `"nna"` 1 | **Fixed** — the counterexample I reported now passes. |

## Injected / Deferred (as reported, confirmed in the block)

- Injected: `P4hWorld`/`Ppinv` plus the `P4a` item db for crafting, profile directory, `request.json` step input, fixture world seed 42, `P4Z_*` constants; `p4z_*` is a test-facing scenario driver over the P4b layers.
- Deferred: world drop for a crafting spill, collectables, blueprint `markAsRead`, audio and UI refresh, admin crafting (P4a-3); real asset items, P4a-3/P4a-4 edit paths inside the persist run (P4b-3).

## Notes (non-blocking)

- The crafting queue (64 orders, `remaining`, per-order `timer`) is a BloodBound structure over the single-timer original; order sequencing is pinned by test 3.
- `p4c_tick` applies the full `dt` again on each pass of its `while` loop, mirroring the original `while (m_crafting && wrapTick())` shape; the partial-carry behaviour is asserted in test 10.
- `scripts/playable.mjs` (`persist` scenario r1, `runCheck` seed parameter) was read from the diff, not executed by me; ORC's `6/6` run `20270102T094929Z-42` is quoted.
- Not re-run by me: lint, release build, preview, `check-comments`, `playable.mjs parts`.

## Next step

No change requested; P4a-4 draft verification follows separately.
