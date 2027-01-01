# P1b-fix — midori-ver-drafts — r1 (F1 cursor `path:frame`, F2/F3 P14 clones, F4 `png_write` deflate)

**Verdict: ACCEPT.** At `be1d000` the four P1b‑fix items are in `main.blood` and behave as the brief asks: `p1b_img_load` now splits `path:frame` on `:`, resolves the frame rect from the `.frames` spec (frameList / frameGrid / aliases), and slices bottom‑up RGBA exactly like `Assets::loadImage`'s `subImage(Vec2U(xMin, height - yMax), size)`; the per‑pixel `p14_texel` / `p14_frag` / `p14_scissor_gate` clones are gone and the blend loop keeps the identical math and `ta > 0` guard; `png_deflate_fixed` inlines `def_put` and replaces the linear `def_len_sym`/`def_dist_sym` searches with table if‑chains. The 64×64 PNG vector is byte‑identical (len 6585, digest 568444605), the 3 new `bloodbound.P1bfix` tests pass, and the full suite is 730/730 headless.

## State verified

- Commit `be1d000` (`fix: P1b F1-F4 (cursor frame slice, P14 clones, png_write) and the title scenario revision 2`); LF blob `01d372bba02ef182f4a292851507e03494398797ae5121c821759c7f94aac4db`, 163,273 lines. (ORC's CRLF copy hashes differently, as every wave.)
- `git diff d001864 be1d000 --numstat -- main.blood` = **548 added / 132 removed**; `--stat` also lists `scripts/playable.mjs` (+75/−4), `coord/reports/PLAN--midori-imp-p1bfix--r1.md`, `coord/reports/PLAN--orc-p1bfix--r1.md`, `docs/decisions.tsv`, `coord/action-log.jsonl`, `coord/dashboard/index.html`, `wiki/m25a-playable-harness.md`, `wiki/m25g-title-session.md`.
- Deleted: `def_put`, `def_hash3`, `def_match_at`, `p14_texel`, `p14_frag`, `p14_scissor_gate`. Replaced: `def_len_sym`, `def_dist_sym`, `png_deflate_fixed` (now at `main.blood:14134`), `p14_raster_tri`, `p14_gl_read_pixels`, `p1b_img_load` (now `main.blood:155449`). Inserted before it: `p1b_frames_path` (`:155279`), `p1b_frames_alias`, `p1b_frames_grid_cell`, `p1b_frame_list_rect`, `p1b_frame_rect`, `p1b_slice_rgba`.
- 3 new tests appended, `main.blood:163204` / `:163238` / `:163261` — cursor frame slice by name and alias; frame slice keeps bottom‑up rows and frameList rects; png write deflate vector and 800x600 scale.

## Commands (all `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe built from the committed blob)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P1bfix' -k 'bloodbound.P1bc'` | `ok listed=0 picked=8 executed=8 passed=8 failed=0 skipped=0 refused=0` (3 new + 5 P1bc) |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=730 executed=730 passed=730 failed=0 skipped=0 refused=0`, exit 0, 124 s |

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| F1 `path:frame` split and slice | `base/StarAssets.cpp:1552-1581`: `subPath` branch loads the base image, requires frames data (`No associated frames file found for image '{}' while resolving image frame '{}'`), resolves alias → `frames[alias]` else `frames[subPath]` (`No such frame {} in frames spec {}`), then `subImage(Vec2U(xMin, height - yMax), size)` | `p1b_img_load` splits on byte 58, `p1b_frame_rect` + `p1b_slice_rgba` (`y0 = ih - y - h`), same two error strings | Match; test 1 asserts the 32×32 cursor texture pixels (110,20,30,255 at index 0 and at 4092) and the error for an unknown frame. |
| Frames file discovery | `StarAssets.cpp:1038-1054`: `<path-minus-ext>.frames`, else `default.frames`, walking up to root | `p1b_frames_path`: strip after the last `.`, append `.frames` | Partial (see Deferred). |
| `frameList` rect | `StarAssets.cpp:793-803` + `jsonToRectI` `core/StarJsonExtra.cpp:166-183`: 4‑array `[x0,y0,x1,y1]` or 2‑vec2 pairs; empty rect → `Empty rect in frame specification in image {} frame {}` | `p1b_frame_list_rect` handles both shapes, zero width/height rejected with the same text | Match; test 2 covers 4‑array, 2‑pair and the degenerate case. |
| `frameGrid` | `StarAssets.cpp:805-848`: `begin` default (0,0), `size`, `dimensions`; `names` rows/cols, else auto name `y*dimensions[0]+x` | `p1b_frames_grid_cell` + `p1b_frame_rect` | Match, including auto naming. |
| `aliases` | `StarAssets.cpp:851-876`: follow alias chains at most `aliases.size()` hops | `p1b_frames_alias` loops `i <= n` following the chain | Match. |
| F2/F3 raster state clones | — (BloodBound seam) | `p14_raster_tri` copies `tw/th/twrap/trgba`, scissor rect, `blend`, `gw` once per triangle; blend math, `has_tex` white fallback and the `ta > 0` skip are unchanged from the removed `p14_texel`/`p14_frag` | Match to the pre‑fix behavior; `p14_gl_read_pixels` now bounds‑checks against `g.w`/`g.h` and reads `g.fb` directly. |
| F4 `png_write` deflate | — | `png_deflate_fixed` writes the bit buffer inline; length codes 257..285 and distance codes 0..29 map through if‑chains whose bases (3..258, 1..24577) match the RFC 1951 tables | Match; test 3 pins the 64×64 vector (6585 B, digest 568444605) and an 800×600 encode (792 476 B, deterministic, < 30 s). |

## Injected / Deferred (non-blocking)

- Deferred: frames‑file discovery does not walk up to root and does not fall back to `default.frames` (`StarAssets.cpp:1038-1054`); a cursor whose frames live only in a `default.frames` would report `No associated frames file found …`. No title asset in the tree needs it today.
- Deferred: malformed `frameGrid` `names` rows/cols past `dimensions` are skipped and end as `No such frame …` instead of the original `Image … row/column … is out of bounds` exception; an alias pointing at a missing frame reports `No such frame <frame> in frames spec …` instead of `No such frame '<value>' found for alias '<key>'`.
- Not re-run by me: `scripts/playable.mjs` title scenario revision 2 (`title.run`, `title.frames`), lint, release build, preview, `check-comments`, `playable.mjs parts`. The ORC report's measurements (`frames=9 saved=9 exit=0 state=Quit`, 9 PNG of 1 920 813 B, `title` 5/5) are taken from that report.

## Next step

No change requested for P1b-fix. The next waves (P3b-1 control/camera, P3b-2 sector border, BLOO-62) can proceed on this base.
