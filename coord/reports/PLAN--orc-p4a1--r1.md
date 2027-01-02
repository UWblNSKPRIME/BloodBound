# PLAN — orc P4a-1 + P4b-1 — r1

**Integrated** in one commit: P4a-1 (`main.blood` 164 497–165 198, `p4h_*`, 4 tests `bloodbound.P4h`) per `coord/reports/P4a-1--BLOO-66--r1.md`, wiki `wiki/m30a-mining-and-drops.md`; P4b-1 (`main.blood` 165 199–165 646, `p4s_*`, 4 tests `bloodbound.P4s`) per `coord/reports/PLAN--midori-imp-p4b1--r1.md`, wiki `wiki/m30b-world-disk-layer.md`. Append-only; no manifest or vendor change.

**Gates** (blood 0.0.30, `SDL_VIDEODRIVER=dummy`, lock wrapper): check ok; `bloodbound.P4h` 4/4; `bloodbound.P4s` 4/4; full **748/748** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`; check-comments 0; `playable.mjs parts` ok.

**Next**: P4a-2 pickup and inventory moves, P4b-2 player and universe storage; P3b-1 r2 and P3b-2 wait on the controller block.
