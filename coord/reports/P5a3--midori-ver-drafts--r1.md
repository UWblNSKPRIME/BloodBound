# P5a-3 — midori-ver-drafts — r1 (pak reopen and planner conflict diagnostics) — draft check

**Verdict: ACCEPT.** The draft `/tmp/midori/p5a3/parts/impl1.blood` (587 lines) + `tests1.blood` (182 lines), appended to `43be5b3` main.blood with the `--mods-swap` wiring from the report, compiles clean, all 4 `bloodbound.P5a3` tests pass and the P5a-1 tests stay green. The reopen follows the original's handle-bound source behaviour, and the diagnostics reproduce the original Logger lines word for word, including the double space before `Caused by:` on the error form.

## State verified

- Parts sizes 587 / 182; probe = `43be5b3` main.blood (169,238) + impl + tests + the four wiring edits (`mods_swap` local, help line, `--mods-swap` parse, the `if mods_plan` branch calling `p5a3_mods_session`) = 170,022 lines; `blood check` ok.
- Block: `P5a3Reopen`/`P5a3Diag`/`P5a3Session`, `p5a3_index_of`, `p5a3_reopen`, `p5a3_reg_files`, `p5a3_reg`, `p5a3_op_test_cause`, `p5a3_apply_array`, `p5a3_diag_apply`, `p5a3_diag`, `p5a3_pass`, `p5a3_run`, `p5a3_mods_session`.
- 4 tests: reopen reads the replaced pak and keeps the old handle until reopened; mid-load pak swap runs postLoad from the reopened source; planner diagnostics list patch order, patchlist entries and duplicate names; broken control mod reports patch and script failures like the original.

## Commands (`SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, compiler 0.0.30)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P5a3' -k 'bloodbound.P5a1'` | `ok listed=0 picked=7 executed=7 passed=7 failed=0 skipped=0 refused=0` |
| full suite with the draft `test --engine native probe.blood` | `ok listed=0 picked=784 executed=784 passed=784 failed=0 skipped=0 refused=0`, exit 0, 85 s |

Reproduce: append `parts/impl1.blood` then `parts/tests1.blood` to `main.blood` at `43be5b3` and apply the "Changes for ORC" wiring (the parse of `SRC=FILE` splits on byte 61; a missing `=` returns `live_fail`).

## Read: original vs draft

| Item | Original | Draft | Result |
|---|---|---|---|
| Source handle binding | `base/StarPackedAssetSource.cpp:71-86`: index and metadata are read once at construction and bound to the opened file handle, so a file replaced on disk is not seen by the open source | `p5a3_reopen` `impl:60-99` writes nothing, opens a fresh index from the path, and only then closes the old handle; test 1 pins old bytes before the reopen and new bytes after | Match; the failed reopen (`nope.pak`) keeps the previous asset set untouched (`impl:72-74`), also pinned by test 1. |
| Reopen order recompute | sources are ordered by `live_order` (name, priority) at open | `p5a3_reopen` recomputes `names` from the metadata and `live_order`, and closes the freshly opened handle if the order pass fails | Match. |
| Index equality | — | `p5a3_same_index` compares metadata, entry count and spans; a same-size content edit reports `changed=false` by design (documented in the comment) | As documented; the test uses a size-changing file. |
| Mid-load swap | the original has no mid-load reopen (`StarAssets.cpp:484-489` only clears caches on hot reload) | `p5a3_run` `impl:491-500` writes `swap_file` over `swap_path`, calls `p5a3_reopen`, rebuilds the sources and runs the postLoad pass from the reopened set; the output line `reopen <path> ok=… changed=… name=<old>-><new> entries=<old>-><new>` sits between the onLoad and postLoad sections | A harness addition over the original, as the report states; test 2 pins the postLoad script asserting the replaced content. |
| Patch registration order | `base/StarAssets.cpp:327-375`: per source, `.patch` / `.patch.lua` / `.patchlist` / `.patchN`; a `.patchlist` string entry registers the referenced patch, a non-string entry registers the synthetic name `strf("{}:[{0}].patches[{}]", filename, patchIndex, i)` | `pord_add_source` (unchanged P4 code) driven by `p5a3_reg_files`; `p5a3_diag` lists registrations per target in that order and marks synthetic entries | Match; test 3 pins `/list.patchlist:[0].patches[1]` with `synthetic=true`, order `[0] .patch`, `[1] .patch3`, `[2] .patch` and the duplicate lines. |
| Duplicate patch names | the original appends and applies both copies | `p5a3_diag` reports `planner duplicate <target> <name> x<n>` without changing behaviour | Match to the stated intent; test 3 pins `x2` for both targets. |
| Test-op failure text | `core/StarJsonPatch.cpp:56-92`: `Test operation failure, expected {} found {}.`, `Test operation failure: {}` from the path exception | `p5a3_op_test_cause` `impl:173-197` with the same first sentence; the missing-path fallback is `Test operation failure: path <p> not found.` | Match for the value case (pinned by test 4: `expected 2 found 1.`); the missing-path text is an approximation of the traversal exception wording. |
| `Patch test failure …` line | `StarAssets.cpp:1184`: `Patch test failure from file {} in source: '{}' at '{}'. Caused by: {}` (one space) | `p5a3_diag_apply` `impl:333-343` builds the sentence with one space for the test form | Match; pinned by test 4. |
| `Could not apply patch …` line | `StarAssets.cpp:1211`: `Could not apply patch from file {} in source: '{}' at '{}'.  Caused by: {}` — two spaces | `if !is_test { line.push(" ") }` adds the second space | Match (exact wording on purpose). |
| `Cannot parse json patch file` | `StarAssets.cpp:1216-1218`: `Cannot parse json patch file: {} in source {}` | `impl:306-308`, `:318-320` | Match; test 4 pins `/obj.json.patch in source broken`. |
| Lua patch failure | `readJson` wraps the failure as `Cannot parse json file: {}` with the Lua message as cause (`StarAssets.cpp:1169`) | `impl:294-301` prints `Cannot parse json file: <target>` then `Caused by: <lua error>` | Match; test 4 pins `patch exploded`. |
| `Skipping patch …` | `StarAssets.cpp:1180-1186`: `Skipping patch {} in source '{}' that can no longer be read. Caused by: {}`, counted, the target still resolves | `impl:280-289` emits the same sentence for a synthetic/unreadable patch entry and counts a failure | Match; test 3 pins the full line for the inline `.patchlist` object. |
| Patch application loop | nested arrays catch their own failures (`checkPatchArray` `:1132-1162`), object patches merge, string entries load an external ref | `p5a3_apply_array` `impl:200-238` recurses on lists, applies ops, collects `test|`/`error|` reports, treats a string as a no-op | Match except the string/external-ref case, which the P4 `patch_apply_op` does not carry (it is in the `pord_apply_json` path already verified); note only. |
| Script error wording in the session | `StarAssets.cpp:395` (via P5a-1) | reuses `p5a1_group`, so the P5a-1 texts apply | Match; test 4 pins the `lua_error Exception while running postLoad scripts …` line. |

## Injected / Deferred (as declared)

- Injected: `LiveAssets` as the only source set, `std.sys.Fs` file operations, fixtures under `std.sys.temp_dir()`, the mid-load replacement as a harness action.
- Deferred: the P5a-2 `assets.*` writers (which would make `p5a1_group.added` non-empty), hot reload, a `mods` scenario in `playable.mjs`.

## Notes (non-blocking)

- The `p5a3_diag` application pass is a separate implementation from `pord_apply_json`; the two should stay in step if the patch-op coverage grows (the string external-ref case is only in the P4 path today).
- `p5a3_diag_apply` counts one failure per patch that produced any report, not one per report line.
- `p5a3_run` reuses `P5a1PlanOut` so the summary line stays in the P5a-1 shape (`BloodBound: mods plan ok sources=… calls=… scripts=… errors=… exit=…`), with the diag summary after it.
- Not re-run by me: lint, release, preview, check-comments, `playable.mjs`.
