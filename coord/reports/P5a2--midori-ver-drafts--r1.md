# P5a-2 — midori-ver-drafts — r1 (remaining `assets.*` host ops) — draft check

**Verdict: ACCEPT with one fix.** `impl1.blood` (812 lines) + `tests1.blood` (148 lines) compile on top of `43be5b3` and on top of the P5a-3 draft, the two `bloodbound.P5a2` tests pass (full suite 782/782), the live `--mods-plan` output reproduces the author's. One divergence from the original: `assets.byExtension(".object")` (a leading dot in the argument) returns an empty list, while `Assets::scanExtension` (`base/StarAssets.cpp:563-567`) strips a leading dot and returns the same set as `byExtension("object")`.

## State verified

- Repo HEAD at check time is `43be5b3` with main.blood **169,238** lines (blob `6e325a4c…`); P5a-3 is **not** in the repo. The author report's "current main is HEAD 43be5b3 with P5a-1 and P5a-3 also landed (171 308 lines)" does not match the repo. I therefore built two probes:
  - `probe_p5a2` = `43be5b3` main.blood (169,238) + wiring 1 (prelude `code.push(p5a2_assets_lua())`) + wiring 2 (`p5a2_host_ops` before the unknown-op error) + impl + tests = 170,204 lines (+2 over the author's 170,202; same shape).
  - `probe_p5a23` = `probe_p5a3` (P5a-3 wiring + parts) + wiring 1 + wiring 2 + wiring 3 (thread one `P5a2Mem` through `p5a3_run` → `p5a3_pass` → `p5a2_group` in place of `p5a1_group`) + P5a-2 parts = 170,990 lines — the tree ORC gets when both land.

## Commands (`SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, compiler 0.0.30)

| Probe | Command | Result |
|---|---|---|
| probe_p5a2 | `blood check probe.blood` | `ok: check`, exit 0 |
| probe_p5a2 | `test --engine native probe.blood -k 'bloodbound.P5a2' -k 'bloodbound.P5a1'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| probe_p5a2 | full suite `test --engine native probe.blood` | `ok listed=0 picked=782 executed=782 passed=782 failed=0 skipped=0 refused=0`, 82.9 s |
| probe_p5a23 | `blood check probe.blood` | `ok: check`, exit 0 |
| probe_p5a23 | `-k 'bloodbound.P5a'` | `ok listed=0 picked=9 executed=9 passed=9 failed=0 skipped=0 refused=0` (3 P5a1 + 2 P5a2 + 4 P5a3) |
| probe_p5a23 | `run -- --clean --pak …/p5a2/live/base.pak --opensb …/opensb.pak --mods …/mods --mods-plan` | exit 0; `BloodBound: mods plan ok sources=4 calls=3 scripts=4 errors=1 exit=0`; `/scripts/on.lua ok`, `/scripts/post.lua ok`, `/scripts/detect.lua ok`, `/scripts/fatal.lua error line=1 [string "/scripts/fatal.lua"]:1: attempt to call a nil value (field 'assetSources')`, then the `lua_error Exception while running postLoad scripts …` line — identical to the author's claimed live output, plus `BloodBound: mods diag targets=0 patches=0 duplicates=0 errors=0 exit=0` from the P5a-3 session |
| probe_p5a2_i | `-k 'bloodbound.P5a2verify'` (my counterexample, below) | fails on the draft: `dotted ext count 0` |

## Read: original vs draft

| Item | Original | Draft | Result |
|---|---|---|---|
| Base callbacks present | `makeBaseAssetCallbacks` `StarAssets.cpp:167-253`: byExtension, json, exists, sourcePaths, sourceMetadata, origin, getConfiguration, setConfiguration, getConfigurationPath, setConfigurationPath, bytes, image, frames, scan | existing 6 (P5a-1) + `p5a2_assets_lua` adds byExtension, scan, frames, image, get/setConfiguration, get/setConfigurationPath | Complete; no `assetSources`/`addPath` in the original either (the brief's names are unknown fields) |
| Load-only `add`/`patch`/`erase` | only via `decorateLuaContext(context, memoryAssets)` at `:388` (load scripts); patch contexts get base callbacks only (`decorateLuaContext` has one call site) | `p5a2_load_assets_lua()` is appended only in `p5a2_load_call`; the prelude carries the base methods into `lua53x_patch_run` too | Match |
| `byExtension(ext)` | `scanExtension`: `m_filesByExtension.find(extension.beginsWith(".") ? extension.substr(1) : extension)` (`:563-567`), keys are `AssetPath::extension(path).toLower()` without dot (`StarAssetPath.cpp:120-127`) | `p5a2_host_ops` `assets.by_extension` `impl:316-326` lowercases the arg but never strips a leading dot | **Divergence — fix**: strip one leading `.` before comparing |
| `scan(a)` / `scan(a, b)` | `:528-560`: single arg `.ext` (one dot) → extension set, `""` → all keys, else CI suffix; two args: CI prefix + ext/CI-suffix | `impl:327-357`: `p5a2_single_dot_ext` on the `.ext` form, `wsd_ci_ends` otherwise, `p5a2_ci_starts` for the prefix | Match |
| `image(path)` | `:201-206` → `Assets::image` `:603` returns the image; missing throws `AssetException` | `impl:358-369` `png_read_metadata`; missing `No such asset '<path>'`, non-PNG `Invalid image asset '<path>'`; Lua object `{size()}` (deferred: not the full image userdata) | Match for valid PNGs; the non-PNG text is an approximation (note) |
| `frames(path)` | `:208-211` → `imageFrames` `:633` → `bestFramesSpecification` `:1009-1065`: `<dir><filename-minus-ext>.frames`, then `<dir>default.frames`, climbing to root; `toJson()` or null | `p5a2_frames_lookup` `impl:227-244` walks the directory up with `p5a2_parent_dir` (`/` → `""` terminates like `subdir`), then `fspec_parse` + aliases | Match; test pins `frameGrid 16×16` grid values |
| `getConfiguration(key)` | `:190-195`: `key == "title"` → `Cannot get title`; else `configuration()->get(key)` | `impl:376-380` | Match |
| `setConfiguration(key, v)` | `:196-201`: `safe`/`safeScripts` → `Cannot set <key>`; null erases (`StarConfiguration.cpp:46-52`); `configurationVersion` → `cannot set configurationVersion` | `impl:381-395` | Match |
| `getConfigurationPath(path)` | `:203-208`: empty or `beginsWith("title")` → `Cannot get <path>` | `impl:396-400` | Match |
| `setConfigurationPath(path, v)` | `:209-215`: empty / `safeScripts*` / first `splitAny("[].")` segment `safe` → `Cannot set <path>`; `configurationVersion` first segment → `cannot set configurationVersion`; null erases | `impl:401-426` | Match |
| `add(path, data)` | `:259-271`: string → bytes; image → stored as image; else JSON repr | `impl:269-280` + `p5a2_load_assets_lua` `impl:547-560`: string → bytes, image marker → copies the source bytes, else `_bb.encode` | Match; test asserts `add` is not visible via `exists` in the same group and visible in the next |
| `patch(path, patchPath)` | `:273-304`: target in the group's memory source → patch in place (image → image patcher, json → apply) true; else target in `m_files` → append to `patchSources` when the patch exists, true; else false | `impl:281-306`: same three branches, image target → Lua error `image patch not supported` (deferred) | Match except the deferred image patch |
| `erase(path)` | `:305-310`: `m_files.erase(path)` → true/false, durable in later groups | `impl:308-315`: pushes the lowercased path to `gone`; `p5a2_visible_*`/`p5a2_all_paths`/`assets.json`/`assets.bytes`/`assets.origin` honour it; a later group re-adding the same path clears the mark (`p5a2_gone_clear`) | Match; test: `erase` true then false, gone in postLoad |
| Memory source registered after the group | `runLoadScripts` `:395-397`: memory source added even when a script threw, and after the group ends | `p5a2_group` `impl:675-694` pushes the layer and adds the source before checking `fatal_error`, and with `lua_error != ""` too | Match |
| Unknown field | Lua 5.3 `attempt to call a nil value (field 'assetSources')`, wrapped as `Exception while running <group> scripts from asset source '<src>': …` | test 2 pins exactly that line with line number 1, plus `after.lua` not run, 1 error, exit 0 | Match |

## Finding (blocking, one line)

- `assets.by_extension` (`impl:316-326`): `let ext = p5a2_lower(arg.clone())` → change to strip a leading `.` the way `scanExtension` does:
  `let e0 = if starts_with_str(arg.clone(), ".") { apath_slice(arg.clone(), 1i64, arg.len().to_i64()) } else { arg.clone() }` then `p5a2_lower(e0)`.
  Counterexample probe `probe_p5a2_i` (`/tmp/midori/ver-drafts/r4/probe_p5a2_i`, test `bloodbound.P5a2verify`): base.pak holds `/extra.object`; `assets.byExtension('object')` returns 1, `assets.byExtension('.object')` returns 0 (`dotted ext count 0`) and the original returns the same set for both. The test also asserts `setConfiguration('configurationVersion', …)` and `setConfigurationPath('configurationVersion.x', …)` → `cannot set configurationVersion`, `getConfigurationPath('title')` → `Cannot get title`, `getConfiguration('titlex')` → nil, all of which pass on the draft.

## Author tests

`bloodbound.P5a2 loading scripts use the remaining asset ops and memory sources` pins image size `[1,1]`, `byExtension('object')`, `scan('/data','.json')`, `scan('.json')` = 2, `scan('/img.png')`, add hidden in the same group, patch added + base + missing, erase twice, config ops, `frames` 16×16, and in postLoad the added/patched/gone/origin/sourceMetadata results with `2 calls, 2 scripts, 0 errors, 5 added`. `bloodbound.P5a2 unknown asset field fails with the original lua message` pins the nil-call text. Both pass.

## Notes (non-blocking)

- `assets.image` on a non-PNG yields `Invalid image asset '<path>'`; the original raises through `getAsset`/`as<ImageData>`. Text approximation only.
- `p5a2_host_ops` reads/writes `mem.cfg` per run and is not persisted to the saved configuration file (declared Deferred); config ops from a patch context use an ephemeral document (declared).
- `p5a2_json_doc` re-reads `mem.patches` links for json targets instead of appending to a file's `patchSources`; behaviour matches for the load path the tests exercise, the two code paths (`pord_apply_json` and this one) should stay in step.
- The report's "changes for ORC" wiring 3 assumes P5a-3 has landed; on the current `43be5b3` tree `p5a1_run`/`p5a1_group` are the live path (the report's alternative: thread `mem` there or route `--mods-plan` to `p5a2_mods_session`).
- Not re-run by me: `check-comments.mjs`, `playable.mjs parts`, lint, release.

## Reproduce for ORC

```bash
cd /tmp/midori/ver-drafts/r4/probe_p5a23
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
bash $B "$C" check probe.blood
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" test --engine native probe.blood -k 'bloodbound.P5a'
```

Apply the two prelude/host anchor edits by text as listed in `PLAN--midori-imp-p5a2--r1.md`, plus the fix above, then append `impl1.blood` + `tests1.blood`.
