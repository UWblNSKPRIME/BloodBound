# PLAN — orc P3b-1 + P3b-2 — r1

**Integrated** in one commit: P3b-1 r2 (`main.blood` 169 239–170 115, `p3m_*`, 5 tests `bloodbound.P3b1`) per the updated `coord/reports/PLAN--midori-imp-p3b1--r1.md` (the three red assertions of r1 were wrong test expectations, not code); P3b-2 (`main.blood` 170 116–170 629, `p3x_*`, 4 tests `bloodbound.P3x`) per `coord/reports/PLAN--midori-imp-p3b2--r1.md`. Wikiforms `wiki/m26e-player-control.md`, `wiki/m26f-sector-transitions.md`. Append-only; no manifest or vendor change.

**Gates** (blood 0.0.30, `SDL_VIDEODRIVER=dummy`, lock wrapper): check ok; `bloodbound.P3b1` 5/5; `bloodbound.P3x` 4/4; full **789/789** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`.

**Also**: P5a-3 (BLOO-77) was appended and gated green (fixtures: `bloodbound.P5a3` 4/4) but **held back from the commit**: with it, `bloodbound.exe --mods-plan --clean` over the real sources does not finish in 10 minutes (the new diagnostics pass applies every patch target over 102 sources, including the 50 387-entry base pak), where P5a-1 alone answered in seconds. Returned to the author to bound the diagnostics pass.
