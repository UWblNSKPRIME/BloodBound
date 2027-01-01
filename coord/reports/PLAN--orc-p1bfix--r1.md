# PLAN — orc P1b fix wave — r1 (F1–F4 applied, title scenario revision 2)

**Applied** to `main.blood` per `coord/reports/PLAN--midori-imp-p1bfix--r1.md`: deleted `def_put`, `def_hash3`, `def_match_at`, `p14_texel`, `p14_frag`, `p14_scissor_gate`; replaced `def_len_sym`, `def_dist_sym`, `png_deflate_fixed`, `p14_raster_tri`, `p14_gl_read_pixels`, `p1b_img_load`; inserted the six `p1b_frames_*`/`p1b_frame_*`/`p1b_slice_rgba` helpers before `p1b_img_load`; appended `tests1.blood` (3 blocks `bloodbound.P1bfix`). Block located by function name, not by line number.

**Harness**: `scripts/playable.mjs` title scenario revision 2 — `title.run` (`--title-run <runDir>/title`, regex `BloodBound: title session frames=9 saved=9 exit=0 state=Quit`) and `title.frames` (kind `frames`, no process: 9 PNG 800×600, signature/IHDR, `000`≠`001`, `008`=`007`, frame 1/2 crc, `diff 2` box bounds, `diff 3`, `diff 9 none`, journal lines). Check args may now be a function of `runDir`.

**Measured on the integrated build** (dummy drivers): `./bloodbound.exe --title-run <dir> --workshop …` → `frames=9 saved=9 exit=0 state=Quit`, 32 s, 9 PNG 1 920 813 B each; `playable.mjs title` run `20270101T131341Z-42` — 5/5 checks, `title.run` 23 s.

**Gates**: check ok; `bloodbound.P1bfix` 3/3; `bloodbound.P1bc` 5/5; full **730/730** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`; check-comments 0 on `main.blood`; `playable.mjs parts` ok.

**Note**: the first gate attempt hit `No space left on device` on `D:` (cache write, 728 tests refused); the retry on the same tree passed. `D:` is at 99% — worth freeing before the next waves.

**Next**: P3b-1 control/camera and P3b-2 sector border; BLOO-62 limits/log writers/lock.
