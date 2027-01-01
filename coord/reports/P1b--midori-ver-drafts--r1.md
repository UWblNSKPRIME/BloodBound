# P1b — midori-ver-drafts — r1 (title screen from real resources)

**Verdict: ACCEPT.** The P1b block appended at `4e213f9` is code-identical to the author draft, append-only in `main.blood` (no manifest/vendor edits), all 7 `bloodbound.P1b` tests pass on a probe of the committed blob, the full suite is 693/693 under `SDL_VIDEODRIVER=dummy` + `SDL_AUDIODRIVER=dummy`, and the state machine, `back()` table, button anchoring and cursor placement match `StarTitleScreen.cpp`. One independent test I wrote from the original confirmed the transition table, visibility rules, right-anchored position and cursor rect.

## State verified

- Commit `4e213f9`; LF blob `43648947cb7f8f8cb9718a2dbef6d4c92d3cbe8e511e3dd48185e08d357e0ed7`, 156,096 lines (ORC's `40c8ac7a…` is the CRLF copy).
- Block `154859..156096` (1,238 lines; 1,135 non-comment code lines) equals `/tmp/midori/p1b/parts/impl1.blood` + `tests1.blood`; `git diff 587d267 4e213f9 -- main.blood` shows 1,238 insertions, 0 deletions; `package.blood` and `vendor/` untouched.
- 88 declarations, each defined once, 0 collisions with the preceding text (ORC quotes 80 `p1b_*`/`P1b*` names).
- 7 tests: title config patch chain; first frame (backdrop/darken/text/cursor); mouse hover/click/back; keyboard focus/back; missing resource refused; frames and journal saved; real title config when present.

## Commands (all `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe of the committed blob)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P1b'` | `ok listed=0 picked=7 executed=7 passed=7 failed=0 skipped=0 refused=0` |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=693 executed=693 passed=693 failed=0 skipped=0 refused=0` |
| `test -k 'indep.P1b'` on `probe_p1bi` (+ my test) | `picked=1 executed=1 passed=1 failed=0` |

My independent test (derived from the C++, not from the P1b tests): `p1b_back` on all eight non-Main states and on Main itself; `p1b_visible` (Main shows everything except `back`, other states show only `back`); right-anchored button position `w + offset` (`w=800, ox=-40` → 760) and rect; `p1b_cursor_rect` for mouse (100, 80), cursor 24×32, offset (4, 6) → (96, 54)–(120, 86).

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| State list | `StarTitleScreen.cpp` `TitleState` (Main, Options, Mods, Single/Multi × Select/Create, MultiConnect, StartSingle, StartMulti, Quit) | `P1B_STATE_*` 0..10 | Match. |
| `finishedState` | `:153-164`: StartSingle, StartMulti, Quit | `p1b_title_finished` | Match. |
| `back()` | `:517-534`: Options→Main, Mods→Main, SingleSelect→Main, SingleCreate→SingleSelect, MultiSelect→Main, MultiCreate→MultiSelect, MultiConnect→MultiSelect | `p1b_back` | Match (independent test pins all eight + Main no-op). |
| `switchState` | `:489-515`: Main → `mainMenu`, else `backMenu` + the state's pane | `p1b_switch_state` + `p1b_visible` (Main: non-back buttons; else: back only) | Match for the modelled panes. |
| Main menu read | `initMainMenu` `:137-186`: per entry `key`, `button`, `hover`, `offset`, `rightAnchored` (default false), unknown key → map miss | `p1b_cfg_parse`/`p1b_parse_button`, `p1b_button_key_ok` | Match; missing-key text `No such key in Json::get("…")`, unknown key `Key '<k>' not found in Map::get()`. |
| Right-anchored buttons | `update()` `:289-291`: `position = Vec2I(windowWidth / interfaceScale, 0) + offset` | `p1b_button_pos` (`w + ox`, `oy`) | Match. |
| Input | `handleInputEvent` `:114-126`: `TitleBack` → `back()`; else routed to the pane manager | `p1b_title_event` (Esc → `p1b_back`), mouse move/down/up → `p1b_send_mouse` | Match; hover/press/release rules follow `StarButtonWidget.cpp:62-141` (hover image while pressed or hovered, press/release activation on same button, pressed offset from the interface config). Keyboard Up/Down/Return/Space focus is the documented Divergence (original title binds only TitleBack/Esc). |
| Render order | `render()` `:47-111`: sky → backdrop darken rect → background menu → panes → cursor | `p1b_title_frame`: darken → backdrops → buttons → state pane + caption → cursor | Match for the modelled layers; sky/planets are the documented Deferred part. |
| Cursor placement | `renderCursor` `:536-550`: `x -= ox*scale`, `y -= (size.y - oy)*scale` | `p1b_cursor_rect` and the frame quad | Match. |

## Deferred / Divergence (as reported by the author, confirmed in the block header)

- 5×7 bitmap glyph atlas instead of FreeType on `/hobo.ttf` (E225d Deferred); sky/planets/music (P7/P8); the character-selection pane is a flat model (GuiReader Deferred); live SDL3 loop not driven here.
- Divergence: keyboard focus navigation added; the original binds only Esc at the title.

## Notes (non-blocking)

- Tests are headless: the frame goes through the E12r tape → `P14Gl` software framebuffer; no SDL, GL or audio call is made in the P1b path.
- Real resources come through the E218c patch chain (`live_json_v2` for `/interface/windowconfig/title.config`, `live_asset` + `apng_decode` for PNGs); the last test covers the real title config when present, so the patched config path is exercised when the workshop assets are on the machine.
- Not re-run by me: lint, release build, `playable.mjs title`, preview, `check-comments` (0 findings claimed for both parts).

## Next step

No change requested for P1b.
