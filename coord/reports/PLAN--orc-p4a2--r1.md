# PLAN — orc P4a-2 + P4b-2 — r1

**Integrated** in one commit: P4a-2 (`main.blood` 165 647–166 481, `p4p_*`, 9 tests `bloodbound.P4p`) per `coord/reports/P4a-2--BLOO-68--r1.md`, wiki `wiki/m30c-pickup-and-inventory.md`; P4b-2 (`main.blood` 166 482–167 281, `p4u_*`, 5 tests `bloodbound.P4u`) per `coord/reports/PLAN--midori-imp-p4b2--r1.md`, wiki `wiki/m30d-player-and-universe-storage.md`. Append-only; no manifest or vendor change.

**Gates** (blood 0.0.30, `SDL_VIDEODRIVER=dummy`, lock wrapper): check ok; `bloodbound.P4` 22/22; full **762/762** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`; check-comments 0; `playable.mjs parts` ok.

**Next**: P4a-3 crafting and P4b-3 persist scenario.
