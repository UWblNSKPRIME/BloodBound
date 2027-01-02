# PLAN P5a-1 — midori-imp — r1 (live mod load plan: pord_plan_loads/pord_run over the exe sources)

**Verdict: IMP patch proposal (sandbox parts + tests + probe CLI wiring spec; no repo file touched besides this report).**
Wave P5a-1 of `coord/reports/PLAN--orc-p5--r1.md`: the `pord_*` load plan now drives the real sources of the exe
(`--mods` repeated, `--workshop`, `--steam-mods`, `--clean`) and executes each loading script through the real
Lua 5.3 host (`_bb.host`), then reports the executed plan. Part 1 of P5a; the remaining `assets.*` host ops
(P5a-2) and pak reopen (P5a-3) are untouched.

## Read

- Original: `source/base/StarAssets.cpp:149-150` (`AssetsPatchSuffix`/`AssetsPatchListSuffix`/`AssetsLuaPatchSuffix`),
  `:256-310` (`decorateLuaContext` + `assets.add/patch/erase` on the per-group memory source), `:327-394`
  (`addSource`), `:395-424` (`runLoadScripts`: one fresh context per group, `context.load(script, path)` per script,
  a caught `LuaException` is logged and the group ends), `:427-433` (onLoad per source, then postLoad per source);
  `source/core/StarLua.cpp:91-100,454` (`LuaContext::load` → `luaL_loadbuffer(m_state, contents, size, name)` with the
  script path as chunk name, so Lua errors read `[string "<path>"]:<line>: <msg>`).
- Blood: `main.blood:64358-64446` (`live_args`: `--mods`/`--workshop`/`--steam-mods`/`--clean`, `live_scan`,
  `wsd_collect`, `live_open` at `:64410`), `:63818-63903` (`LiveAssets`, `live_open`, `live_local`, `live_asset`),
  `:134394-134815` (`Pord*`, `pord_add_source`, `pord_plan_loads`, `pord_exec_call`, `pord_run`), `:135427-137355`
  (`lua53x_prelude`, `lua53x_script`, `lua53x_host`, `lua53x_patch_run`), `:151976-152062`
  (`e218c_live_meta_scripts`, `e218c_live_pord_reg`), `:64213-64223` (`Lua53` service), `:64375` (help text).
- Wiki/reports: `coord/reports/PLAN--orc-p5--r1.md` (P5 split, acceptable seams), `coord/reports/PLAN--midori-imp-p4b3--r1.md`
  (`--persist-run` wiring shape used here).

## What shipped

Parts (append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`):

- `/tmp/midori/p5a1/parts/impl1.blood` — 274 lines, prefix `p5a1_` / `P5a1*` (collisions in `main.blood`: 0), SHA256 `f64a03f1…7755324`.
- `/tmp/midori/p5a1/parts/tests1.blood` — 238 lines, 3 tests `bloodbound.P5a1 …` + fixture helpers, SHA256 `dbf18652…43bc362`.
- Probe: `/tmp/midori/p5a1/probe/` — `main.blood` (168 718 lines) + 274 + 238 plus the local CLI wiring snippet below
  (= `probe.blood`, 169 231 lines). 3 collisions check (`p5a1_|P5a1|P5A1_` in `main.blood`): 0.

### Flow (`p5a1_run(assets, seconds)` → `P5a1PlanOut`)

1. **Sources from the live open** — `p5a1_sources(assets)` walks `assets.order` (the order `live_open`/`live_order`
   produced: dependency + priority + key) and builds one `PordSource` per source in that order: `path`, `meta`
   (pak/dir `_metadata`) and only the files `e218c_live_meta_scripts(meta)` names (read through `live_local`).
   Sources keep the same paths `live_args` opened, so the exe and the tests share one source list.
2. **Plan** — `pord_plan_loads(sources)` builds the onLoad pass (every source in order), then the postLoad pass
   (every source in order). The driver walks that plan with the same interleave `pord_run` uses:
   `pord_add_source` for source *i*, then its `onLoad` call, after all sources the `postLoad` calls.
3. **Execution through the real Lua 5.3 host** — `p5a1_load_call` creates one `Lua53` state per group (the original
   makes one context per `runLoadScripts` group), sets `_bb_time = seconds`, runs `lua53x_prelude()` once
   (`=p5a1_prelude`), then for each script path in the group runs a chunk named by that path:
   `_bb_co=coroutine.create(function() <script source>\nend)`. The prelude is the existing `_bb`/`sb`/`assets`
   context (`sb.logInfo/logWarn/logError`, `sb.jsonMerge/jsonEqual/jsonQuery/makeRandomSource`, `assets.exists/json/
   bytes/origin/sourcePaths/sourceMetadata`, `os.time() == seconds`, sandbox globals); host calls go through the
   existing `lua53x_host(op, arg, assets, seconds, state, 0)` bridge. All scripts of a group share one state, so a
   global set by an earlier script is visible to the next one (asserted in the tests).
4. **Error report, as the original** — a Lua failure ends the rest of that group (like the `try`/`catch` around the
   `context.load` loop), is recorded with `line` parsed from `[string "<path>"]:<line>:` and reported as
   `Exception while running <group> scripts from asset source '<source>': <lua error>`; the plan then continues to
   the next source. A Lua error does not fail the plan (`exit=0`, `errors=N` in the summary).
5. **Output** — `p5a1_mods_session(assets, seconds)` returns the executed plan as text: one `[k] name (kind) path`
   line per source, then per group `run <group> from <source> (<n> scripts)` with `  <script> ok` or
   `  <script> error line=<line> <error>`, an `lua_error …` line after a failing group, and the summary line
   `BloodBound: mods plan ok sources=S calls=C scripts=K errors=E exit=0` (or `fail … error=<why> exit=1` when the
   plan itself cannot be built, e.g. a metadata script path missing from its source).

### What the in-group context checks (fabricated mod `alpha`)

`on.lua` top level: `sb.logInfo`, `os.time() == 1234`, `assets.exists("/data.json")`; `on2.lua`: global `seen == 7`
set by `on.lua`; `post.lua`: `assets.json("/data.json").a == 1` and `assets.sourcePaths()[1] ~= nil`.
`broken/postLoad` = `["/scripts/bad.lua", "/scripts/after.lua"]`: `bad.lua` errors on its line 3; `after.lua`
does not run; the next source's postLoad still does.

## Symbols

| symbol | role |
|---|---|
| `P5a1ScriptOut` | one script outcome: `path`, `ok`, `line`, `error` |
| `P5a1CallOut` | one executed group: `group`, `source_path`, `memory_path`, `scripts`, `results`, `lua_error`, `added` |
| `P5a1PlanOut` | run result: `ok`, `error`, `names`, `paths`, `calls`, `lines`, `summary`, `exit_code`, `script_count`, `error_count` |
| `P5a1Session` | `msg`, `exit_code` (`--mods-plan` output) |
| `p5a1_lua_line` | parses the reported line from `[string "…"]:N:` (returns -1 when absent) |
| `p5a1_sources` | `LiveAssets.order` → `Vec<PordSource>` (meta + script files only) |
| `p5a1_chunk_ok` | runs one wrapped script chunk in an existing Lua state through the `lua53x` coroutine driver |
| `p5a1_load_call` | one group: prelude + scripts in one state → `(PordLoadOutcome, Vec<P5a1ScriptOut>)` |
| `p5a1_plan_call` | finds the `PordLoadCall` in the `pord_plan_loads` plan for `(source_index, group)` |
| `p5a1_group` | executes one plan call, records it, registers `added` as a memory source (`pord_memory_meta`/`pord_add_source` like `pord_exec_call`) |
| `p5a1_run` | `pord_plan_loads` plan + `pord_add_source`/`pord_scripts_for` interleave → `P5a1PlanOut` |
| `p5a1_mods_session` | text report for the CLI/tests |

Tests helpers (`tests1.blood`): `p5a1_test_root`, VLQ encoders (`p5a1_vlq_into`, `p5a1_enc_key`, `p5a1_enc_str`,
`p5a1_enc_int`, `p5a1_enc_strs`), `p5a1_mod_meta` (directory `_metadata` JSON), `p5a1_opensb_meta` (pak VLQ meta for
`opensb_base` v0.1.16 requires `base`), `p5a1_write_bytes`, `p5a1_base`, `p5a1_alpha`, `p5a1_beta`, `p5a1_broken`.

## Tests with numbers

| Test | Input | Expected | Blood actual |
|---|---|---|---|
| `bloodbound.P5a1 live plan runs fabricated mods in source order and reports lua errors` | temp root: `base.pak` (`/data.json` `{"a":1}`), `opensb.pak` (`opensb_base`), `mods/{alpha,beta,broken}` via `live_scan`; `live_open`; `p5a1_run(assets, 1234)`; `p5a1_mods_session` | order `alpha, base, beta, broken, opensb_base`; 4 calls (1 onLoad + 3 postLoad); `alpha` onLoad 2 scripts ok (context: `os.time=1234`, `assets.exists`, shared global), postLoad ok (`assets.json` a=1, `sourcePaths`); `beta` postLoad ok; `broken` postLoad stops at `/scripts/bad.lua` `line=3`, error `[string "/scripts/bad.lua"]:3: boom from mod`, `after.lua` not run, `lua_error` = `Exception while running postLoad scripts from asset source '<broken>': …`; `scripts=5 errors=1 ok exit=0`; both fixture sources read from the summary/`mods_session` lines | matches |
| `bloodbound.P5a1 clean profile has an empty load plan` | only `base.pak` + `opensb.pak` opened | 2 sources (`base`, `opensb_base`), 0 calls, 0 scripts, 0 errors, `BloodBound: mods plan ok sources=2 calls=0 scripts=0 errors=0 exit=0` | matches |
| `bloodbound.P5a1 conflicting sources keep the higher priority source scripts` | two `--mods` roots each with a directory named `alpha`: first `priority 0` (`one.lua` = `error("loser")`), second `priority 0` (`two.lua` = `sb.logInfo("winner")`) | `live_order` keeps one `alpha` (later same-priority source wins), 1 call, script `/scripts/two.lua`, ok, 0 errors | matches |

Counts: `listed=0 picked=3 executed=3 passed=3 failed=0 skipped=0 refused=0`.

## Verification

Probe `/tmp/midori/p5a1/probe/` (package/workspace/`pkg`/`vendor` copied from `BloodBound`, `probe.blood` = `main.blood` + parts + wiring below), compiler 0.0.30, lock wrapper.

```bash
cd /tmp/midori/p5a1/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
bash $B "$C" check probe.blood
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" test --engine native probe.blood -k 'bloodbound.P5a1'
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" test --engine native probe.blood        # full suite
bun D:/Projects/BloodStarBound/BloodBound/scripts/check-comments.mjs \
  C:/Users/freska/AppData/Local/Temp/midori/p5a1/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p5a1/parts/tests1.blood
bun D:/Projects/BloodStarBound/BloodBound/scripts/playable.mjs parts \
  C:/Users/freska/AppData/Local/Temp/midori/p5a1/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p5a1/parts/tests1.blood
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` |
| targeted `bloodbound.P5a1` | `listed=0 picked=3 executed=3 passed=3 failed=0 skipped=0 refused=0` |
| full probe suite (`780` tests) | `ok listed=0 picked=780 executed=780 passed=780 failed=0 skipped=0 refused=0` (101.8 s) |
| `check-comments.mjs` on both parts | 0 findings (exit 0) |
| `playable.mjs parts` | ok / ok |
| symbols `p5a1_\|P5a1\|P5A1_` in `main.blood` | 0 |
| temp leftover (`/tmp/bloodbound-p5a1-*`) | none (every test removes its `std.sys.temp_dir()` root) |

No release build, no lint (ORC runs them on integration). Tests silent: no window, no audio, no socket; fixtures live
under `std.sys.temp_dir()/bloodbound-p5a1-*`.

### Live exe run (probe entry, real `live_args` + `live_open` + `p5a1_mods_session`)

Fixtures under `/tmp/midori/p5a1/live`: `base.pak` (`{"a":1}`), `opensb.pak` (`opensb_base` 0.1.16 requires `base`),
`mods/{alpha,beta,broken}` (alpha: onLoad `/scripts/on.lua`, postLoad `/scripts/post.lua`; beta: postLoad; broken:
postLoad `/scripts/bad.lua` line 3 `error("boom from mod")` + `/scripts/after.lua`), `mods2/alpha` (same name,
`priority 5`, onLoad `/scripts/winner.lua`), `steam/mods/gamma` (for `--steam-mods`), `workshop/211820/1234567/modws`
(for `--workshop`).

Clean profile (`--clean`, no mods):

```text
[0] base (1 entries) C:/Users/freska/AppData/Local/Temp/midori/p5a1/live/base.pak
[1] opensb_base (0 entries) C:/Users/freska/AppData/Local/Temp/midori/p5a1/live/opensb.pak
BloodBound: mods plan ok sources=2 calls=0 scripts=0 errors=0 exit=0
```

Conflicting / all source kinds (`--clean --pak base.pak --opensb opensb.pak --mods live/mods --mods live/mods2
--steam-mods --steam live/steam --workshop live/workshop/211820 --mods-plan`):

```text
[0] base (1 entries) …/base.pak
[1] beta (directory) …/mods/beta
[2] broken (directory) …/mods/broken
[3] gamma (directory) …/steam/mods/gamma
[4] opensb_base (0 entries) …/opensb.pak
[5] wsmod (directory) …/workshop/211820/1234567/modws
[6] alpha (directory) …/mods2/alpha
run onLoad from …/steam/mods/gamma (1 scripts)
  /scripts/gamma.lua ok
run onLoad from …/mods2/alpha (1 scripts)
  /scripts/winner.lua ok
run postLoad from …/mods/beta (1 scripts)
  /scripts/beta.lua ok
run postLoad from …/mods/broken (2 scripts)
  /scripts/bad.lua error line=3 [string "/scripts/bad.lua"]:3: boom from mod
lua_error Exception while running postLoad scripts from asset source '…/mods/broken': [string "/scripts/bad.lua"]:3: boom from mod
run postLoad from …/workshop/211820/1234567/modws (1 scripts)
  /scripts/ws.lua ok
BloodBound: mods plan ok sources=7 calls=5 scripts=5 errors=1 exit=0
```

Evidence the live path uses it: the exe `live_args` calls `p5a1_mods_session` after `live_open`, and the plan prints
the same `assets.order` the exe opens (`[k] name (kind) path`); the duplicate block in the capture is `live_args`' own
source listing plus the plan's source lines. Conflicting `alpha` (priority 0 in `mods`, priority 5 in `mods2`)
appears once, from `mods2`, and only `/scripts/winner.lua` runs. The existing source listing and open code are
unchanged; `--mods-plan` is opt-in, so other exe paths pay nothing.

## Changes for ORC

### 1. `main.blood` — wire `--mods-plan` in `live_args` (same shape as `--title-run`)

At `main.blood:64368` after `let clean = false`:
```blood
    let mods_plan = false
```
At `main.blood:64375` help text, insert before `  --title-run DIR`:
```
  --mods-plan           run the mod load plan over the opened sources and print it\n
```
At `main.blood:64378` after the `--clean` branch:
```blood
        else if arg == "--mods-plan" { mods_plan = true }
```
At `main.blood:64421` after `let seconds = std.sys.Clock.wall().ns / 1000000000i64`:
```blood
    if mods_plan {
        let r = p5a1_mods_session(assets.clone(), seconds.clone())
        std.sys.Stdio.write_out(r.msg.clone())?
        std.sys.Stdio.write_out("\n".clone())?
        e218c_live_close(assets)
        return r.exit_code
    }
```
Then append `parts/impl1.blood` + `parts/tests1.blood` at the end of `main.blood`.

### 2. `scripts/playable.mjs` (optional for P5b-1)

A `mods` scenario can drive the same flag over a fixture root under `<runDir>/mods` and match
`/BloodBound: mods plan ok sources=7 calls=5 scripts=5 errors=1 exit=0/`; not part of this wave.

## Deferred / Injected / Divergence

- **Injected** (accepted seams, `PLAN--orc-p5--r1.md`): `LiveAssets` is the only asset source; the Lua 5.3 host is
  the existing `Lua53` service + `lua53x_host`/`_bb.host` bridge; filesystem is `std.sys.Fs` over the opened
  `--mods`/`--workshop` directories; test mod sets live under `std.sys.temp_dir()`; script time comes from `seconds`
  (`os.time() == seconds`).
- **Executor seam**: `pord_run`/`pord_exec_call` take a bare `fn(PordLoadCall, Vec<PordFile>) -> PordLoadOutcome`
  and cannot capture `LiveAssets`/`seconds` (same reason `E218cRefs` exists at `main.blood:151901`). `p5a1_run`
  therefore walks the `pord_plan_loads` plan and mirrors `pord_run`'s `pord_add_source`/`pord_exec_call` interleave
  with a context-carrying executor; the plan itself is the unmodified `pord_plan_loads` value core.
- **Deferred (P5a-2)**: the per-group `assets` table here is the existing six methods plus `sb`; `assets.add`,
  `assets.patch`, `assets.erase` and the other load-context ops (`assets.source`, `assets.assetSources`,
  configuration paths) are not in the bridge yet, so `PordLoadOutcome.added` stays empty and a script calling an
  unknown op fails with Lua's own `attempt to call a nil value (field '…')` (reported like any mod error). The
  memory-source registration (`pord_memory_meta` + `pord_add_source`, `added` names) is already wired for that wave.
- **Deferred (P5a-3)**: pak replacement/reopen mid-load and `.patchlist` conflict diagnostics are untouched; the
  source list is the snapshot `live_open` built.
- **Divergence**: one Lua state per group is created with the same `lua53x_prelude` sandbox as patch scripts, so the
  load context carries the `_bb` helpers (`_bb.host/encode/decode/...`) in addition to the original `sb`/`assets`
  tables; a host-bridge error raised inside `_bb_host` carries the prelude chunk name in its message (an original
  C++ callback error has no chunk prefix). Script chunk names are the exact asset paths, so Lua error text matches
  `[string "<script path>"]:<line>: <msg>` for errors raised by the script itself.
- **Cost on the hot path**: none outside `--mods-plan`; the plan holds only the metadata script entries per source
  (not the full asset file list) and creates one Lua state per script group, not per source.
