# PLAN — orc perf-ring — r1

**Integrated**: `main.blood` 163 867–164 496 — the frame-time ring (`pfrg_*`, allocation-free, fixed buckets, p50/p90/p99/p99.9/max, count over 2× budget, work counters and markers) per `coord/reports/PLAN--midori-imp-perfring--r1.md`; wiki `wiki/m29a-perf-ring.md`. Append-only; no manifest or vendor change.

**Gates** (blood 0.0.30, `SDL_VIDEODRIVER=dummy`, lock wrapper): check ok; `bloodbound.Perf` 5/5; full **740/740** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`.

**Next**: BLOO-64 perf fixes — P14Gl.calls growth (title 48 → 496 ms) and sector streaming per tick — then re-measure against the gate shape `p50 ≤ budget`, `count(>2× budget) ≤ K ≈ 0`, window ≥300 frames.
