# PLAN — orc P3a-3 — r1 (sector bring-up appended)

**Integrated**: `main.blood` 160 325–161 718 — P3a-3 (`p3s_*`/`P3s*`/`P3S_*`, 86 definitions, 0 collisions, 5 tests `bloodbound.P3s`) per `coord/reports/P3a-3--BLOO-56--r1.md`; wiki `wiki/m26c-sector-bring-up.md`. Append-only; no manifest or vendor change.

**Gates** (blood 0.0.28, `SDL_VIDEODRIVER=dummy`, `SDL_AUDIODRIVER=dummy`, lock wrapper): check ok; `bloodbound.P3s` 5/5; full **723/723** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`; check-comments 0; `playable.mjs parts` ok.

**Next**: P3a-4 Lua world bindings (`world.*` → `p3s_srv_add_entity` / `p3s_srv_tick`) per `PLAN--orc-p3--r1.md`.
