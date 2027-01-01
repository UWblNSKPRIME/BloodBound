# PLAN — orc P1b — r1 (title screen appended)

**Integrated**: `main.blood` 154 859–156 096 — P1b (`p1b_*`/`P1b*`, 80 names, 0 collisions, 7 test blocks `bloodbound.P1b`) per `coord/reports/PLAN--midori-imp-p1b--r1.md`; wiki `wiki/m25d-title-screen.md`. Append-only, no manifest or vendor changes.

**Gates** (blood 0.0.28, `SDL_VIDEODRIVER=dummy`, `SDL_AUDIODRIVER=dummy`): check ok; `bloodbound.P1b` 7/7; full 693/693; lint 0 `: error lint`; release build ok; `playable.mjs title` 3/3; preview `OK 102 sources`; `playable.mjs parts` 0 findings; check-comments 0.

**Open**: wiring `p1b_title_load`/`event`/`frame` into the P1a-2/P1a-3 window loop and saving frames plus `events.log` from the `title` scenario (separate small wave); deferred items in the wiki.
