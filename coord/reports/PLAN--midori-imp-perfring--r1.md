# PLAN — perf-ring — r1: frame-time distribution (p50 vs p99) and gate design

Owner thread: BLOO-63 (particle-1), wave `perf-ring`. Parts only; ORC appends them to `main.blood`.

**Verdict (the answer for the owner):** on this material `p50` is the stable number (spread 1–5% across
repeats) and must be the primary hard metric, but it misses every real hitch; the tail must be gated by
**frames over 2× budget per window** (a count), not by p99. p99 over a 60-frame window *is* the maximum
(nearest rank = 60), over 120 frames it is the 2nd worst, so its value moves with window length and with
whether the first-frame load or a streaming event landed in it; the count stays put (sector: 3 every 60
frames in all 5 repeats, spread 0). The tail in this port is deterministic and event-bound, not noise:
the sector-entry stall is ×40 of the steady p50 with a 2.5% repeat spread, and its frames carry the
SECTOR marker in all 5 repeats. The real GL present at 1280×720 is not covered by this experiment
(silent-tests rule), and the headless present path is 4–65× over a 60 fps budget, so ms thresholds must
wait for the GL path; what this experiment settles is the metric choice, warmup and attribution.

## 1. What / where

Parts (written outside the repo tree):

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/perf-ring/parts/impl1.blood` | 472 | prefix `pfrg_` / `Pfrg*` / `PFRG_`: allocation-free `PfrgRing`, `PfrgBuild`/`PfrgFrame` (update/present boundary timestamps, work counters, marker bitmask), fixed 26-bucket histogram, nearest-rank p50/p90/p99/p99.9/max, over-2×-budget count and 1-second window count, marker/spike correlation, gate evaluator with warmup and metric modes, instrumented P13 loop (`pfrg_step`/`pfrg_loop_run`) |
| `/tmp/midori/perf-ring/parts/tests1.blood` | 158 | 5 tests `bloodbound.Perf …` |

SHA256: impl `5b90c0cd261e6d39fc5700d0a62aa231b3f41335dc986d5c47059910f2c5798c`,
tests `c6482aad250915658fbf2d464954f58a15c1905daa7e8fe481d8d4bf89bf981f`.

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`.

Sources read: `p13_run_frame` `main.blood:153427`, `p13_loop_run` `main.blood:153496`,
`p13_process_events`/`p13_app_input`/`p13_scene_rects`; `p1b_title_load` `main.blood:155537`,
`p1b_title_frame` `main.blood:155862`, `p1b_title_event` `main.blood:155819`,
`p14_gl_call` `main.blood:154010`; `p3t_fill_sector` `main.blood:158671`,
`p3t_render_rect` `main.blood:158774`; `p3s_srv_new` `main.blood:161041`, `p3s_srv_tick`
`main.blood:161213`, `p3s_cli_tick` `main.blood:161417`; `move_tick_master_snapshot`
`main.blood:72088`. Skills: `benchmark-checklist`, `perf-evidence-report`.

### What the instrumentation records

- `PfrgFrame`: `update0/update1` and `present0/present1` timestamps (taken with `std.perf.now_ns()`
  around the update tick loop and around the present step), `total_ns`, work counters
  (`tiles`, `entities`, `lua_calls`) and a marker bitmask (`RESOURCE=1`, `SHADER=2`, `SECTOR=4`,
  `PNG=8`, `LUA=16`).
- Ring: preallocated `Vec<PfrgFrame>` of capacity `cap`; `pfrg_ring_push` writes by slot index and
  advances `head`; no allocation in the frame (asserted by a `heap_allocs` test over 480 pushes).
- Histogram: 25 fixed edges from 500 µs to 1 s plus an overflow bucket (26 buckets), computed over the
  ring at snapshot time.
- Quantiles: nearest-rank (`ceil(num·n/den)`), p50 1/2, p90 9/10, p99 99/100, p99.9 999/1000, max.
- Hitch count: `over2x` = frames with `total_ns > 2·budget` in the ring; `pfrg_over2x_per_window`
  counts over the newest frames that fit one `window_ns` (1 s) of frame time.
- Gate: `PfrgGate{budget_ns, p99/p50 multipliers, over2x_max, warmup, metric}` with
  `PFRG_METRIC_P99 | PFRG_METRIC_OVER2X | PFRG_METRIC_P50 | PFRG_METRIC_BOTH`; verdict carries
  per-metric booleans and a failure bitmask.
- Loop: `pfrg_step` mirrors `p13_run_frame` (same steps, same `P13Frame` output) and adds the
  timestamps and injected `PfrgKnob` (work counters/markers); test 5 asserts the `P13Frame` list of
  `pfrg_loop_run` is identical to `p13_loop_run` on the same adapter.

## 2. Experiment setup

Machine: Intel Xeon E5-2683 v3, 28 logical CPUs, 32 GB RAM, Windows; load average 3.29 at start
(`/proc/loadavg` in the shell); shared machine (other agents' builds may run; repeat spread is reported
for this reason). Toolchain `blood 0.0.30`; build `--release --opt 2`; `SDL_VIDEODRIVER=dummy
SDL_AUDIODRIVER=dummy` for every run. No window, no audio, no real GL.

Scaffold: `/tmp/midori/perf-ring/benchprobe/bench.blood` = current `main.blood` + `impl1.blood` +
scratch `scenes.blood`; the only edit to the scratch copy is a `--perf <scene>` branch at the top of
`main()`. Release binary: `perfbench.exe` (built via `blood-run.sh`). The delivered parts are
unaffected by that branch.

Scenes (all built from real game subsystems, no synthetic timers):

| Scene | Setup | Per frame update | Per frame present |
|---|---|---|---|
| `title-idle` | `p1b_title_load` on the P1b synthetic asset dir (real patch chain, PNG decode); frame 0 is the load and carries `RESOURCE|SHADER|PNG` (11) | frame 0 load only | `p1b_title_frame` (E12r tape + P14 software framebuffer + readback), 320×180 |
| `panel-open` | same title load; frames 1/2/3 = hover / mouse-down / mouse-up on the `options` button (→ `P1B_STATE_OPTIONS`, verified `panel_state=1`) | event processing | `p1b_title_frame`, 320×180 |
| `walk` | `p3t_t_template` + `p3t_mat_db_new`; 96×64 grid, six 32×32 sectors filled with `p3t_fill_sector`; atlas for the used materials | 64 `move_tick_master_snapshot` bodies, 220 tiles counted | `p3t_render_rect` for a 20×11 tile view (220 tiles) at scale 16 px, camera scrolls 1 tile/frame |
| `sector` | `p3s_srv_new(256×128)` + `p3s_srv_connect` + `p3s_cli_new`, handshake (`WorldStart`, ack, entity create), `window_border=16`, `presence_border=4`; client window centre moves one sector every 15 frames | `p3s_cli_tick` → `p3s_srv_handle` → `p3s_srv_tick` → `p3s_cli_on_packet`; frames receiving `TileArrayUpdate` carry `SECTOR` (4) and `tiles=1024·n` | `p3t_render_rect` 20×11 from the client grid |

Runs: 5 repeats per scene (repeat = fresh setup inside one process; each scene is a separate process),
120 frames at 320×180 for title/panel/walk, 60 frames at 320×180 for sector; one 1-repeat snapshot at
1280×720 for title/panel/walk (5 frames) and sector (18 frames). Rationale for 320×180 as the main
headless scale: the modelled present (software rasterizer / clone-heavy RD tape) costs ~70 ms/frame at
320×180 and ~1.1 s/frame at 1280×720, so ms values are model-path values, not GPU values.

## 3. Results — median [min,max] across 5 repeats, milliseconds

Budget assumed = 60 fps (16.667 ms) from the brief; "rel" uses 2× the warm p50 as the budget to compare
the metrics on the current model scale.

| Scene | cold frame | p50 | p90 | p99 | p99.9 | max | over 2×16.7ms | over 2×warm p50 | spikes and markers |
|---|---|---|---|---|---|---|---|---|---|
| title-idle | 76.9 [74.5, 225.1] | 142.6 [137.0, 156.2] | 262.6 [252.9, 279.3] | 284.1 [275.8, 385.0] | 421.0 [392.9, 495.9] | 421.0 [392.9, 495.9] | 120/120 | 1 [1, 7] | frame 0 = RESOURCE|SHADER|PNG (11); tail is a ramp, not a spike |
| panel-open | 74.0 [69.4, 217.7] | 39.2 [36.5, 41.9] | 50.3 [49.1, 53.3] | 54.1 [50.8, 141.1] | 74.0 [69.4, 217.7] | 74.0 [69.4, 217.7] | 83/120 [81, 100] | 0 [0, 2] | frame 0 = load (11); options frame is not a spike |
| walk | 70.2 [64.3, 72.6] | 67.2 [64.6, 69.2] | 71.3 [68.7, 71.9] | 72.6 [71.5, 74.0] | 72.9 [71.9, 74.2] | 72.9 [71.9, 74.2] | 120/120 | 0 | none; p99/p50 = 1.0–1.1 |
| sector | 13150 [13107, 13432] | 119.1 [117.6, 123.6] | 155.8 [149.2, 158.2] | 13150 [13107, 13432] (cold) / 4985 [4930, 5062] (warm) | 13150 / 4985 | 13150 / 4985 | 60/60 | 3 [3, 3] | SECTOR on frames 0, 15, 30, 45 in every repeat |

Hitch rate per second (over2x count ÷ total measured frame time): title 6.26/s, panel 17.83/s,
walk 14.84/s, sector 1.76/s at the 16.7 ms budget (all frames are over it), and 0.05/s, 0, 0, 0.09/s at
the relative 2× warm p50 budget.

1280×720 headless snapshot (1 repeat, 5/18 frames, not a distribution):

| Scene | p50 | max | notes |
|---|---|---|---|
| title-idle | 1082 ms | 1551 ms (frame 0) | present ≈ 1085 ms/frame (software rasterizer) |
| panel-open | 1089 ms | 1560 ms (frame 0) | options panel frames 498/472 ms |
| walk | 1118 ms | 1140 ms | present ≈ 1103 ms/frame (RD tape clone) |
| sector | 1147 ms | 14359 ms (frame 0) | 8 chunks over 18 frames |

Real GL at 1280×720: **not measured**. The only live path (`P14_LIVE_GL=1`, `p14_live_frame`) opens a
real window, which the owner's silent-tests rule forbids in a gate; by the rule it stays an owner hand
run. Therefore the gate cannot verify the GL present today; it verifies the headless seam only.

## 4. Tail composition and repeatability

- **sector**: the tail is entirely event-bound and deterministic. Frame 0 delivers 6 sectors
  (`tiles=6144`) in one tick: 13.11–13.43 s (spread 2.5%). Frames 15/30/45 each deliver 2 sectors
  (`tiles=2048`): 4.65–5.06 s (spread 2.6%), same indices in all 5 repeats, every one carrying the
  SECTOR marker. Cause: `p3s_srv_tick` fills each pending 32×32 sector on the tick
  (`p3t_fill_sector` → `wlt_block_info` per tile), serializes it into one `TileArrayUpdate` and the
  client applies all 1024 tiles in the same frame; cost ≈ 2.3–2.4 ms per tile across the three parts.
  The effect (×40 of p50) is far larger than the repeat spread (2.6%) — it is signal, not noise.
- **title-idle**: the tail is a monotone ramp, not an event. Frame time grows from ~48–79 ms at frame 1
  to 393–496 ms at frame 119. Cause: the title keeps the recording GL device state
  (`P1bTitle.gl`) across frames (`p1b_title_frame` `main.blood:155862` clones the title,
  `main.blood:155927` stores `t.gl = read.0`) and `p14_gl_call` (`main.blood:154010`) deep-clones the
  whole `P14Gl` (framebuffer + call list) on every recorded call, so each frame copies an ever-growing
  call list. p99 therefore depends on run length: at 120 frames p99 = 284 ms, max = 421 ms; warmup does
  not remove it.
- **panel-open**: loading the title is the only spike (frame 0, marker 11). The options panel itself is
  not: frames 3+ are ~39 ms at 320×180 (main was ~39 ms), 498/472 ms at 1280×720 against 1088 ms for
  the main screen. The rep 0 anomaly (frames 1–2 = 141/141 ms vs 51/53 ms in reps 1–4) is a
  process-start warm effect (first repeat right after launch, warm cache/code pages), not the panel.
- **walk**: no tail. p99 − p50 = 5.4 ms (8%), p99 spread across repeats 2.6 ms, worst frame index
  differs per repeat (109, 114, 2, 49, 34) — that spread is noise. A p99 threshold tighter than the
  ~7% spread would flap.
- **Repeatability rule applied**: sector effect (p99/p50 = 42) >> spread (2.6%) → real; walk effect
  (1.08) ≈ spread (3.5%) → no measurable tail; panel rep0 (141 vs 54 ms) > spread of reps 1–4
  (1.35–1.47 ratio) → cold-process effect, handled by warmup; title drift moves p99 by 38% across
  repeats at a fixed frame count — reproducible work, wrong place for a threshold.

## 5. Gate prototype — what the experiment settles

Metrics compared on this material:

| Metric | What the data shows | Verdict |
|---|---|---|
| p50 alone | sector p50 119 ms while frames take 5–13 s; title p50 hides the 2× ramp; but p50 is the most repeatable number (spread 1–5%) | keep as primary hard metric, not alone |
| p99 | over 60 frames p99 = max (nearest rank 60); over 120 frames = 2nd worst; sector p99 13150 (cold) vs 4985 (warm) vs 3 spikes per 60 frames; panel p99 swings 51→141 across repeats from a cold-process artifact | report-only; not the gate metric |
| count over 2× budget | sector 3 spikes per 60 frames in every repeat; title 1–7 (ramp); walk 0; at the absolute 16.7 ms budget all frames count because the model present is over budget | the tail gate metric; needs the real budget from GL |
| markers | every sector spike frame carried SECTOR (4/4 frames, 5/5 repeats); frame 0 carried 11 in every scene | attribution stays in the gate report |

Recommended design for the real gate (after the GL path):

- **Hard**: p50 ≤ budget (steady-state smoothness).
- **Hard**: frames over 2× budget per window ≤ K — a count, per scenario, with the window in frames
  not seconds for the headless check (e.g. 300 frames) and K = 0 for walk/title-idle; sector entry is
  a separate event metric (time from request to chunk applied) rather than a frame-count gate.
- **Soft / report-only**: p99, p99.9, max with their markers; the cold frame (frame 0) reported
  separately as a cold-start number (load + shader compile + first frame).
- **Warmup**: exclude frame 0 of each scenario from the steady metrics (load/compile/sector fill) and
  discard the first repeat of a process (cold pages: panel 141 vs 54 ms); use ≥ 300 frames per window
  so p99 is not the max. On this material warmup by 1 frame changed p99 from 13150 to 4985 in sector
  and from 385 to 275 in one title repeat — a threshold without warmup would measure a load event.
- **Thresholds in ms**: not set from this material. The headless present path is 4–65× over the 60 fps
  budget (walk p50 67 ms at 320×180, 1118 ms at 1280×720); the real GL present must be measured before
  ms thresholds are fixed. What is settled here: metric choice, warmup, count-over-window, markers.

## 6. What the experiment does NOT decide

- Target FPS and baseline hardware: 60 fps / 16.667 ms was assumed from the brief; the machine is a
  Xeon E5-2683 v3 server (28 logical CPUs, 32 GB), not a game baseline; concurrent agent builds share
  the machine.
- Which hitch is acceptable: how many >2× budget frames per second/minute may pass, or how long a
  sector-entry stall (4.7–5.1 s per 2 sectors here, 13 s for the initial 6) is allowed.
- Whether performance is gated in the ordinary PR gate or a separate bench job: the headless scenes
  measure the port's model path (software rasterizer, clone-heavy RD tape, 2.3 ms/tile sector fill),
  not the GPU; gating them now would gate the model, not the game.
- Real GL 1280×720 present time (not measured; silent-tests rule) and human perception per scene.
- Memory/GC and audio are out of scope.

## 7. Verification numbers

Commands (through the shared lock wrapper, compiler 0.0.30):

```
cd /d/Projects/BloodStarBound/BloodBound
bash .agents/skills/verify-bloodbound/scripts/build-probe.sh /tmp/midori/perf-ring/probe \
  /tmp/midori/perf-ring/parts/impl1.blood /tmp/midori/perf-ring/parts/tests1.blood
cd /tmp/midori/perf-ring/probe
bash .../blood-run.sh "D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe" check probe.blood
bash .../blood-run.sh "D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe" test --engine native probe.blood -k 'bloodbound.Perf'
bun scripts/check-comments.mjs <impl1> <tests1>
bun scripts/playable.mjs parts <impl1> <tests1>
grep -cE "pfrg_|Pfrg|PFRG_" main.blood
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` |
| targeted `-k bloodbound.Perf` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| collisions `pfrg_|Pfrg|PFRG_` in `main.blood` | 0 |
| `check-comments.mjs` on both parts | 0 findings (exit 0) |
| `playable.mjs parts` | ok / ok |
| probe | main.blood 163866 + 472 + 158 = 164498 lines, now sha256 `25bd33d7…` at HEAD `fab708a` |

Bench (scratch, reproducible):

```
cd /tmp/midori/perf-ring/benchprobe
bash .../blood-run.sh "D:/.../blood.exe" build --release --opt 2 -o perfbench.exe bench.blood
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy ./perfbench.exe --perf title 5 120 320 180
... panel 5 120 320 180 | walk 5 120 320 180 | sector 5 60 320 180
... title 1 5 1280 720 | panel 1 5 1280 720 | walk 1 5 1280 720 | sector 1 18 1280 720
```

Per-frame series and summary lines: `/tmp/midori/perf-ring/bench/runs/<scene>-<w>x<h>.log`; analysis
script `/tmp/midori/perf-ring/bench/analyze.py`.

Tests (5 blocks `bloodbound.Perf`):
1. ring wrap + percentiles + histogram + per-window count (fixed series 10→70 ms, cap 5, over2x=4);
2. warmup + gate metric modes (200 ms load frame vs 59×5 ms: p99 cold 200 ms vs warm 5 ms; p50 passes in
   both; over2x count 1 vs 0);
3. markers tie spikes to events (2 spikes, mask SECTOR|PNG|LUA, per-marker counts);
4. build records update/present boundaries (400/100/800 ns, saturating subtraction);
5. instrumented loop equals `p13_loop_run` frame-for-frame, ring holds the last `cap` frames, and 480
   pushes do not change `std.perf.heap_allocs()`.

## 8. Deferred / Injected / Divergence

- **Deferred**: wiring `pfrg_step` into `p13_run_frame` in `main.blood` (ORC's file; this part mirrors
  it and proves equivalence), real GL present timing, the real title assets (`--title-run` uses the
  owner's assets at 800×600).
- **Injected**: work counters and markers via `PfrgKnob`; synthetic title assets
  (`p1b_test_mkassets`); the 16.667 ms budget and the warm-relative budget; ring capacity; scene
  clocks come from `std.perf.now_ns()`.
- **Divergence**: `pfrg_step` duplicates the body of `p13_run_frame` (main.blood is ORC's; the original
  is not modified); the benchmark driver is scratch (not a part).

## 9. Next step

- ORC: append `impl1.blood` + `tests1.blood` to `main.blood`; then run full suite and wire `pfrg` into
  the live frame loop once the P1a-2/P1a-4 GL path exists, so the same ring can record the real GL
  present (owner hand run at 1280×720, `P14_LIVE_GL=1`).
- Owner decisions (section 6): target FPS/hardware, acceptable hitch budget and sector-entry time,
  whether the perf gate is hard in the PR gate or a separate bench job.
