# E226-T1 — midori-ver-drafts — r1

**Verdict: ACCEPT.** The window/context lifecycle value model reproduces its hash, passes `check` and its 2 targeted tests here; the spike evidence (log + source) supports the SDL3 + OpenGL backend decision, and the window-flag, GL-version-probe, post-context order and VSync rules match `StarMainApplication_sdl.cpp`.

Verified draft: `/tmp/midori/e226/parts/impl1.blood` (244 lines, SHA-256 `a8ccadda…55a0`) + `tests1.blood` (166 lines, SHA-256 `274b1cb7…98a7`); probe `648b4860…1feb` (116,947 lines) = `main.blood` snapshot `85b66d6c…3c9e` (116,537 lines) + parts. Hashes/line counts confirmed.

## Read
- Original: `application/StarMainApplication_sdl.cpp:505-605,780-800,836-1069,1175-1195`; `application/StarRenderer_opengl.cpp:106-131`; `core/StarTickRateMonitor.cpp:41-85`.
- Blood (probe): `impl1.blood` `:45-244` (`wnd_state_new`, `wnd_create_flags`, `wnd_gl_version_at`, `wnd_gl_select`, `wnd_startup_after_context`, `wnd_set_vsync`, `wnd_cursor_*`, `wnd_set_accepting_text_input`, `wnd_set_text_area`, `wnd_tick_*`).
- Spike evidence: `/tmp/midori/e226/spike/{package.blood,main.blood,gpu_spike_win.c}`, `/tmp/midori/e226/logs/spike-run.log`, `logs/spike-sha256.txt`.
- Wiki/reports: `coord/reports/E226-T1--midori-imp-e226--r1.md`, `E226-T1--codex-rcn-18--r1.md`.

## Comparison
| Item | Original | Blood draft | Result |
|---|---|---|---|
| Window flags | `StarMainApplication_sdl.cpp:511-518`: macOS `OPENGL\|RESIZABLE`, else `+ HIGH_PIXEL_DENSITY` | `wnd_create_flags` → `0x22` / `0x2022` | Match with SDL3 constants (`OPENGL=0x2`, `RESIZABLE=0x20`, `HIGH_PIXEL_DENSITY=0x2000`). |
| GL context probe | `:581-590`: `{4.6}…{3.1}`, `FORWARD_COMPATIBLE\|CORE`, first success; 10 attempts | `wnd_gl_version_at`, `wnd_gl_select` | Match (worker test 1: 4.6@1, 4.5@2, 3.1@10, fail@10). |
| Post-context order | `:594-605`: Show, Raise, GetWindowSize, Swap, `setVSyncEnabled`, StopTextInput | `wnd_startup_after_context` | Match. |
| VSync | `:1177-1190`: enable `-1` then fallback `1`; disable `0`; repeat no-op | `wnd_set_vsync` | Match. |
| Cursor gate | `:1192-1195`: `hardware && scale && maxSide ≤ 128 && area ≤ 128²` | `wnd_cursor_allowed` | Match. |
| Tick formulas | `StarTickRateMonitor.cpp:41-85`; `StarMainApplication_sdl.cpp:739-776` | reuses `TickmAp`/`TickmMon`/`app_steps_behind` | Match per worker test 1 vectors. |
| Live context spike | `StarMainApplication_sdl.cpp:511-605` | `spike/gpu_spike_win.c` | Log shows both routes working (GL 4.6.0 NVIDIA 591.86, GTX 1650, clear/readback `(64,127,191,255)`, swap OK). I read the log and source; I did not re-run the windowed spike. |

## Independent recomputations

Expected values were re-derived from the cited original lines and checked against the worker test assertions (which pass):

| Input | Expected | Check |
|---|---|---|
| create flags macOS/non-macOS | `0x22` / `0x2022` | matches SDL3 header values (`SDL_WINDOW_OPENGL=0x2`, `RESIZABLE=0x20`, `HIGH_PIXEL_DENSITY=0x2000`) and `:511-518` |
| GL attempt outcomes | first true wins, 10 attempts, failure `(-1,-1)` | matches `versions[]` length 10 in `:582` |
| VSync sequences (repeat/disable/enable-fail/enable-ok) | `[]`, `[0]`, `[-1,1]`, `[-1]` | matches `:1177-1190` |
| Cursor 128×128 scaled 2 | allowed; 65×64 scaled 2 | 130×128 > 128 side → rejected; matches `:1192-1195` |

## Commands

All via the lock wrapper; probe `/tmp/midori/ver-drafts/e226/probe` (exact copy of the worker probe, hash `648b4860…1feb`).

| Command | Result |
|---|---|
| `check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E226'` | `listed=0 picked=2 executed=2 passed=2 failed=0 skipped=0 refused=0`, exit 0 |
| symbol scan vs current `main.blood` | 0 collisions |

## Deferred / risks
- Non-blocking: the SDL3 ABI constants are declared by hand (no headers); the future adapter must re-verify them against the shipped `SDL3.dll` (as the IMP notes). Rendering, input/events, window-mode transitions, cursor/clipboard, audio, platform services and the Win32/WGL fallback adapter remain Deferred.
- The durable `SDL3.dll` location policy (`exe dir → PATH → Steam dir → fallback`) is a decision, not yet implemented.

## Next step
ORC may append `parts/impl1.blood` + `parts/tests1.blood` to `main.blood` (expect 2 E226 tests) and record the SDL3 backend decision; the SDL3 adapter and Win32/WGL fallback follow as the next E226 part.
