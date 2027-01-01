# P1a-4 — BLOO-49 — r1 (first GL frame over the E12r render command model)

Owner: BLOO-49 (particle-1). Wave: P1a-4. Draft parts only; ORC appends them to `main.blood`.
Verdict: **draft ready** — `blood check` ok, targeted `bloodbound.P1a4` 5/5, 0 name collisions,
0 comment findings; one ORC integration step (manifest + shim file) below.

## 1. What / where

Parts (outside the repo tree, written by this thread):

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/p1a4/parts/impl1.blood` | 867 | prefix `p14_` / `P14*`: P14Gl recording GL model + software rasterizer, PNG→RGBA texture upload, E12r tape walk, title frame, live GL adapter |
| `/tmp/midori/p1a4/parts/tests1.blood` | 224 | 5 tests `bloodbound.P1a4 …` |
| `/tmp/midori/p1a4/parts/p14_gl_shim.c` | 377 | **new repo file** `vendor/sdl3/p14_gl_shim.c` (`p14_gl_*` C symbols for the owner-only live frame) |

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`.
Probe manifest patch (used for the green run): `package.blood` `symbols: ["lua53_*", "sdl3_*",
"p1a2_*", "p14_gl_*"]` and `windows: Link { c_sources: ["vendor/sdl3/sdl3_shim.c",
"vendor/sdl3/p14_gl_shim.c"] }` (opengl32 is already in `libs`).
Probe `vendor/sdl3/sdl3_shim.c` had to be refreshed from the repo copy (`sdl3_env_equals` is
needed by the P14_LIVE_GL gate and is absent from the stale copy in the probe scaffold).

Sources read: `application/StarRenderer_opengl.cpp` — ctor 107-135, shaders 10-68,
loadEffectConfig 366-420, setScreenSize 805-809, startFrame 845-864, uploadTextureImage
1207-1234, createGlTexture 1211-1240, renderGlBuffer 1300-1336, quad tessellation 1151-1162;
`OpenStarbound` PNG decode is reused from E218 (`apng_decode`, main.blood:133861).

### Seam (no window, no display, no sound)

`P14Gl` is the recording GL device: every call is appended to `calls: Vec<P14Call>` (name +
integer args + text) and the same call is executed on a software framebuffer `fb`
(`w*h*4` RGBA8 rows, row 0 = screen y 0 = `glReadPixels` row 0, matching the vertex shader
`screen/screenSize*2-1` mapping). The tests never touch SDL, a GL context, or an audio
device; "Tests must stay silent" holds by construction.

Recorded GL calls (26 distinct names): `glClearColor`, `glEnable`, `glDisable`, `glBlendFunc`,
`glViewport`, `glCreateShader`, `glShaderSource`, `glCompileShader`, `glGetShaderiv`,
`glCreateProgram`, `glAttachShader`, `glLinkProgram`, `glGetProgramiv`, `glUseProgram`,
`glGetUniformLocation`, `glGenTextures`, `glBindTexture`, `glTexParameteri`,
`glTexParameterf`, `glPixelStorei`, `glTexImage2D`, `glActiveTexture`, `glScissor`,
`glDrawArrays`, `glClear`, `glReadPixels`.

Shaders: the original default pair (`StarRenderer_opengl.cpp:10-68`) verbatim as
`p14_vertex_shader` (#version 140; `screenSize`, `vertexTransform`, `textureSize0..3`;
`vertexPosition`/`vertexColor`/`vertexTextureCoordinate`/`vertexData`) and
`p14_fragment_shader` (sampler2D `texture0..3`, `discard` when `texColor.a <= 0`,
`outColor = texColor * fragmentColor`). Uniform lookups recorded: `screenSize`,
`vertexTransform`, `texture0`, `textureSize0`.

`p14_gl_init(w, h)` mirrors `OpenGlRenderer`'s ctor: clear colour (0,0,0,255) 117,
`glEnable(GL_BLEND)` + `glBlendFunc(SRC_ALPHA, ONE_MINUS_SRC_ALPHA)` 118-119,
`glDisable(GL_DEPTH_TEST)` 120, 1x1 white texture 130-133 (model id 65535 so it cannot clash
with E12r `RdTexture` ids), shader compile/attach/link/use + uniform locations 366-420,
`glViewport(0,0,w,h)` 807.

### Bridge `p14_render_tape` (E12r → GL)

Walks `rd_renderer_tape`; per batch applies `scissor` (`glScissor` + `glEnable(GL_SCISSOR_TEST)`,
cleared with `glDisable` when the next batch has none), per primitive binds the quad texture
(`glActiveTexture(GL_TEXTURE0)` + `glBindTexture`, white texture when the quad has none) and
issues `glDrawArrays(GL_TRIANGLES, 0, 6)` for quads tessellated exactly as the original
`(a,b,c) + (a,c,d)` (1151-1162), `0,3` for triangles, and the fan loop for polys. The
batch `transform` is applied to vertex `screen` through `rd_mat3f_vec2`
(`vertexTransform` in the vertex shader). Fragments: top-left fill rule per triangle,
nearest / repeat-or-clamp texel fetch, vertex-colour modulate, `discard` on alpha 0,
`SRC_ALPHA / ONE_MINUS_SRC_ALPHA` blend, scissor clip.

### PNG texture

`p14_png_rgba(data, name)` = `apng_decode` (E218) → `p14_image_rgba` (RGB24 → RGBA8 with
alpha 255; RGBA32 copy; BGR24/BGRA32 swizzle). Rows stay bottom-up from `apng_decode`
(`dst_row = h-1-dst_y`), which is GL's upload order, so uv (0,0) is the first uploaded row.
Failed decodes carry the original message (`File … is not a png image!`).
`p14_title_frame(png, name, dest, w, h)` = init GL → decode → `rd_renderer_create_texture_default`
(clamp/nearest) → `p14_gl_upload_rgba` (`glTexImage2D(TEXTURE_2D, 0, GL_RGBA, w, h, 0,
GL_RGBA, GL_UNSIGNED_BYTE)`) → `rd_quad_tex_rect` quad → `rd_renderer_flush_default` →
`glClearColor` + `glClear` → `p14_render_tape` → `p14_gl_read_pixels(0,0,w,h)` → CRC32 digest.

### Frame checks

`p14_gl_read_pixels` returns the RGBA8 window region (the `glReadPixels` seam);
`p14_gl_pixel` reads one pixel; `p14_bytes_digest` = `std.hash.crc32` over the readback;
counters `draws`, `verts`, `reads`, `calls` are asserted instead of eyeballing call logs.

### Live adapter (owner-only)

`extern service P14GlApi` (`p14_gl_*` symbols) + `p14_live_frame` reuse the P1a-2 candidate
search, window, GL 4.6→3.1 probe and teardown, then `P14GlApi.load` → `program(vs, fs)` →
`uniform_screen` → `begin` → `upload_rgba` → 4 `vertex` → `draw` (identity transform, 6
verts) → `checksum` (C-side FNV over `glReadPixels`) → swap → teardown. It returns the same
`P14Live` code ladder (10 png, 2 sdl3, 3 symbols, 4 init, 5 window, 6 context, 7 gl procs,
8 program, 9 texture, 11 swap). Test 5 refuses unless `P14_LIVE_GL=1` and can never run on
the dummy driver (`p14_live_allowed` false for driver `dummy`).

## 2. Comparison

| Item | Original | Blood | Result |
|---|---|---|---|
| quad tessellation | `(a,b,c)+(a,c,d)` 1151-1162 | same two triangles | equal |
| clear colour / blend state | 117-120 | recorded + applied in fb | equal |
| shader pair | 10-68 | verbatim strings | equal |
| uv → texel | nearest sampler, `vertexTextureCoordinate / textureSize0` | floor + clamp/repeat, texel = `(u,v)` in uploaded rows | equal (documented model) |
| texture upload | RGB24/RGBA native format 1207-1234 | RGBA8 always | Divergence (noted) |
| white texture for untextured quads | 1x1 white 130-133 | model id 65535, 1x1 white | equal |
| default texture filters | Nearest/Clamp 130-133 | clamp/nearest parameters recorded | equal |

## 3. Independent recomputations (in-test vectors)

Synthetic PNGs generated outside blood (zlib + CRC) and decoded with E218; expected pixels
computed by hand from the bottom-up row order:

| Input | Expected | Blood actual | Method |
|---|---|---|---|
| 2x2 RGBA png (top: red, green; bottom: blue, white) | upload rows: blue,white,red,green | `dec.rgba` = 0,0,255,255 / 255,255,255,255 / 255,0,0,255 / 0,255,0,255 | decode assert |
| 2x2 RGB24 png (top 10,20,30 / 40,50,60) | row0 = bottom (70,80,90),(100,110,120); alpha 255 | matches | decode assert |
| "not a png" | `is not a png image!` | matches | error path |
| 16x16 frame, quad (4,4)-(12,12), 2x2 png | bg (0,0,0,255); (4,4) blue; (11,4) white; (4,11) red; (11,11) green; (12,12) bg | all match | pixel readback |
| same frame, dest (0,0)-(16,16) | different digest | digest changed | digest |
| 1x1 red a=128 over white clear, blend on | (255, 126..128, 126..128, 190..192) | in range | blend math |
| 1x1 red a=128, blend disabled | (255,0,0,128) | matches | non-blend path |
| 1x2 png (bottom row alpha 0, top cyan) full screen | (1,1) stays clear; (1,5) cyan | matches | discard + row order |
| `p13_render_to_rd` rect (2,2,4,4) color 12 | (2,2)=(240,240,240,255); (6,6) bg | matches | E12r bridge |
| scissor (4,4,8,8) over full-screen quad | (3,3) bg; (7,7) drawn; (8,8) bg | matches | scissor clip |
| translation (4,1) of that quad | (2,2) bg; (6,3) drawn; (9,6) drawn; (10,7) bg | matches | transform |
| flat triangle (0,0)-(8,0)-(0,8) | (1,1) white; (6,6) bg; verts 3 | matches | triangle path |
| 4-vertex poly | (7,7) white; (8,8) bg; draws 2, verts 6 | matches | poly fan |

## 4. Commands (probe, lock wrapper, compiler 0.0.28)

Probe: `/tmp/midori/p1a4/probe/` (`probe.blood` = `main.blood` 153 831 lines + impl + tests,
`package.blood` with `p14_gl_*` + `p14_gl_shim.c`, `vendor/sdl3/sdl3_shim.c` refreshed).

```bash
cd /tmp/midori/p1a4/probe
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" check probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" test --engine native probe.blood -k 'bloodbound.P1a4'
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` (exit 0) |
| Targeted `-k 'bloodbound.P1a4'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` (exit 0) |
| Collision scan `grep -cE "p14_\|P14" main.blood` | 0 |
| `bun scripts/check-comments.mjs parts/impl1.blood parts/tests1.blood` | 0 findings (exit 0) |
| New C shim | compiles and links in the probe test binary (no live GL call made) |
| Full suite / lint / release build | not run (optional for a draft) |

Note on probe state: the earlier failures in this run were model/test bugs, fixed before the
green run (clear-vs-draw order in the test, RGB row expectation, blend-off assertion,
`p14_bytes_digest` overflow → `std.hash.crc32`, `P14Gl` struct vs service name clash →
service renamed `P14GlApi`).

## 5. Deferred / injected / divergences

- **Injected**: the GL driver. `P14Gl` records the call tape and rasterizes in software.
- **Deferred**: (a) real GL frame verification — `p14_live_frame` is wired and links but no
  gate exercises it (would open a real window; owner runs `P14_LIVE_GL=1` by hand);
  (b) title-screen layout: the backdrop destination quad comes from the caller
  (`rd_rectf(0,0,w,h)` in the live path), the `title.config` `backdropImages` rect and the UI
  widgets/fonts are P1b; (c) mipmap/linear filtering, multisampling, HDR framebuffers,
  effect configs and texture groups stay unmodelled (E12r already defers them);
  (d) shader compile validation happens only in the live path (no GLSL compiler headless).
- **Divergence**: all textures upload as RGBA8 (original keeps RGB24 for RGB images);
  model texture ids are the E12r `RdTexture` ids; the white texture uses id 65535;
  `p14_gl_read_pixels` returns screen-y-ordered rows (same as `glReadPixels` with the
  shader's screen mapping).

## 6. Next step

- ORC: append `impl1.blood` + `tests1.blood` to `main.blood`, copy
  `parts/p14_gl_shim.c` → `vendor/sdl3/p14_gl_shim.c`, add `"p14_gl_*"` and the C source to
  `package.blood` (§1), run check + full suite + release build; the green probe used the
  current `main.blood` (P1a-2/P1a-3 present).
- Next wave (P1b): draw the real title screen — feed the UI rects from the E12r tape through
  the same `p14_render_tape`, and have the owner verify `P14_LIVE_GL=1` on a real display.
