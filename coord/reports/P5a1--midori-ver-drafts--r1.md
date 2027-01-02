# P5a-1 — midori-ver-drafts — r1 (live mod load plan, `--mods-plan`)

**Verdict: ACCEPT.** At `43be5b3` the appended `p5a1_*` block (`main.blood:168727..169238`, 3 `bloodbound.P5a1` tests) runs the mod load plan over the sources the exe opened, executes each group through the Lua 5.3 host, and prints the plan plus its summary; script errors are reported in the original wording and do not stop the plan. The `--mods-plan` wiring sits right after the asset check and before the title session. The 3 tests pass on a probe of the committed blob and the full suite is 780/780 headless.

## State verified

- Commit `43be5b3` (`feat: P5a-1 live mod load plan (--mods-plan)`); LF blob `6e325a4cd98c9384c160ed44123ca247b9addbb08f9ffaea2b48466befde8b9b`, 169,238 lines (ORC reported the CRLF hash `4bb0e39c…`).
- `git diff fa73512 43be5b3 --numstat -- main.blood` = 522 added / 1 removed: two `live_args` hunks (locals + help line + `--mods-plan` parse, and the session branch right after `let seconds = …`) and the append `168727..169238` (512 lines).
- Block: `P5a1ScriptOut`/`P5a1CallOut`/`P5a1PlanOut`/`P5a1Session`, `p5a1_lua_line`, `p5a1_sources`, `p5a1_chunk_ok`, `p5a1_load_call`, `p5a1_plan_call`, `p5a1_group`, `p5a1_run`, `p5a1_mods_session`, test fixtures and 3 tests (`:169138`, `:169182`, `:169202`).

## Commands (`SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe of the committed blob, compiler 0.0.30)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P5a1'` | `ok listed=0 picked=3 executed=3 passed=3 failed=0 skipped=0 refused=0` |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=780 executed=780 passed=780 failed=0 skipped=0 refused=0`, exit 0, 91 s |

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| Load order | `base/StarAssets.cpp:417-424`: for each source in order → `addSource` then `runLoadScripts("onLoad", …)`; then a second pass of `runLoadScripts("postLoad", …)` over all sources | `p5a1_run` `:168895`: `pord_plan_loads` plan, first pass registers a source and runs its onLoad call, second pass runs postLoad | Match; test 1 pins 4 calls (onLoad, postLoad of alpha, postLoad of beta, postLoad of broken) and the line order. |
| Script execution | `:387-401`: one fresh Lua context per group, every script of the group loaded into it; the memory asset source name is `"<metadata name|basename>::<group>"` | `p5a1_load_call` `:168834`: one state per call, `_bb` prelude, per-script coroutine chunk via `Lua53.patch_*` + `lua53x_host` for `assets.*` | Match; test 1 pins two scripts of one group sharing context (`seen == 7`), `os.time()` frozen at the injected seconds and `assets.exists`. |
| Error text and continuation | `:394-396`: `catch (LuaException&) Logger::error("Exception while running {} scripts from asset source '{}': {}", groupName, sourcePath, e.what())` — the remaining scripts of that group do not run, later sources still do | `p5a1_load_call` sets `lua_error` with the same sentence and returns; `p5a1_group` keeps `err` empty so the plan continues | Match; test 1 pins the message, `line=3` and that `after.lua` in the same group is not run, while `errors=1` and the summary stays `ok`. |
| Memory source registration | `:402-403`: if the group's script added files, `addSource("<sourcePath>::<group>", memoryAssets)` | `p5a1_group` `:168876` adds `out.0.added` when non-empty (always empty until P5a-2 adds `assets.add`) | Match by construction; no-op today. |
| Conflict resolution | former asset wins on equal names (a later source with the same name shadows earlier entries at open) | test 3 opens two `alpha` directories and asserts one name, one call, and the second directory's script winning | Matches the `live_open` order rule already verified in P4. |
| `--mods-plan` wiring | — | `live_args`: `mods_plan` local, help line, parse, and a branch before the title session that prints `msg` and returns the exit code | Match; the branch runs after the base/opensb check so `sources=` reflects the opened set. |

## Injected / Deferred (as declared)

- Injected: `LiveAssets` as the only source set, `Lua53` host bridge with `_bb` prelude and the six existing `assets.*` ops, fabricated `_metadata` fixtures under the temp dir.
- Deferred: `assets.add`/`patch`/`erase` and the remaining `assets.*` ops (P5a-2), pak reopen during the plan (P5a-3).

## Notes (non-blocking)

- `p5a1_chunk_ok` bounds one script at 4096 host round trips and reports `script step limit exceeded`; the original has no such bound (it is a guard for a runaway `assets.*` loop).
- `p5a1_lua_line` extracts the line from the `[string "..."]:N:` prefix; a Lua error without that prefix reports `line=-1`.
- The live run against the real workshop profile quoted by ORC (`sources=102 calls=1 scripts=1 errors=1 exit=0`, the `assets.image` failure being P5a-2) was not repeated by me.
- Not re-run by me: lint, release build, preview, `check-comments`, `playable.mjs`.

## Next step

No change requested for P5a-1.
