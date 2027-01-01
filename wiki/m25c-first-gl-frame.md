# M25c — P1a-4 first GL frame (recording GL seam, shaders, E12r tape walk, readback)

Integrated 2027-01-01. Draft: `coord/reports/PLAN--midori-imp-p1a4--r1.md`.

- `main.blood` 153 767–154 858: `p14_*` / `P14*` (82 new names, 0 collisions), 5 test blocks `bloodbound.P1a4`.
- New C shim `vendor/sdl3/p14_gl_shim.c` (GL 2+ resolution through `wglGetProcAddress`), added to `package.blood` as `ffi.symbols` entry `p14_gl_*` and to `windows.c_sources` (with `user32`, `gdi32`, `opengl32`).
- Recording GL seam `P14Gl` (26 calls + a software frame buffer) so the frame path runs headless; two shaders from `StarRenderer_opengl.cpp:10-68`; init from the ctor `:107-135`; PNG → RGBA8 through `apng_decode` → `glTexImage2D`.
- `p14_render_tape` walks the E12r render tape: clear, `rd_quad_tex_rect`, scissor/transform, triangles, polygons (tessellated `(a,b,c)` + `(a,c,d)`); `p14_gl_read_pixels` reads the frame and CRCs it.
- Live adapter `p14_live_frame` runs only under `P14_LIVE_GL=1` (owner's hand run); the gate path stays on the recording seam.

## Gates (blood 0.0.28, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P1a4` | 5/5 |
| full suite | 686/686 passed, failed=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build | ok |
| `bun scripts/playable.mjs title` | 3/3 |
| preview `--check --workshop …` | `OK 102 sources` |
| `check-comments` / `check-workflow` | 0 findings · 0 errors |
