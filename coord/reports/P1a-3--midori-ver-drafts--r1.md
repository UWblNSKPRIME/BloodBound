# P1a-3 — midori-ver-drafts — r1 (event / update / present loop over the SDL3 seam)

**Verdict: ACCEPT.** The P1a-3 block in the committed `main.blood` is code-identical to the author draft, its 5 tests pass on a probe of the committed blob under `SDL_VIDEODRIVER=dummy`, and the event pump, key/button maps and frame loop follow `StarMainApplication_sdl.cpp`. One low-severity mapping divergence is noted below; nothing blocks.

## State verified

- Committed at `ed66e3a`, re-confirmed at `c1121f2` (LF blob `e03c656c…`, 154,858 lines).
- P1a-3 block at `c1121f2`: lines `152790..153766` (906 non-comment code lines), equal to the draft `/tmp/midori/p1a3/parts/{impl1,tests1}.blood`; at `ed66e3a` the same 906 code lines at `152838..153831`.
- 5 tests `bloodbound.P1a3 …` (`key and mouse event pump`, `resize focus and mode events`, `frame loop diff before after input`, `close quit teardown and exit code`, `frame skip cadence interrupt and renderer bridge`).

## Commands (under `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test -k 'bloodbound.P1a3' -k 'P1a2'` (`ed66e3a` blob) | `picked=10 executed=10 passed=10 failed=0` |
| `test -k 'bloodbound.P1a4' -k 'P1a2' -k 'bloodbound.P1a3'` (`c1121f2` blob) | `picked=15 executed=15 passed=15 failed=0` |
| full suite (`c1121f2` blob) | `picked=686 executed=686 passed=686 failed=0` |

## Read: original vs integrated (spot checks)

| Item | Original | Blood | Result |
|---|---|---|---|
| `processEvents` | `StarMainApplication_sdl.cpp:1074-1160` | `p13_process_events` | Match: MAXIMIZED/RESTORED → mode + `windowChanged`; RESIZED / PIXEL_SIZE_CHANGED → size, renderer resize, `windowChanged`; DISPLAY_SCALE_CHANGED; KEY_DOWN gated by `!WantCaptureKeyboard \|\| !WantTextInput` and `!repeat`; KEY_UP ungated; TEXT_INPUT gated by `!WantTextInput`; MOUSE_MOTION `{xrel, -yrel}` and `{x, height - y}`; MOUSE_BUTTON_DOWN/UP and MOUSE_WHEEL gated by `!WantCaptureMouse`, wheel `< 0` → Down; gamepad axis/button; GAMEPAD_ADDED/REMOVED controller table + `Controller device '<name>' added/removed`; QUIT sets `quit_requested` and appends no event. |
| Key maps | `:112-386` (`keyFromSdlKeyCode` → `keyFromSdlScancode` fallback) | `p13_key_from_sym`, `p13_key_from_scan`, `p13_key_lookup` | Match for the modelled subset. `Key` enum values checked against `core/StarInputEvent.hpp`: Backspace 0, Tab 1, Return 3, Escape 4, Space 5, `A` 43, `Zero` 20, Delete 69, Up 87, Down 88, Right 89, Left 90, F1 96 — all equal to `P13_KEY_*`. |
| Mouse buttons | `:392-400` | `p13_mouse_button` | Match (unknown → Fifth). |
| Controller buttons | `:414-440` | `p13_controller_button` | Match (0..20 → same index, else 255). |
| **Controller axis** | `:402-412`: unknown → `ControllerAxis::Invalid` = **255** | `p13_controller_axis`: `0..5` → index, else **6** | **Low finding (non-blocking).** `E157`'s `controller_axis_name` has 0..5 named and returns `""` for anything else, so an unknown axis carries `6` instead of `255` into `InputEv.axis`. Only reachable with an out-of-range SDL axis; no test covers it. |
| Frame loop | `run()` `:706-797`: events → platform update → ImGui frame → `max(round(ticksBehind),1)` clamped to `maxFrameSkip + 1` updates (extra frames call `EndFrame` first) → render → swap → quit/interrupt → `sleepPrecise(spareMs)` | `p13_loop_*` with a scripted `P13Adapter` | Match, with the deferred parts listed by the author (platform services update, signal handler, audio callback, real sleep recorded only). |

## Seams and silence

- The loop makes no SDL/GL calls: the SDL3 adapter (P1a-2) is the only boundary, `P13Ev`/`P13Io`/`P13Adapter` are injected. All runs above were headless.
- Deferred (unchanged): platform-services update, signal handler, audio callback thread, real sleep; live SDL event translation is the next wave's seam.

## Next step

No change requested for P1a-3. Optional follow-up for the author: align `p13_controller_axis` with `ControllerAxis::Invalid = 255` in a later touch.
