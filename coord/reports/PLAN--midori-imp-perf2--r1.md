# PLAN — perf-2 — r1: P14Gl call tape / per-call clones, sector fill clones

Owner thread: BLOO-63 (particle-1), wave `perf2`. Parts only; ORC applies the replacements and
appends the new functions. **Status: gates green on the parts (check ok, Perf2 4/4, check-comments 0, playable ok); the
after-bench is pending** — the release build of the bench source (165 333 lines, fresh content)
runs >90 min on this machine under the shared load. Nothing in `main.blood`, `coord/` (except this
file), `wiki/` or git was modified by me.

## 1. Files

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/perf2/parts/impl1.blood` | 808 | 13 replacement bodies + 22 new `pf2_*`/`Pf2*` definitions |
| `/tmp/midori/perf2/parts/tests1.blood` | 67 | 4 tests `bloodbound.Perf2 …` |
| `/tmp/midori/perf2/apply.mjs` | — | applies parts by name onto a `main.blood` copy (`APPLYBASE=<file> node apply.mjs out.blood impl1.blood`) |
| `/tmp/midori/perf2/bench/micro.blood` | — | scratch attribution + digest probe (`--micro digest|inner|parts`) |
| `/tmp/midori/perf2/bench/scenes_after.blood` | — | perf-ring scenes with the title/panel frame calls on `pf2_title_frame_mut` |
| `/tmp/midori/perf2/bench/analyze.mjs` | — | p50 / p99 / max / count(>2×warm p50) per rep from `series` lines |
| `/tmp/midori/perf2/bench/runs/before-*.log` | — | before runs (title 5×120, sector 5×60, 320×180) |

Native paths: `C:\Users\freska\AppData\Local\Temp\midori\perf2\...`.

### Replacement map (ORC: locate by name, replace the whole item)

Replaced in `main.blood` — `wly_get_weighting`, `wly_add_layer_weighting`, `wlt_biome_at`,
`wlt_selector_get`, `wlt_get_block_info`, `p3t_hue_material`, `p3t_hue_mod`, `p3t_prepare_tile`,
`p3t_fill_rect`, `p3t_fill_sector`, `p3t_grid_tile`, `p14_gl_call`, `p1bc_run_loop`.
Appended at the end: `pf2_tape_push`, `pf2_tex_index`, `pf2_gl_clear_color`, `pf2_gl_clear`,
`pf2_gl_set_scissor`, `pf2_gl_clear_scissor`, `pf2_gl_bind_texture`, `pf2_tex_byte`,
`pf2_raster_tri`, `pf2_gl_draw_quad`, `pf2_gl_draw_tri`, `pf2_draw_rd_quad`, `pf2_draw_rd_tri`,
`pf2_draw_rd_poly`, `pf2_render_tape`, `pf2_gl_read_pixels`, `Pf2Frame`, `pf2_title_frame_mut`,
`pf2_frame_png`, `pf2_save_frame`, `Pf2Step`, `pf2_p1bc_step`; then `tests1.blood`.

The old value-style `p14_gl_*`, `p1b_title_frame`, `p1bc_step` stay (used by the existing tests).

## 2. Tail 1 — P14Gl (title 48→496 ms ramp over 120 frames)

Originals: `p14_gl_call` `main.blood:154010` (two deep `P14Gl` clones per recorded call: fb, textures,
the whole call list), `p1b_title_frame` `main.blood:155862` (`t0.clone()` per frame, `t.gl = read.0`,
`P1bFrame{gl}` copy), `p1bc_step` `main.blood:159364` (`s0.clone()` + `step.0.clone()` per frame),
`p14_raster_tri` `main.blood:154243` (takes `Option<P14Tex>` by value: clones the texture RGBA per
draw) and `p14_tex_index` `main.blood:154107` (clones each `P14Tex` to compare `.id`).

Changes:
- `p14_gl_call` clones once and returns the local; the tape is bounded: `pf2_tape_push` keeps the
  newest 512 entries and drops 64 at a time when full (512×~80 B, no O(n²) growth across frames).
  `p14_gl_call_count` / `p14_gl_call_first` keep their meaning over the retained window.
- In-place cores `pf2_*` operate on `mut g: P14Gl`: clear/clear_color, scissor on/off, bind texture,
  draw quad/tri, `pf2_raster_tri(mut g, ti: i64, …)` addressed by texture index (no texture copy; texel
  read via `pf2_tex_byte`), `pf2_draw_rd_*`, `pf2_render_tape`, `pf2_gl_read_pixels`. Pixel arithmetic
  is the original text, unchanged.
- `pf2_title_frame_mut(mut t: P1bTitle) -> Pf2Frame {pixels, w, h, digest}` mutates `t.gl` in place and
  does not put a `P14Gl` into the frame; `pf2_p1bc_step(mut s: P1bcState, …)` + the replaced
  `p1bc_run_loop` drive the loop with one state owner (no per-frame `P1bTitle`/`P14Gl`/framebuffer copy).
- `pf2_frame_png` / `pf2_save_frame` save the new frame type.

## 3. Tail 2 — sector streaming (2.3–2.4 ms/tile, whole 32×32 sector in one tick)

Attribution, 1024-tile sector, model run (`micro1.exe --micro 2 …`, 2 reps, ms):

| Part | before |
|---|---|
| `p3t_fill_sector` (per-tile grid copy) | 1990–2295 |
| `p3s_fill_sector` (server tick path) | 1895–1919 |
| `wlt_block_info` (borrow call, inside the above) | 1036–1060 (1.0 ms/tile) |
| `wly_get_weighting` borrow / with layout clone | 472–517 / 552–574 |
| `WlyLayout` clone alone (1024×) | 55 |
| `p3t_prepare_tile` (borrow) | 1596–1677 |
| net-tile loop in `p3s_srv_tick` (`p3t_grid_tile` clones the chunk per tile) | 69–76 |
| `pkt_tile_array_write` | 4.3–4.7 |
| `pkt_tile_array_read` / `p3s_cli_apply_tiles` (`DsR` cloned per field read) | 90–94 / 90–94 |

The limiter is copies, not arithmetic: ~10 `WlyLayout` clones (0.054 ms each) and a `WltTemplate`
clone per tile inside `wlt_block_info` / `p3t_prepare_tile`. Fix (semantics identical, only `.clone()`
arguments dropped and chunk writes done in place):
`wly_get_weighting`, `wly_add_layer_weighting`, `wlt_biome_at`, `wlt_selector_get`,
`wlt_get_block_info`, `p3t_hue_material`, `p3t_hue_mod`, `p3t_prepare_tile`, plus `p3t_fill_rect` /
`p3t_fill_sector` (fill the chunk in place, one grid copy) and `p3t_grid_tile` (no chunk clone).

Not included: a per-tick tile budget for the fill. It changes when `TileArrayUpdate` is emitted and
the existing P3s tests assert one packet on the first tick (`main.blood:161849-161877`), so it needs
those tests restated by ORC. Client parse cost (90 ms/sector) is untouched.

## 4. Numbers — before (measured), after (not measured)

Method: `perf-ring` bench binary (`/tmp/midori/perf-ring/benchprobe/perfbench.exe`, base
`main.blood` @fab708a + perf-ring parts), 5 repeats per scene, 320×180, `SDL_VIDEODRIVER=dummy
SDL_AUDIODRIVER=dummy`, 120 frames (title) / 60 frames (sector). "over 2×" = warm frames
(frames 1..n-1) with ms > 2× the warm p50 of that repeat.

| Scene | metric | before (5 reps) |
|---|---|---|
| title-idle | p50 ms | 141.5, 142.3, 146.8, 147.4, 163.3 |
| title-idle | max ms | 412.0, 446.3, 467.2, 482.4, 521.1 |
| title-idle | frames >2× warm p50 / 120 | 6, 5, 4, 3, 2 (all in frames 103–119) |
| sector | p50 ms | 118.4, 120.7, 123.5, 124.3, 131.9 |
| sector | cold frame ms | 13074, 13103, 13127, 13309, 13347 |
| sector | frames 15/30/45 ms (SECTOR) | 4658–5005 |
| sector | frames >2× warm p50 / 60 | 3, 3, 3, 3, 4 (rep 1 has one extra 527 ms noise frame) |

After: not measured (no binary was built, see §5). Expected direction only: title p50 flat with no
ramp (tape bounded, no per-call copy), sector fill cost down in proportion to the removed copies
(profile above); the 2-sector-per-tick frame cost may still exceed 2× p50 until the tick budget lands.

## 5. Verification status

Probe `/tmp/midori/perf2/probe/` = `main.blood` @fab708a + `impl1.blood` + `tests1.blood`,
164 279 lines (base 163 866), blood 0.0.30 through `blood-run.sh`:

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` (20 s) |
| `blood test --engine native probe.blood -k 'bloodbound.Perf2'` | `ok listed=0 picked=4 executed=4 passed=4 failed=0 skipped=0 refused=0` |
| `bun scripts/check-comments.mjs` on both parts | exit 0, no findings |
| `bun scripts/playable.mjs parts` on both parts | ok / ok |

The four tests: call tape bounded after 600 `p14_gl_clear` (448..512 entries, `glClear` still
found); `pf2_title_frame_mut` produces the same digest, size and sampled pixels as
`p1b_title_frame` on the bare title; 120 `pf2_title_frame_mut` frames leave the tape ≤ 512 and the
digest unchanged; `p3s_fill_sector` equals `p3t_fill_sector` tile-for-tile over a 32×32 sector.

Pending: the after-bench. `blood build --release --opt 2 -o pf2bench.exe tF.blood` (base + parts +
perf-ring impl + `scenes_after` + `micro`, 165 333 lines) ran on pid 20712 for 3 h 10 min of CPU with
no output and no `pf2bench.exe`; the same slot's object cache scans took >60 s again (shared load,
another `blood.exe` building). The check phase of the same file is 20 s, so this is the optimizer on
fresh content, not a compile error. When it lands: run the three commands below, then
`--micro 1 digest` must print `blockinfo=1362217690259002158 filled=1356692034193774751 chunks=4`
(the before values from `micro1.exe`) and `analyze.mjs` prints the after p50 / count(>2× warm p50).
- Existing tests are not edited; `p1bc_step`, `p1b_title_frame` and the value-style `p14_gl_*` stay,
  so the P1b/P1bc/P14 tests keep compiling against the old API.

Reproduce (when the machine is quiet):
```
cd /tmp/midori/perf2
APPLYBASE=base_fab.blood node apply.mjs benchprobe/baseF.blood parts/impl1.blood
BASE=benchprobe/baseF.blood node assemble.mjs benchprobe/tF.blood /tmp/midori/perf-ring/parts/impl1.blood \
  bench/scenes_after.blood bench/micro.blood
cd benchprobe
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe" check tF.blood
… build --release --opt 2 -o pf2bench.exe tF.blood
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy ./pf2bench.exe --perf title 5 120 320 180
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy ./pf2bench.exe --perf sector 5 60 320 180
node ../bench/analyze.mjs <logs>
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy ./pf2bench.exe --micro 1 digest   # compare with §5
```

## 6. Deferred / Injected / Divergence

- Deferred: per-tick tile budget for server fill (and the P3s test restatement), client `DsR` parse
  cost, `wlt_get_block_info` memo cache, `p3t_grid_set_tile` (still copies the chunk per tile; only
  the tests and `p3t_fill_rect` used it, and `p3t_fill_rect` no longer does).
- Injected: none in the parts; the bench scenes and the `--micro` probe are scratch.
- Divergence: the old value-style API stays for the existing tests while the game loop uses the
  `mut` path; the tape keeps 512 newest calls instead of every call.

## 7. Next step

1. ORC: run the reproduce block; fix any compile finding in `impl1.blood` (most likely spot: `mut`
   passing on `t.gl` / `g.calls.try_remove`), then fill the after table in §4 and run the Perf2 tests.
2. Decide on the tick budget (blocking P3s test change) — then the 2-sector frames go under 2× p50.
