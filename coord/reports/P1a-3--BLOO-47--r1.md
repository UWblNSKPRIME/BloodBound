# P1a-3 — event / update / present loop over the SDL3 adapter seam (draft r1)

Owner: BLOO-47 (particle-1). Wave: P1a-3. Authored parts only; ORC appends them to `main.blood`.

## 1. What was delivered and where

Parts (written by this thread, outside the repo tree):

- `/tmp/midori/p1a3/parts/impl1.blood` — 718 lines, prefix `p13_` / `P13*`
- `/tmp/midori/p1a3/parts/tests1.blood` — 275 lines, tests `bloodbound.P1a3 ...`

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`.

Sources read: `OpenStarbound/source/application/StarMainApplication_sdl.cpp` — `run()` 706-797,
`cleanup()` 701-704, `processEvents()` 1074-1160, `keyFromSdlKeyCode` 112-258,
`keyFromSdlScancode` 259-386, `keyModsFromSdlKeyMods` 388-390,
`mouseButtonFromSdlMouseButton` 392-400, `controllerAxisFromSdlControllerAxis` 402-412,
`controllerButtonFromSdlControllerButton` 414-440, `~SdlPlatform()` 646-664,
`runMainApplication()` 1362-1378; `application/StarApplication.hpp:52-79`.
Reused models: E226 window semantics (`window_mode_name` `main.blood:4739`, `wnd_is_focused`
`main.blood:131610`, `wnd_mode_from_flags` `main.blood:131613`), E157 input events (`InputEv`,
`inev_*` `main.blood:39913+`), M04at tickers (`tickm_*`, `app_steps_behind` `main.blood:4734`),
E12r `RdRenderer` (`main.blood:130701+`) through the `p13_rect_to_rd_quad` / `p13_render_to_rd` bridge.

### Seam (no display, no SDL, no sound)

`P13Ev` is the SDL-shaped raw event record; `P13Adapter` is a scripted per-frame world
(`batches`, `ios`, `times`, `max_frames`, `interrupt_at`). The future live SDL3 adapter (P1a-2)
maps `SDL_Event` onto `P13Ev` and feeds the same loop. The tests never touch a window, a GL
context, or an audio device; everything runs on the abstract seam (headless by construction,
satisfies "Tests must stay silent").

### Events handled (`p13_process_events`, mirrors `processEvents` 1074-1160)

| SDL event | Behaviour modelled |
|---|---|
| `WINDOW_MAXIMIZED` / `WINDOW_RESTORED` | window mode from injected `SDL_GetWindowFlags` (`wnd_mode_from_flags`), `windowChanged(mode, size)` recorded |
| `WINDOW_RESIZED` / `WINDOW_PIXEL_SIZE_CHANGED` | new window size, `renderer.setScreenSize`, `windowChanged` |
| `WINDOW_DISPLAY_SCALE_CHANGED` | `display_scale` updated (non-macOS branch 1102-1104) |
| `WINDOW_FOCUS_GAINED` / `WINDOW_FOCUS_LOST` | `focused` flag (equivalent of `isFocused()` window-flag query, S:836-838); focus loss clears held keys in the model application |
| `KEY_DOWN` | gated by `!WantCaptureKeyboard || !WantTextInput`; repeat ignored; keycode map then scancode fallback; `KeyDownEvent{key, mods}` |
| `KEY_UP` | ungated; keycode then scancode; `KeyUpEvent{key}` |
| `TEXT_INPUT` | gated by `!WantTextInput`; `TextInputEvent{text}` |
| `MOUSE_MOTION` | `MouseMoveEvent{(xrel, -yrel), (x, windowH - y)}` |
| `MOUSE_BUTTON_DOWN/UP` | gated by `!WantCaptureMouse`; button map (unknown → Fifth); y inverted |
| `MOUSE_WHEEL` | gated by `!WantCaptureMouse`; y<0 → Down else Up; y inverted |
| `GAMEPAD_AXIS_MOTION`, `BUTTON_DOWN/UP` | axis/button maps, value/32768 |
| `GAMEPAD_ADDED/REMOVED` | controller ledger + `Controller device '<name>' added/removed` logs (open outcome = event name, empty = open failed) |
| `QUIT` | `quit_requested = true`, no Star event appended |

### Loop, frame counter, teardown

`p13_run_frame` = one iteration of `run()` 706-797: events → `processInput` per event →
`updatesBehind = app_steps_behind(ticksBehind, max_frame_skip)` update ticks (ticker tick per
update) → render (model scene rects) → swap → `renderTicker.tick()` → quit/interrupt logs
("Application: quit requested" 760, "Application: Interrupt caught" 765, "Application: quitting..."
770) → `sleepPrecise(spareMilliseconds)` recorded (not slept). `P13Loop.frame` is the frame
counter; `P13Frame` records the rendered rects, updates, rates, swap, slept ms, input count.

"Frame changed" = `p13_frame_diff(a, b)` — bounding box `(x0,y0,x1,y1)` of every rect present
in exactly one of the two frame records (`None` when the frames are identical). This is the
acceptance criterion: frame N before input, frame N+1 after input, the diff box must land in
the expected region and not cover the whole window.

Teardown (`p13_teardown`) follows `run()` end 784-796 and `~SdlPlatform()` 646-664: "Application:
shutdown..." → release `audio_output`, `controllers` (clear), `cursor_cache`, `application`,
`renderer`, `gl_context`, `window` → "Application: stopped gracefully" (1368). Resource ledger
`resources` must be empty and `released` in that exact order. `p13_exit_code` = 0 only when the
loop stopped via quit/interrupt (window close arrives as `QUIT`, 1156-1159), else 1.

### Tests (5 blocks, `bloodbound.P1a3 ...`)

1. `key and mouse event pump` — key/scancode/button/axis/button maps, y inversion, wheel sign, keycode→scancode fallback, repeat ignore, ImGui capture gating (all-capture and keyboard-only), 12/5/12 delivered event counts.
2. `resize focus and mode events` — resize + pixel size change → size/renderer/windowChanged, maximized/restored flags → mode, display scale, focus lost/gained, held keys cleared on focus loss.
3. `frame loop diff before after input` — frames 0/1 identical (`None`), key Right → diff box exactly `(100,200)-(579,312)`, key up → `(567,300)-(579,312)`, quit frame identical; mouse move diff `(496,496)-(604,504)`; resize diff equals the new window.
4. `close quit teardown and exit code` — quit → log order, shutdown once, exit 0, resources empty, released order; controller add/remove logs; no-quit run → exit 1 and full teardown.
5. `frame skip cadence interrupt and renderer bridge` — `max_frame_skip=0` → 1 update/frame, default → 6 (cap) updates/frame, rates > 0; interrupt at frame 1 → exit 0 with log order; `p13_render_to_rd` pushes the scene quads onto the E12r tape (1 batch, 3 `RD_PRIM_QUAD`, first quad screen x 0..800).

## 2. Verification numbers

Command (lock wrapper, compiler 0.0.28):

```
cd /tmp/midori/p1a3/probe
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "D:/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" check probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "D:/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" test --engine native probe.blood -k bloodbound.P1a3
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` |
| Targeted `-k bloodbound.P1a3` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` (exit 0) |
| Collision scan `grep -cE "p1a3_\|P13\|P1a3" main.blood` | 0 |
| `bun scripts/check-comments.mjs parts/impl1.blood parts/tests1.blood` | 0 findings (exit 0) |
| Full suite | not run (optional for a draft) |

Reproduce probe: `cat main.blood parts/impl1.blood parts/tests1.blood > probe/probe.blood`,
with `package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied next to it.
The green run used the current `main.blood` (~152.8k lines) and `package.blood` after P1a-2
landed (`sdl3_*`/`p1a2_*` FFI symbols); the first probe was rebuilt once for that reason.
Everything in P1a-3 runs on the abstract seam: no window, no GL context, no audio device, so
the "Tests must stay silent" rule holds by construction.

## 3. Deferred / injected / divergences

- **Injected**: SDL_PollEvent batches, ImGui `WantCapture*` flags per frame, `SDL_GetWindowFlags`
  outcome on mode events, gamepad open/name outcome, clock times, interrupt frame.
- **Deferred**: platform services update (725-726), signal handler (764), ImGui frame/draw
  plumbing (731-754), audio callback thread, real `sleepPrecise`, exception path (`fatalException`
  779-781), real SDL3 calls and the live adapter (P1a-2/P1a-4).
- **Divergence**: frame record is a flat `P13Rect` list (model application) instead of the full
  E12r tape; the bridge `p13_render_to_rd` feeds the same rects into `RdRenderer` for P1a-4.
  Focus is tracked from injected focus events instead of a live `SDL_GetWindowFlags` query, and
  the model application clears held keys on focus loss. Key maps cover the A-Z, 0-9, navigation,
  Escape/Return/Tab/Backspace/Space/Delete and F1-F12 subset of the original 112-440 maps.

## 4. Next step

- ORC: append `impl1.blood` + `tests1.blood` to `main.blood`, run full suite, update wiki entry
  for P1a-3, and wire the live SDL3 adapter (P1a-2) to `P13Ev` + `p13_loop_run`; P1a-4 renders
  through `p13_render_to_rd` against the real GL renderer.
