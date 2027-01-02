# PLAN — orc P5a-1 — r1 (live mod load plan)

**Integrated**: `main.blood` 168 727–169 238 — `p5a1_*` (3 tests `bloodbound.P5a1`) plus the `--mods-plan` wiring in `live_args` per `coord/reports/PLAN--midori-imp-p5a1--r1.md`; wiki `wiki/m31a-mods-load-plan.md`.

**Gates** (blood 0.0.30, `SDL_VIDEODRIVER=dummy`, lock wrapper): check ok; `bloodbound.P5a1` 3/3; full **780/780** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`; check-comments 0; `playable.mjs parts` ok. Live run on the real workshop profile: `BloodBound: mods plan ok sources=102 calls=1 scripts=1 errors=1 exit=0` (the one error is `assets.image` missing in the `opensb` postLoad script — P5a-2).

**Also filed**: the P4a-4 independent verdict (`coord/reports/P4a4--midori-ver-drafts--r1.md`, ACCEPT with one predicate fix required before integration: `p4b_can_place_material` must test the neighbour material's connectability per `StarWorldImpl.hpp:271-283`).

**Next**: P3b-1 r2 → P3b-2, Perf-2 (after BLOO-64's post-fix numbers), P4a-4 r2, P5a-2/P5a-3.
