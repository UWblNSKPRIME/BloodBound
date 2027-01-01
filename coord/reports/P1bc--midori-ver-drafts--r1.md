# P1b-2 — midori-ver-drafts — r1 (scripted title session on the loop seam)

**Verdict: ACCEPT.** The P1bc block appended at `2c21fc4` is code-identical to the author draft, the four `--title-run` wiring edits in `live_args` are the ones described, the 5 `bloodbound.P1bc` tests pass on a probe of the committed blob, and the full suite is 713/713 headless. The known F1 gap (`--title-run` against the real workshop config stops on the cursor resource) is recorded in the author and ORC reports and is not a regression of this block.

## State verified

- Commit `2c21fc4`; LF blob `2437617730066b3cd5918a4828bc95c23fb5629f241b23e53bf7ce84c30d6405`, 159,443 lines.
- Block `158801..159443` (644 lines; 587 non-comment code lines) equals `/tmp/midori/p1bc/parts/impl1.blood` + `tests1.blood`; `git diff bc3de5f 2c21fc4 -- main.blood` = 644 lines appended plus the four wiring hunks, no deletions elsewhere; `package.blood` / `vendor/` untouched.
- 5 tests: title session saves frames and events; frames before/after input differ inside the button box; keyboard input through the p13 seam; missing resource and config refused before the loop; run without quit ends with exit 1.

## Wiring edits (`live_args`, diff `bc3de5f..2c21fc4`)

| Hunk | Check |
|---|---|
| `let title_dir = ""` among the locals | present. |
| `--help` text adds `--title-run DIR  run the scripted title session and save frames + events.log` | present. |
| option parse `else if arg == "--title-run" { title_dir = value.clone() }` | present; unknown options still fail as before. |
| before the default `live_json` path: `if title_dir != "" { let r = p1bc_title_session(assets, 800, 600, seconds, title_dir); write msg; e218c_live_close(assets); return r.exit_code }` | present; the default `--json`/preview path is untouched when the flag is absent. |

## Commands (all `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe of the committed blob)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P1bc'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` (81 s) |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=713 executed=713 passed=713 failed=0 skipped=0 refused=0` (130 s) |

## Read: what the block does

| Item | Behaviour |
|---|---|
| Session driver | `p1bc_title_session` → `p1b_title_load` (P1b title config + PNG decode); failure returns the P1b code (2/3) before any directory or file is created (test 4 pins no `events.log` and no `frames/` on failure). Then `make_dir_all(dir/frames)` and `p1bc_run_loop`. |
| Frame loop | `p1bc_step`: `p13_run_frame` (P1a-3 loop) → the frame's `input_log` fed to `p1b_title_event` → `p1b_title_frame` (P1b render + `p14_render_tape` readback); title finished sets `quit_requested`. 9 scripted frames (hover/press/release singleplayer, Esc back, hover/press/release quit) via `p13_adapter_frame`; budget `P1BC_MAX_FRAMES` 16. |
| Outputs | `frames/NNN-<state>.png` (padded index, state slug) and `events.log` = title journal + loop log; `p13_teardown` and `p13_exit_code` at the end. Exit 0 when finished with exit code 0, 1 when the script ends without Quit, 4 on I/O failure |
| PNG writer | `p1bc_png_stored`: IHDR + one `IDAT` built by `png_zlib_store` (stored blocks), rows flipped back from the bottom-up P14 framebuffer; test 1 reads the files back with the E218 decoder. |
| Silence | No SDL/GL/audio calls: the session is the P13 model loop + P14 software framebuffer; the tests run under `provide { std.sys.Host }` and `SDL_VIDEODRIVER=dummy`. |

## Known gap (not a blocker for this block)

- ORC and the author both record that on the integrated build `./bloodbound.exe --title-run <dir> --workshop …` against the real config stops with exit 3 `missing required title resource /cursors/cursors.png:pointer - Invalid asset path` (finding F1), and that F2–F4 make an 800×600 frame slow without the pending P14/E218 patches. The `scripts/playable.mjs` title scenario revision (`title.run`, `title.frames`) is not in this commit. F1–F4 and the harness change are assigned to the follow-up wave; the synthetic-asset tests here pass, so the block is a valid seam.
- I did not rebuild the release binary to reproduce F1; the statement above is taken from the ORC and author reports, not re-measured.

## Notes (non-blocking)

- Not re-run by me: lint, release build, preview, `check-comments`.

## Next step

No change requested for P1b-2; F1–F4 and the playable title scenario remain with the follow-up wave.
