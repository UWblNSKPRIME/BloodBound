# E218-T1 — midori-imp-e218c — r1 (live load path through the E218 asset layer)

**IMP sandbox draft, not integrated.** `main.blood` was not edited (no git). Parts for ORC:
`/tmp/midori/e218c/parts/impl1.blood` + `/tmp/midori/e218c/parts/tests1.blood`. Probe with the
wiring applied: `/tmp/midori/e218c/probe/probe.blood` (rebuilt by `/tmp/midori/e218c/make_probe.sh`).

## 1. What / where

Closes the two open items of `coord/reports/E218-T1--orc-impl--r2.md` ("Deferred (still open)") and
`wiki/m05t-asset-layer-deferred.md`:

1. **`live_json` runs through the pord planner** (`StarAssets.cpp:327-424,1187-1222`).
   `live_json_v2` now delegates to `e218c_live_json` (`impl1.blood`), which
   - builds a `PordReg` with `pord_add_source` for every source in `LiveAssets.order`
     (`e218c_live_pord_reg`): per source it lists the source's file names (pak index keys /
     `wsd_dir_index_fs` for directory sources), keeps only files that can touch the target
     descriptor (the target itself, its `.patch`/`.patch.lua`/`.patch0..9` candidates, any
     `.patchlist` file, and the metadata `scripts.onLoad/postLoad` file paths), reads their bytes
     through `live_local`, sorts them by name (`apath_sort_strs`) and calls `pord_add_source`;
   - calls `pord_plan_loads` for the load-script phase and keeps the seam explicit
     (`e218c_live_loads` returns `E218cLiveLoads { plan, error, executed: false }`; execution is
     deferred because the live Lua host does not expose `assets.add/patch/erase`);
   - applies the registered patches with `pord_apply_json` (`live_lua53_patch`,
     `pord_check_patch_array`/`e218c_check_patch_array_live`, `live_merge`).
2. **`live_open` / `live_local` use the pak descriptor lifetime** (`StarPackedAssetSource.cpp:71-86,96-167`).
   - `LiveIndex` gains `fd_raw: i32 = -1i32`; `e218c_live_open_pak` opens packed sources with
     `pakh_open(path, true)` and keeps the handle alive for the `LiveAssets` lifetime
     (`std.os.into_raw(move h.fd)`; directory sources keep `-1`).
   - `e218c_live_local_pak` looks the query up in `LiveIndex.entries` (same "Asset not found" text
     as before) and reads through `pakh_read` on a `PakhIndex` view rebuilt from the raw handle
     (`e218c_pakh_view`), then releases ownership without closing (`into_raw(move view.fd)`).
   - `e218c_live_close(assets)` closes every open descriptor (called at the end of `live_args`).
   - The linear `std.os.Fd` cannot live inside `LiveAssets` (the value is cloned across the whole
     live path; `.clone()` on a struct with a linear field is rejected by blood), so the raw
     handle is stored instead — the descriptor lifetime still starts at `live_open` and ends at
     `e218c_live_close`.

### Wiring ORC applies to `main.blood` (exact old/new, all in this report's probe)

1. `LiveIndex` (`main.blood:63528`): add `fd_raw: i32 = -1i32` (default keeps every existing
   literal valid).
2. `live_open` pak branch (`main.blood:63870-63874`): `let pair = live_index(path)` →
   `let pair = e218c_live_open_pak(path)`.
3. `live_local` (`main.blood:63888`): `live_read(assets.sources[index], query)` →
   `e218c_live_local_pak(assets.sources[index], query)`.
4. `live_json_v2` body (`main.blood:137506-137547`): replaced by
   `let _ = global` + `e218c_live_json(assets, query, seconds, depth)` (same signature, so
   `live_json`, `lua53x_host` and `lua53x_asset_json_value` are unchanged).
5. `pord_apply_json` (`main.blood:134740`): last parameter `ref_ok: fn(str) -> bool` →
   `refs: E218cRefs`; `let checked = pord_check_patch_array(result.clone(), items.clone(), ref_ok)`
   → `let checked = match refs { .Pred(f) => pord_check_patch_array(result.clone(), items.clone(), f), .Live(a) => e218c_check_patch_array_live(result.clone(), items.clone(), a.clone()) }`.
   The three E218 test call sites (`main.blood:135435,135454,135465`) pass
   `E218cRefs.Pred(e218_ref_ok)`.
6. `live_args` (`main.blood:64425-64426`): close the descriptors after `live_present`
   (`if check { e218c_live_close(assets); return 0u8 }` / `let shown = live_present(assets, doc.0)?; e218c_live_close(assets); shown`).

`e218c_live_open_pak`, `e218c_live_local_pak`, `e218c_live_close`, `e218c_live_pord_reg`,
`e218c_live_loads`, `e218c_live_ref_ok`, `e218c_check_patch_array_live`, `e218c_live_json` and the
helpers (`e218c_pakh_view`, `e218c_ci_prefix`, `e218c_patch_suffix`,
`e218c_live_file_relevant`, `e218c_live_meta_scripts`, `e218c_live_dir_paths`) are new; `E218cRefs`
and `E218cLiveLoads` are new types. 23 new top-level symbols, 0 collisions with `main.blood`.

## 2. Verification

(filled in after the probe gates run)

## 3. Deferred seams / divergences

- **Load scripts execute nowhere yet.** `e218c_live_loads` returns the `pord_plan_loads` plan with
  `executed: false`; running an onLoad/postLoad script needs the full `assets.*` bindings
  (`assets.add/patch/erase` register a memory source) that the live Lua range does not implement
  (same deferral as `coord/reports/E218-T1--midori-imp-e218--r1.md`).
- **Patch-array reference check is raw.** `e218c_live_ref_ok` checks that the referenced asset
  exists and parses (plus `:subPath` lookup); the original `json(patch)` applies the reference's
  own patches first (`StarAssets.cpp:1149-1155`). Only loadability is observable
  (`patch_apply_op` ignores `externalRef`).
- **Patch order inside one pak.** `addSource` registers patches in the source's file order; the
  original pak order is the unordered `StringMap` traversal (`StarPackedAssetSource::assetPaths`),
  the port uses sorted names (same as `DirectoryAssetSource` and as the previous `live_json_v2`
  suffix loop `.patch`, `.patch.lua`, `.patch0..9`). Cross-source order is unchanged
  (`LiveAssets.order`).
- **Lua patch RNG state.** `pord_apply_json` → `live_lua53_patch` seeds each `.patch.lua` from
  `live_global_seed(seconds)`; the old `live_json_v2` threaded the caller's `RandSrc`. Identical
  for the first patch (and for `os.time()`-seeded sources); only a second Lua patch drawing
  unseeded RNG would differ.
- **`live_json` only lists target-relevant files.** `e218c_live_pord_reg` filters each source's
  file list to the target's candidates, `.patchlist` files and metadata script paths instead of
  registering all ~290k files (pord's `pord_entry_at` is a linear scan, so a full registry would
  be quadratic). Registration outcomes for the target are identical because `pord_add_source`
  only consults the target's own descriptor.
- **Descriptors leak on the live_args error path** (missing base doc etc.); the process exits
  immediately there.

## 4. Next step

ORC appends `parts/impl1.blood` then `parts/tests1.blood`, applies the six wiring edits above
(`/tmp/midori/e218c/make_probe.sh` is the scripted form), runs the gates and integrates.
