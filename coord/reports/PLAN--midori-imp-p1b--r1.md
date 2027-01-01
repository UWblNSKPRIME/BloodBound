# P1b — BLOO-50 — r1 (title screen from patched resources with mouse/keyboard input)

Owner: BLOO-50 (particle-1). Wave: P1b. Draft parts only; ORC appends them to `main.blood`.
Verdict: **draft ready** — `blood check` ok, targeted `bloodbound.P1b` 7/7, 0 name collisions,
0 comment findings. No package.blood or repo-file change is needed.

## 1. What / where

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/p1b/parts/impl1.blood` | 817 | prefix `p1b_`/`P1b*`/`P1B_*`: 40 fns, 9 structs, 31 constants — title config parse, asset load through the patched asset layer, title state machine, input, frame renderer over the E12r/P14 seam, E225 text, frame/log save |
| `/tmp/midori/p1b/parts/tests1.blood` | 420 | 7 tests `bloodbound.P1b ...` + 8 `p1b_test_*` helpers |

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`
(the green probe used `main.blood` 154 858 lines @`587d267`, working-tree sha `1973db6d…`).

Sources read: `frontend/StarTitleScreen.cpp:47-111` render order, `114-126` handleInputEvent
(TitleBack), `137-186` initMainMenu, `248-267` right-anchored update, `489-534`
switchState/back, `536-550` renderCursor; `assets/opensb/interface/title/title.lua` render
(backdrop placement); `interface/windowconfig/title.config.patch.lua` (stock patch shape);
`windowing/StarButtonWidget.cpp:62-104` renderImpl hover/pressed image choice, `107-141`
sendEvent press/release click, `143-169` mouseOver/Out; `windowing/StarPane.cpp:66-153`
mouse routing; `windowing/StarCanvasWidget.cpp:190-205` renderImage; `game/StarDrawable.cpp:89-106`
centered makeImage; `frontend/StarInterfaceCursor.cpp:22-63` cursor offset/size/drawable;
real `/interface.config` values `buttonPressedOffset` [1,-1], `defaultCursor`
`/cursors/pointer.cursor`, `font.defaultFont` `hobo`.
Reused models: E218c live layer (`live_json_v2` patch chain `.patch`/`.patch.lua`/patchlists,
`live_asset`), E218 `apng_decode`/`png_write`, E12r `RdRenderer`, P1a-4 `P14Gl` software GL
(`p14_gl_init`/`p14_gl_upload_rgba`/`p14_render_tape`/`p14_gl_read_pixels`/`p14_bytes_digest`),
E225b `TextPainter` (`tp_add_font`/`tp_set_fixed_fonts`/`tp_register_glyph`/`tp_render_text`),
E157 `InputEv`, P1a-3 key/mouse codes.

### Screens and states

`P1B_STATE_*` = the original `TitleState` enum (Main, Options, Mods,
SinglePlayerSelectCharacter, SinglePlayerCreateCharacter, MultiPlayerSelectCharacter,
MultiPlayerCreateCharacter, MultiPlayerConnect, StartSinglePlayer, StartMultiPlayer, Quit).
Initial state `Main`; `p1b_switch_state`/`p1b_back` reproduce `StarTitleScreen.cpp:489-534`
(main menu pane for Main, back menu for every other state; Esc/back button mappings).
In Main the visible widgets are the config buttons with `key != "back"`; in every other state
the visible widget is the `back` button.

### Resources read by `p1b_title_load(assets, w, h, seconds)`

- `/interface.config` through `live_json_v2` → `defaultCursor`, `buttonPressedOffset`,
  `font.defaultFont`.
- `/interface/windowconfig/title.config` through `live_json_v2` (runs the asset patch chain:
  `title.config.patch`, `title.config.patch.lua`, patchlists) → `mainMenuButtons`
  (key, button, hover, offset, rightAnchored; unknown key → `Key '<key>' not found in Map::get()`),
  `backdropImages` (offset, image, scale, origin default {0.5,1.0}, misc.terry),
  `skyBackdropDarken` (required), `scripts`.
- the cursor config named by `defaultCursor` → `offset` + `image`.
- PNG decode (`p14_png_rgba`): cursor image, every backdrop image, every button image and
  its hover image.

### Frame composition (`p1b_title_frame`, order matches `StarTitleScreen.cpp:47-111`)

1. `skyBackdropDarken` flat rect over the cleared framebuffer.
2. `backdropImages`: centered drawable at `window*origin + offset - imageSize*(origin-0.5)`
   (`title.lua`), quad rect from `p1b_backdrop_rect`.
3. visible pane buttons: base image, or the hover image when pressed/hovered/keyboard-focused;
   a pressed button is drawn shifted by `buttonPressedOffset` (1,-1).
4. state pane for non-Main states: flat centered 112x44 ruled pane (real
   `charselection.config` pane via GuiReader is Deferred).
5. caption through E225 `TextPainter` (state caption; hint `ENTER=OK ESC=BACK` on Main);
   glyph quads come from a 5x7 bitmap atlas registered with `tp_register_glyph` + advances.
6. interface cursor quad at `(mouse.x - ox, mouse.y - (h - oy))` (`renderCursor`).

### Input (`p1b_title_event`, `InputEv`)

- mouse move/down/up: hover and press routing like `StarPane::sendEvent` +
  `ButtonWidget` — press on left-button down inside a widget, click fires on release inside
  the same widget; hover/press/hover_off logged.
- keyboard: Esc = TitleBack → `back()`; Down/Up move focus between the visible buttons;
  Return/Space activate the focused button.
- actions: `singleplayer` → SinglePlayerSelectCharacter, `back` → Main, `quit` → Quit
  (`finished`, `p1b_title_exit` 0), the remaining config keys switch their own states.

### Frames and event journal

`p1b_save_frame(path, frame)` writes the P14 framebuffer through `png_write` (rows are
screen-y bottom-up, so the PNG is upright); `p1b_save_log(path, lines)` writes the journal:
one `input …` line per event, `hover`/`hover_off`/`press`/`focus`/`activate`/`state`/
`title_back` lines, and one `frame N <State> <crc32 hex>` line per rendered frame.

### Explainable refusal

`p1b_title_load` returns `P1bInit { ok, code, msg }`:
- `P1B_EXIT_CONFIG` (2): `/interface.config` or `title.config` load/patch error (keeps the
  asset-layer text, e.g. `No such asset '/interface/windowconfig/title.config'`), or a parse
  error (missing key with the Json::get text, bad vec2/color, unknown button key).
- `P1B_EXIT_RESOURCE` (3): missing or undecodable resource —
  `BloodBound: missing required title resource <path> - Asset not found <path>` or
  `BloodBound: cannot decode title resource <path> - <apng message>`.

## 2. Tests (`bloodbound.P1b ...`) and independent vectors

Synthetic asset dirs under `_p1b_*` (removed at the end of each test), 160x80 window.

1. `title config patch chain and parse` — a `.patch.lua` adds +10 to every button offset,
   changes the tint and replaces the backdrop (base scale 0.25 → 1.0): asserts the patched
   values (offsets 50/18/14, darken [255,0,0,128], backdrop scale 1.0, origin .5/.5, button
   20x4, cursor 4x4 offset [1,0], pressed offset (1,-1)).
2. `first frame backdrop darken text and cursor` — expected pixels recomputed by hand:
   darken [255,0,0,128] over black = (128,0,0,191); 2x2 logo centered at (79,39)-(81,41)
   with bottom blue/white, top red/green; caption `M` column 0 pixel (30,6) white and its
   hole (31,6) = darken colour; hint `E` pixel (30,16) white; button base (12,52) =
   (40,80,120,255); cursor at mouse (100,60) → pixel (99,56) = (10,20,30,255); digest changes.
3. `mouse hover click opens character select back and quit` — hover swaps to the hover image;
   press shows it shifted (1,-1) (old left edge is backdrop again); release inside → state
   SinglePlayerSelectCharacter with `activate singleplayer`/`state …` in the log; back button
   (12,16), pane caption (30,24) white and pane blend (26,20) ≈ (27,18,25); Esc → Main;
   click quit → Quit, `finished`, exit 0.
4. `keyboard focus opens character select back and quit` — Down focuses singleplayer
   (highlight = hover image at (5,51)), Down/Up move focus, Return opens char select,
   Esc returns to Main, Up focuses quit, Return → Quit, exit 0.
5. `missing resource is refused with explanation` — logo removed → code 3 naming
   `/interface/title/logo.png`; `title.config` removed → code 2 with
   `No such asset '/interface/windowconfig/title.config'`; missing `mainMenuButtons` → code 2;
   unknown key → code 2 `Key 'bogus' not found in Map::get()`; corrupt PNG → code 3 with
   `is not a png image`.
6. `frames and event journal are saved` — three frames + `events.log` written; the PNGs
   decode back to 160x80 with the expected logo/caption/button/hover/back pixels; the log
   holds `frame 1 Main`, `hover singleplayer`, `activate singleplayer`,
   `state SinglePlayerSelectCharacter`, `frame 3 SinglePlayerSelectCharacter`.
7. `real title config and backdrop when present` — when the P0b reference `title.config` and
   the opensb `starbound.png` exist: parses the real config (backdrop
   `/interface/title/starbound.png` scale 0.5 origin .5/.5, 6 buttons with offsets
   125/100/5/25, darken [0,0,0,64], scripts `title.lua`), decodes the real 1200x420 PNG and
   checks the title.lua placement rect for 800x600 = (100,195)-(700,405).

All tests stay silent: no SDL, no GL context, no audio device — only the P14 software
framebuffer, file I/O in the probe cwd and the E218/E225 models.

## 3. Commands and counts (probe, lock wrapper, compiler 0.0.28)

Probe: `/tmp/midori/p1b/probe/` (`probe.blood` = `main.blood` + impl + tests, 156 095 lines;
`package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from the repo).

```bash
cd /tmp/midori/p1b/probe
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "D:/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" check probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "D:/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" test --engine native probe.blood -k 'bloodbound.P1b'
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` (exit 0) |
| targeted `-k 'bloodbound.P1b'` | `ok listed=0 picked=7 executed=7 passed=7 failed=0 skipped=0 refused=0` (exit 0) |
| collision scan `grep -cE "p1b_\|P1b\|P1B" main.blood` | 0 |
| `bun scripts/check-comments.mjs parts/impl1.blood parts/tests1.blood` | 0 findings (exit 0) |
| full suite / lint / release build | not run (optional for a draft) |

Reproduce the probe: `cp main.blood probe/probe.blood && cat parts/impl1.blood parts/tests1.blood >> probe/probe.blood`,
with `package.blood`, `workspace.blood`, `pkg/`, `vendor/` next to it.

## 4. Deferred / Injected / Divergences

- **Injected**: a 5x7 bitmap glyph atlas replaces FreeType rasterization of the real
  `/hobo.ttf` (E225d Deferred); the sky/planets (`EnvironmentPainter`) and the title music
  are absent (P7/P8); the char selection pane is a flat 112x44 modeled pane with a caption
  (real `charselection.config` through GuiReader is Deferred).
- **Deferred**: wiring the title model into the live windowed loop (P1a-2 bring-up + P1a-3
  loop) and a `playable.mjs title` scenario that saves frames + journal into the run dir;
  `misc.terry` logo animation; button hover/click/release sounds; the right-anchored button
  formula is implemented but no config in the reference exercises it.
- **Divergence**: keyboard focus navigation (Up/Down/Return) added — the original title
  screen only binds TitleBack (Esc); cursor placement uses interfaceScale 1; the text
  caption is a P1b addition (the original main menu text is baked into the button PNGs).

## 5. Next step

- ORC: append `impl1.blood` + `tests1.blood` to `main.blood`, run check + full suite.
- Next wave: call `p1b_title_load` from the windowed launch path, feed `p13_process_events`
  `InputEv` into `p1b_title_event`, render `p1b_title_frame` on the real GL frame, and have
  the `title` scenario save the PNG frames and `events.log` into `.playable-runs/<runId>/`;
  then replace the modeled caption/char-select pane with the real GuiReader panes.
