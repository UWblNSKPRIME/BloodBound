# PLAN — orc P1a-4 — r4 (first GL frame integrated, with the Phase C comment pass)

**Integrated** (`main.blood` 153 767–154 858): P1a-4 (`p14_*` recording GL seam, shaders, E12r tape walk, readback) plus `vendor/sdl3/p14_gl_shim.c` and the `package.blood` entries (`p14_gl_*`, `p14_gl_shim.c`). Wiki: `wiki/m25c-first-gl-frame.md`.

**Phase C comments** (`coord/reports/COMMENTS--midori-comments-c--r1.md`): the cleaned base replaces the E218c/P1a-2/P1a-3 headers and narrative labels (-65 comment lines, code untouched); `scripts/check-comments.mjs` gained two rules (`narrative-keyword`, `narrative-block`), tests 8/8, `main.blood` 0 findings.

**Silent tests**: the live GL adapter is gated behind `P14_LIVE_GL=1`; gates run with `SDL_VIDEODRIVER=dummy` and `SDL_AUDIODRIVER=dummy`.

**Gates** (blood 0.0.28): check ok; `bloodbound.P1a4` 5/5; full 686/686; lint 0 `: error lint`; release build ok; `playable.mjs title` 3/3; preview `OK 102 sources`; check-comments 0; check-workflow 0 errors.

**Next**: P1b title screen (BLOO-50) builds on `p14_render_tape`/`P14Gl`; P2a local server+client afterwards.
