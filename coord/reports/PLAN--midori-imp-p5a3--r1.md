# PLAN P5a-3 — midori-imp — r1 (pak reopen and planner conflict diagnostics)

**Verdict: IMP patch proposal (sandbox parts + tests + probe CLI wiring; no repo file touched besides this report).**
Wave P5a-3 of `coord/reports/PLAN--orc-p5--r1.md`: re-open a source after it was replaced mid-load, and the patch
planner's conflict diagnostics (`pord_*` order, `.patchlist` entries, duplicate patch names) with one deliberately
broken control mod reported with the original's Logger text. Builds on P5a-1 (`main.blood` at HEAD 666261e, which
already carries `p5a1_*` and the `--mods-plan` wiring).

## Read

- Original: `source/base/StarAssets.cpp:327-375` (`addSource`: patch suffix registration, `.patchlist` string
  entries and the synthetic name `strf("{}:[{}].patches[{}]", filename, patchIndex, i)` at :352), `:1180-1186`
  (`Skipping patch ... that can no longer be read`), `:1132-1162` (`checkPatchArray`: nested arrays catch their
  own failures), `:1200-1218` (`Patch test failure ...` debug, `Could not apply patch ...` error with two spaces
  before `Caused by:`, `Cannot parse json patch file: <base> in source <name>`), `:395` (load script error);
  `source/core/StarJsonPatch.cpp:55-92` (`Test operation failure, expected {} found {}.`);
  `source/base/StarPackedAssetSource.cpp:71-86` (index built once at construction, bound to the opened handle);
  `source/base/StarAssets.cpp:484-489` (`hotReload` only clears caches — the original has no mid-load reopen).
- Blood: `main.blood:134403-134820` (`pord_*`: `pord_add_source`, `pord_parse_patchlist`, `pord_apply_json`),
  `:63528-63903` (`LiveIndex`, `live_open`, `live_local`, `live_order`), `:151907-152137` (`e218c_live_*`,
  `e218c_live_open_pak`, `e218c_live_dir_entries`), `:168885-169068` (`p5a1_sources`, `p5a1_group`, `p5a1_run`),
  `:64369-64429` (`--mods-plan` wiring).
- Wiki/reports: `coord/reports/PLAN--orc-p5--r1.md` (P5a-3 row, acceptable seams),
  `coord/reports/PLAN--midori-imp-p5a1--r1.md` (session shape), `wiki/m05t-asset-layer-deferred.md`.

## What shipped

Parts (append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`):

- `/tmp/midori/p5a3/parts/impl1.blood` — 587 lines, prefix `p5a3_` / `P5a3`, SHA256 `b1888117…44035011`.
- `/tmp/midori/p5a3/parts/tests1.blood` — 182 lines, 4 tests `bloodbound.P5a3 …` + VLQ/pak helpers,
  SHA256 `643eb10f…a27ba11`.
- Probe `/tmp/midori/p5a3/probe/` — `package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from `BloodBound`;
  `probe.blood` = `main.blood` + parts + the CLI wiring in "Changes for ORC" (170 022 lines; `p5a3_|P5a3` count in
  `main.blood`: 0). `rebuild.sh` and `make_live.py` next to it produce the probe and the live fixtures.

### A. Pak replacement and source reopen

- `p5a3_index_of(path)` builds one `LiveIndex` from its path exactly like `live_open` (directory `_metadata`/
  `.metadata` + `e218c_live_dir_entries`, or `e218c_live_open_pak`), same error strings (`Missing source $path`,
  `Cannot read $file`, `$path - <pak error>`).
- `p5a3_reopen(assets, path)` finds the source by path, opens the new index, recomputes `names` and `live_order`,
  closes the old pak handle only after the new index and order are valid, and returns the new `LiveAssets`
  (`P5a3Reopen { ok, changed, old_name, new_name, old_entries, new_entries, error }`). While the file on disk is
  replaced the open handle keeps serving the old bytes (original: index bound at construction); after the reopen
  the new bytes are served. A failed reopen keeps the old asset set untouched.
- `p5a3_run(assets, seconds, swap_path, swap_file)` runs the load plan in two passes (same `pord_plan_loads` plan
  and `p5a1_group` executor as P5a-1): onLoad for every source, then — when a swap is given — writes `swap_file`
  over `swap_path` (a real file replacement), calls `p5a3_reopen`, rebuilds the sources and runs the postLoad
  pass from the reopened set. Output line: `reopen <path> ok=true changed=true name=<old>-><new> entries=<old>-><new>`.
  A postLoad script that asserts the new content fails without the reopen and passes with it (live run below).

### B. Planner conflict diagnostics

`p5a3_reg(assets)` registers every source in `assets.order` through the unmodified `pord_add_source`; every entry
name is registered (patch data read for `.patch*`/scripts only, so the cost is bounded by patch files).
`p5a3_diag(assets, seconds)` prints, per target in first-registration order:

- `planner target <t> patches=<n>` and one `  [i] <patch> src=<source path>` line per registration in `pord_*`
  order; `.patchlist` inline objects keep the original synthetic name and get ` synthetic=true`.
- `planner duplicate <t> <name> x<n>` when one patch name is registered more than once for the same target
  (the original appends both and applies both; the planner does not fix it, the diagnostic reports it).
- Application of the registered patches in that same order (`pord_apply_json` order) with the original's Logger
  lines: `Patch test failure from file <patch> in source: '<name>' at '<path>'. Caused by: Test operation failure,
  expected <v> found <f>.`, `Could not apply patch from file <patch> in source: '<name>' at '<path>'.  Caused by: …`
  (two spaces as in StarAssets.cpp:1211), `Cannot parse json patch file: <base> in source <name>`,
  `Skipping patch <patch> in source '<name>' that can no longer be read. Caused by: …`, and for a failing Lua
  patch `Cannot parse json file: <target>` + `Caused by: <lua error>` (readJson wrapper, StarAssets.cpp:1169).
  After the patches: `planner result <t> <json>`.
- Summary: `BloodBound: mods diag targets=T patches=P duplicates=D errors=E exit=0`.

`p5a3_mods_session(assets, seconds, swap_path, swap_file)` prints the P5a-1 plan text (P5a-1 summary line, Lua
errors in the original wording), then the diag section and its summary, closes the returned asset set, and returns
`exit_code` (0 while the plan itself is ok; script/patch failures are counted, like the original keeps going).

## Symbols

| symbol | role |
|---|---|
| `P5a3Reopen` / `P5a3Diag` / `P5a3Session` | reopen result, diagnostics result, `--mods-plan` session |
| `p5a3_index_of` | one source index from its path (`live_open` rules) |
| `p5a3_reopen` | close the old handle, open the path again, rebuild name/order (`changed` = index differs) |
| `p5a3_reg_files` / `p5a3_reg` | source entries for `pord_add_source` (patch data read, names for all) |
| `p5a3_diag` / `p5a3_diag_apply` | target order, duplicates, per-patch apply with original messages |
| `p5a3_apply_array` / `p5a3_op_test_cause` | `checkPatchArray` walk and the test-op cause text |
| `p5a3_pass` / `p5a3_run` | onLoad pass, optional swap+reopen, postLoad pass, plan text |
| `p5a3_mods_session` | `--mods-plan` text and exit code |

Tests (`tests1.blood`): `p5a3_raw_str`, `p5a3_pak_meta` (VLQ `{"name","scripts":{"postLoad"}}`), `p5a3_mod_dir`,
`p5a3_swap_pak`.

## Tests with numbers

| Test | Input | Expected | Blood actual |
|---|---|---|---|
| `bloodbound.P5a3 reopen reads the replaced pak and keeps the old handle until reopened` | `base.pak`, `opensb.pak`, `swap.pak` (v=1); read `/data.json`; overwrite the path with `swap_new.pak` (v=2, longer); read again; `p5a3_reopen`; read; reopen a missing path | old handle v=1 before and after the overwrite; `ok=true changed=true name=swap->swap entries=2->2`; reopened read v=2; missing path `ok=false` `Missing source …`, old set kept | matches |
| `bloodbound.P5a3 mid-load pak swap runs postLoad from the reopened source` | same paks, postLoad script asserts `assets.json("/data.json").v == 2`; `p5a3_mods_session(assets, 1234, swap.pak, swap_new.pak)` | exit 0; `reopen … ok=true changed=true name=swap->swap entries=2->2`; `run postLoad from …`, `/scripts/post.lua ok`; `BloodBound: mods plan ok sources=3 calls=1 scripts=1 errors=0 exit=0` | matches |
| `bloodbound.P5a3 planner diagnostics list patch order patchlist entries and duplicate names` | base `/data.json` `{"a":1}`, `/other.json` `{"k":1}`; `dup_a` (`/data.json.patch` a=2, `/data.json.patch3` a=3), `dup_b` (`/data.json.patch` a=4), `plist` (`list.patchlist` string + inline object for `/other.json`, `/other.json.patch` k=2) | targets=2 patches=6 duplicates=2 errors=1; target `/data.json` patches=3 in source order `dup_a.patch, dup_a.patch3, dup_b.patch`, `duplicate /data.json /data.json.patch x2`, result `{"a":4}`; target `/other.json` patches=3 `[0] /other.json.patch`, `[1] /list.patchlist:[0].patches[1] … synthetic=true`, `[2] /other.json.patch`, `duplicate … x2`, synthetic skipped with the original warn, result `{"k":2}` | matches |
| `bloodbound.P5a3 broken control mod reports patch and script failures like the original` | base `/data.json` `{"a":1,"b":0}`, `/obj.json`, `/obj2.json`; `broken` mod: postLoad `/scripts/bad.lua` error on line 3, `/data.json.patch` test op `a==2`, `/obj.json.patch` invalid JSON, `/obj2.json.patch.lua` erroring patch | script line 3 error + `Exception while running postLoad scripts from asset source '…': [string "/scripts/bad.lua"]:3: boom from mod`; `Patch test failure from file /data.json.patch in source: 'broken' at '…'. Caused by: Test operation failure, expected 2 found 1.`; `Cannot parse json patch file: /obj.json.patch in source broken`; `Cannot parse json file: /obj2.json` + `Caused by: … patch exploded`; `BloodBound: mods diag targets=3 patches=3 duplicates=0 errors=3 exit=0` | matches |

Counts: targeted `listed=0 picked=4 executed=4 passed=4 failed=0 skipped=0 refused=0`.

## Verification

Probe `/tmp/midori/p5a3/probe/`, compiler 0.0.30, machine-wide lock wrapper.

```bash
cd /tmp/midori/p5a3/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
bash $B "$C" check probe.blood
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" test --engine native probe.blood -k 'bloodbound.P5a3'
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" test --engine native probe.blood      # full suite
bash $B "$C" build --release --opt 2 -o p5a3probe.exe probe.blood
bun D:/Projects/BloodStarBound/BloodBound/scripts/check-comments.mjs \
  C:/Users/freska/AppData/Local/Temp/midori/p5a3/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p5a3/parts/tests1.blood
bun D:/Projects/BloodStarBound/BloodBound/scripts/playable.mjs parts \
  C:/Users/freska/AppData/Local/Temp/midori/p5a3/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p5a3/parts/tests1.blood
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` |
| targeted `bloodbound.P5a3` | `listed=0 picked=4 executed=4 passed=4 failed=0 skipped=0 refused=0` |
| full probe suite | `ok listed=0 picked=784 executed=784 passed=784 failed=0 skipped=0 refused=0` (102.2 s) |
| `check-comments.mjs` on both parts | 0 findings (exit 0) |
| `playable.mjs parts` | ok / ok |
| symbols `p5a3_\|P5a3` in `main.blood` | 0 |
| release build of the probe | `ok: built bloodbound.main -> p5a3probe.exe` (48.1 s) |
| temp leftovers | tests remove every `bloodbound-p5a3-*` root under `std.sys.temp_dir()` |

Tests silent: dummy SDL video/audio, no window, no socket; fixtures under `std.sys.temp_dir()/bloodbound-p5a3-*`.

### Live exe runs (`--mods-plan`, fixtures from `make_live.py` under `/tmp/midori/p5a3/live`)

Fixtures: `base.pak` (`/data.json {"a":1,"b":0}`, `/other.json`, `/obj.json`, `/obj2.json`), `opensb.pak`
(`opensb_base` 0.1.16 requires `base`), `mods_midload/swap.pak` (name `swap`, postLoad `/scripts/post.lua`,
`/data.json {"v":1}`), `swap_new.pak` (`{"v":2,"n":9}`), `mods_diag/{dup_a,dup_b,plist,broken}`.

1. Mid-load replacement (`--pak base.pak --opensb opensb.pak --clean --mods mods_midload --mods-plan --mods-swap mods_midload/swap.pak=swap_new.pak`, exit 0):

```text
[0] base (4 entries) base.pak
[1] opensb_base (0 entries) opensb.pak
[2] swap (2 entries) mods_midload/swap.pak
reopen mods_midload/swap.pak ok=true changed=true name=swap->swap entries=2->2
run postLoad from mods_midload/swap.pak (1 scripts)
  /scripts/post.lua ok
BloodBound: mods plan ok sources=3 calls=1 scripts=1 errors=0 exit=0
BloodBound: mods diag targets=0 patches=0 duplicates=0 errors=0 exit=0
```

   Control without `--mods-swap` (`--mods-plan` alone, same fixture): `  /scripts/post.lua error line=2
   [string "/scripts/post.lua"]:2: replaced pak content`, `lua_error Exception while running postLoad scripts
   from asset source 'mods_midload/swap.pak': [string "/scripts/post.lua"]:2: replaced pak content`,
   `errors=1`. The old handle serves v=1 until the reopen.

2. Duplicate patch name + broken control mod (`--pak base.pak --opensb opensb.pak --clean --mods mods_diag --mods-plan`, exit 0):

```text
run postLoad from mods_diag/broken (1 scripts)
  /scripts/bad.lua error line=3 [string "/scripts/bad.lua"]:3: boom from mod
lua_error Exception while running postLoad scripts from asset source 'mods_diag/broken': [string "/scripts/bad.lua"]:3: boom from mod
BloodBound: mods plan ok sources=6 calls=1 scripts=1 errors=1 exit=0
planner target /data.json patches=4
  [0] /data.json.patch src=mods_diag/broken
  [1] /data.json.patch src=mods_diag/dup_a
  [2] /data.json.patch3 src=mods_diag/dup_a
  [3] /data.json.patch src=mods_diag/dup_b
planner duplicate /data.json /data.json.patch x3
Patch test failure from file /data.json.patch in source: 'broken' at 'mods_diag/broken'. Caused by: Test operation failure, expected 2 found 1.
planner result /data.json {"a":4,"b":0}
planner target /obj.json patches=1
  [0] /obj.json.patch src=mods_diag/broken
Cannot parse json patch file: /obj.json.patch in source broken
planner result /obj.json {"x":1}
planner target /obj2.json patches=1
  [0] /obj2.json.patch.lua src=mods_diag/broken
Cannot parse json file: /obj2.json
Caused by: /obj2.json: patch:728: patch exploded
planner result /obj2.json {}
planner target /other.json patches=3
  [0] /other.json.patch src=mods_diag/plist
  [1] /list.patchlist:[0].patches[1] src=mods_diag/plist synthetic=true
  [2] /other.json.patch src=mods_diag/plist
planner duplicate /other.json /other.json.patch x2
Skipping patch /list.patchlist:[0].patches[1] in source 'plist' that can no longer be read. Caused by: Requested file '/list.patchlist:[0].patches[1]' does not exist in the packed assets file
planner result /other.json {"k":2}
BloodBound: mods diag targets=4 patches=9 duplicates=2 errors=4 exit=0
```

## Changes for ORC

1. Append `parts/impl1.blood` then `parts/tests1.blood` at the end of `main.blood`.
2. Wire `--mods-swap SRC=FILE` and switch `--mods-plan` to the P5a-3 session at `main.blood:64358-64430`:
   - after `let mods_plan = false` add `let mods_swap = ""`;
   - add to the help text `  --mods-swap SRC=FILE  replace SRC during the plan and reopen that source\n`;
   - in the value branch after `--persist-run`: `else if arg == "--mods-swap" { mods_swap = value.clone() }`;
   - replace the `if mods_plan { … }` body with the same shape as the probe (`rebuild.sh` contains the exact
     snippet): split `mods_swap` at `=`, call `p5a3_mods_session(assets.clone(), seconds.clone(), swap_src, swap_file)`,
     print `msg`, `return r.exit_code`. Drop the old `e218c_live_close(assets)` line: the session closes the asset
     set it returns (a reopened source already closed its old handle, closing the original set would double-close).
3. Optional for P5b-1: a `mods` scenario can drive `--mods-plan [--mods-swap …]` and match
   `BloodBound: mods diag targets= patches= duplicates= errors= exit=`.

## Deferred / Injected / Divergence

- **Injected** (accepted seams, `PLAN--orc-p5--r1.md`): `LiveAssets` is the only asset source; filesystem is
  `std.sys.Fs`; fixtures live under `std.sys.temp_dir()`; the mid-load replacement is a harness action
  (`--mods-swap`, the same write an external installer would do) applied between the onLoad and postLoad passes.
- **Executor seam**: `p5a3_pass` mirrors `p5a1_run`'s `pord_add_source`/`p5a1_group` interleave per phase so the
  reopen can sit between onLoad and postLoad; `pord_*` is unchanged (order, patchlist and duplicate semantics are
  reported, not altered).
- **Divergence**: `changed` compares the index (metadata, count, spans) — a same-length content edit at unchanged
  offsets is not flagged even though the reopened handle serves it. The "Skipping patch" cause text is the packed
  source wording for every source (the directory source's OS error text is not reproduced). A failing patch
  operation (`Patch data is wrong type`, non-test op failure) uses a shorter cause than `JsonPatchException`
  (`Could not apply operation to base. patch operation failed`). Nested patch arrays follow the enclosing-array
  rule but log every nested failure. `patchlist` synthetic names come from lowercased pak/dir index keys, so
  their case follows the existing `LiveAssets` index, and reference string entries in patch arrays are not
  re-validated here (P5a-2 territory).
- **Deferred**: `assets.*` host ops (P5a-2); a real mid-load external replacement driver (owner runs, no timer in
  the load plan); mod matrix harness (P5b-1).

## Reproduce

```bash
bash /tmp/midori/p5a3/rebuild.sh
cd /tmp/midori/p5a3/probe
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe" test --engine native probe.blood -k 'bloodbound.P5a3'
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe" build --release --opt 2 -o p5a3probe.exe probe.blood
python3 C:/Users/freska/AppData/Local/Temp/midori/p5a3/make_live.py
cd /tmp/midori/p5a3/live
../probe/p5a3probe.exe --pak base.pak --opensb opensb.pak --clean --mods mods_midload --mods-plan \
  --mods-swap mods_midload/swap.pak=swap_new.pak
../probe/p5a3probe.exe --pak base.pak --opensb opensb.pak --clean --mods mods_diag --mods-plan
```
