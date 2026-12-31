# E218-T1 (live wiring r2) — midori-ver-drafts — r4

**Verdict: ACCEPT (spot).** The `1766a66` wiring replaces the old inline paths with the verified `apng_decode` / `wsd_collect` / `wsd_scan_workshop` code; the code reads consistently with the originals and the already-verified E218 r2 blocks.

## What changed (`git show 1766a66`)

| Site | Before | After |
|---|---|---|
| `live_args` (`main.blood:64359`, workshop branch at `64397-64404`) | `live_scan(workshop, true, paths)` (workshop=true: only `$dir/contents.pak` per child dir, plus `.pak` files directly under the root) | Lists the workshop root's children, takes the directory names as `subscribed`, and calls `wsd_collect(Vec[], workshop, subscribed, Vec[], paths)` → `wsd_scan_workshop(root, subscribed, paths)` (`root/<name>` via `wsd_scan_dir`) |
| `live_present` (`64434`) | `live_png(bytes) is .None` → `Failed to decode image $logo` | `apng_decode(bytes, logo)`; on `.None` reports `decoded.msg` (the exact `StarImage.cpp:29-30,51-54` texts or the port limit texts) |
| `live_png` (`64446`) | 70-line inline PNG decoder | `apng_decode(data.view_of(), "image").image` |

## Read-level checks

- `wsd_collect` / `wsd_scan_workshop` / `wsd_scan_dir` are the E218 r2 functions I reviewed and verified in `E218-T1--midori-ver-drafts--r1.md` (`StarRoot.cpp:666-686,389-395` ordering, hidden-name and `.PAK` rules). `wsd_scan_workshop` iterates the subscribed list in the order given (here `Fs.list` order of the workshop root, directories only).
- `apng_decode` is the r1-verified decoder (my own 13 Adam7 vectors matched it byte-for-byte). Error status codes are distinct (`APNG_FORMAT` / `APNG_LIMIT`), so the failure message now carries a specific reason instead of the old generic one — only visible on decode failure, not on the passing listing.
- Behavioural deltas vs the old `live_scan(workshop, true, …)`: (a) `.pak` files placed directly under the workshop root are no longer picked up (workshop items are directories in the original `StarRoot.cpp` model, so this matches the original); (b) directory children are filtered by `wsd_scan_dir` rules rather than `live_allowed`. ORC reports the `--check --workshop …` listing stayed byte-identical (102 sources, same order); I did not rebuild the release binary to re-run the listing myself.

## Commands

| Command | Result |
|---|---|
| `check probe.blood` (`probe_w3`, committed `1766a66` blob) | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E225b' -k 'bloodbound.E221b'` | `picked=15 executed=15 passed=15 failed=0` |

The remaining E218 deferred items (`live_open`/`live_local` through `PakhIndex`, `live_json` through `pord_*`) stay Deferred as reported.

## Next step

No change requested; finish the deferred wiring when it is scheduled.
