# E226 / M23g — Window and GPU backend: host value model and loader policy

Status: **implemented (first slice), awaiting independent verification** (ORC integration r1 2026-12-31). Draft by BLOO-15 (`E226-T1--midori-imp-e226--r1.md`), comment-cleaned by BLOO-20 (`E226-T1--midori-comments--r1.md`), draft-verified ACCEPT by BLOO-19 (`E226-T1--midori-ver-drafts--r1.md`). Report: `coord/reports/E226-T1--orc-impl--r1.md`.

Originals: `application/StarMainApplication_sdl.cpp` (1-140, 440-664, 640-800, 836-1069, 1177-1215, 1308-1359), `application/StarApplicationController.hpp` (1-120), `application/StarApplication.hpp` (1-100), `application/StarMainApplication.hpp` (1-80), `application/StarApplication.cpp` (1-80), `application/StarRenderer_opengl.hpp` (1-120), `application/StarRenderer_opengl.cpp` (1-170), `core/StarTickRateMonitor.hpp` (1-76), `core/StarTickRateMonitor.cpp` (1-88).

## Backend / loader policy (Captain decision, 2026-12-29 14:42Z)

- Primary host: **SDL3 + OpenGL**. `SDL3.dll` is loaded dynamically through a C shim, in this order: exe dir → PATH → Steam dir (`D:\Steam\SDL3.dll`). If none loads, fall back to the proven **Win32/WGL** adapter.
- The release package bundles `SDL3.dll` next to `bloodbound.exe`.
- The first slice keeps OS/driver calls as injected outcomes; the live adapter part follows.

## Line map (`main.blood`, 132 643 lines)

| Part | Code | Tests |
|---|---|---|
| Window/context host value model (`SdlPlatform` lifecycle, window flags, GL version probe, controller state, tick-rate monitor) | `132235-132481` | 2 blocks `132483-132643` (test names `E226 ...`, registered under the `bloodbound.` package prefix) |

## Semantics covered

- Startup: argv/`+platform` split, SDL_Init/metadata, video/gamepad/audio subsystems, window flags (`WindowMode` at `StarApplication.hpp:19-24`), GL 4.6..3.1 probe, post-context Show/Raise/GetWindowSize/Swap/VSync/StopTextInput, audio, renderer, cursors.
- Shutdown, controller window modes, VSync, cursor size gate, text input state, tick-rate monitor formulas (`StarTickRateMonitor.cpp:41-85`).

## Injected / deferred / divergences

- **Injected**: OS/driver call outcomes (window creation, GL context, swap, vsync, cursor, text input).
- **Deferred**: the live SDL3/Win32 adapter (dynamic loader shim, `SDL3.dll` bundling), GL renderer internals, audio subsystem (`E227`).

## Tests

2 blocks: `E226 window/context lifecycle defaults and startup`; `E226 window tick rates, cursor gate and text input state`.

## Gates (ORC, 2026-12-31, r1)

| Gate | Result |
|---|---|
| `blood check main.blood` | `ok: check` |
| Targeted `-k 'E226'` | 2/2 passed |
| Full `blood test --engine native main.blood` | 576/576 passed |
| `blood lint main.blood` | 0 `: error lint`, 36 185 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 132 643 lines, SHA256 `3b73c419f112c6127022b141c48bbd3e0df96093fb761826dd5f1e59b4b7bc67`.

## Verification

- Draft verification: `coord/reports/E226-T1--midori-ver-drafts--r1.md` (ACCEPT, 0 blockers).
- Independent wave verification: pending.
