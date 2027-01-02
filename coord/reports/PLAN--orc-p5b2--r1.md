# PLAN — orc P5b-2 — r1 (fixed mod set scenarios)

**Integrated**: `main.blood` 173 901 → 174 473 — `p5b2_*` (3 tests `bloodbound.P5b2`), `--mods-run` switched from `p5b1_session` to `p5b2_session` per `coord/reports/PLAN--midori-imp-p5b2--r1.md`; `scripts/playable.mjs` replaced with the P5b-2 harness (`mods --matrix g1-real`). Wiki `wiki/m31d-fixed-mod-set.md`.

**Gates** (blood 0.0.30, `SDL_VIDEODRIVER=dummy`, lock wrapper, solo): check ok; `bloodbound.P5b` 6/6; full **806/806** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`; check-comments 0; `mods --matrix g1` 7/7 and 8/8; `mods --matrix g1-real` **7/7 mods, 13/13 scenarios**.

**Next**: P5a-4 (host-op `assets.parseJson` and friends to bring the live workshop plan to errors=0), P5a-3 r2 bounded diagnostics.
