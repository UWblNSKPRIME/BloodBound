# E218-T1 — midori-imp-e218c — r1 (live load path through the E218 asset layer)

**IMP sandbox draft, not integrated.** `main.blood` was not edited (no git). Parts for ORC:
`/tmp/midori/e218c/parts/impl1.blood` (248 lines) + `/tmp/midori/e218c/parts/tests1.blood`
(273 lines). Probe with the wiring applied: `/tmp/midori/e218c/probe/probe.blood` (152 326 lines),
rebuilt by `bash /tmp/midori/e218c/make_probe.sh` from the current `main.blood` (151 839 lines,
`d3a740c` state) plus both parts plus the seven wiring edits below.

r2 of this draft (after `coord/reports/E218-T1--orc-impl--r4.md`): the `.patchlist` lookup no longer
walks a directory source per `live_json` call. `live_open` fills a directory source's
`LiveIndex.entries` once (`e218c_live_dir_entries`, unsorted `wsd_dir_walk`), and
`e218c_live_patchlists` reads `.patchlist` names from that index for both pak and directory
sources. Two regression tests added (directory `.patchlist` still registered; a 12 000-entry
directory index resolves in < 1 s).

Closes the two open items of `coord/reports/E218-T1--orc-impl--r2.md` ("Deferred (still open)") and
`wiki/m05t-asset-layer-deferred.md`; supersedes the rejected r1 delivery described in
`coord/reports/E218-T1--orc-impl--r3.md`.

## 1. What / where

1. **`live_json` runs through the pord planner** (`StarAssets.cpp:327-424,1114-1152,1187-1222`).
   `live_json_v2` delegates to `e218c_live_json` (`impl1.blood`), which
   - builds a `PordReg` with `pord_add_source` for every source in `LiveAssets.order`
     (`e218c_live_pord_reg` → `e218c_live_source_files`). For one target a source contributes only
     the files that can touch its descriptor: the target, its `.patch`/`.patch.lua`/`.patch0..9`
     candidates (`e218c_live_patch_suffixes`), the metadata `scripts.onLoad/postLoad` paths
     (`e218c_live_meta_scripts`) and every `.patchlist` file (`e218c_live_patchlists`, read from the
     source index — pak keys or the directory listing built once in `live_open`) plus the patch
     files that list names. Each name is probed through `live_local`, deduplicated, sorted by name
     (`apath_sort_strs`) and handed to `pord_add_source`;
   - computes the load-script phase with `pord_plan_loads` and keeps the seam explicit:
     `e218c_live_loads` returns `E218cLiveLoads { plan, error, executed: false }` (execution needs
     the `assets.add/patch/erase` bindings the live Lua host does not expose);
   - applies the registered patches with `pord_apply_json` (`live_lua53_patch`,
     `e218c_check_patch_array_live`/`pord_check_patch_array`, `live_merge`).
2. **`live_open` / `live_local` use the pak descriptor lifetime**
   (`StarPackedAssetSource.cpp:71-86,96-167`).
   - `LiveIndex` gains `fd_raw: i32 = -1i32`. `e218c_live_open_pak` opens packed sources with
     `pakh_open(path, true)` and keeps the handle alive for the `LiveAssets` lifetime through
     `e218c_pakh_raw(move h)` (`std.os.into_raw(move h.fd)`; ORC's helper shape — the linear fd is
     consumed once, metadata/entries are cloned). Directory sources keep `-1`.
   - `e218c_live_local_pak` checks the query in `LiveIndex.entries` (same `Asset not found` text as
     before) and reads through `pakh_read` on a `PakhIndex` view rebuilt from the raw handle
     (`e218c_pakh_view`), then releases ownership without closing (`into_raw(move view.fd)`).
   - `e218c_live_close(assets)` closes every open descriptor (`live_args` calls it on exit).
   - `live_open` fills a directory source's `LiveIndex.entries` with the directory listing
     (`e218c_live_dir_entries`, `wsd_dir_walk`) so `.patchlist` discovery never re-walks the tree.
   - The linear `std.os.Fd` cannot live inside `LiveAssets` (the value is cloned across the live
     path; `.clone()` on a struct with a linear field is rejected by blood), so the raw handle is
     stored instead — the descriptor still opens at `live_open` and closes at `e218c_live_close`.
3. **Patch-array reference check**: `E218cRefs { Pred(fn(str) -> bool), Live(LiveAssets) }`.
   `pord_apply_json` takes it instead of the `fn(str) -> bool` (blood stored fn types cannot
   capture `LiveAssets`); `.Live` routes string items to `e218c_live_ref_ok` through
   `e218c_check_patch_array_live`.

### Wiring ORC applies to `main.blood` (scripted: `/tmp/midori/e218c/make_probe.sh`)

1. `LiveIndex`: add `fd_raw: i32 = -1i32` (default keeps every existing literal valid).
2. `live_open` pak branch: `let pair = live_index(path)` → `let pair = e218c_live_open_pak(path)`.
3. `live_local`: `live_read(assets.sources[index], query)` →
   `e218c_live_local_pak(assets.sources[index], query)`.
4. `live_json_v2` body: replaced by `let _ = global` + `e218c_live_json(assets, query, seconds, depth)`
   (same signature; `live_json`, `lua53x_host`, `lua53x_asset_json_value` unchanged).
5. `pord_apply_json`: last parameter `ref_ok: fn(str) -> bool` → `refs: E218cRefs`; needs row
   `{ std.sys.Host, Lua53 }` → `{ std.sys.Host, std.sys.Fs, Lua53 }`; the check-patch-array call
   becomes `let checked = match refs { .Pred(f) => pord_check_patch_array(result.clone(), items.clone(), f), .Live(a) => e218c_check_patch_array_live(result.clone(), items.clone(), a.clone()) }`.
   The three E218 test call sites pass `E218cRefs.Pred(e218_ref_ok)`.
6. `live_args`: close the descriptors — `if check { e218c_live_close(assets); return 0u8 }` and
   `let shown = live_present(assets, doc.0)?; e218c_live_close(assets); shown`.
7. `live_open` directory branch: `entry.entries = e218c_live_dir_entries(path.clone())` before
   `assets.sources.push(move entry)`.

New symbols: 23 (`e218c_*` fns + `E218cRefs`, `E218cLiveLoads`), 0 collisions with `main.blood`;
6 new tests, 0 duplicate titles. `std.sys.Fs` is in the `needs` row of `e218c_live_open_pak`,
`e218c_live_local_pak`, `e218c_live_dir_paths`, `e218c_live_pord_reg`, `e218c_live_source_files`,
`e218c_live_patchlists`, `e218c_live_ref_ok`, `e218c_check_patch_array_live`, `e218c_live_json`,
`e218c_live_close` and the test helper `e218c_rm`; every E218c test body is wrapped in
`provide { std.sys.Host } { … }` (the r3 integration findings).

## 2. Verification (blood 0.0.28, probe of `main.blood` @ `c617a2b` + parts + wiring)

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 (`logs/check-probe-8.log`) |
| `blood test --engine native probe.blood -k 'bloodbound.E218'` | `picked=24 executed=24 passed=24 failed=0 refused=0`, exit 0 |
| `blood test --engine native probe.blood -k 'bloodbound.E218c'` | `picked=6 executed=6 passed=6 failed=0 refused=0`, exit 0 (`logs/test-e218c-6.log`) |
| `blood test --engine native probe.blood -k '…E216f lua53x assets base methods and json pipeline'` | `picked=1 passed=1`, 12 s wall including compile (`logs/test-e216f-1.log`; was ~41 s / 30 s timeout before the index change) |
| full `blood test --engine native probe.blood` | `picked=671 executed=671 passed=671 failed=0 skipped=0 refused=0`, exit 0 (`logs/test-full-3.log`; 665 base + 6 new) |
| `blood build --release --opt 2 -o bb-probe.exe probe.blood` | `ok: built bloodbound.main -> bb-probe.exe` |
| `bb-probe.exe --check --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources, resolved /interface/windowconfig/title.config`; `diff` vs the pre-change baseline (`logs/check-before.txt`) **empty** (102 source lines, same order, same resolved title config) |
| `bb-probe.exe --json /interface/windowconfig/title.config --workshop …` | exit 0; `diff` vs pre-change baseline (`logs/json-before.txt`) **empty** (patched title config byte-identical) |
| collision scan (23 new top-level symbols vs `main.blood`) | 0 collisions |

New tests (tests1.blood, `bloodbound.E218c`):
- `live json applies pord patch plan from pak sources` — two paks (`base` + `mod`), `.patch` from
  base and `.patch.lua` from mod applied in registration order through `pord_add_source` /
  `pord_apply_json`; `fd_raw >= 0`; missing asset text `No such asset '/missing.file'`.
- `live_open keeps the pak descriptor across replacement` — reopening the path on disk does not
  change what the open `LiveAssets` reads; a second `live_open` reads the new bytes.
- `live json patchlist and patch array refs` — a `.patchlist` entry registers `/p1.patch`; an
  existing reference (`/ref.json`) is loaded, a missing one (`/gone.json`) aborts that array.
- `live json directory source and load plan seam` — directory source read + `e218c_live_loads`
  returns the `pord_plan_loads` plan (`dir::onLoad`, name `"dir"::onLoad`, `executed=false`).
- `directory source patchlist is indexed at open` — `live_open` fills `entries` (4 files) and a
  `.patchlist` in the directory still registers `/p1.patch` for `/x.json`.
- `live json stays fast with a large directory index` — a directory source carrying a 12 002-entry
  index resolves `/x.json` (and its `.patch`) in under one second (wall clock measured in-test).

Reproduce for ORC:
```bash
bash /tmp/midori/e218c/make_probe.sh
cd /tmp/midori/e218c/probe
W=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
B=/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe
bash $W $B check probe.blood
bash $W $B test --engine native probe.blood -k 'bloodbound.E218'
bash $W $B test --engine native probe.blood
bash $W $B build --release --opt 2 -o bb-probe.exe probe.blood
cd /d/Projects/BloodStarBound/BloodBound && /tmp/midori/e218c/probe/bb-probe.exe --check --workshop D:/Steam/steamapps/workshop/content/211820
```

## 3. Deferred seams / divergences

- **Load scripts execute nowhere yet.** `e218c_live_loads` returns the `pord_plan_loads` plan with
  `executed: false`; running onLoad/postLoad scripts needs the full `assets.*` bindings
  (`assets.add/patch/erase` register a memory source) that the live Lua range does not implement.
- **Patch-array reference check is raw.** `e218c_live_ref_ok` checks that the referenced asset
  exists and parses (plus `:subPath` lookup); the original `json(patch)` applies the reference's
  own patches first (`StarAssets.cpp:1149-1155`). Only loadability is observable
  (`patch_apply_op` ignores `externalRef`).
- **Patch order inside one pak.** `addSource` registers patches in source file order; the original
  pak order is the unordered `StringMap` traversal (`StarPackedAssetSource::assetPaths`), the port
  sorts the target's candidate names (same as `DirectoryAssetSource` and the previous
  `live_json_v2` suffix loop `.patch`, `.patch.lua`, `.patch0..9`). Cross-source order is
  unchanged (`LiveAssets.order`).
- **Lua patch RNG state.** `pord_apply_json` → `live_lua53_patch` seeds each `.patch.lua` from
  `live_global_seed(seconds)`; the old `live_json_v2` threaded the caller's `RandSrc`. Identical
  for the first patch and for `os.time()`-seeded sources; only a second Lua patch drawing unseeded
  RNG would differ.
- **Per-target listing.** `e218c_live_source_files` lists only target-relevant files instead of all
  ~290k files of the 102 sources (pord's `pord_entry_at` is a linear scan and the workshop set has
  ~55k patch files, so a full registry is O(n²) and reads minutes of data). Registration outcomes
  for the target are identical: `pord_add_source` only consults that target's descriptor.
- **Directory patchlist set is the open-time snapshot.** A `.patchlist` file added to a directory
  source after `live_open` is not seen until the next `live_open` (the original rescans on read;
  the trade is that `live_json` never walks the tree). Directory index keys are lowercased, so the
  patchlist path is read back case-insensitively (Windows filesystem).
- **Descriptors leak on the `live_args` error path** (missing base doc etc.); the process exits
  immediately there.

## 4. Next step

ORC appends `parts/impl1.blood` then `parts/tests1.blood` to `main.blood`, applies the seven wiring
edits (or runs `make_probe.sh`'s replacements on `main.blood`), re-runs the gates above and closes
E218-T1.
