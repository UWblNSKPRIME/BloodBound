# PLAN P5b-1 — midori-imp — r1 (mod matrix harness: `playable.mjs mods --matrix g1`)

**Verdict: IMP patch proposal (sandbox parts + tests + harness patch + probe wiring; only this report was written into the repo).**
Wave P5b-1 of `coord/reports/PLAN--orc-p5--r1.md`: `bun scripts/playable.mjs mods --matrix g1` drives one exe
scenario per approved mod over the real live asset view and the real load plan, records id, version, hash,
dependencies, order, scenario, expected/actual effect, errors and saved effect for every mod, compares with the
clean game and the reference, and prints two fractions: mods passed / fixed set and scenarios passed / fixed set.

## Read

- Original: `source/base/StarAssets.cpp:327-424` (patch chain per source, load plan), `source/base/StarAssets.cpp:1149-1162`
  (readJson + `checkPatchArray`), `source/game/StarItemDatabase.cpp` (`shortdescription` → item friendly),
  `source/game/StarWorldLuaBindings.cpp` (`world.*` host), `source/core/StarWorldServer.cpp:2794-2812`,
  `source/base/StarPlayerStorage.cpp:315-324` (player file + metadata write, used by the saved effect).
- Blood: `main.blood:64358-64460` (`live_args`: `--mods`/`--workshop`/`--clean`/`--pak`/`--opensb`, source listing
  `[k] name (kind) path`), `:152137-152152` (`e218c_live_json` = the game's patched JSON view),
  `:63895-63903` (`live_asset`), `:168729-169016` (`p5a1_*` load plan), `:162063-162930` (`p3l_*` world Lua host),
  `:167935-168240` (`p4z_*`: `p4z_db`, `p4z_slot_of`, `p4z_read_text`/`write_text`), `:166702-166790` (`p4u_store_*`).
- Harness: `scripts/playable.mjs` (`SCENARIOS`, `exe()`, `exe()` env, `runScenario`), `coord/reports/PLAN--orc-p5--r1.md`
  (P5b-1 row, acceptable seams), `PLAN--midori-imp-p5a1--r1.md` (session shape), `PLAN--midori-imp-p5a3--r1.md`.

## What shipped

Parts (append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`):

- `/tmp/midori/p5b1/parts/impl1.blood` — 257 lines, prefix `p5b1_` / `P5b1` (count in `main.blood`: 0),
  SHA256 `d64613706a3b…75be7269`.
- `/tmp/midori/p5b1/parts/tests1.blood` — 214 lines, 3 tests `bloodbound.P5b1 …` + fixture helpers,
  SHA256 `8888905ed631…8f2ba760`.
- `/tmp/midori/p5b1/playable.mjs` — full updated `scripts/playable.mjs` (878 lines, SHA256 `a915d08b7c4b…404de0e`)
  and `/tmp/midori/p5b1/playable.mjs.patch` (454-line unified diff, SHA256 `db08bd5d183a…ed2ced2dae46`).
- Probe `/tmp/midori/p5b1/probe/` — `package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from `BloodBound`;
  `probe.blood` (171 791 lines) = working-tree `main.blood` (171 308 lines, P5a-1 + P5a-3) + CLI wiring below + parts;
  release probe exe `p5b1probe.exe` (2 673 152 B).

### Exe session `--mods-run DIR` (`p5b1_session`)

Reads `DIR/request.json`: `scenario` (`item-config` | `image` | `world` | `load`), `target`, `key`, `step`
(`probe` | `reopen`), `profile`, `item`. It runs the unmodified `p5a1_run` load plan over the opened sources, then
computes the scenario effect from the game's real state and writes a bounded log `DIR/<step>.log` (cap 65 536 B):

| scenario | effect source (game seam) | effect string |
|---|---|---|
| `item-config` | `e218c_live_json` (patched JSON view) → `idb_entry_from_config` / `idb_friendly` (item DB entry) + the requested key | `item=… friendly=… key=…` |
| `image` | `live_asset` top source bytes → `png_read_metadata` dims + `sha256_digest` | `dims=WxH sha=<16 hex> bytes=N` |
| `world` | `live_asset` script → `p3l_run` over a 2-entity `P3sSrv` (world Lua host) → returned JSON | `result=<json>` |
| `load` | the load plan's script row for `target` (`p5a1_run` Lua 5.3 host) | `script=ok` / `script=error` |

`probe` with `profile` saves the effect as a real player file (`p4u_store_open`/`save`/`close`, uuid
`00112233445566778899aabbccddeeff`, inventory slot `mainBag[0] = <item>`); `reopen` reopens that profile
(`p4u_store_open`, `p4z_slot_of`) and recomputes the same probe — `saved=<effect>` and `saved slot=<bag:idx:item:count>`.
Summary line: `BloodBound: mods run ok scenario=… target=… effect=… errors=… saved=… exit=0`. Lua errors are never
suppressed: every failing script row and `lua_error` line goes into the log as `error …` and into `errors=N`.

### Harness (`scripts/playable.mjs`)

`SCENARIOS.mods` (`command: "mods"`, `revision: 1`), `--matrix g1` option, `runModsMatrix(opts)`. `EXE` and `ROOT`
now honour `BLOODBOUND_EXE` / `BLOODBOUND_ROOT` (defaults unchanged). The matrix builds the fixed G1 fixture set in
`<runDir>/harness/g1` (base.pak with `/data/g1.json`, `/items/g1probe.items`, 1×1 `/interface/g1probe.png`;
opensb.pak `opensb_base` 0.1.16; seven directory mods under `harness/g1/mods` — never the Steam profile), then for
each of the 8 fixed scenarios runs `bloodbound --clean --pak base.pak --opensb opensb.pak --mods <closure catalog>
--mods-run <dir>` twice (probe + reopen) and once clean without `--mods`. It parses the exe source listing
(`[k] name (kind) path`) for `order`, the `probe.log` `error ` rows for `errors`, and the summary for
`effect`/`saved`; `hash` is sha256 over the mod's sorted files; `dependencies` are the mod's `requires`.

Fixed set (fixtures, first pass): 7 approved mods, 8 scenarios.

| scenario | mod | requires | probe | expected effect | clean |
|---|---|---|---|---|---|
| `json-patch.item` | `g1.jsonpatch` | — | item-config `/items/g1probe.items` `shortdescription` | `item=g1probe friendly=G1 JSON patched key=G1 JSON patched` | `… friendly=Base item …` |
| `lua-patch.item` | `g1.luapatch` | — | item-config same | `… friendly=G1 Lua patched …` | `… Base item …` |
| `image.replace` | `g1.image` | — | image `/interface/g1probe.png` | `dims=2x2 sha=3c1b23407ae8867d bytes=71` | `dims=1x1 sha=4ff6ab670a58c142 bytes=70` |
| `load-script.assets` | `g1.load` | — | load `/scripts/g1load.lua` (postLoad: `assets.json`, `assets.exists`, `sb.jsonMerge`, `sb.logInfo`) | `script=ok` | `script=missing` |
| `world-script.query` | `g1.world` | — | world `/scripts/g1world.lua` (`world.entityQuery`) | `result={"count":2}` | `missing` |
| `item.new` | `g1.depbase` | — | item-config `/items/g1dep.items` | `item=g1dep friendly=Dep base key=Dep base` | `missing` |
| `dependency.chain` | `g1.dep` | `g1.depbase` | item-config `/items/g1dep.items` | `item=g1dep friendly=G1 dependency patched key=G1 dependency patched` | `missing` |
| `save.reopen` | `g1.jsonpatch` | — | reopen of the saved profile | saved effect equals expected, slot `mainBag:0:g1probe:1` | — |

`original` is an independent vector: for the JSON-patch item scenarios the harness merges the mod's `.patch` object
into the base item config in JS (`mergeJson`) and reads `shortdescription`; for `image.replace` it reads the dims,
length and sha of the fixture PNG bytes; for `lua-patch`/`load`/`world` the fixture declares it. A scenario passes
only when `actual == expected`, `saved == expected`, `clean != expected`, `errors == 0`, the saved slot is present,
and (JSON-patch) `actual == original`.

The matrix prints one `ok|FAIL <scenario> mod=<id> order=<n> actual=<…>` line per scenario, one JSON record per mod
(`id, version, hash, dependencies, order, scenario, expected, actual, clean, original, errors, saved, savedSlot,
passed`), the two fractions, and writes `manifest.json`, `results.json`, `report.md`, `logs/` under the run dir.

## Verification

Probe `/tmp/midori/p5b1/probe/` (`probe.blood` = working-tree `main.blood` + wiring + parts), compiler 0.0.30,
machine-wide lock wrapper, `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`.

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` |
| targeted `bloodbound.P5b1` | `listed=0 picked=3 executed=3 passed=3 failed=0 skipped=0 refused=0` (16.1 s) |
| full probe suite | `ok listed=0 picked=792 executed=792 passed=792 failed=0 skipped=0 refused=0` (99.5 s) |
| release build of the probe | `ok: built bloodbound.main -> p5b1probe.exe` (25.6 s) |
| `check-comments.mjs` on both parts | 0 findings (exit 0) |
| `playable.mjs parts` on both parts | `ok` / `ok` |
| symbols `p5b1_\|P5b1` in `main.blood` | 0 |
| temp leftovers | tests remove every `bloodbound-p5b1-*` root under `std.sys.temp_dir()` |

Matrix against the probe exe (`BLOODBOUND_ROOT=D:/Projects/BloodStarBound/BloodBound BLOODBOUND_EXE=…/p5b1probe.exe bun playable.mjs mods --matrix g1`, 4.2 s):

```text
ok   json-patch.item mod=g1.jsonpatch order=1 actual=item=g1probe friendly=G1 JSON patched key=G1 JSON patched
ok   lua-patch.item mod=g1.luapatch order=1 actual=item=g1probe friendly=G1 Lua patched key=G1 Lua patched
ok   image.replace mod=g1.image order=1 actual=dims=2x2 sha=3c1b23407ae8867d bytes=71
ok   load-script.assets mod=g1.load order=1 actual=script=ok
ok   world-script.query mod=g1.world order=1 actual=result={"count":2}
ok   item.new mod=g1.depbase order=1 actual=item=g1dep friendly=Dep base key=Dep base
ok   dependency.chain mod=g1.dep order=2 actual=item=g1dep friendly=G1 dependency patched key=G1 dependency patched
ok   save.reopen mod=g1.jsonpatch order=1 actual=item=g1probe friendly=G1 JSON patched key=G1 JSON patched
mods: 7/7 passed; scenarios: 8/8 passed
```

Per-mod record (one of seven JSON lines; the rest of the fields filled the same way):

```json
{"id":"g1.dep","version":"1.0.0","hash":"f9db63d0d05c49caef349d9022ef82051ada75534424d6b4daccd5d1e0542123","dependencies":["g1.depbase"],"order":2,"scenario":"dependency.chain","expected":"item=g1dep friendly=G1 dependency patched key=G1 dependency patched","actual":"item=g1dep friendly=G1 dependency patched key=G1 dependency patched","clean":"missing","original":"item=g1dep friendly=G1 dependency patched key=G1 dependency patched","errors":[],"saved":"item=g1dep friendly=G1 dependency patched key=G1 dependency patched","savedSlot":"mainBag:0:g1dep:1","passed":true}
```

Against the current repo `bloodbound.exe` (built before P5b-1, no `--mods-run`): every run exits 1 with
`BloodBound error - Unknown option --mods-run`, and the harness prints `mods: 0/7 passed; scenarios: 0/8 passed` —
the matrix reports the missing runner as a failed row instead of passing anything.

### Tests (`tests1.blood`)

| Test | Input | Expected | Blood actual |
|---|---|---|---|
| `bloodbound.P5b1 mods run reports the item config effect and the saved effect` | base.pak item `g1probe`; mods `g1.jsonpatch`, `g1.luapatch`; clean open; profile save + reopen | clean `item=g1probe friendly=Base item key=Base item`; json patch `… friendly=G1 JSON patched key=G1 JSON patched` `errors=0 saved=written`; reopen `saved=… G1 JSON patched …`, `reopen.log` has `saved slot=mainBag:0:g1probe:1`; lua patch `… G1 Lua patched …` | matches |
| `bloodbound.P5b1 mods run reports the image effect and the world script result` | clean vs 2×2 `/interface/g1probe.png`; clean vs `/scripts/g1world.lua` | clean image `dims=1x1 `, clean world `effect=missing`; mod image `dims=2x2 sha=… bytes=71`; mod world `result={"count":2}` `errors=0` | matches |
| `bloodbound.P5b1 mods run reports a broken mod lua error as a row` | `g1.broken` postLoad `bad.lua` line 3 `error("boom from mod")`; unknown scenario | `effect=script=error`, `errors=2`, log rows `error script /scripts/bad.lua error line=3 … boom from mod` and `error lua_error Exception while running postLoad scripts from asset source '…'`; unknown scenario `effect=unknown-scenario` | matches |

## Changes for ORC

1. Append `/tmp/midori/p5b1/parts/impl1.blood` then `/tmp/midori/p5b1/parts/tests1.blood` at the end of `main.blood`.
2. Wire `--mods-run DIR` in `live_args` (working tree `main.blood:64369-64460`, by code text — `make_probe.py` in
   `/tmp/midori/p5b1/` holds the exact anchors):
   - after `let mods_plan = false`: `let mods_run = ""`
   - help text: add `  --mods-run DIR        run one mod matrix scenario from DIR/request.json and write DIR/<step>.log\n`
   - value branch after `--mods-swap`: `else if arg == "--mods-run" { mods_run = value.clone() }`
   - before `if title_dir != ""`:
     ```blood
     if mods_run != "" {
         let mr = p5b1_session(assets.clone(), seconds.clone(), mods_run.clone())
         std.sys.Stdio.write_out(mr.msg.clone())?
         std.sys.Stdio.write_out("\n".clone())?
         e218c_live_close(assets)
         return mr.exit_code
     }
     ```
   - `--mods-plan`, `--mods-swap` and the `pord_*` path are untouched; `--mods-run` is opt-in.
3. Replace `scripts/playable.mjs` with `/tmp/midori/p5b1/playable.mjs` (CRLF, same line endings as the repo file;
   `playable.mjs.patch` is the unified diff for review — GNU `patch` on Windows rejects it on CRLF line endings, so
   copy the file). Rebuild the
   exe (release) so the repo `bloodbound.exe` has `--mods-run`, then
   `bun scripts/playable.mjs mods --matrix g1` is green on the repo exe.
4. Known dependency: `g1.load` uses only the six base `assets.*` ops (`json/exists`), so it runs on P5a-1 alone; the
   P5a-2 `assets.*` superset and the real pkg/lua load script enter the fixed set in P5b-2.

## Deferred / Injected / Divergence

- **Injected** (accepted seams, `PLAN--orc-p5--r1.md`): `LiveAssets` is the asset view (`e218c_live_json`,
  `live_asset`); the Lua 5.3 host bridge runs load scripts; world scripts run through the accepted `p3l_run`;
  fixtures live in the harness run dir (temp), never in the Steam profile; the saved effect uses the accepted
  `p4u_store_*` player store; script time is not used by the probes.
- **Deferred (P5b-2)**: the real approved mod list and joint profiles; the `pkg/lua` load-script example with the
  P5a-2 `assets.*` ops; item/object script mods executed through the entity context (the current `load`/`world`
  probes cover scripts through the load and world hosts); reference runs of the original game (owner decision,
  `docs/playable-release-plan.md:180` — the `original` column here is the independently computed or declared
  expected value, the `clean` column is measured live).
- **Divergence**: the saved effect is the probe recomputed after reopening a saved player file, not a world
  scenario save; `g1.broken` stays a negative control outside the approved fractions.
