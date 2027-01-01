# M29a — frame-time ring, histograms and the FPS gate shape

Integrated 2027-01-02: `main.blood` 163 867–164 496 (`pfrg_*`, 5 test blocks `bloodbound.Perf`). Draft `coord/reports/PLAN--midori-imp-perfring--r1.md`; ORC report `PLAN--orc-perfring--r1.md`.

- `pfrg_*` is an allocation-free frame-time ring over the P13 loop seam (`p13_run_frame` 153 427, `p13_loop_run` 153 496): fixed-bucket histogram, p50/p90/p99/p99.9/max, a count of frames over 2× the budget, work counters and event markers. Clock and the work/marker knobs are injected; no display or SDL call.
- Owner priority (2027-01-02): maximum FPS with near-zero hitches. The perf gate shape is a hard `p50 ≤ budget` plus `count(frames > 2× budget) ≤ K` with K ≈ 0 after warm-up, on a window of ≥300 frames that excludes frame 0 and the first repeat.
- Measured tails the draft reports: the title loop grows 48 → 496 ms over 120 frames (P14Gl.calls grows and is cloned into `p14_gl_call`, `main.blood:154010`), and sector streaming costs 2.3–2.4 ms per tile with a whole 32×32 sector in one tick (3 frames over 2× per 60). Both are fix wave BLOO-64.

## Deferred / Injected (from the draft)

Deferred: wiring `pfrg_step` into `p13_run_frame`, real GL present timing, the real title assets.
Injected: work counters and markers via `PfrgKnob`, synthetic title assets (`p1b_test_mkassets`), the 16.667 ms budget, ring capacity, scene clocks from `std.perf.now_ns()`.
Divergence: `pfrg_step` duplicates the body of `p13_run_frame` (the original loop is not modified).

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.Perf` | 5/5 |
| full suite | 740/740, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |

## Verification notes (independent pass)

- The worst frame is the first frame that reaches the maximum, not the last.
- `PFRG_METRIC_BOTH` is `p99_ok && over2x_ok`, so the owner's gate shape `p50 ≤ budget ∧ count(>2×) ≤ K` needs two verdicts today (`PFRG_METRIC_P50` + `PFRG_METRIC_OVER2X` with `over2x_max = K`) or a fifth metric value (carry into BLOO-64).
- `pfrg_stats` declares an unused `over2x` and walks the ring twice; `pfrg_ring_at` takes the ring by value, so stats cost O(retained·cap) — the allocation-free property holds for the push path only (carry into BLOO-64).
