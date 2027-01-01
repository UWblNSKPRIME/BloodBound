# PLAN — orc P3a-1 — r1 (sector tile grid appended)

**Integrated**: `main.blood` 158 112–158 790 — P3a-1 (`p3t_*`/`P3t*`, 57 names, 0 collisions, 5 tests) per `coord/reports/PLAN--midori-imp-p3a1--r1.md`; wiki `wiki/m26a-sector-tile-grid.md`. Append-only; no manifest or vendor change.

**Gates** (blood 0.0.28, `SDL_VIDEODRIVER=dummy`, `SDL_AUDIODRIVER=dummy`): check ok; `bloodbound.P3a1` 5/5; full 708/708; lint 0 `: error lint`; release build ok; preview `OK 102 sources`; `playable.mjs parts` 0 findings; check-comments 0.

**Next**: P3a-2 terrain generation and P3a-3 sector bring-up (both depend on this grid).
