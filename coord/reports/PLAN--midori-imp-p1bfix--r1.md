# P1b-fix — BLOO-57 — r1 (F1–F4 from P1b-2: cursor `path:frame`, P14 clones, png_write deflate)

Owner: BLOO-57 (particle-1). Wave: P1b-fix. Patches to existing `main.blood` blocks only;
ORC applies the replacements from `parts/impl1.blood` in place of the named functions and
appends `parts/tests1.blood` at the end of `main.blood`.

Verdict: **ready to apply** — `blood check` ok, full suite 716/716 failed=0 on the P1b-2 base
(snapshot md5 `1d2061878b65a1599d36d839435531a7`), 30/30 on the P1b+P1a4+P1bc+P1bfix subset on
the later `main.blood` (`fd8117f1029e4addab6863e815933fab`), 3/3 new `bloodbound.P1bfix` tests,
0 comment findings, `playable.mjs parts` ok, 0 new name collisions. The real-asset 800x600 title
session now renders with a 32x32 pointer cursor (`frames=9 saved=9 exit=0`).

## 1. Files

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/p1bfix/parts/impl1.blood` | 562 | replacement bodies: `def_len_sym`, `def_dist_sym`, `png_deflate_fixed`; `p14_raster_tri`, `p14_gl_read_pixels`; `p1b_frames_path`, `p1b_frames_alias`, `p1b_frames_grid_cell`, `p1b_frame_list_rect`, `p1b_frame_rect`, `p1b_slice_rgba`, `p1b_img_load` |
| `/tmp/midori/p1bfix/parts/tests1.blood` | 120 | 3 tests `bloodbound.P1bfix …` + 3 `p1bfix_*` helpers |

md5 `0529f9447db136ce5ace0c22623ba4cb` (impl1), `2afc51cf7e71ab5c1fd2d7f8d06662fa` (tests1).
Native: `C:\Users\freska\AppData\Local\Temp\midori\p1bfix\parts\{impl1,tests1}.blood`.
Probe (snapshot + parts): `/tmp/midori/p1bfix/probe/probe.blood`, 159 859 lines, md5
`64ad1735d89ff02380a2d08f43df096b`. The apply script that builds it from the snapshot is
`/tmp/midori/p1bfix/apply.py`.

### Replacement map (function text is identical in `main.blood` at md5 `1d206187…` and `fd8117f1…`)

Line ranges below are from `main.blood` md5 `73d9c0469d9199bded216367d3d79845` (same function
bodies; ORC should locate by function name, not by number).

| Old function | Lines | Action |
|---|---|---|
| `def_put` | 14052-14063 | delete (mutated accumulator replaced by inline bit writer) |
| `def_len_sym` | 14079-14089 | replace with impl1 |
| `def_dist_sym` | 14090-14100 | replace with impl1 |
| `def_hash3` | 14101-14104 | delete |
| `def_match_at` | 14101-14128 | delete |
| `png_deflate_fixed` | 14129-14179 | replace with impl1 |
| `p14_texel` | 154137-154148 | delete |
| `p14_frag` | 154150-154178 | delete |
| `p14_scissor_gate` | 154207-154211 | delete |
| `p14_raster_tri` | 154213-154262 | replace with impl1 |
| `p14_gl_read_pixels` | 154294-154313 | replace with impl1 |
| `p1b_img_load` | 155184-155207 | replace with impl1 |

Insert the six new `p1b_frames_*` / `p1b_frame_*` / `p1b_slice_rgba` helpers directly before
`p1b_img_load` (order as in impl1: `p1b_frames_path`, `p1b_frames_alias`,
`p1b_frames_grid_cell`, `p1b_frame_list_rect`, `p1b_frame_rect`, `p1b_slice_rgba`). Append
`tests1.blood` at the end of `main.blood` after P1bc.

`p1b_img_load` now carries `needs { std.sys.Host, Lua53 }`; its only caller `p1b_title_load`
already requires both. No other call sites exist.

## 2. What changed and why

### F1 (correctness) — cursor `"/cursors/cursors.png:pointer"`

Original `StarInterfaceCursor.cpp:37-45` reads the drawable as an asset path with an optional
`":frame"` sub-path; `StarAssets.cpp:1553-1586` resolves it through the image's frames
specification (`cursors/cursors.frames` merged with `cursors/cursors.frames.patch`:
`frameGrid size [32,32]`, base `dimensions [4,5]`, names `pointer` at column 2 row 0), and the
sub-image is taken with top-down rect coordinates flipped into the bottom-up `StarImage`
(`height - yMax`). `p1b_img_load` previously handed the whole string to `live_asset` →
`Invalid asset path`, exit code 3, no frame.

Now `p1b_img_load` splits `path` at the first `:`, loads the base PNG through `live_asset` +
`p14_png_rgba`, resolves the frame through `live_json_v2` on `<base minus extension>.frames`
(so the `.frames.patch` chain applies), handles `frameList` (4-int or two-pair rect, as
`jsonToRectI`), `aliases` chains and `frameGrid` (`begin`/`size`/`dimensions`, explicit `names`
rows with nulls, and the auto numeric naming when `names` is absent), slices the cell in
bottom-up row order and uploads a `w x h` texture. Errors keep the
`BloodBound: missing required title resource <path> - <reason>` shape, with the original's
`No such frame … in frames spec …` and `No associated frames file found for image '…' while
resolving image frame '…'` texts. Paths without `:` behave exactly as before.

### F2/F3 (performance) — P14 state clones per pixel

`p14_frag(g.clone(), tex.clone(), …)` cloned the whole `P14Gl` (framebuffer + every texture +
call tape) once per drawn pixel; `p14_gl_pixel(g.clone(), …)` did the same per readback pixel.
`p14_raster_tri` now reads the texture id/`rgba`/wrap, scissor, blend flag and fb width once per
triangle and writes fragments straight into its own clone; the scissor test is inline.
`p14_gl_read_pixels` copies the 4 bytes from `g.fb` directly (out-of-range pixels stay 0).
The fragment math, top-left fill rule, texel fetch and blend order are unchanged.
`p14_frag`, `p14_texel` and `p14_scissor_gate` have no callers left and are removed.

### F4 (performance) — `png_write` per-byte clones

`png_deflate_fixed` called `def_match_at(raw.clone(), head.clone(), prev.clone(), pos)` per
input byte; `prev` is `Vec<i64>` of the raw length (800x600 RGBA → 1 920 600 entries = 15.4 MB),
plus `raw` (1.9 MB) and `head` (256 KB) — ~17.8 MB copied per input byte. The match loop, the
hash, and the bit writer are now inline in `png_deflate_fixed` over one `raw.view_of()`.
After that the remaining cost was `def_len_sym`/`def_dist_sym`: each call built fresh
`Vec<u64>` base tables via `inf_len_base`/`inf_dist_base` inside a 29/30-step probe loop
(~60 allocations per match). Both now resolve the symbol and base from an inline threshold
chain. Deflate output is unchanged (see the 64x64 vector below).

## 3. Measurements (compiler 0.0.28, lock wrapper, real assets at 800x600)

| Item | Before | After |
|---|---|---|
| F1 real cursor load | `missing required title resource /cursors/cursors.png:pointer - Invalid asset path`, code 3, 0 frames | `cursor=32x32`, title loads, 9/9 frames |
| F2/F3 clone bytes per 800x600 frame | 610 000 fragment calls × ~4 MB state (fb 1 920 000 B + backdrop 1200x420 RGBA 2 016 000 B + textures/call tape) ≈ 2.4 TB copied | one `P14Gl` clone per triangle (~50/frame) ≈ 200 MB |
| F2/F3 5 P1bc tests @160x80 (P1b-2 measurement) | 92 s | 18.6 s |
| F2/F3 P1a2..P1bc 27 tests on probe | — | 11 s |
| F2/F3 real 800x600 title frame | — | load 4 197 ms, frame 2 949 ms |
| F2/F3 real 800x600 scripted session (9 frames) | — | 31 602 ms, `frames=9 saved=9 exit=0 ok=1` |
| F4 `png_write` 100x80 (n=32 080 raw B; prev 257 KB + raw 32 KB + head 256 KB ≈ 0.5 MB/byte) | 1 392 ms | — |
| F4 `png_write` 200x150 raw 120 600 B | extrapolated quadratic ≈ 20 s | 39 ms |
| F4 `png_write` 800x600 raw 1 920 600 B (≈17.8 MB/byte ≈ 34 TB) | did not finish in 120 s (P1b-2) | 1 541 ms, 792 476 B, deterministic |
| F4 output identity | 64x64 vector: len 6585, crc32 568444605 | identical (len 6585, crc32 568444605) |

Real-asset run (probe, `bloodbound.P1bfixreal`, files under `/tmp/midori/p1bfix/real_out/`):
`events.log` carries `hover singleplayer`, `press singleplayer`, `activate singleplayer`,
`state SinglePlayerSelectCharacter`, `title_back`, `activate quit`, `state Quit`, `diff 9 none`,
`Application: stopped gracefully`; frames are 1 920 813 B stored PNGs, the cursor sprite is
the 32x32 pointer cell.

## 4. Tests (`bloodbound.P1bfix …`)

1. `cursor frame slice by name and alias` — synthetic sheet 64x64 with four 32x32 cells
   (a=(10,20,30), b=(110,20,30), c=(10,120,30), d=(110,120,30)), frames spec
   `frameGrid size [32,32], dimensions [2,2], names [[a,b],[c,d]]`, `aliases {ptr: b}`:
   `defaultCursor` image `"/cursors/cursors.png:ptr"` loads `cursor.w/h == 32`, the uploaded
   texture holds the `b` cell (`rgba[0] = 110,20,30,255`, last pixel same); `p1b_frame_rect`
   gives `b` → (32,0), `d` → (32,32), alias `ptr` → (32,0), `zz` → false with
   `No such frame zz in frames spec /cursors/cursors.frames`; `p1b_img_load` on `:zz` refuses
   with `ok=false` and the same text.
2. `frame slice keeps bottom-up rows and frameList rects` — 2x2 bottom-up buffer painted
   1/2/3/4: top-left rect returns 3, bottom-right returns 2, full slice keeps row order and
   rejects a 2-wide rect at x=1; `frameList` rects accept `[x0,y0,x1,y1]` and
   `[[x0,y0],[x1,y1]]`, an empty rect yields width 0.
3. `png write deflate vector and 800x600 scale` — 64x64 pattern output is the pre-fix vector
   (len 6585, crc32 568444605); 800x600 pattern writes 792 476 B, is deterministic across two
   calls and finishes under 30 s (measured 1.5 s).

## 5. Gates (probe, lock wrapper, compiler 0.0.28)

```bash
cd /tmp/midori/p1bfix/probe
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "D:/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" check probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "D:/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" test --engine native probe.blood
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` (exit 0) |
| full suite on P1b-2 snapshot base (`1d206187…`) | `listed=0 picked=716 executed=716 passed=716 failed=0 skipped=0 refused=0`, 288 s |
| `-k 'bloodbound.P1'` on later main (`fd8117f1…`) | `picked=30 executed=30 passed=30 failed=0` (27 existing + 3 new) |
| `-k 'M07'` (deflate/png vectors) | `picked=17 executed=17 passed=17 failed=0` |
| `bun scripts/check-comments.mjs <both parts>` | 0 findings (exit 0) |
| `bun scripts/playable.mjs parts <both parts>` | `ok` for both (exit 0) |
| name collisions (`p1bfix_`/`P1bfix` in `main.blood`) | 0 new (only `P1b…`/`p1b_…` prefixes reused) |

Reproduce: `python3 /tmp/midori/p1bfix/apply.py` (reads `main_snapshot.blood`, writes
`probe/probe.blood` with the replacements and tests1 appended); or apply §1 by hand.

## 6. Deferred / Injected / Divergences

- **Deferred**: `png_read`/inflate is still slow on large deflate streams (400x300 compressed
  bytes decoded in 110 s during measurement); untouched here because F4 is the write path and
  the title loads PNGs through `apng_decode`. The P1b-2 title-frame writer still has the
  stored-block path; with F4 fixed `png_write` is usable but the scripted session still saves
  stored PNGs (unchanged).
- **Divergence**: none new. Frame resolution implements `frameList`, alias chains, `frameGrid`
  with explicit names or auto numeric names and `begin`; cursor `scale` from the cursor config
  stays unmodelled (P1b title has no scale factor).
- **Injected**: none; the tests use the existing synthetic asset dirs and the real pak/opensb
  check is skipped when they are missing.

## 7. Next step

- ORC: replace the functions in §1 with `parts/impl1.blood` (insert the six helpers before
  `p1b_img_load`), append `parts/tests1.blood`, run check + full suite + `playable.mjs title`.
