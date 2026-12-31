# PLAN — orc P1a scoping — r1 (windowed launch: wave split and author asks)

**Recon on the current tree (`f17b283`).**

- Entry: `main.blood:6677` `pub fn main() -> u8 { provide { Lua53 } { live_args(std.os.args())? } }` — every invocation goes through the preview CLI; there is no windowed path and no argument-free launch.
- Windowing: `main.blood:131468-131472` models SDL3 window creation as injected outcomes; the live adapter is explicitly deferred ("Deferred to the adapter part"). No `SDL_*` FFI declarations exist yet (only the Lua 5.3 C shim uses `extern` blocks at `main.blood:64145+`).
- Rendering: the `RdRenderer` headless recording model exists (`main.blood:130692+`, E12r), nothing drives OpenGL.
- Audio/input: headless models only (E227c/E220h); no device loop.

## Proposed P1a wave split

| wave | scope | depends on | suggested author |
|---|---|---|---|
| **P1a-1** | Entry split: no arguments → windowed launch path; every existing flag keeps today's behaviour (G8 command byte-identical); honest exit when the windowed path is unavailable. Add a `playable.mjs title` scenario that runs both entry modes. | none | ORC in `main.blood` (small) |
| **P1a-2** | SDL3 dynamic loader + window/GL context: resolve `SDL3.dll` (exe dir → PATH → Steam dir per `wiki/m23g-window-gpu-backend.md`), `SDL_Init(SDL_INIT_VIDEO)`, `SDL_CreateWindow`/`SDL_GL_CreateContext`/`SDL_GL_SwapWindow`/`SDL_DestroyWindow`, Win32/WGL fallback seam. Testable under `SDL_VIDEODRIVER=dummy` without a desktop. | none | worker with FFI/`std.ffi` experience (BLOO-12 or BLOO-33 style) |
| **P1a-3** | Event/update/present loop: pump SDL events, resize and focus handlers, key state, frame counter; two frames before/after an injected input differ; close event → exit 0. Headless-testable in the same dummy-driver harness. | P1a-2 | worker (event model can be drafted in parallel against a seam) |
| **P1a-4** | First real frame: drive the E12r render command model through OpenGL (clear + textured quad for `/interface/title/starbound.png`), screenshot check via `SDL_RenderReadPixels`/`glReadPixels`. | P1a-2, P1a-3 | worker |

**Acceptance for P1a** (from the plan): window survives resize/focus, two frames differ before/after input, closing the window exits 0, and the preview/G8 command is unchanged.

**What I do now without waiting:** P1a-1 (entry split) and the `title` scenario in `scripts/playable.mjs`; the SDL3 adapter waves need drafts because they are new FFI surface.

**Owner decisions:** none needed for P1a; D1–D7 remain needed only for the P8 acceptance freeze.
