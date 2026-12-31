# E218-T1 — orc-impl — r2 (live wiring)

**Scope.** Wire the integrated E218 asset layer into the live load path, as deferred by `coord/reports/E218-T1--orc-impl--r1.md` and `wiki/m05t-asset-layer-deferred.md`.

## Changes in `main.blood`

- `live_png` (now `main.blood:64438`) delegates to `apng_decode(data.view_of(), "image").image`; the old bounded decoder body is gone (Adam7, palette/tRNS, 16-bit strip and format-vs-limit error classes now come from the E218 layer).
- `live_present` decodes the backdrop image with `apng_decode` and reports its message (`File <name> is not a png image!` / `Internal error reading png.` / limit text) instead of the generic `Failed to decode image`.
- `live_args` builds the workshop source list with `wsd_collect(Vec::new(), workshop, subscribed, Vec::new(), mut paths)` where `subscribed` is the list of directories under the workshop root, replacing `live_scan(workshop, true, …)`. `wsd_scan_dir` applies the directory/extension/hidden rules of `StarDirectoryAssetSource.cpp:7-94`.
- Verified equivalent: the `--check --workshop …` source listing is byte-identical before and after (`diff` empty, 102 sources, same order, same resolved title config).

## Gates (blood 0.0.28, cache `.blood-0.0.28\cache`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.E218` | 18/18 |
| full suite | 632/632 passed, failed=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build | ok, `bloodbound.exe` SHA-256 `610a2adc4492fe4b8027d2a4c799768ee8f5bc178555af11fcbb71384c90a7ce` |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

## Deferred (still open)

- `live_open`/`live_local` still open sources per read (`live_read`) rather than through `PakhIndex` (`pakh_open`/`pakh_read`); moving the descriptor lifetime into `LiveAssets` is a structural change to `LiveSource` and is not part of this wiring.
- `live_json` still uses its own patch loop; `pord_add_source`/`pord_apply_json`/`pord_plan_loads` are not yet driven from it (the Lua load-script phase needs the full `assets.*` bindings wired first).
