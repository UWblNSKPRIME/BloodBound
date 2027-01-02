# PLAN P5a-2 — midori-imp — r1 (remaining `assets.*` host ops for mod loading scripts)

**Verdict: IMP patch proposal (sandbox parts + tests + probe wiring spec; only this report was written into the repo).**
Wave P5a-2 of `coord/reports/PLAN--orc-p5--r1.md`: the `assets` table of the Lua 5.3 load context now exposes the
rest of `StarAssets.cpp`'s base callbacks plus the load-context `add`/`patch`/`erase`, routed through `_bb.host` and
a new `p5a2_host` dispatch next to the existing six host ops. P5a-1's parts/tests and the existing `assets.*`
behaviour are unchanged; the `--mods-plan` driver is switched to the P5a-2 superset (`p5a2_mods_session`).

## Read

- Original: `source/base/StarAssets.cpp:167-253` (`makeBaseAssetCallbacks`: `byExtension`, `json`, `exists`,
  `sourcePaths`, `sourceMetadata`, `origin`, `getConfiguration`, `setConfiguration`, `getConfigurationPath`,
  `setConfigurationPath`, `bytes`, `image`, `frames`, `scan`), `:256-325` (`decorateLuaContext`: per-group memory
  source + `add`, `patch`, `erase`), `:377-405` (`runLoadScripts`: memory source added after the group even when a
  script throws), `:491-560` (`assetSources`/`scan`/`scanExtension`), `:1009-1065` (`bestFramesSpecification`),
  `source/base/StarMemoryAssetSource.cpp` (case-sensitive `set`, `read`, `image` variant),
  `source/base/StarConfiguration.cpp:10-64` (get/getPath/set/setPath, guards), `source/core/StarJsonPath.hpp:230-305`
  (`pathSet` requires existing intermediate keys; throws "No such key ..."), `source/core/StarAssetPath.cpp:120-127`
  (`extension`), `source/core/StarLua.hpp` Lua 5.3 nil-field call message.
- Real load-script callers: `OpenStarbound/assets/opensb/scripts/opensb/assets/postload.lua` uses
  `assets.image(...):size()`, `assets.add`, `assets.patch`, `assets.json`, `assets.byExtension`, `assets.scan`,
  `assets.bytes`, `assets.erase`; `assets/opensb/interface/windowconfig/songbook_search_patch.lua` uses
  `assets.image(...):size()` inside a Lua patch.
- **Names in the brief vs. the original**: OpenStarbound's `assets` table has no `assetSources`, `source`, or
  `addPath` callbacks (`grep registerCallback source/base/StarAssets.cpp`). Those names are therefore *unknown*
  fields in the original; the real remaining callbacks are the list above. Unknown fields must fail with Lua 5.3's
  own message (`attempt to call a nil value (field '<name>')`), which is what the plain table gives and what the
  test asserts.
- Blood: `main.blood:134394-137310` (`Pord*`, `lua53x_prelude`, `lua53x_host`, `lua53x_script`),
  `main.blood:136653-137142` (`_bb_host`, existing `assets` methods), `main.blood:168729-169238` (P5a-1 parts),
  `main.blood:64424-64432` (`--mods-plan` wiring).

## What shipped

Parts (append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`):

- `/tmp/midori/p5a2/parts/impl1.blood` — 873 lines, prefix `p5a2_` / `P5a2*`, SHA256 `c248c66d3179…3cc59c79`.
- `/tmp/midori/p5a2/parts/tests1.blood` — 150 lines, 2 tests `bloodbound.P5a2 …` + fixture helpers, SHA256
  `74ba519d0730…651db22`.
- Probe: `/tmp/midori/p5a2/probe/` — `main.blood` at HEAD 43be5b3 (169 238 lines, P5a-1 integrated, P5a-3 not)
  + 873 + 150 plus the wiring below (= 170 265 lines).
  Symbols `p5a2_|P5a2|P5A2_` in `main.blood`: 0.

### Ops added (host op string → Lua method)

| Lua method | host op | behaviour matching `StarAssets.cpp` |
|---|---|---|
| `assets.byExtension(ext)` | `assets.by_extension` | paths whose filename extension (lowercased; a leading `.` in `ext` is stripped, as `Assets::scanExtension` does) equals `ext`; returns an array table |
| `assets.scan(a)` / `assets.scan(a, b)` | `assets.scan` | one arg: extension form for `.ext` (single dot), all files for `""`, else case-insensitive suffix; two args: case-insensitive prefix + extension/suffix filter |
| `assets.image(path)` | `assets.image_size` | validates the asset is a PNG (`png_read_metadata`); returns an image object whose `:size()` is `jarray{w, h}`; missing → `No such asset '<path>'` |
| `assets.frames(path)` | `assets.frames` | `bestFramesSpecification` search (`<name>.frames` then `default.frames` up to root), `fspec_parse` + aliases → `{aliases, frames, file}` or `null` |
| `assets.getConfiguration(key)` | `assets.get_configuration` | `get(key, null)`; `key == "title"` → `Cannot get title` |
| `assets.setConfiguration(key, value)` | `assets.set_configuration` | refuses `safe`/`safeScripts` (`Cannot set <key>`) and `configurationVersion` (`cannot set configurationVersion`); null erases the key |
| `assets.getConfigurationPath(path)` | `assets.get_configuration_path` | `getPath(path, null)`; empty/`title*` → `Cannot get <path>` |
| `assets.setConfigurationPath(path, value)` | `assets.set_configuration_path` | refuses empty/`safeScripts*`/first segment `safe` (`Cannot set <path>`) and `configurationVersion`; existing intermediates required (original `pathSet`) |
| `assets.add(path, data)` (`*`) | `assets.add`, `assets.add_image` | string → raw bytes; table/value → compact JSON (`_bb.encode`); image object → source image bytes; writes the group's memory source, visible only after the group ends |
| `assets.patch(path, patchPath)` (`*`) | `assets.patch` | target in memory: applies JSON/Lua patch to it in place and returns true; target in m_files: registers the patch link when the patch path exists (memory or asset); else false |
| `assets.erase(path)` (`*`) | `assets.erase` | removes a visible asset from the file map, returns true/false; erasing twice returns false |
| existing `exists/json/bytes/origin/sourceMetadata` | unchanged op names | p5a2 dispatch applies the memory layers/erase marks before delegating to `lua53x_host`; with no overlay it delegates unchanged |

`*` only installed in the load context by `p5a2_load_assets_lua()`; the base methods are appended to
`lua53x_prelude` so patch contexts get the same base API as the original (e.g. `assets.image` in
`songbook_search_patch.lua`). Adding a file to the group memory source during `onLoad` makes it visible to later
groups (`postLoad`) through `assets.exists/json/bytes/origin/sourceMetadata`; erases are durable; a Lua error still
returns the files added before it (original `runLoadScripts` registers the memory source after the try/catch).

### Unknown op

`assets.assetSources()` and friends are not defined on the `assets` table, so Lua 5.3 raises its own
`attempt to call a nil value (field 'assetSources')`; the group error keeps the original shape
`Exception while running <group> scripts from asset source '<source>': [string "<script>"]:<line>: attempt to call
a nil value (field 'assetSources')`. No synthetic message is produced.

## Symbols

| symbol | role |
|---|---|
| `P5a2Layer` | one completed group memory source: `path` (`<source>::<group>`), `name`, `files` |
| `P5a2Mem` | run state: `current` (group adds), `layers`, `gone`, `patches`, `cfg` (`StarConfigDoc`) |
| `p5a2_mem_new`, `p5a2_current_get`/`p5a2_mem_add_current`, `p5a2_is_gone`, `p5a2_layer_get`/`p5a2_layer_meta` | overlay lookups |
| `p5a2_visible_bytes`/`p5a2_visible_exists`, `p5a2_all_paths`, `p5a2_lookup_bytes` | m_files view (layers + base − gone) |
| `p5a2_apply_patch_doc`, `p5a2_json_doc` | JSON/Lua patch application for memory targets and runtime patch links |
| `p5a2_frames_lookup`, `p5a2_frames_json` | `assets.frames` |
| `p5a2_host_ops` | new-op dispatch + overlay-aware reads, returns `Option` (None → delegate) |
| `p5a2_host` | load-context dispatch: `p5a2_host_ops` then `lua53x_host` |
| `p5a2_assets_lua`, `p5a2_load_assets_lua` | Lua prelude extras (base methods) and load-only `add`/`patch`/`erase` |
| `p5a2_chunk_ok`, `p5a2_load_call`, `p5a2_gone_clear`, `p5a2_group`, `p5a2_run`, `p5a2_mods_session` | P5a-2 copy of the P5a-1 driver with threaded `P5a2Mem` (P5a-1 functions untouched) |

## Tests with numbers

| Test | Input | Expected | Blood actual |
|---|---|---|---|
| `bloodbound.P5a2 loading scripts use the remaining asset ops and memory sources` | base.pak (`/data.json`, `/gone.json`, `/extra.object`, `/thing.frames`, 1×1 `/img.png`) + alpha onLoad/postLoad | onLoad: `image:size()`=[1,1]; `byExtension("object")` and `byExtension(".object")` both =[/extra.object]; `scan("/data",".json")`=[/data.json]; `scan(".json")` count 2; `scan("/img.png")`; `add` hidden in same group; `patch` added file and base file (json), missing target false; `erase` true then false; `set/getConfiguration` and `set/getConfigurationPath` with guards; `frames` 16×16 grid. postLoad: added `/gen.json` visible, `/data.json` patched `{a:1,b:99}`, `/n.json` patched `{x:1,y:2}`, gone, `/imgcopy.png`, `origin` ends `::onLoad`, `sourceMetadata(o).name == '"alpha"::onLoad'`; 2 calls, 2 scripts, 0 errors, 5 added in onLoad | matches |
| `bloodbound.P5a2 unknown asset field fails with the original lua message` | base + `unknown` mod postLoad `detect.lua`, `fatal.lua`, `after.lua` | pcall on `assets.assetSources()` fails with `attempt to call a nil value (field 'assetSources')`; direct call stops the group at line 1 with `[string "/scripts/fatal.lua"]:1: attempt to call a nil value (field 'assetSources')`; `after.lua` not run; 1 call, 2 scripts, 1 error, exit 0 | matches |

Counts: `listed=0 picked=2 executed=2 passed=2 failed=0 skipped=0 refused=0`.

## Verification

Probe `/tmp/midori/p5a2/probe/` (`main.blood` + parts + wiring), compiler 0.0.30, lock wrapper.

```bash
cd /tmp/midori/p5a2/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
bash $B "$C" check probe.blood
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" test --engine native probe.blood -k 'bloodbound.P5a2'
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" test --engine native probe.blood
bun D:/Projects/BloodStarBound/BloodBound/scripts/check-comments.mjs \
  C:/Users/freska/AppData/Local/Temp/midori/p5a2/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p5a2/parts/tests1.blood
bun D:/Projects/BloodStarBound/BloodBound/scripts/playable.mjs parts \
  C:/Users/freska/AppData/Local/Temp/midori/p5a2/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p5a2/parts/tests1.blood
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` |
| targeted `bloodbound.P5a2` | `listed=0 picked=2 executed=2 passed=2 failed=0 skipped=0 refused=0` |
| full probe suite (782 tests) | `ok listed=0 picked=782 executed=782 passed=782 failed=0 skipped=0 refused=0` (targeted + full run 120.4 s) |
| `check-comments.mjs` on both parts | 0 findings (exit 0) |
| `playable.mjs parts` | ok / ok |
| symbols `p5a2_\|P5a2\|P5A2_` in `main.blood` | 0 |

Tests silent: no window, no audio, no socket; fixtures under `std.sys.temp_dir()/bloodbound-p5a2-*` are removed by
each test.

### Live exe run (`--mods-plan` through `p5a2_mods_session`, real `live_args` + `live_open`)

Fixture `/tmp/midori/p5a2/live` (built by `/tmp/midori/p5a2/make_live.py`): `base.pak` (`/data.json`, `/gone.json`,
`/extra.object`, 1×1 `/img.png`), `opensb.pak` (`opensb_base`), `mods/alpha` (onLoad calls image:size, byExtension,
scan, add, patch, erase, setConfigurationPath/getConfigurationPath; postLoad checks added/patched/gone/origin),
`mods/unknown` (postLoad `detect.lua` pcall + `fatal.lua` direct call).

```bash
cd /tmp/midori/p5a2/liverun
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" run -- --clean \
  --pak C:/Users/freska/AppData/Local/Temp/midori/p5a2/live/base.pak \
  --opensb C:/Users/freska/AppData/Local/Temp/midori/p5a2/live/opensb.pak \
  --mods C:/Users/freska/AppData/Local/Temp/midori/p5a2/live/mods --mods-plan
```

```text
[0] alpha (directory) …/live/mods/alpha
[1] base (4 entries) …/live/base.pak
[2] opensb_base (0 entries) …/live/opensb.pak
[3] unknown (directory) …/live/mods/unknown
run onLoad from …/live/mods/alpha (1 scripts)
  /scripts/on.lua ok
run postLoad from …/live/mods/alpha (1 scripts)
  /scripts/post.lua ok
run postLoad from …/live/mods/unknown (2 scripts)
  /scripts/detect.lua ok
  /scripts/fatal.lua error line=1 [string "/scripts/fatal.lua"]:1: attempt to call a nil value (field 'assetSources')
lua_error Exception while running postLoad scripts from asset source '…/live/mods/unknown': [string "/scripts/fatal.lua"]:1: attempt to call a nil value (field 'assetSources')
BloodBound: mods plan ok sources=4 calls=3 scripts=4 errors=1 exit=0
```

What each new op returned in the live run (asserted inside the scripts): `assets.image("/img.png"):size()` = `{1,1}`;
`byExtension("object")` = `{"/extra.object"}`; `scan("/data", ".json")` = `{"/data.json"}`; `add` returns nothing and
is not visible via `exists` until the group ends; `patch("/data.json", "/gen.patch")` = `true`,
`patch("/missing.json", ...)` = `false`; `erase("/gone.json")` = `true` then `false`; `setConfiguration("obj", {})`
and `setConfigurationPath("obj.value", 42)` succeed and `getConfigurationPath("obj.value")` = `42`; postLoad sees
`/gen.json` `{"b":2}`, `/data.json` `{"a":1,"b":99}`, `/gone.json` absent, `origin("/gen.json")` =
`…/mods/alpha::onLoad`; `assetSources` fails with the original Lua nil-call message above.

## Performance fix (r2)

Regression after integration (9f40c05): `bloodbound.exe --mods-plan --clean` on the real sources
(`packed.pak` 50 387 entries + `OpenStarbound/assets/opensb`) took **6 min 30 s** (Captain's run; my own run of
the 9f40c05 exe hit a 45 s timeout and the instrumented build showed 177 `assets.patch` calls per 10 s, ~55 ms
each) and stopped at `opensb` postLoad line 63. Profiling counters (`OP`/`GROUP` prints and per-section wall
clock, before/after) gave two causes:

- **Deep copy of `LiveAssets`/`LiveIndex.entries` on every host call**: `p5a2_host`/`p5a2_host_ops` passed
  `assets.clone()` into each helper, and `p5a2_base_exists`/`p5a2_base_read` copied `assets.sources[ix]` (the
  50 387-entry index map). `assets.patch` does two existence checks per object × ~1400 objects, plus
  `assets.byExtension`/`assets.scan` over the whole index. The existing `live_asset` → `e218c_pakh_view` path also
  clones the same map per hit, so the P5a-2 helpers must not go through it.
- **Quadratic dedupe**: `p5a2_all_paths` used `Vec.contains` over the 50 387 paths for `byExtension`/`scan`
  (O(n²) string compares).

Fix in `impl1.blood`:

1. `p5a2_all_paths` dedupes with `std.Map<str, bool>` (`seen.lookup_str`/`insert`) instead of `Vec.contains`.
2. `p5a2_base_exists` checks `entries.lookup_str` / directory `stat` directly; `p5a2_base_read` reads a pak entry
   with `read_exact_at(fd, span.0, span.1)` from the already-open fd (no `LiveIndex`/index clone). `visible_exists`
   / `visible_bytes` / `assets.bytes` use these, and `assets.exists`/`bytes`/`patch` on real sources no longer call
   `live_asset` (`e218c_pakh_view`).
3. Inside the P5a-2 dispatch `assets` is passed by borrow (no `.clone()` on the 50k-entry source list per host op);
   `assets.add`/`add_image`/patch update `mem.current` in place instead of rebuilding a whole `P5a2Mem`.

Measured (same real sources, `SDL_*` dummy, `--clean --mods-plan`):

| build | result |
|---|---|
| integrated 9f40c05 exe (before) | 6 min 30 s (Captain); my run >45 s timeout, instrumented ~55 ms per `assets.patch` (177 in 10 s) |
| intermediate (all_paths map only, before clone fix) | >120 s timeout (still ~7 ms per patch from the index clone) |
| fixed (`/tmp/midori/p5a2/perf/bound.exe`, built from current integrated main + new `impl1.blood`) | **3.07 s** real, runs to the end: 1 call, 1 script, error line 63 (existing `sb.parseJson` missing in the prelude, not a P5a-2 op) |

Command for the measurement:

```bash
cd /tmp/midori/p5a2/perf && SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy \
  time ./bound.exe --steam D:/Steam/steamapps/common/Starbound \
  --opensb D:/Projects/BloodStarBound/OpenStarbound/assets/opensb --clean --mods-plan
```

Output: `BloodBound: mods plan ok sources=2 calls=1 scripts=1 errors=1 exit=0` in 3.07 s.
Re-verification on the fixed parts: `blood check probe.blood` ok; `bloodbound.P5a2` 2/2; full probe suite
782/782 (85.3 s); check-comments 0; playable parts ok; live fixture `/tmp/midori/p5a2/live` output unchanged.

## Changes for ORC

Baseline: HEAD 43be5b3 (main.blood 169 238 lines, P5a-1 only). Apply the two anchor edits by text and point
`--mods-plan` at the P5a-2 superset.

1. In `lua53x_prelude()` (main.blood:136961-136965 at 43be5b3), after the last `code.push("end\n")` and before the
   returned `code`, add:
   ```blood
       code.push(p5a2_assets_lua())
   ```
2. In `lua53x_host` (main.blood:137309), replace the final `lua53x_err("unknown host operation $op")` with:
   ```blood
       let p5a2_fb = p5a2_mem_new()
       let p5a2_r = p5a2_host_ops(op.clone(), arg.clone(), assets.clone(), seconds, mut state, mut p5a2_fb, depth)
       if p5a2_r is .Some(v) { return v }
       lua53x_err("unknown host operation $op")
   ```
   (patch contexts then resolve the new base ops, e.g. `assets.image`; with no mem overlay the existing ops never
   reach this fallback.)
3. `--mods-plan` in `live_args` (main.blood:64425): `p5a1_mods_session(assets.clone(), seconds.clone())` →
   `p5a2_mods_session(assets.clone(), seconds.clone())`. Output format is identical to P5a-1; `p5a1_run` and its 3
   tests stay untouched.
4. If P5a-3 is integrated in the same main, its `p5a3_run`/`p5a3_pass` (which currently call `p5a1_group`) must
   thread one `P5a2Mem` across onLoad/postLoad and call `p5a2_group(...)` so `assets.add` from onLoad is visible to
   postLoad; the `--mods-plan` session then stays `p5a3_mods_session`.
5. Append `parts/impl1.blood` + `parts/tests1.blood` at the end of `main.blood` (on the integrated main 9f40c05 the
   already-appended `p5a2_*` block is replaced by the new `impl1.blood` — same symbols, plus the performance fix).

## Deferred / Injected / Divergence

- **Injected** (accepted seams, `PLAN--orc-p5--r1.md`): `LiveAssets` is the asset source view; the Lua 5.3 host is
  the existing `Lua53` service + `_bb.host` bridge; loading fixtures live under `std.sys.temp_dir()`; script time is
  `seconds` (`os.time`).
- **Superset driver**: `p5a2_run`/`p5a2_load_call` mirror P5a-1's driver while threading `P5a2Mem` (memory layers,
  erase marks, runtime patch links, config doc); P5a-1 code is unchanged.
- **Deferred**: applying an image patch inside `assets.patch` (e.g. patching an image added via an image object)
  returns a Lua error `image patch not supported` instead of the original bitmap patcher; `assets.image` returns a
  Lua table with `size()` (not a userdata with the full `StarImageLuaBindings` methods); configuration is a per-run
  document seeded `{}` and not persisted to the saved config file, and config ops called from a patch context use
  an ephemeral document (the load plan's `P5a2Mem` is not available to `lua53x_patch_run`).
- **Divergence**: paths returned by `byExtension`/`scan` come from `LiveIndex.entries` keys, which the existing pak
  reader lowercases; `assets.image`'s `type()` is `table` (marker in its metatable) instead of `userdata`;
  configuration path-set follows the existing `jp_set` (intermediates must exist, like the original `pathSet`).
- **Cost**: none on paths that do not run load scripts; the extra Lua prelude block is appended only when a Lua
  context is created, and lock-free reading uses the existing `LiveAssets` view.
