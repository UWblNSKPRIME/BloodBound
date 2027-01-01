# PLAN — orc P1a-2/P1a-3 — r3 (SDL3 window bring-up and the event loop integrated)

**Integrated** (`main.blood` 152370–153831): P1a-2 (`Sdl3`/`Win32Gl` services, `vendor/sdl3/sdl3_shim.c`, `package.blood` manifest patch, `main()` wiring) and P1a-3 (`p13_*` loop over the abstract adapter seam). Details in `wiki/m25b-windowed-launch.md`.

**Silent tests**: the live SDL3 test exits unless `SDL_VIDEODRIVER=dummy`; the Win32/WGL test is skipped by default (`P1A2_LIVE_WGL=1` for the owner's hand run; the earlier note naming `BLOODBOUND_REAL_DISPLAY` was stale); `scripts/playable.mjs` forces `SDL_VIDEODRIVER=dummy` and `SDL_AUDIODRIVER=dummy` for every exe and blood invocation. The earlier build that opened a real window during the full suite was replaced before this commit.

**Gates** (blood 0.0.28, `SDL_VIDEODRIVER=dummy`): check ok; `P1a2` 5/5; `bloodbound.P1a3` 5/5; full 681/681; lint 0 `: error lint`; release build ok; `playable.mjs title` 3/3; preview `OK 102 sources`; `check-comments` 0 findings.

**Next**: P1a-4 first real frame (drive `p13_render_to_rd` through OpenGL) — needs a draft; P1 acceptance then needs resize/focus, frame diff and close exit 0 in one scenario.
