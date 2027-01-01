# P1b-2 — BLOO-52 — r1 (title screen on the P1a-3 window loop; PNG frames + events.log)

Owner: BLOO-52 (particle-1). Wave: P1b-2. Draft parts only; ORC appends them to `main.blood`
and wires the CLI + harness described in §2 and §6.
Verdict: **draft ready at the test window** — `blood check` ok, targeted `bloodbound.P1bc` 5/5,
0 name collisions, 0 comment findings. Running the scripted session at the real 800x600 window
with the real resources needs four small `main.blood` changes (§5): one correctness
(cursor `:frame` suffix) and three performance (per-pixel state clones in the P14 model and the
E218 deflate). My parts need no change for them; measured numbers are in §5.

## 1. What / where

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/p1bc/parts/impl1.blood` | 396 | prefix `p1bc_`/`P1bc`/`P1BC_`: 5 structs, 30 fns — title session state over `P13Loop`, one loop frame step (p13 events → `p1b_title_event` → `p1b_title_frame` → PNG), scripted input, pixel diff box, stored-block PNG saver, loop-scene frame through `p13_render_to_rd` |
| `/tmp/midori/p1bc/parts/tests1.blood` | 248 | 5 tests `bloodbound.P1bc ...` + 2 `p1bc_test_*` helpers |

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`
(probe = `main.blood` 156 097 lines @`4e213f9` + parts = 156 675 lines). Native paths:
`C:\Users\freska\AppData\Local\Temp\midori\p1bc\parts\{impl1,tests1}.blood`
(md5 `957681a18edc5881711da96c2a357bfe`, `014f90fc8df809da5152ae0bbd3ee2a5`).

Sources read: P1a-3 loop `main.blood:153188-153495` (`p13_process_events`, `p13_run_frame`,
`p13_teardown`, `p13_exit_code`, `p13_render_to_rd`), P1a-4 `p14_render_tape`
`main.blood:154414`, `p14_gl_read_pixels:154285`, `p14_raster_tri:154204`, P1b title
`main.blood:154859-156096` (`p1b_title_load:155226`, `p1b_title_event:155508`,
`p1b_title_frame:155551`, `p1b_save_log:155657`), CLI entry `main.blood:6670-6677,64289-64360`,
`scripts/playable.mjs:47-59,111-153`.

### Session model (`P1bcState` = `P1bTitle` + `P13Loop`)

`p1bc_step` = one iteration of the window loop: `p13_run_frame` (SDL-shaped `P13Ev` batch →
`p13_process_events` → `InputEv`, update ticks, render, swap) → every `InputEv` appended to
`s.win.input_log` in this frame is fed to `p1b_title_event` in order → `p1b_title_frame` →
`P1bFrame` (pixels, digest) → when `p1b_title_finished` the loop's `quit_requested` is set, so
the next `p13_run_frame` logs `Application: quit requested` / `quitting...` and stops
(`p13_exit_code` 0); `p13_teardown` releases the resources at the end.

`p1bc_run_loop(state, adapter, dir, save, max_frames) -> P1bcOut { ok, code, msg, frames, saved,
files, log, exit_code }` is the driver used by the session and by the tests.
`p1bc_title_session(assets, w, h, seconds, dir)` = `p1b_title_load` (refusals `P1B_EXIT_CONFIG`
2 / `P1B_EXIT_RESOURCE` 3 are returned before any directory or file is created) → `make_dir_all
<dir>/frames` → scripted adapter → `p1bc_run_loop`.

### Scripted title session (`p1bc_script`, 9 loop frames, 800x600 or any w/h)

Button centres come from the loaded title geometry (`p1b_button_rect`, so the script follows the
real `title.config` offsets), SDL y is top-down while the title model is bottom-up
(`processEvents` 1074-1160).

| loop frame | P13 events | title frame | saved file | journal |
|---|---|---|---|---|
| 0 | — | 1 Main | `frames/000-main.png` | `frame 1 Main <crc>` |
| 1 | mouse move → singleplayer centre | 2 Main (hover) | `frames/001-main.png` | `hover singleplayer`, `diff 2 (box)` |
| 2 | mouse down | 3 Main (pressed, (1,-1)) | `frames/002-main.png` | `press singleplayer`, `diff 3 (box)` |
| 3 | mouse up | 4 SinglePlayerSelectCharacter | `frames/003-single-select.png` | `activate singleplayer`, `state SinglePlayerSelectCharacter`, `diff 4 (box)` |
| 4 | Esc down + up | 5 Main | `frames/004-main.png` | `title_back`, `state Main`, `diff 5 (box)` |
| 5 | mouse move → quit centre | 6 Main (hover quit) | `frames/005-main.png` | `hover quit`, `diff 6 (box)` |
| 6 | mouse down | 7 Main (pressed quit) | `frames/006-main.png` | `press quit`, `diff 7 (box)` |
| 7 | mouse up | 8 Quit | `frames/007-quit.png` | `activate quit`, `state Quit`, `diff 8 (box)` |
| 8 | — (loop quits) | 9 Quit (same pixels) | `frames/008-quit.png` | `diff 9 none`, `Application: quit requested/quitting.../shutdown.../stopped gracefully` |

`events.log` = the title journal (`t.log`: `input …`, hover/press/activate/state/focus lines,
`frame N <State> <crc32>`) followed by the loop log (`Application: …`); written with
`p1b_save_log(dir/events.log, …)`. PNGs are written by `p1bc_save_frame` /
`p1bc_png_stored` — a valid PNG with stored (uncompressed) deflate blocks through E218
`png_zlib_store`, rows flipped upright like `png_write` (1 920 813 B per 800x600 frame). This is
O(w·h): `png_write` does not finish on an 800x600 frame (§5 F4).

## 2. What ORC must wire in `main.blood` (CLI)

1. `live_args` (main.blood:64289): add a value option `--title-run DIR` (sets `title_dir`,
   parsed like `--json`; it must not set `check`), and append one help line
   `  --title-run DIR        run the scripted title session and save frames + events.log`.
2. After `live_open` + the `[k] source` listing and the `base`/`opensb_base` check, before the
   default `live_json` title lookup:
   ```blood
   if title_dir != "" {
       let r = p1bc_title_session(assets.clone(), 800i64, 600i64, seconds.clone(), title_dir.clone())
       std.sys.Stdio.write_out(r.msg.clone())?
       std.sys.Stdio.write_out("\n".clone())?
       e218c_live_close(assets)
       return r.exit_code
   }
   ```
   (`p1bc_title_session` is `priv`, needs `{ std.sys.Host, std.sys.Fs, Lua53 }`; `live_args`
   already holds `Host`/`Lua53` and uses `std.sys.Fs`.) The stdout line is
   `BloodBound: title session frames=9 saved=9 exit=0 state=Quit dir=<dir>`; exit code 0 on
   success, 2 config, 3 resource, 4 I/O.
3. `main()` needs no change: args are non-empty, so `live_args` handles `--title-run`.
   No `package.blood` / C shim change: the session uses only the P14 software framebuffer.

## 3. Tests (`bloodbound.P1bc …`) and independent vectors

Synthetic asset dirs from P1b (`p1b_test_mkassets`, real patch chain, real PNG decode), 160x80
window, `@timeout(ms: 180000)` on each block because the unpatched P14 raster costs ~3.5 s per
frame at 160x80 (§5 F2/F3).

1. `title session saves frames and events log` — full scripted session at 160x80: 9 frames
   saved with the names above, `events.log` holds every journal line of the table; the PNGs
   decode back through `apng_decode` to 160x80 with the P1b hand-computed vectors: base button
   (12,52)=(40,80,120,255), hover (5,51)=(200,200,200,255), pressed left edge
   (4,50)=(128,0,0,191), back button in character select (12,16)=(70,70,70,255); caption pixel
   (30,6) white; `diff 2 (`/`diff 3 (` present, `diff 9 none`, `Application: quit requested`,
   `quitting…`, `shutdown…`, `stopped gracefully`.
2. `frames before and after input differ in the expected region` — steps the loop by hand
   and asserts the diff boxes against geometry recomputed from the title state:
   - loop scene frame at index 0 through `p13_render_to_rd` + `p14_render_tape`: (0,0) =
     (20,20,20,255) (rect colour 1 × 20) while the title frame at the same loop index is
     (128,0,0,191) (`skyBackdropDarken` [255,0,0,128] over the black clear) — the title replaces
     the loop scene through the same E12r/P14 seam;
   - hover: diff box ⊆ singleplayer button rect ∪ cursor rect before ∪ cursor rect after, and
     inside the window;
   - press: diff box ⊆ button rect ∪ button rect shifted by `buttonPressedOffset` (1,-1);
   - release: state `SinglePlayerSelectCharacter`, diff box inside the `back` button rect;
   - a frame with no input after it: `p1bc_pixels_diff` = `.None`; `inputs` counts 0 and 1.
3. `keyboard input through the p13 seam exits zero` — `P13_SDLK_DOWN` → focus singleplayer,
   `RETURN` → character select, `ESCAPE` → `title_back` Main, `UP` → focus quit, `RETURN` →
   `activate quit` / `state Quit`, 7 loop frames, `p13_exit_code` 0, loop log lines present.
4. `missing resource and config are refused before the loop` — logo removed: code 3 with
   `/interface/title/logo.png`, 0 frames, no `events.log`, no `frames/` directory; `title.config`
   removed: code 2 with `No such asset '/interface/windowconfig/title.config'`.
5. `run without quit ends with exit one` — 2 loop frames, no input: `ok=false`, `code=1`,
   `exit_code=1`, `diff 2 none`, teardown still logs `shutdown…`/`stopped gracefully`.

## 4. Commands and counts (probe, lock wrapper, compiler 0.0.28)

Probe `/tmp/midori/p1bc/probe/`: `probe.blood` = `main.blood` @`4e213f9` + impl1 + tests1
(156 675 lines), `package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from the repo.

```bash
cd /tmp/midori/p1bc/probe
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "D:/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" check probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "D:/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" test --engine native probe.blood -k 'bloodbound.P1bc'
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` (exit 0) |
| targeted `-k 'bloodbound.P1bc'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` (exit 0, 92 s wall incl. ~8 s harness) |
| collision scan `grep -cE "p1bc_\|P1bc\|P1BC" main.blood` | 0 |
| `bun scripts/check-comments.mjs` on both parts | 0 findings (exit 0) |
| `bun scripts/playable.mjs parts <impl1> <tests1>` | `ok` for both (exit 0) |
| full suite / lint / release build | not run (optional for a draft) |

Reproduce: `cp main.blood probe.blood && cat parts/impl1.blood parts/tests1.blood >> probe.blood`.

## 5. Blockers measured on the real-resource 800x600 session (all in `main.blood` / P1b)

Probe `/tmp/midori/p1bc/probe_fast/` = same parts + the four patches below; real assets
`packed.pak` + `OpenStarbound/assets/opensb` at 800x600.

- **F1 (correctness, blocks the real session)** — `p1b_title_load` loads the cursor image
  string verbatim (`main.blood:155268` → `p1b_img_load:155175`). The real config chain gives
  `defaultCursor` `/cursors/pointer.cursor` → `"image": "/cursors/cursors.png:pointer"`;
  `live_asset` refuses the `:frame` suffix:
  `BloodBound: missing required title resource /cursors/cursors.png:pointer - Invalid asset path`
  (code 3, no frame rendered). Original `StarInterfaceCursor.cpp:37-45`: the sub-image size and
  drawable come from that frame (`/cursors/cursors.frames.patch`: `frameGrid size [32,32]`).
  Minimal fix: split at `:` before `live_asset`, slice the frame cell (32x32) into
  `P1bTitle.cursor`; until sliced, drawing the sheet from its origin is the divergence (the
  probe's frame shows the whole 8x8 sheet in the corner).
- **F2 (performance)** — `p14_raster_tri` (main.blood:154204) calls
  `p14_frag(g.clone(), tex.clone(), …)` (154245) once per drawn pixel; `p14_frag` (154141) and
  `p14_gl_pixel` clone the whole `P14Gl` — framebuffer + every uploaded texture + the GL call
  tape that grows every frame. With the real 1200x420 backdrop the state is ~5 MB per clone,
  ~480 000 clones per 800x600 frame. Patch: hoist the bound texture data and the scissor into
  locals and write into one `let fb = g.fb.clone()` per triangle (pixel-identical: all 5 P1bc
  tests and their pixel vectors pass unchanged after the patch).
- **F3 (performance)** — `p14_gl_read_pixels` (main.blood:154285) calls
  `p14_gl_pixel(g.clone(), …)` per pixel; patch: copy the 4 bytes from `g.fb` directly.
- **F4 (performance)** — `png_write` (main.blood:10798) → `png_deflate_fixed` (14129) calls
  `def_match_at(raw.clone(), head.clone(), prev.clone(), pos)` per input byte, cloning `prev`
  (n = w·h·4 = 1.92 MB) each time → O(n²). `png_write` of one 800x600 frame did not finish in
  120 s (case timeout). My parts avoid it (`p1bc_png_stored`, §1); fixing `def_match_at` to
  take the buffers by reference would also shrink the frames.

Measured (same probe, compiler 0.0.28):

| Setup | Result |
|---|---|
| unpatched `main.blood`, 5 P1bc tests at 160x80 | 5/5, 92 s wall (~3.5 s/frame) |
| F2+F3 patched, 5 P1bc tests at 160x80 | 5/5, 18.6 s wall |
| F1+F2+F3 patched, real assets 800x600 `p1bc_title_session` | `frames=9 saved=9 exit=0 state=Quit`, 20 873 ms (load 2 878 ms, frame 1 888 ms) |
| F1+F2+F3 patched, journal of the real session | 896 B: `hover singleplayer`, `press singleplayer`, `activate singleplayer`, `state SinglePlayerSelectCharacter`, `title_back`, `hover quit`, `activate quit`, `state Quit`, `diff 2 (0,0)-(207,121)`, `diff 9 none`, `Application: stopped gracefully` |
| unpatched `png_write` on one 800x600 frame | timeout 120 s (F4) |

Real frames from that run: `~/.capy/artifacts/captain-midori/renders/BLOO-52/000-main.png`,
`001-main.png`, `003-single-select.png`.

## 6. `scripts/playable.mjs` changes (title scenario, revision 2)

`title` keeps its three entry checks; add two checks after them. Both run on the seam: with
`SDL_VIDEODRIVER=dummy`/`SDL_AUDIODRIVER=dummy` (already in `HEADLESS_ENV`) no window and no
sound appear on the owner's desktop.

1. `title.run` — `{ id: "title.run", kind: "exe", args: ["--title-run", path.join(runDir, "title"), "--workshop", WORKSHOP], expect: /BloodBound: title session frames=9 saved=9 exit=0 state=Quit/ }`
   (pass rule already in `runCheck`: exit 0 + the regex; timeout default 45 min is far above
   the ~25 s with F1–F3). The scenario is expected to return: exit code 0, the summary line
   above, `<runDir>/title/events.log`, `<runDir>/title/frames/000-main.png … 008-quit.png`
   (9 PNGs, 800x600).
2. `title.frames` — a small `kind: "frames"` check (new branch in `runCheck`, no process): read
   `<runDir>/title/events.log` and `<runDir>/title/frames/*.png` and require:
   - 9 files, each starting with the 8-byte PNG signature, IHDR width/height = 800/600
     (bytes 16..24 big-endian), sha256 recorded in `result.frames`;
   - **two frames before and after input differ**: `frame 1 Main <crc>` and `frame 2 Main <crc>`
     in the log differ (and `000-main.png` sha256 ≠ `001-main.png` sha256), while the log also
     carries `diff 2 (x0,y0)-(x1,y1)`, `diff 3 (`, `diff 9 none`; parse the diff boxes and
     require `x1 - x0 < 800 && y1 - y0 < 600` (differs in the expected area, not the whole
     window) and `x1 > 0 && y1 > 0` (non-empty);
   - the log contains `hover singleplayer`, `press singleplayer`, `activate singleplayer`,
     `state SinglePlayerSelectCharacter`, `title_back`, `activate quit`, `state Quit`,
     `Application: quit requested`, `Application: stopped gracefully`;
   - `frames/008-quit.png` sha256 = `frames/007-quit.png` sha256 (the quit frame is a repeat).
   Fail → check FAIL with the missing item in `actual`.

No change is needed for `entry.noargs` / `entry.help` / `entry.preview`.

## 7. Deferred / Injected / Divergences

- **Injected**: scripted `P13Ev` batches (mouse move/down/up, Esc) instead of live SDL events;
  the P14 software framebuffer instead of a GL context; stored-block PNG instead of zlib
  deflate (F4).
- **Deferred**: the live windowed loop (`p1a2_windowed_launch` + real SDL3 input → `P13Ev`,
  real GL upload of the title frame through `P14GlApi`/`p14_live_frame`, `P14_LIVE_GL=1`) — the
  scripted session drives the same `p13_run_frame`, so the live path adds only the SDL/GL
  adapter; the cursor frame slice (F1); the P14/E218 performance fixes (F2–F4); title music and
  sounds (P7/P8); the real `charselection.config` pane (P1b).
- **Divergence**: the loop's own model scene (`p13_scene_rects`) is not drawn while the title
  is active — the title frame replaces it for the same loop index; the session PNGs are
  uncompressed (1.92 MB per 800x600 frame); the real frame shows the P1b bitmap caption/hint
  overlapping the lower button row (already in `wiki/m25d-title-screen.md`).

## 8. Next step

- ORC: apply F1–F3 (F4 optional) in `main.blood`, append both parts, wire `--title-run` (§2),
  update `scripts/playable.mjs` (§6), run check + full suite + `playable.mjs title`.
- Next wave: the live SDL3 window loop feeding the same `p1bc_step` (owner-run
  `P14_LIVE_GL=1`), then the cursor frame slice and the real character-select pane.
