# M25g — P1b-2 scripted title session on the loop seam

Integrated 2027-01-01: `main.blood` 158 801–159 443 (`--title-run DIR` wiring in `live_args` adds 4 sites at 64297, 64304, 64320, 64351). Draft `coord/reports/PLAN--midori-imp-p1bc--r1.md`; ORC report `PLAN--orc-p1bc--r1.md`.

- `p1bc_title_session(assets, w, h, seconds, dir)` runs the real title screen through the P1a-3 loop frame: `P13Ev` batches → `p1b_title_event` → `p1b_title_frame` → `p13_render_to_rd` → `p14_render_tape`. The script has 9 frames (hover / press / release singleplayer, Esc back, hover / press / release quit) and saves `frames/NNN-<state>.png` plus `events.log`; `p13_teardown` then exits 0 on `Quit`. Missing config (code 2) and missing resource (code 3) are refused before any file is written; a run without quit ends with exit 1.
- `events.log` is the title journal (`input …`, hover/press/activate/state/focus, `frame N <State> <crc32>`, `diff N (x0,y0)-(x1,y1)` or `diff N none`) followed by the loop log (`Application: …`).
- Frames are written by `p1bc_png_stored` — a valid PNG with stored deflate blocks through E218 `png_zlib_store`, rows flipped upright, O(w·h) (1 920 813 B per 800×600 frame). `png_write` does not finish on that size (F4).
- CLI: `--title-run DIR` (one value option, does not set `--check`); `main()` is unchanged because args are non-empty.
- 5 test blocks `bloodbound.P1bc` at 160×80 with the P1b hand-computed pixel vectors.

## Deferred / Injected (from the draft)

Injected: scripted `P13Ev` batches instead of live SDL events, the P14 software framebuffer instead of a GL context, stored-block PNG instead of zlib deflate.
Deferred: the live windowed loop (real SDL3 input → `P13Ev`, real GL upload through `P14GlApi`/`p14_live_frame`, owner-run `P14_LIVE_GL=1`), the cursor frame slice (F1), the P14/E218 performance fixes (F2–F4), title music and sounds (P7/P8), the real `charselection.config` pane.
Divergence: the loop's own model scene is not drawn while the title is active; session PNGs are uncompressed.

## Findings fixed by the BLOO-57 wave

- F1 blocks the real-resource session: `defaultCursor` resolves to `/cursors/cursors.png:pointer`, `p1b_img_load` passes the whole string to `live_asset`, which refuses the `:frame` suffix (`Invalid asset path`, code 3, no frame written). Original `StarInterfaceCursor.cpp:37-45` slices the 32×32 frame cell. Measured on the integrated build: `--title-run` on the real config exits 3 with `BloodBound: missing required title resource /cursors/cursors.png:pointer - Invalid asset path`.
- F2/F3: `p14_raster_tri`/`p14_frag` and `p14_gl_read_pixels` clone the whole `P14Gl` per pixel (~3.5 s per 160×80 frame unpatched).
- F4: `png_write` → `def_match_at` clones `prev` per input byte.

The `scripts/playable.mjs` title scenario revision 2 (`title.run`, `title.frames`) landed with the fix wave.

## Gates (blood 0.0.28, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P1bc` | 5/5 (81 s) |
| full suite | 708/708, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
| check-comments / `playable.mjs parts` | 0 findings |

After the wave: `p1b_img_load` slices the `path:frame` cell (32×32, bottom-up) through the `<base>.frames` chain, `p14_raster_tri` / `p14_gl_read_pixels` no longer clone `P14Gl` per pixel, and `png_write` no longer clones `prev` per byte (800×600 frame 1 541 ms, 792 476 B). Real `--title-run` at 800×600: `frames=9 saved=9 exit=0 state=Quit`, ~32 s end to end.
