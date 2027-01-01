# P1A2 — midori-ver-drafts — r1 (SDL3 loader / window + GL bring-up)

**Verdict: ACCEPT.** The P1a-2 block in the committed `main.blood` is code-identical to the author draft (`/tmp/midori/p1a2/parts/impl1.blood` + `tests1.blood`), the C shim matches its part file, the manifest entries are in place, and the 5 `P1a2` tests pass on a probe of the committed blob with `SDL_VIDEODRIVER=dummy` (no window, no audio). No blocking divergence from the original `StarMainApplication_sdl.cpp` bring-up was found.

## State verified

- Committed at `ed66e3a` (first integration) and re-confirmed at `c1121f2` (current HEAD of this pass): LF blob `e03c656c8f62d7cbd2c1cc5891de4c936d40ad265e60967ae7398a105bfbf93f`, 154,858 lines (`git show c1121f2:main.blood | tr -d '\r'`; ORC's `ad9b8dce…` is the CRLF copy).
- P1a-2 block at `c1121f2`: lines `152295..152789` (468 non-comment code lines), equal to the draft code lines; at `ed66e3a` the same 468 code lines at `152335..152837` (only the Phase C comment pass moved them).
- `vendor/sdl3/sdl3_shim.c`: 17,720 bytes, identical to `/tmp/midori/p1a2/parts/sdl3_shim.c` after CRLF normalisation.
- `package.blood`: `ffi.symbols` = `["lua53_*", "sdl3_*", "p1a2_*"]` (+ `p14_gl_*` added later), `windows: Link { c_sources: ["vendor/sdl3/sdl3_shim.c"], libs: ["user32", "gdi32", "opengl32"] }`.
- Entry wiring `main()` → `provide { Sdl3, Win32Gl } { windowed_launch()? }` → `p1a2_windowed_launch()?` (`main.blood:6676-6683`).

## Commands (all under `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper)

| Command | Result |
|---|---|
| `blood check probe.blood` (probe of `ed66e3a` blob) | `ok: check`, exit 0 |
| `blood test --engine native probe.blood -k 'P1a2' -k 'bloodbound.P1a3'` (`ed66e3a`) | `picked=10 executed=10 passed=10 failed=0` (5 P1a2 + 5 P1a3) |
| `blood check probe.blood` (`c1121f2` blob) | `ok: check`, exit 0 |
| `blood test --engine native probe.blood -k 'bloodbound.P1a4' -k 'P1a2' -k 'bloodbound.P1a3'` | `picked=15 executed=15 passed=15 failed=0` |
| full suite on the `c1121f2` probe | `ok listed=0 picked=686 executed=686 passed=686 failed=0 skipped=0 refused=0` |

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| Window flags | `StarMainApplication_sdl.cpp:511-513`: `SDL_WINDOW_OPENGL \| SDL_WINDOW_RESIZABLE \| SDL_WINDOW_HIGH_PIXEL_DENSITY` | `P1A2_WINDOW_FLAGS = 0x2022` (0x2 \| 0x20 \| 0x2000) | Match. |
| Window defaults | `:1343-1345`: title `Starbound`, 800×600 | `P1A2_TITLE`, `P1A2_WIDTH` 800, `P1A2_HEIGHT` 600 | Match. |
| GL context probe | `:572-586`: versions `{4.6, 4.5, 4.4, 4.3, 4.2, 4.1, 4.0, 3.3, 3.2, 3.1}`; each attempt sets `CONTEXT_FLAGS = FORWARD_COMPATIBLE`, `PROFILE_MASK = CORE`, major, minor | `p1a2_gl_version_at` 0..9 (same order), attrs 19→2, 20→1, 17, 18 | Match. |
| Library search | policy in `wiki/m23g-window-gpu-backend.md`: exe dir → `%PATH%` → Steam dir | `p1a2_search_candidates` (quote strip, trim, empty entries skipped) | Match; covered by test 1. |
| Failure diagnostics | — | exit codes 2..7 with messages naming the searched candidates | Test 2 pins the code-2 message. |
| Teardown | `:640-664, 783-797`: destroy context, window, quit | same order in every failure and the success path | Match. |

## Silent-test rule (owner, 2026-12-31)

- `P1a2 live SDL3 load bind init under dummy driver` returns immediately unless `SDL_VIDEODRIVER=dummy`; `Sdl3.env_equals` is a plain `GetEnvironmentVariableA` call, no SDL initialisation.
- `P1a2 win32 wgl fallback path` returns immediately unless `P1A2_LIVE_WGL=1`. Note: ORC's `PLAN--orc-p1a--r3.md` names the variable `BLOODBOUND_REAL_DISPLAY=1`; the code uses `P1A2_LIVE_WGL`, so the report line is stale, the default-skip behaviour is as intended.
- `scripts/playable.mjs` injects `SDL_VIDEODRIVER=dummy` and `SDL_AUDIODRIVER=dummy` for every `blood` and `exe` call (committed in the same change).
- Remark (per the owner rule): `P1A2--bloo-46--r1.md` records that the *first* draft observed the real-display path (`driver=windows, GL 4.6`, exit 0) and the live WGL window before the rule existed; those runs are not part of any gate now.

## Non-blocking notes

- `p1a2_bringup` skips `SDL_ShowWindow`/`SDL_RaiseWindow` (`StarMainApplication_sdl.cpp:606-607`); in SDL3 the window is created shown, so the visible result is the same.
- The original also initialises audio right after the window (`:489-499`, `:617+`); audio is out of P1a-2's scope and is not opened here.
- A full-suite run on `ed66e3a` was interrupted by the parent before it finished; the `c1121f2` suite (686/686) covers the same P1a-2 code lines.
- Not re-run by me: lint, release build, `playable.mjs title`, preview (`OK 102 sources`) — ORC's gates.

## Next step

No change requested for P1a-2.
