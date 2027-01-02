# Perf-2 — midori-ver-drafts — r1 (bounded GL tape, in-place `P14Gl` / title frame / sector fill)

**Verdict: ACCEPT.** Commit `a00ac86` (parent `c685fc9`, `main.blood` 173,901 lines, LF SHA-256 `240a537c…`, diff 552/73). The 13 replaced functions and the 22 `pf2_*` definitions are behaviour-preserving against the old value functions on the paths that are used; my three independent equivalence tests pass on the committed blob (stateful title sequence, scripted GL op sequence, tape bound), and the author's `bloodbound.Perf2` 4/4 plus the full suite pass.

## State verified

- Commit `a00ac86` (`perf: bounded GL tape and clone-free P14Gl/tile paths (Perf-2)`); also contained in its child `494f43b` (HEAD at check time, 174,473 lines).
- Scope read from the diff: `wly_add_layer_weighting`, `wly_get_weighting`, `wlt_biome_at`, `wlt_selector_get`, `wlt_get_block_info`, `p3t_hue_material`, `p3t_hue_mod`, `p3t_prepare_tile`, `p3t_fill_rect`, `p3t_fill_sector`, `p3t_grid_tile`, `p14_gl_call`, `p1bc_run_loop` (replaced) + `pf2_tape_push`, `pf2_tex_index`, `pf2_gl_clear_color`, `pf2_gl_clear`, `pf2_gl_set_scissor`, `pf2_gl_clear_scissor`, `pf2_gl_bind_texture`, `pf2_tex_byte`, `pf2_raster_tri`, `pf2_gl_draw_quad`, `pf2_gl_draw_tri`, `pf2_draw_rd_quad`, `pf2_draw_rd_tri`, `pf2_draw_rd_poly`, `pf2_render_tape`, `pf2_gl_read_pixels`, `Pf2Frame`, `pf2_title_frame_mut`, `pf2_frame_png`, `pf2_save_frame`, `Pf2Step`, `pf2_p1bc_step` (new) + 4 `bloodbound.Perf2` tests. The old value API (`p14_gl_*`, `p1b_title_frame`, `p1bc_step`) is kept.

## What I checked and what I ran

| Gate | Result |
|---|---|
| `test --engine native probe_p5b2m -k 'bloodbound.P5b' -k 'bloodbound.Perf' -k 'bloodbound.P1bc'` (blob at `494f43b`, includes Perf-2) | `picked=20 executed=20 passed=20 failed=0`, Perf 9 (incl. Perf2 4), P1bc 5, P5b 6 |
| full suite on the same blob (solo) | `picked=806 executed=806 passed=806 failed=0`, 89.5 s |
| my `bloodbound.Perf2verify` (3 tests, probe = blob `494f43b` + tests, `check` ok) | `picked=3 executed=3 passed=3 failed=0` |

### Read: equivalence of the replaced functions

- **Call tape bound** (`pf2_tape_push`): when `g.calls.len() >= 512`, 64 oldest entries are removed before the push, so the tape holds 448..512 of the newest calls; `p14_gl_call` now clones once and returns the local (`let g = g0.clone(); pf2_tape_push(mut g, …); g`). `p14_gl_call_count` / `p14_gl_call_first` keep their meaning over the retained window. `p14_gl_upload_rgba`/`p14_gl_upload_existing` still push their 8 calls directly (unbounded), which is fine — they do not go through the tape bound.
- **In-place GL cores** (`pf2_gl_clear_color`, `pf2_gl_clear`, `pf2_gl_set_scissor`, `pf2_gl_clear_scissor`, `pf2_gl_bind_texture`, `pf2_gl_draw_quad`, `pf2_gl_draw_tri`, `pf2_gl_read_pixels`): statement-for-statement the old bodies with `mut g` instead of clone-and-return; the same calls are pushed in the same order with the same arguments; `pf2_gl_draw_quad`/`_tri` look the bound texture up with `pf2_tex_index(g, g.bound_tex)` (the old `p14_bound_tex` did `p14_tex_index(g.textures, g.bound_tex)`).
- **`pf2_raster_tri` vs `p14_raster_tri`**: edge orientation, `area2 == 0` early out, clamp of the bounding box, barycentric weights, colour interpolation, texture lookup (`twrap == P14_GL_REPEAT` wrap vs clamp, `tix + 3 < tlen` guard, zero-fill beyond the texture), `ta > 0` gate, blend (`sr*sa + dr*inv`, alpha `sa*sa + da*inv`) and non-blend write are the old text unchanged; the only change is reading texels by `(ti, index)` from `g.textures` (`pf2_tex_byte`) instead of a copied `trgba`. `has_tex = ti >= 0` equals the old `tex is .Some`.
- **`pf2_draw_rd_quad`/`_tri`/`_poly` and `pf2_render_tape`**: same texture bind (quad texture else `P14_WHITE_TEX_ID`), same vertex transform, same fan triangulation for polygons, same scissor/clear ordering per batch.
- **`pf2_title_frame_mut` vs `p1b_title_frame`**: same renderer build (dark quad, backdrops via `p1b_backdrop_rect`, visible buttons with press offset/lit texture, pane in non-main states, caption and hint text, cursor), then `pf2_gl_clear_color(0,0,0,255)` → `pf2_gl_clear` → `pf2_render_tape(flushed)` → `pf2_gl_read_pixels(w,h)`; digest via `p14_bytes_digest`; `t.frame_no += 1` and the same `frame N <state> <hex>` log line. The frame type carries no `P14Gl`, so nothing in a saved frame can alias `t.gl`.
- **`pf2_p1bc_step` vs `p1bc_step`**: identical body (`p13_run_frame`, input log loop over `p1b_title_event`, frame, `p1b_title_finished` → `quit_requested`), mutating one state owner. `p1bc_run_loop` drives it in place; `pf2_save_frame` writes the same `StarImage{pf: 1}` PNG through `png_write`.
- **Sector fill**: `p3t_fill_rect` now creates the sector chunk in place (`p3t_chunk_new`) instead of copying the whole grid per sector, and writes `p3t_prepare_tile` into `g.chunks[ci].tiles[p3t_chunk_index(lx, ly)]` instead of `set_tile` (which copied the chunk per tile); `p3t_grid_tile` reads `g.chunks[idx].tiles[...]` without cloning the chunk; the dropped `.clone()` arguments in `wly_*`/`wlt_*`/`p3t_hue_*`/`p3t_prepare_tile` are value parameters in Blood, so the arithmetic is the same.

### My independent tests (`/tmp/midori/ver-drafts/r4/probe_perf2_i`)

1. `bloodbound.Perf2verify title frame equals value frame across a stateful sequence` — title 40×24 with a 2×2 backdrop texture, a `start` button (base tex 7, hover tex 8) and a second 2×2 texture, gl from `p14_gl_init` + uploads. Frame 1 (idle) via `p1b_title_frame` vs `pf2_title_frame_mut`: full pixel vectors equal, digest/w/h equal. Then a mouse-move event at the button (hover): hover key equal in both, pixels and digest equal and different from frame 1. Then mouse down + up (activation → state change): same state, equal pixels and digest, equal `frame_no`, equal log lines, equal tape length.
2. `bloodbound.Perf2verify in-place gl ops equal the value ops` — `p14_gl_init(8,8)` → clear color, clear, upload 2×2, set scissor, draw textured quad, clear scissor, bind texture, draw quad, read pixels; the value chain (`p14_gl_*`) and the in-place chain (`pf2_gl_*`) give identical 8×8 pixel buffers, identical tape entries (name, a, b, c, d in the same order, 49 calls each), equal `draws`/`verts`/`reads`.
3. `bloodbound.Perf2verify tape bound keeps the newest calls and counts them` — 700 `pf2_gl_clear_color` calls leave 448..512 entries, `p14_gl_call_count(g, "glClearColor")` equals the retained length, a fresh gl with one `pf2_gl_clear` counts 1.

Two failures I hit first were bugs in my own test (a value-typed `p14_gl_read_pixels` result not assigned back, and base/hover textures identical so hover changed nothing); after fixing the tests all three pass.

## Notes (non-blocking)

- Divergence as declared: the tape keeps the newest 512 calls instead of every call. A single frame or scenario that issues more than 512 calls would make `p14_gl_call_count`/`p14_gl_call_first` see only the tail; nothing in the suite or the title frame path reaches that (a bare 24×16 frame stays well under it), but a stress frame with many primitives would.
- `p14_gl_upload_rgba`/`p14_gl_upload_existing` still push into `g.calls` without the bound (an unbounded push path remains if textures were re-uploaded every frame).
- `p3t_grid_set_tile` (still chunk-copying) is left for the tests; only the fill and tile-read paths changed.
- No after-bench numbers were taken (outside this task, per the Captain).
- Not re-run by me: lint, release build, preview, check-comments; the other `playable.mjs` scenarios.
