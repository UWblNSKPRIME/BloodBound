---
name: formal-verify-movement-tick
description: "Property-based formal verification of the E219 movement tick world-geometry property in BloodBound (move_tick_master_snapshot, mv_limit_f32, mv_diff_f32 and the rest of the no-collision tick path). Use when editing any mv_tick_*/mv_limit_*/move_tick_master_snapshot code, the world geometry clamp/wrap, or the E219d tick snapshot, or when asked to recheck the movement-tick top-of-world boundary parity property."
---

# Formal verification: movement tick world geometry (E219d)

## The property and the harm

**Property:** one call to `move_tick_master_snapshot` on a world with no collision geometry returns exactly the original C++ `MovementController::tickMaster` result — bit-for-bit in f32, with X wrapped by the original `WorldGeometry::xwrap` (`pfmod`) rule, Y clamped into `[0, H]` at the original `WorldGeometry::yclamp` bound (which for integer height `H ≤ 2^24` is exactly `H`), and the same rest state (`resting`, `rest_ticks`).

**Harm:** the E219d B1 class of bug — clamping Y to one float step below the world height instead of `H` — puts an entity at `H − 1 ULP` at the world top and wakes a resting entity there every tick; movement parity breaks at a boundary that unit tests never hit, and it is invisible in ordinary physics because the error is one ULP.

## Run it

From the BloodBound repository root:

```sh
bash .agents/skills/formal-verify-movement-tick/scripts/check.sh
```

Pass: `ok listed=0 picked=532 executed=532 passed=532 failed=0 skipped=0 refused=0` and `check: PASS`, exit 0 (about 30 s warm, a few minutes cold because it runs one `blood test` through the shared slot lock).

Fail: exit 1, the failing-case names and their inputs/expected oracle bits are printed by `scripts/report_failures.mjs`. A failure means either a real violation (report it in code terms: input, expected, Blood actual, original `file:line`, Blood `main.blood` line) or a modeling drift (see "Updating" below) — do not weaken the assertions or the case set.

What the command does (all scratch under `/tmp/midori/formal`, never touches `main.blood`):

1. `scripts/gen_cases.mjs` writes 532 deterministic cases (`cases.json`, `cases.txt`): top-of-world, near-top ULP, rest-at-top, surface carry, X-wrap, and a seeded random sweep.
2. `oracle/tick_oracle.cpp` is compiled with clang against the unmodified original headers (`OpenStarbound/source`) and run on `cases.txt`; its expected position bits, `rest_ticks`, `resting` go to `expected.txt`. The world limit/diff comes directly from the original `Star::WorldGeometry` (`base/StarWorldGeometry.hpp`), so the Y bound is the original `std::nextafter(m_size[1], 0.0f)` double-overload result.
3. `scripts/make_probe.mjs` writes `/tmp/midori/formal/probe/probe.blood` = current `main.blood` + generated helpers `fvmt_*` + one test per case (`bloodbound.FVMT NNNN ...`) that calls the real `move_tick_master_snapshot` and compares output bits against the oracle.
4. `blood test --engine native probe.blood -k 'bloodbound.FVMT'` runs through `/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh` (shared slot lock, never bypassed).

Overridable paths: `ORIG_SRC`, `BLOOD_EXE`, `BLOOD_RUNNER`, `FVMT_WORK`, `CLANG` (default `/d/Apps/LLVM/bin/clang++`).

Why this tool: no formal verifier targets the Blood language, and the property is numeric f32 parity, so the fitting check is property-based generated inputs against the real Blood function with a C++ oracle compiled from the original headers. TLA+/TLC is not used for this property (it has no numerical float semantics).

## Failing-variant demonstration

```sh
bash .agents/skills/formal-verify-movement-tick/scripts/check.sh --break-b1
```

This patches only the scratch copy of `main.blood`, replacing the fixed bound expression in `mv_limit_f32` with the pre-fix E219d B1 expression (`std.f32.from_bits(height.to_bits() - 1u32)`). It must fail: 119 of 532 cases fail, exit 1, for example:

- case 0000 (`top H=1 posy=1`): world 32×1, `pos=(4.125, 1)`, `vel=(0.5, 1)`, `dt=0.125`, gravity 16, 1×1 local box, max step 0.25 — oracle `pos=(4.1875, 1.0)`; broken Blood returns `y = 0.99999994` (`0x3f7fffff`, assert `1065353215 != 1065353216`);
- all 36 `rest-at-top` cases fail: a resting entity at `y = H` with a zero surface delta is clamped to `H − 1 ULP`, wakes, runs a substep, and re-arms its rest timer instead of decrementing it.

## Findings so far

- The pre-fix code (`main.blood` before commit `81cb45a`, "E219d r2: fix yclamp bound (B1)") had this exact B1 expression. The failing-variant demo reproduces the verifier `ver-e219d r1` counterexample class on the real Blood function.
- Commit `81cb45a` fixed the bound to `std.f64.from_bits(height.to_f64().to_bits() - 1u64).to_f32()` (the double `nextafter` rounded back to float, i.e. exactly `H` for integer `H ≤ 2^24`). On the verified snapshot below the check passes 532/532.
- Remaining known non-blocking E219d items are outside this property (rest-test `0.0001f32` vs double literal R2, zero-test f64 narrowing R1); the generated cases stay away from those exact boundaries.

## Scope, bounds, assumptions

Verified (all in `main.blood`):

| Function | Covered behaviour |
|---|---|
| `move_tick_master_snapshot` (`main.blood:72615` at the verified snapshot) | frame start slot/diff/translate/`setVelocity`, rest countdown, substep schedule, bypass loop, rest test, final `setVelocity`, position/rest output |
| `mv_limit_f32`, `mv_diff_f32` (`72504-72516`) | X `pfmod` wrap (width 0 disables), Y clamp bound, wrapped X diff |
| `mv_set_pos`, `mv_translate`, `mv_set_vel`, `mv_clamp_speed_f32` (`72517-72539`) | limit-before-store, wake-on-change, wake-on-velocity-change |
| `mv_tick_step` (`72598`), `mv_tick_body`, `mv_find_slot` (`72567-72597`), `mv_collision_move` / `mv_collision_separate` (`71751`, `71961`) with zero candidate polygons | body rebuild, speed/vdir, plan/collect/solve call, no-candidate commit path |
| `mv_step_response`, `mv_cancel_axis_f32`, `mv_lfunit` | only the no-correction path (no geometry) |

Bounds and assumptions:

- 532 cases: widths `{0, 1, 32, 100, 257, 4096}`, integer heights `{1, 2, 16, 32, 100, 257, 4096, 65535, 100000}` (all exactly representable in f32), `dt ∈ {0.016, 1/60, 0.125, 0.5}`, world gravity `{0, 16, 80}`, gravity multiplier `{0, 0.5, 1, 2}`, max-movement-per-step `{0, 0.25, 1}`.
- Scene has no collision blocks and no moving slot selected by the solver (`blocks = []`, moving list contains at most the frame-start carry slot used in `rest-at-top` / `carry` families).
- Params fixed by construction: friction disabled, `liquidBuoyancy = airBuoyancy = 0`, `speedLimit = None`, sticky/bounce/slope-sliding off, `restDuration = 3`.
- The oracle re-implements the no-collision `tickMaster` path in C++ from `StarMovementController.cpp:477-696,342-376,1119-1122`; geometry `limit`/`diff` are the original header code. Generated cases avoid the `0.0001` rest-test f32/double boundary.

Left out (not verified by this check):

- collision geometry (blocks, moving platforms, Null collision, corrections, bounce, sticky, stick response) — the E219b/E219c solver;
- friction, buoyancy, slope sliding, speed limit, force regions, live liquid percentage sampling;
- multi-tick sequences, surface carry across frames, live world/entity queries, render/engine wiring;
- non-integer or `> 2^24` heights and `NaN`/`Inf` inputs.

## Coverage record and sync commit

- Last confirmed (2026-12-31 maintenance audit) against `main.blood` SHA256 `0e7bdedbf79b8d4edaeffc9337c23c86e47bbe301e11a334dd9ef7c79d827ef7` (worktree at HEAD `db25684`, 134585 lines; the E219d block is byte-identical to commit `81cb45a`, every commit `81cb45a..db25684` only appends lines after it), result 532/532 pass, exit 0; `--break-b1` fails 119/532 as before.
- Earlier confirmations: `02d7d459e968901de180dcf9c44a026178920333763ba293f0cc1d027f93d9f7` at HEAD `dabb316` (2026-12-30).
- Move this sync point forward only after re-running `check.sh` and confirming the 532 cases still describe the code at the new `main.blood` (function names, scene/state struct fields, and the fixed bound line in `scripts/check.sh --break-b1`).
- Line numbers drift with each integration; the table above is from the verified snapshot. Locate functions by name: `grep -n "priv fn mv_limit_f32\|priv fn move_tick_master_snapshot" main.blood`.

## Updating the verification

- If a covered function or struct field is renamed or changed in meaning, update `scripts/make_probe.mjs` and `oracle/tick_oracle.cpp` together, then rerun `check.sh` and the `--break-b1` demo.
- If the tick gains new in-scope behaviour (e.g. friction or geometry committed into the snapshot), add a new generated family to `scripts/gen_cases.mjs` rather than relaxing existing assertions; keep the oracle transcription one-to-one with the original `file:line`.
- If the fixed bound expression in `mv_limit_f32` changes, update the `from` string in `scripts/check.sh --break-b1` so the failing variant still applies.
- Keep generated test names under the `bloodbound.FVMT` prefix; the probe helper names use the `fvmt_` prefix.
