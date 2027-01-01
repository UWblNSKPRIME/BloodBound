# PLAN — orc P1b-2 — r1 (scripted title session appended)

**Integrated**: `main.blood` 158 801–159 443 (`p1bc_*`/`P1bc*` 644 lines) plus the `--title-run DIR` wiring in `live_args` (64297, 64304, 64320, 64351) per `coord/reports/PLAN--midori-imp-p1bc--r1.md`; wiki `wiki/m25g-title-session.md`. Append-only for the block; no manifest, vendor or C shim change.

**Gates** (blood 0.0.28, `SDL_VIDEODRIVER=dummy`, `SDL_AUDIODRIVER=dummy`, lock wrapper): check ok; `bloodbound.P1bc` 5/5 (81 s); full **713/713** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`, `Loaded /interface/title/starbound.png`, exit 0; check-comments 0; `playable.mjs parts` ok.

**Not committed with this block**: `scripts/playable.mjs` title revision 2 (`title.run`, `title.frames`). Measured on the integrated release build: `./bloodbound.exe --title-run <dir> --workshop …` on the real config exits 3 with `BloodBound: missing required title resource /cursors/cursors.png:pointer - Invalid asset path` — finding F1 (`p1b_img_load` passes the `path:frame` string to `live_asset`), with F2/F3 also making an 800×600 frame cost minutes unpatched. The harness revision lands with fix wave BLOO-57.

**Next**: BLOO-57 fix wave (F1–F4) then the title scenario revision 2; independently, P3a-2 terrain and P3a-3 sector bring-up.
