# E218-T1 — orc-impl — r5 (E218c r2 integrated: live load path through the E218 asset layer)

**Scope.** Append the fixed E218c draft and apply its seven wiring edits (`coord/reports/E218-T1--midori-imp-e218c--r1.md`, `/tmp/midori/e218c/make_probe.sh`).

## Wiring applied in `main.blood`

1. `LiveIndex` gains `fd_raw: i32 = -1i32`.
2. `live_open`: pak sources open through `e218c_live_open_pak`; directory sources fill `entry.entries = e218c_live_dir_entries(path)` once at open, so `.patchlist` discovery no longer walks the tree per call.
3. `live_local`: pak reads go through `e218c_live_local_pak` (`pakh_read` over the descriptor kept for the source lifetime).
4. `live_json_v2` delegates to `e218c_live_json` (pord registry → `pord_apply_json`).
5. `pord_apply_json` takes `E218cRefs` (`Pred(fn)` for tests, `Live(LiveAssets)` on the live path) and needs `std.sys.Fs`; the three E218 test call sites pass `E218cRefs.Pred(e218_ok)`.
6. `live_args` closes the descriptors (`e218c_live_close`) after `live_present` / on the `--check` return.
7. `e218c_live_dir_entries` as above (r2 regression fix for the r4 timeout).

## Append

- `main.blood` 151806–152327: impl 151806–152052 (`e218c_*`, `E218cRefs`, `E218cLiveLoads`), tests 152054–152327 (6 blocks `bloodbound.E218c`).
- 23 new top-level names, 0 collisions.
- `main.blood` after: 152 327 lines, SHA-256 `4de15227e7ef8168ce33314a…`.

## Gates (blood 0.0.28, cache `.blood-0.0.28\cache`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.E218` | 24/24 |
| full suite | 671/671 passed, failed=0, skipped=0, refused=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build | ok |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |
| `bun scripts/check-comments.mjs --root . main.blood` | 0 findings |
| `bun scripts/check-workflow.mjs` | 0 errors, 3 legacy warnings |

## Deferred (unchanged from the draft report)

- Load scripts (`onLoad`/`postLoad`) are planned but not executed: the live Lua host does not expose `assets.add/patch/erase`.
- Patch-array reference check is loadability-only; patch order inside one source is sorted by name.
