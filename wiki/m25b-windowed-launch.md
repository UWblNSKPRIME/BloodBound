# M25b — P1a-2 SDL3 window bring-up and P1a-3 event/update/present loop

Integrated 2026-12-31 by ORC. Drafts: `coord/reports/P1A2--bloo-46--r1.md`, `coord/reports/P1a-3--BLOO-47--r1.md`.

## P1a-2 — SDL3 dynamic loader, window and GL context (`main.blood` 152370–152837)

- `vendor/sdl3/sdl3_shim.c` (C shim, added to `package.blood` `ffi.symbols` as `sdl3_*`, `p1a2_*` and `windows.c_sources` with `user32`, `gdi32`, `opengl32`): `LoadLibraryExW`/`GetProcAddress`, `sdl3_exe_dir`, `sdl3_env_equals`, plus the Win32/WGL helpers. A shim is required because `std.rt.WinKernelSys` is unreachable from a package and `ffi.symbols` rejects `LoadLibraryExW`.
- Search order: `<exe dir>\SDL3.dll` → each `%PATH%` entry → `<steam dir>\SDL3.dll` (`D:\Steam`).
- Flow: `SDL_Init(VIDEO)` → `SDL_CreateWindow("Starbound", 800x600, OPENGL|RESIZABLE|HIGH_PIXEL_DENSITY)` → GL core probe 4.6→3.1 (`FORWARD_COMPATIBLE`, `CORE`) → make-current → swap interval 1 → `SDL_GL_SwapWindow` → destroy. Exit codes 0/2/3/4/5/6/7 with diagnostics (0 ok, 2 no DLL and no WGL fallback, 3 missing exports, 4 init, 5 window, 6 GL, 7 swap).
- `main()` now calls `provide { Sdl3, Win32Gl } { windowed_launch()? }` when there are no arguments; every flag keeps the preview CLI.

### Tests must stay silent (owner rule)

- `P1a2 live SDL3 load bind init under dummy driver` returns immediately unless `SDL_VIDEODRIVER=dummy`; under the dummy driver it loads `D:\Steam\SDL3.dll`, binds, calls `SDL_Init`, and stops at `SDL_CreateWindow` (exit 5, `driver == "dummy"`) — no window.
- `P1a2 win32 wgl fallback path` is skipped by default and runs only with `BLOODBOUND_REAL_DISPLAY=1` (owner's hand run).
- `scripts/playable.mjs` sets `SDL_VIDEODRIVER=dummy` and `SDL_AUDIODRIVER=dummy` for every exe and blood invocation (`HEADLESS_ENV`).

## P1a-3 — event / update / present loop (`main.blood` 152838–153831)

- `p13_*` / `P13*` over the abstract seam `P13Ev`/`P13Adapter`: resize and pixel size, window mode from injected flags, display scale, focus gained/lost, `KEY_DOWN`/`KEY_UP` (scancode fallback, repeat ignored), `TEXT_INPUT`, mouse motion/buttons/wheel (Y inverted), gamepad axis/button/added/removed, `QUIT`.
- `p13_run_frame`: updates driven by `app_steps_behind`, scene render, swap, quit/interrupt logging, spare ms; `P13Loop.frame` counter.
- `p13_frame_diff`: bounding box of rectangles present in exactly one of two frames — the "frame changed after input" check.
- Close → `QUIT` → `p13_exit_code` 0 (1 without quit); teardown in the original order; `p13_render_to_rd` bridges scene quads into the E12r `RdRenderer` for P1a-4.

## Gates (blood 0.0.28, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `P1a2` / `bloodbound.P1a3` | 5/5 · 5/5 |
| full suite | 681/681 passed, failed=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build | ok |
| `bun scripts/playable.mjs title` | 3/3 (`entry.noargs` now exits 5 under the dummy driver with `SDL_CreateWindow failed`) |
| `bloodbound.exe --check --workshop …` | `OK 102 sources` |
| `check-comments` | 0 findings |
