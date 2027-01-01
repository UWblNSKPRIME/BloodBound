# M25d — P1b title screen from real resources (state machine, input, frame, logs)

Integrated 2027-01-01: `main.blood` 154 859–156 096. Draft `coord/reports/PLAN--midori-imp-p1b--r1.md`; ORC report `PLAN--orc-p1b--r1.md`.

- `p1b_title_load`: reads `/interface.config` and the patched `/interface/windowconfig/title.config` through `live_json_v2` (`.patch` / `.patch.lua` chain), the cursor config, and the backdrop/button/hover PNGs through `live_asset` + `apng_decode`.
- State machine from `StarTitleScreen.cpp:489-534`: Main, Options, Mods, Single*/Multi* select/create/connect, Start*, Quit.
- `p1b_title_event`: mouse hover/press/release like `Pane` + `ButtonWidget`, `Esc` = `TitleBack`, Up/Down + Return/Space.
- `p1b_title_frame`: darken → `backdropImages` placed as in `title.lua` → buttons with hover/pressed state and the `(1,-1)` offset → status panel → label/hint through the E225 `TextPainter` → cursor, over the E12r/P14 software frame buffer.
- `p1b_save_frame` writes the frame PNG and `p1b_save_log` the input/hover/press/activate/state/focus/digest journal.
- 80 new names, 0 collisions; 7 test blocks `bloodbound.P1b` over synthetic asset directories with the real patch chain.

## Deferred / divergence (from the draft report)

- 5x7 bitmap glyph atlas instead of FreeType `/hobo.ttf` (E225d); sky/planets/music (P7/P8); character-select panel flat; logo animation and sounds.
- Divergence: keyboard focus navigation added (the original only binds Esc).

## Next

Wire `p1b_title_load`/`event`/`frame` into the P1a-2/P1a-3 window loop and have the `title` scenario save frames plus `events.log` (small follow-up wave).

## Gates (blood 0.0.28, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P1b` | 7/7 |
| full suite | 693/693 passed, failed=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build / preview | ok · `OK 102 sources` |
| `playable.mjs title` | 3/3 |
| check-comments | 0 findings |
