# perfring — midori-ver-drafts — r1 (allocation-free frame-time ring and FPS gate shape)

**Verdict: ACCEPT.** At `3e2cfbf` the appended `pfrg_*` block (`main.blood:163867..164496`, 630 lines) is a self-contained frame-time ring over the P13 loop seam: fixed 26-bucket histogram, nearest-rank p50/p90/p99/p99.9/max, a count of frames over 2× the budget, event markers, and a gate evaluator. `pfrg_step` mirrors `p13_run_frame` statement for statement while leaving the original untouched, and the instrumented loop produces frames identical to `p13_loop_run` (`p13_frame_diff` none, asserted in the author's test 5). The 5 `bloodbound.Perf` tests pass on a probe of the committed blob, the full suite is 740/740 headless under compiler 0.0.30, and two independent checks of mine confirm the percentile and gate semantics.

## State verified

- Commit `3e2cfbfb31d97d971907f2077e46c247f9f29842` (`feat: frame-time ring and histograms for the FPS gate`); LF blob `24397cf3f859f27c697b355ee56292ac5439f45905a2b9ca06e3d0aeb9758b65`, 164,496 lines (matches the SHA-256 ORC reported).
- `git diff 4f6f86d 3e2cfbf --numstat -- main.blood` = 724 added / 94 removed, which is **94 toolchain 0.0.30 one-line capability edits** (`std.os.Libc` added to `needs` lists, plus `e218c_pakh_view` gaining `needs { std.os.Libc }` — no logic change anywhere before the append) **plus the 630-line append** at `163867..164496`; `package.blood` and `vendor/` unchanged.
- Appended block: constants `PFRG_BUCKETS` 26 / marks 1,2,4,8,16 / budgets 16_666_667 and 33_333_333 / metrics 0..3 (`:163870`), `pfrg_edge_ns` + `pfrg_bucket` (`:163885`), `PfrgFrame`/`PfrgBuild`/`pfrg_*` builders (`:163924`), `PfrgRing` + `pfrg_ring_new/push/at` (`:164017`), insertion `pfrg_sort` + nearest-rank `pfrg_quantile` (`:164050`), `pfrg_stats` (`:164097`), `pfrg_over2x_per_window` (`:164180`), `PfrgGate`/`PfrgVerdict` + `pfrg_gate_eval/check` (`:164194`), `PfrgKnob`, `pfrg_step` (`:164252`), `pfrg_loop_run` (`:164315`).
- 5 tests at `:164351`, `:164375`, `:164411`, `:164430`, `:164446`: ring wrap/percentiles/histogram/per-window budget; warmup and gate metric choice; marker attribution; frame build boundaries; instrumented loop equals the P13 loop and push allocates nothing.

## Commands (all `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe of the committed blob, compiler 0.0.30)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.Perf'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=740 executed=740 passed=740 failed=0 skipped=0 refused=0`, exit 0, 190 s |
| `bun scripts/check-comments.mjs main.blood` (ran by me) | exit 0, no findings |

## Independent checks (own tests in a copy of the probe, `-k 'bloodbound.Perfverify'`, 2/2)

| Check | Outcome |
|---|---|
| 300-frame series: 296 frames at 10 ms and 4 at 40 ms (indices 10/50/100/200), warmup 1, budget 16.667 ms | `frames=299`, `p50=10 ms`, `p90=10 ms`, `p99=p99.9=max=40 ms`, `over2x=4` — nearest-rank ranks match my hand computation (`ceil(299·99/100)=297`). |
| Same series through the gate | `PFRG_METRIC_P50` → `p50_ok=true`, `over2x_ok=false`, `failed=3` (p99 also over 2× budget); `PFRG_METRIC_OVER2X` fails at `over2x_max=0` and passes at `over2x_max=4`. |
| Ring capacity 1 and window counting | `cap=1` keeps the newest frame only (`count=1`, `total=2`); `pfrg_over2x_per_window` with a 1 µs window returns 0 and with 100 ms over a single 50 ms spike returns 1. |
| Worst-frame tie | The worst frame reported is the *first* frame reaching the maximum (tie-break only fires while no worst is recorded), not the last — my first expectation was wrong, the implementation is consistent. |

## Read: seam vs original P13 loop

| Item | P13 original (unchanged) | Perf ring | Result |
|---|---|---|---|
| Frame body | `p13_run_frame` `main.blood:153427-153477`: events, input, update ticks, render + scene rects, tickers, quit flags, spare/sleep, `P13Frame`, `s.frame += 1` | `pfrg_step` `:164252` repeats the same statements in the same order, then adds `now_ns()` stamps around the update and present blocks and builds the `PfrgFrame` | Match; `pfrg_step` drops the unused `t0`/`fi_f` parameters of the original signature. |
| Loop | `p13_loop_run` `:153496-153516` with `p13_teardown` | `pfrg_loop_run` `:164315` same loop plus knob lookup per frame and `pfrg_ring_push` | Match; the original is untouched (no diff hunk touches `153427`/`153496`). |
| Divergence | — | body duplicated in `pfrg_step` rather than wiring the ring into `p13_run_frame` | Recorded in the wiki as Deferred; confirmed no stray caller of `pfrg_step` exists outside the tests. |
| Bucket table | — | 26 edges from 0.5 ms to 1 s, first edge ≥ ns, else bucket 25 | Test 1 pins the edges; my series lands in the expected buckets. |
| Quantiles | — | nearest-rank: `rank = ceil(n·num/den)`, clamped to `[1, n]` | Match to the definition; verified against a hand-computed 299-sample series. |
| Gate | owner rule (2027-01-02): hard `p50 ≤ budget` **and** `count(>2× budget) ≤ K ≈ 0` | `pfrg_gate_eval` with `p99_num/den = 2/1`, `p50_num/den = 1/1`, `over2x_max`; metric P99 / OVER2X / P50 / BOTH (= `p99_ok && over_ok`) | Partial — see Notes: the owner's `p50 ∧ over2x` shape is not one of the four metric values. |

## Injected / Deferred (as reported, confirmed in the block)

- Deferred: wiring `pfrg_step` into `p13_run_frame`, real GL present timing, real title assets.
- Injected: work counters and markers via `PfrgKnob`, synthetic title assets, the 16.667 ms budget, ring capacity, clock from `std.perf.now_ns()`.
- No display, SDL or device call in the block; all runs above were headless.

## Notes (non-blocking)

- **Gate shape:** `PFRG_METRIC_BOTH` is `p99_ok && over2x_ok`; the owner's rule recorded in `wiki/m29a-perf-ring.md` (`p50 ≤ budget` and `count(>2×) ≤ K`) therefore needs two verdicts today — `PFRG_METRIC_P50` plus `PFRG_METRIC_OVER2X` with `over2x_max = K` — or one more metric value. Worth settling before BLOO-64 re-measures against the gate.
- `pfrg_stats` declares `over2x` and never uses it, and walks the ring twice for the over-2× count (`over2x_total` in a second loop identical to the first).
- `pfrg_ring_at` takes the ring by value, so every call inside `pfrg_stats` clones the frame vector: stats are O(retained · cap). The allocation-free claim holds for the push path (author test 5 asserts `std.perf.heap_allocs()` unchanged over 480 pushes), not for `pfrg_stats`, which allocates its sample and histogram vectors.
- Not re-run by me: lint, release build, preview, `scripts/playable.mjs`.

## Next step

No change requested for perfring; the two tails the report records (title loop growth from `P14Gl.calls` cloning at `main.blood:154010`, sector streaming per tick) are BLOO-64.
