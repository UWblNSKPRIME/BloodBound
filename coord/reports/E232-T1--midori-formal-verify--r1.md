# E232-T1 — midori-formal-verify — r1

**Verdict: N/A (formal-verification deliverable).** The property check passes 532/532 on the current `main.blood` and fails 119/532 when the pre-fix E219d B1 bound is reintroduced; the skill is delivered in `.agents/skills/formal-verify-movement-tick/`.

## Read

- Original (read-only): `OpenStarbound/source/game/StarMovementController.cpp:342-376,477-696,1119-1122`; `base/StarWorldGeometry.hpp:121,157-185,210-227`; `core/StarMathCommon.hpp:150-152,209-214,237-248`; `core/StarVector.hpp:461-472`; `game/StarMovementController.hpp:280-292`.
- Blood: `main.blood` E219d block at the verified snapshot SHA256 `02d7d459e968901de180dcf9c44a026178920333763ba293f0cc1d027f93d9f7` (HEAD `dabb316`, E219d r2 commit `81cb45a`): `mv_limit_f32` 72504-72508, `mv_diff_f32` 72510-72516, `mv_set_pos`/`mv_translate`/`mv_set_vel` 72526-72538, `mv_tick_step` 72598-72613, `move_tick_master_snapshot` 72615-72770; E219b/c solver `mv_collision_separate` 71751, `mv_collision_move` 71961, `mv_query_plan` 72180, `mv_query_collisions` 72198.
- Reports/skills: `coord/reports/E219-T1--ver-e219d--r1.md` (B1), `E219-T1--orc-impl--r2.md` (fix), `wiki/m14r-tick-snapshot.md`, user skill `create-formal-verification-skill`, `statechart`.

## Target choice

Chosen: **(a) E219 movement tick float semantics**, property = no-collision tick world-geometry parity (position bits + rest state against a C++ oracle compiled from the unmodified original headers).

Why it is the strongest target:

- The harm is already demonstrated in this repo: E219d B1 (`ver-e219d r1`) — the float `nextafter` overload resolved the top-of-world bound to `H − 1 ULP` instead of `H`. Every entity on every frame goes through this function, the error is one ULP, and a resting entity at the top is woken every tick; hand-written tests never hit exact top-of-world values (`y == H`, `H ± ULP`, carry at `H`).
- Multiplayer parity (G2) compares positions across peers; a one-ULP boundary divergence is a real desync class.
- The property is numeric, so per the `create-formal-verification-skill` decision rule the fitting tool is property-based generated inputs against the real Blood code with a C++ oracle (no verifier targets Blood; TLA+/TLC has no f32 semantics).
- Compared with the other candidates: E220h net-delta ordering is TLA+-suited but its integration is fresh and its protocol invariants would be verified against a model, not the code; zstd/PNG/pak decode bounds were already covered by their verifiers; Lua 5.3.6 C FFI ABI already has `ver-lua53 r1` ACCEPT. E219d B1 is the only candidate with a proven, user-visible failure class that ordinary tests miss.

## Comparison

| Item | Original | Blood | Result |
|---|---|---|---|
| Y clamp bound `WorldGeometry::yclamp` (WG:179-181) | `clamp<float>(y, 0, std::nextafter(m_size[1], 0.0f))`; `m_size[1]` unsigned ⇒ double overload, bound rounds back to `H` for integer `H ≤ 2^24` | `mv_limit_f32`: `std.f64.from_bits(height.to_f64().to_bits() - 1u64).to_f32()` (fixed in `81cb45a`); pre-fix was `std.f32.from_bits(height.to_bits() - 1u32)` = `H − 1 ULP` | Match (fixed); pre-fix variant fails the check |
| X wrap `xwrap` (WG:157-162) | `pfmod<float>(x, m_size[0])`, width 0 returns x | `pfmod_f32(p.x, width.to_f32())`, width 0 returns x | Match |
| `diff` (WG:210-227) | `wrapDiffF`, y subtract | `mv_diff_f32` + `surf_raw.y - s.surf_pos.y` | Match |
| Frame start / countdown / schedule | M:483-531 | 72631-72666 | Match |
| Bypass loop | M:533-543 | 72672-72681 | Match |
| Rest test, final setter | M:665-693 | 72743-72763 | Match (R2/R1 known non-blocking edges excluded from generated inputs) |

## Independent recomputations

The oracle is `/d/Projects/BloodStarBound/BloodBound/.agents/skills/formal-verify-movement-tick/oracle/tick_oracle.cpp`: a C++ transcription of the original no-collision `tickMaster` path (`StarMovementController.cpp:477-696,342-376,1119-1122`) that calls the unmodified original `Star::WorldGeometry::limit`/`diff` (`StarWorldGeometry.hpp`), compiled with `clang++ -std=c++17 -DNDEBUG -ffp-contract=off` against `OpenStarbound/source`. The generator `scripts/gen_cases.mjs` emits 532 deterministic cases (seeded `0xE219D5A7`): top-of-world (9 heights × 5 offsets), near-top ULP (×3), rest-at-top (9 heights × 4 counts), surface carry (4), X-wrap (6 widths × 10 positions × 5 velocities = 300), random sweep (120).

| Input family | Expected | Blood actual | Method |
|---|---|---|---|
| case 0000 world 32×1, pos (4.125, 1), vel (0.5, 1), dt 0.125, g 16, 1×1 box, maxStep 0.25 | pos bits `40860000 3f800000`, ticks 0, resting false | match (532/532 pass) | generated probe vs compiled C++ oracle |
| broken variant (`--break-b1`), same case | y bits `3f800000` (1065353216) | `3f7fffff` (1065353215) | same probe on scratch copy with pre-fix bound |
| broken variant rest-at-top (all 36 cases, ids 0072-0107) | resting true, ticks decremented by 1, y = H | fails (clamped to H−1 ULP, wakes, re-arms rest) | same |
| broken variant total | 0 failed | 119 failed (top 36/45, top-ulp 27/27, rest-at-top 36/36, carry 2/4, random 18/120, wrap 0/300) | check log |

## Commands

All heavy runs via `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" ...` (wrapper; the 20:01Z lock reset intervened between runs).

| Command | Result |
|---|---|
| `bash .agents/skills/formal-verify-movement-tick/scripts/check.sh` (from BloodBound root) | exit 0, `ok listed=0 picked=532 executed=532 passed=532 failed=0 skipped=0 refused=0`, `check: PASS`; verified against `main.blood` SHA256 `02d7d459…` at HEAD `dabb316` |
| `bash .agents/skills/formal-verify-movement-tick/scripts/check.sh --break-b1` | exit 1, 413 passed / 119 failed, `check: FAIL`, counterexample `1065353215 != 1065353216` (case 0000) |
| `clang++ -std=c++17 -DNDEBUG -ffp-contract=off -O1 .../tick_oracle.cpp -o /tmp/midori/formal/oracle.exe` | compiled against unmodified original headers; oracle output 532 lines |
| `git show 81cb45a^:main.blood` vs `git show 81cb45a:main.blood` | confirms pre-fix bound `from_bits(height.to_bits() - 1u32)` and the fix `f64.from_bits(height.to_f64().to_bits() - 1u64).to_f32()` |

## Deliverables

- `BloodBound/.agents/skills/formal-verify-movement-tick/SKILL.md` — property and harm in one sentence each, one rerun command, failing-variant demo, scope/bounds/assumptions, coverage record with `main.blood` SHA256 and sync commit.
- `oracle/tick_oracle.cpp` — C++ oracle from the original headers.
- `scripts/check.sh`, `scripts/gen_cases.mjs`, `scripts/make_probe.mjs`, `scripts/report_failures.mjs`.
- Scratch: `/tmp/midori/formal/` (cases.json, cases.txt, expected.txt, probe/, check.log).

## Deferred / risks

- Covered only the no-collision tick path: collision blocks, moving-platform contacts, corrections, bounce/sticky/slope response, friction, buoyancy, speed limit, force regions, live sampling and multi-tick sequences are out of scope (documented in SKILL.md).
- The oracle re-implements `tickMaster` (it is not the compiled original `StarMovementController.cpp`, which has world/entity dependencies); geometry `limit`/`diff` are the original header code.
- E219d non-blocking R1 (f64 narrowing of zero tests) and R2 (`0.0001f32` vs double literal in the rest test) are deliberately excluded from generated inputs; they remain open as non-blocking notes in `ver-e219d r1`.
- `main.blood` is being modified concurrently by ORC (`02d7d459` → `167a66fa` during the final check); the recorded SHA256 is the snapshot the pass was confirmed on. The workflow checker currently reports 2 errors and 3 warnings from other threads' areas (dashboard counter, missing `statechart-e220h/SKILL.md`), none from this skill directory.

## Next step

ORC commits `.agents/skills/formal-verify-movement-tick/` (and this report). Next agent: rerun `bash .agents/skills/formal-verify-movement-tick/scripts/check.sh` after any change to `mv_*`/`move_tick_master_snapshot`, and move the sync SHA forward in `SKILL.md` only after the 532 cases are still green. A natural second target is a TLA+ model of E220h entity net-delta ordering once its integration settles (needs the `/statechart` TLC tooling).
