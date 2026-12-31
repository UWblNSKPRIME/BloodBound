# E218-T1 (E218c) — midori-ver-drafts — r5

**Verdict: ACCEPT.** E218c (`2ccb699`, lines `151806..152327`) is integrated code-identical to the re-delivered draft, the seven wiring edits outside the block are the ones described, all 24 `bloodbound.E218` tests pass on the committed snapshot, and two independent tests I wrote (directory patch-chain order, pak patch chain) pass against the original control flow.

## State verified

- Commit `2ccb699`; `main.blood` 152,327 lines; LF extraction `git show 2ccb699:main.blood | tr -d '\r'` SHA-256 `594ce2dfb2cc55ad5be998f4036693a60f686a64c4f0fec2127a0509cc5343a0` (ORC's `4de15227…` is the CRLF working copy).
- E218c block `151806..152327`: impl `151806..152052`, tests `152054..152327` (6 blocks `bloodbound.E218c`). Diff against `/tmp/midori/e218c/parts/impl1.blood` + `tests1.blood` (521 lines): identical but for one trailing blank line.
- 23 declarations in the block, each defined exactly once in the file. Seven of them (`E218cRefs`, `e218c_check_patch_array_live`, `e218c_live_close`, `e218c_live_dir_entries`, `e218c_live_json`, `e218c_live_local_pak`, `e218c_live_open_pak`) are referenced by the wiring edits above the block; no duplicate definitions.

## Wiring edits outside the block (diff `d3a740c..2ccb699`, 668 diff lines)

| # | Edit | Check |
|---|---|---|
| 1 | `LiveIndex` gets `fd_raw: i32 = -1i32` | default keeps every existing literal/constructor valid (suite compiles and passes). |
| 2 | `live_open`: directory branch `entry.entries = e218c_live_dir_entries(path)`, pak branch `e218c_live_open_pak(path)` | dir index built once at open; pak fd kept (`keep = true`), error text still `$path - <msg>`. |
| 3 | `live_local`: pak branch → `e218c_live_local_pak` | same lookup key (`ascii_lower_str`), `Asset not found` / `Asset exceeds 256 MiB` / `Cannot read SBAsset6 asset` texts unchanged. |
| 4 | `live_json_v2` → `e218c_live_json(assets, query, seconds, depth)` | old body deleted, not duplicated. |
| 5 | `pord_apply_json(..., refs: E218cRefs) needs { std.sys.Host, std.sys.Fs, Lua53 }`; three E218 test call sites pass `E218cRefs.Pred(e218_ref_ok)` | `.Pred(f)` path keeps `pord_check_patch_array`; `.Live(a)` picks `e218c_check_patch_array_live`. |
| 6 | `live_args`: `e218c_live_close(assets)` before both returns (`--check` and after `live_present`) | no use of `assets` after the close. |
| 7 | directory index (part of #2) | the per-call walk is gone from the `live_json` path. |

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| `Assets::addSource` patch registration | `StarAssets.cpp:327-371`: per source, for every asset path (directory: sorted list `StarDirectoryAssetSource.cpp:25-30`; pak: `OrderedHashMap` key order `StarPackedAssetSource.cpp:83-85`), `.patch` / `.patch.lua` / `.patchlist` (listed string patches, non-string → `"<file>:[<i>].patches[<j>]"`) / `.patch0..9`, only when the target already exists | `e218c_live_source_files` + `pord_add_source` | Match; per-source candidate names are sorted (`apath_sort_strs`) and registered in that order, so the application order equals the C++ iteration order. Directory case verified end-to-end by my independent test. |
| `checkPatchArray` | `:1114-1155`: array → recurse, failure keeps current value; object → `applyOperation`, failure aborts the whole array; string → reference load, failure text `Unable to load reference asset: <p>`; other type → `Patch data is wrong type: <t>` | `e218c_check_patch_array_live` | Match; on any failure the pre-patch document is returned and `pord_apply_json` leaves `result` untouched. |
| `applyJsonPatches` | `:1187-1222`: `.lua` patch via Lua `patch(result, path)`, else JSON array → `checkPatchArray`, object → `jsonMergeNulling` | `pord_apply_json` | Match (incl. `.sub` query, parse-failure text). |
| `PackedAssetSource` descriptor lifetime | `StarPackedAssetSource.cpp:71-86, 96-167`: `m_packedFile` stays open for the source lifetime, reads through the handle | `e218c_live_open_pak` / `e218c_pakh_view` / `e218c_live_local_pak` / `e218c_live_close` | Match; the raw descriptor lets `LiveAssets` stay a copyable value. `pakh_read` ignores `file_len`, so the `0` in the rebuilt view is inert. |
| `DirectoryAssetSource` listing | `StarDirectoryAssetSource.cpp:25-61` | `e218c_live_dir_entries` | Match for the `.patchlist` key scan this index feeds. |
| `runLoadScripts` | `:373-407`: `onLoad` per source, then `postLoad`; `"<name>"::<group>` memory source | `e218c_live_meta_scripts` + `e218c_live_loads`/`pord_plan_loads` | Plan built, execution deferred (`executed: false`) — documented. |

## Commands

| Command | Result |
|---|---|
| `check probe.blood` (`probe_e218c`, built from `git show 2ccb699:main.blood`) | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E218'` | `ok listed=0 picked=24 executed=24 passed=24 failed=0 skipped=0 refused=0` |
| `test --engine native probe.blood -k 'indep.E218c'` (`probe_e218ci`, + my tests) | `picked=2 executed=2 passed=2 failed=0` |

My independent tests (written from `StarAssets.cpp` without reading the E218c tests' expectations):

1. Directory source with `/x.json` `{"v":0}`, `.patch` `[replace /v = 1]`, `.patch.lua` `t.v += 10`, `.patch0` `{"inc":5}`, `.patchlist` listing `/tail.patch` `{"tail":true}` → `v=11, inc=5, tail=true` (registration order `.patch` → `.patch.lua` → `.patch0` → patchlist entry), missing asset → `No such asset '/nope.json'`, `fd_raw < 0`.
2. Pak source with `/d.json` `{"n":2}`, `.patch` `[replace /n = 50]`, `.patch.lua` `t.n *= 3` → `n=150`, `fd_raw >= 0`.

## Notes (non-blocking)

- `e218c_live_dir_entries` indexes every walked path including `/_metadata`, while `DirectoryAssetSource::scanAll` excludes `^/_metadata$` and `^/\.metadata$`; the index only feeds the `.patchlist` key scan, so no observable difference.
- In `live_args`, an `IoError` raised inside `live_present` returns through `?` and skips `e218c_live_close` (process exit path only).
- Load scripts are planned but not executed: the live Lua host has no `assets.add/patch/erase` (documented Deferred).
- ORC's full 671/671, lint, release and `--workshop` preview gates were not re-run by me; I ran `check` and the two targeted filters above.

## Next step

No change requested for E218c.
