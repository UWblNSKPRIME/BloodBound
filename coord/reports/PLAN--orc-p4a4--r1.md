# PLAN — orc P4a-4 — r1

**Integrated**: `main.blood` 170 630–171 915 — P4a-4 r2 (`p4b_*`/`P4b*`, 5 tests `bloodbound.P4b`) per `coord/reports/PLAN--midori-imp-p4a4--r1.md`; the r1 verdict required the `isConnectableMaterial` predicate fix (`coord/reports/P4a4--midori-ver-drafts--r2.md`), which r2 carries with a regression vector. Wiki `wiki/m30g-build-place-interact.md`. Append-only; no manifest or vendor change.

**Gates** (blood 0.0.30, `SDL_VIDEODRIVER=dummy`, lock wrapper): check ok; `bloodbound.P4b` 5/5; full **794/794** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`.
