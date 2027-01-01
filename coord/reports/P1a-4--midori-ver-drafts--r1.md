# P1a-4 — midori-ver-drafts — r1 (first GL frame over the E12r render command model)

**Verdict: ACCEPT.** The P1a-4 block in `c1121f2` is code-identical to the author draft, the new GL shim matches its part file, the manifest carries the new symbols and source, and the 5 `bloodbound.P1a4` tests pass on a probe of the committed blob (headless; full suite 686/686 under `SDL_VIDEODRIVER=dummy` + `SDL_AUDIODRIVER=dummy`). The shaders, constructor GL order and quad tessellation match `StarRenderer_opengl.cpp`.

## State verified

- Commit `c1121f2`; LF blob `e03c656c8f62d7cbd2c1cc5891de4c936d40ad265e60967ae7398a105bfbf93f`, 154,858 lines (ORC's `ad9b8dce…` is the CRLF copy).
- P1a-4 block `153767..154858` (1,092 lines; 976 non-comment code lines) equals `/tmp/midori/p1a4/parts/impl1.blood` + `tests1.blood`; `vendor/sdl3/p14_gl_shim.c` (15,423 bytes) equals the part file after CRLF normalisation.
- `package.blood`: `ffi.symbols` += `p14_gl_*`; `windows.c_sources` += `vendor/sdl3/p14_gl_shim.c`.
- 86 declarations in the block, each defined once, 0 collisions with the preceding text (ORC quotes 82 `p14_*`/`P14*` names — counts differ only in what is included).
- Phase C comment pass in the same commit: P1a-2 and P1a-3 code lines are unchanged vs `ed66e3a` (468 and 906 code lines identical); `bun scripts/check-comments.mjs main.blood` exits 0 with no findings.

## Commands (under `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe of the committed blob)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P1a4' -k 'P1a2' -k 'bloodbound.P1a3'` | `picked=15 executed=15 passed=15 failed=0` (5 P1a4) |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=686 executed=686 passed=686 failed=0 skipped=0 refused=0` |
| `bun scripts/check-comments.mjs main.blood` | exit 0, no findings |

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| Default vertex/fragment shaders | `StarRenderer_opengl.cpp:10-68` | `p14_vertex_shader`, `p14_fragment_shader` | Match character-for-character (`#version 140`, `vertexTransform`, `vertexData` rounding bits 3/4, texture-index select, `texColor.a <= 0.0 → discard`, `texColor * fragmentColor`). |
| Renderer constructor GL order | `:117-125`: `glClearColor(0,0,0,1)`, `glEnable(GL_BLEND)`, `glBlendFunc(SRC_ALPHA, ONE_MINUS_SRC_ALPHA)`, `glDisable(GL_DEPTH_TEST)`, 1×1 white texture (Clamp/Nearest), `loadEffectConfig` | `p14_gl_init`: clear colour 0/0/0/255, enable blend, blend func, disable depth, white tex `P14_WHITE_TEX_ID` (1×1, CLAMP_TO_EDGE, NEAREST), `p14_gl_init_program` | Match; test 1 pins the call counts (2 create/compile/attach, 1 link/use, 4 uniform lookups, 1 `glTexImage2D`) and order. |
| Frame start | `:845-864`: `glClear(GL_COLOR_BUFFER_BIT)` | `p14_gl_clear` inside `p14_title_frame` | Match. |
| Quad tessellation | `:1151-1162`: `(a,b,c)` + `(a,c,d)` | `p14_gl_draw_quad` → two triangles `a,b,c` / `a,c,d` | Match; 6 vertices per quad asserted. |
| Blend / sampling | SRC_ALPHA, ONE_MINUS_SRC_ALPHA; Nearest filtering | `p14_frag` (`sr*sa + dst*(1-sa)`, alpha `sa*sa + da*(1-sa)`), `p14_texel` nearest with wrap/clamp | Match for the modelled fragment path (software rasterizer, documented). |
| Upload path | `:1207-1240` (`glPixelStorei`, `glTexImage2D`, filter/wrap) | `p14_gl_upload_rgba` | Match; Divergence documented: pixels are converted to RGBA8 before upload (original uploads RGB24 natively). |
| E12r bridge | — | `p13_render_to_rd` tape → `p14_render_tape` (`p14_draw_rd_quad`/`tri`/`poly`), scissor and transform | Covered by test 4 (scissor, translation, triangle, poly). |

## Silent-test rule (owner, 2026-12-31)

- `p14_live_allowed(env_on, driver)` requires both `P14_LIVE_GL=1` and a non-`dummy` driver; the test `bloodbound.P1a4 live gl frame is owner gated` asserts `p14_live_allowed(false, "windows") == false`, `(true, "dummy") == false`, `(true, "windows") == true`, and calls `p14_live_frame` only when `P14_LIVE_GL=1`.
- Every gate I ran (check, targeted, 686-test full suite) ran with `SDL_VIDEODRIVER=dummy` and `SDL_AUDIODRIVER=dummy`; no window and no audio device is opened by the model path.
- `wiki/m25c-first-gl-frame.md` and the author report state the live GL adapter stays owner-only.

## Deferred / non-blocking

- Live GL adapter (`P14GlApi`, `p14_live_frame`) is behind `P14_LIVE_GL=1` and not exercised by any gate; the title-screen layout that supplies the destination quad is the next wave (P1b).
- Software rasterizer edge rules (`p14_edge_inside`) are the model's own; they are not a claim about real GL coverage/multisampling.
- Not re-run by me: lint, release build, `playable.mjs title`, preview `OK 102 sources`, `check-workflow` — ORC's gates.

## Next step

No change requested for P1a-4.
