# PLAN — orc P4a-3 + P4b-3 — r1

**Integrated** in one commit: P4a-3 (`main.blood` 167 282–167 867, `p4c_*`, 10 tests `bloodbound.P4c`) per `coord/reports/PLAN--midori-imp-p4a3--r1.md`, wiki `wiki/m30e-crafting-queue.md`; P4b-3 (`main.blood` 167 877–168 714, `p4z_*`, 5 tests `bloodbound.P4z` + the `--persist-run DIR` wiring in `live_args`, `scripts/playable.mjs` `persist` scenario r1 with the `persist` and `persist-files` check kinds) per `coord/reports/PLAN--midori-imp-p4b3--r1.md`, wiki `wiki/m30f-persist-scenario.md`.

**Gates** (blood 0.0.30, `SDL_VIDEODRIVER=dummy`, lock wrapper): check ok; `bloodbound.P4c` 10/10; `bloodbound.P4z` 5/5; full **777/777** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`; check-comments 0; `playable.mjs parts` ok; `bun scripts/playable.mjs persist --seed 42` 6/6 (run `20270102T094929Z-42`).

**Next**: P4a-4 build/place/interact (BLOO-72); P4b-2 follow-up for the `p4u_store_list_by_name` substring finding.
