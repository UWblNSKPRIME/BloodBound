# E232-T1 — midori-formal-maint — r1

**Verdict: in-sync.** The covered E219d tick code is byte-identical to the last-confirmed commit since `81cb45a`; the property check passes 532/532 on the current `main.blood`, the failing-variant demo still fails 119/532, and the sync record in `SKILL.md` was moved forward to `HEAD db25684`.

## Read

- Skill: `.agents/skills/formal-verify-movement-tick/SKILL.md`, `oracle/tick_oracle.cpp`, `scripts/check.sh`, `scripts/gen_cases.mjs`, `scripts/make_probe.mjs`, `scripts/report_failures.mjs`.
- Maintenance procedure: `maintain-formal-verification-skill` (outcomes: in-sync / updated / bug / blocked; diff covered code from the sync commit; rerun; judge pass/fail; update the skill).
- Original (read-only): `OpenStarbound/source/game/StarMovementController.cpp:477-696`, `base/StarWorldGeometry.hpp:157-185,210-227`; `game/StarWorldClient.cpp:960-1015`; `game/StarWorldServer.cpp:666,2399-2449`.
- Blood: `main.blood` E219d block (`mv_limit_f32` 72504, `mv_diff_f32` 72510, `mv_clamp_speed_f32` 72517, `mv_set_pos`/`mv_translate`/`mv_set_vel` 72526-72538, `mv_tick_step` 72598, `move_tick_master_snapshot` 72615), E220h block (`wsv_*` 116457-118170, `wcl_*` 118176-119300), `EntDelta` 28729.
- Commits: `81cb45a` (last E219d change, E219d r2 B1 fix) … `db25684` (HEAD at audit); E220h landed in `6d31704`.
- Statechart model: `.agents/skills/statechart-e220h/{SKILL.md,README.md,E220h.tla}`.

## Comparison — what changed since the sync commit

| Check | Range | Result |
|---|---|---|
| `git diff --stat 81cb45a db25684 -- main.blood` | 7 commits | `13306 insertions(+)`, `0 deletions` |
| `git diff 81cb45a db25684 -- main.blood` filtered on `mv_`, `move_tick`, `MvTick`, `E219` | — | no matching changed lines |
| Worktree (`git diff 81cb45a -- main.blood`, includes uncommitted E227a block) | — | `15248 insertions(+)`, `0 deletions`, no matching changed lines |
| Function line numbers | `mv_collision_separate` 71751, `mv_collision_move` 71961, `mv_limit_f32` 72504, `mv_tick_step` 72598, `move_tick_master_snapshot` 72615 | unchanged from the verified snapshot |

Every commit `81cb45a..db25684` (E221a, E222a, E223a, E224a, E225a, E226, E227a WIP) appends new blocks after the E219d block; none edits a covered function, struct field, or the fixed `mv_limit_f32` bound. Classification: **no effect** on the verification. No promise changed. No drift; the verification still describes the code.

## Independent recomputations and reruns

| Command | Result |
|---|---|
| `bash .agents/skills/formal-verify-movement-tick/scripts/check.sh` (from BloodBound root; verified `main.blood` SHA256 `0e7bdedbf79b8d4edaeffc9337c23c86e47bbe301e11a334dd9ef7c79d827ef7`, HEAD `db25684`) | exit 0, `ok listed=0 picked=532 executed=532 passed=532 failed=0 skipped=0 refused=0`, `check: PASS` |
| `bash .agents/skills/formal-verify-movement-tick/scripts/check.sh --break-b1` (scratch copy with the pre-`81cb45a` bound) | exit 1, `413 passed / 119 failed`, `check: FAIL`, counterexample `1065353215 != 1065353216` (case 0000) |
| Oracle compile (`clang++ -std=c++17 -DNDEBUG -ffp-contract=off -O1 oracle/tick_oracle.cpp` against unmodified original headers) | ok; 532 expected lines |

The earlier pass at HEAD `dabb316` (SHA256 `02d7d459…`) is superseded by this run; the pre-fix B1 failure remains reproducible only through the `--break-b1` scratch variant.

## Update made to the verification

- `.agents/skills/formal-verify-movement-tick/SKILL.md`: coverage record moved forward to the audited snapshot (`0e7bdedb…`, HEAD `db25684`), with a note that the E219d block is byte-identical to `81cb45a` and that `--break-b1` was re-run and fails 119/532. Property, bounds, oracle, cases and scripts unchanged.
- `.agents/skills/statechart-e220h/SKILL.md`: appended the post-integration check notes (see below).

## Re-check against the create-formal-verification-skill criteria

| Criterion | State | Gap |
|---|---|---|
| True to the code | Each covered function and the original `file:line` line up; geometry uses the original header | The oracle re-implements `tickMaster` (not the compiled original controller, which has world dependencies); documented |
| Able to fail | `--break-b1` reintroduces the exact E219d B1 line and fails 119/532; verified again today | `--break-b1` matches the fixed bound text literally, so a reformat of that line makes it exit 3 with a clear message until the `from` string is updated (documented) |
| Findings stay findings | Yes; the B1 history and out-of-scope R1/R2 notes are recorded | — |
| Honest scope | Table of covered functions, bounds, assumptions, and exclusions (collision geometry, friction, speed limit, multi-tick, >2^24/NaN) | Only the no-collision tick path is verified; the E219b/c solver is not |
| Readable without the tool | Property and harm in one sentence each; counterexample in code terms | — |
| Cheap to rerun | ~30–47 s warm, one command through the shared blood-run wrapper | Cold compile takes a few minutes |
| Kept in step | Sync SHA and commit recorded; updated now | — |

## E220h statechart model vs integrated code

The model (`.agents/skills/statechart-e220h/E220h.tla`, unchanged since 21:40, ordered configs pass, reorder/stale-reconnect fault configs report counterexamples by design) was compared with the integrated `wsv_*`/`wcl_*` code (E220h landed in `6d31704`, still present at `db25684`):

- **Reconnect path:** the integrated Blood value core still has no `removeClient`/`clearWorld` equivalent (no `wsv_remove_client` or `wcl_clear*` in `main.blood`). The model's `Reconnect` action (clearing client map, server tracking, queued packets) still describes the original C++ `WorldServer::removeClient` / `WorldClient::clearWorld`, not Blood code. The `E220hStaleReconnect.cfg` result (stale packets across reconnect break `Convergence` and `NoUpdateWithoutCreate`) is therefore a requirement on the still-unported reconnect path, not a claim about present Blood code. No change in the model's status.
- **Out-of-order handling:** `EntDelta` is `{entity_id, delta}` (main.blood:28729) with no wire version, matching the original `EntityUpdateSetPacket` (`StarWorldClient.cpp:981-989`, deltas applied blindly to existing entities of the connection). Nothing in the integrated protocol rejects a stale or out-of-order delta; the `E220hReorder.cfg` counterexamples remain real risks. The Blood client's `wcl_handle_entity_update_set` scans existing entities and silently drops a delta for an unknown id, exactly the C++ `forAllEntities` shape and the model's `DeliverUpdate` branch. The model's boundary note "deltas carry the target version" is an abstraction; the packet does not carry one. Recorded in the statechart SKILL.md notes.
- **No property assumed by the ordered TLC runs is contradicted by the integrated code**: ordered models assume one message stream per connection and per-connection ordering, which is the transport contract of the original protocol; version tracking (`wsv_ver_*`, cache `new_version`) is internal and does not change the model's events.

## Higher-value target assessment

No new skill started. Recommendation for the next formal target if one is wanted: **Lua 5.3.6 C FFI ABI i64/float/JSON transport** (`vendor/lua53` + `lua53_shim`, `live_lua53_*`). Reasons: it crosses a C ABI boundary where integer precision above 2^53, NaN-boxed floats, negative zero, and JSON number round-trips are exactly the cases mods hit and unit tests rarely generate; G1 mod compatibility depends on it; the existing `ver-lua53 r1` ACCEPT is a one-off recomputation, not a rerunnable property skill. It does not clearly beat the current target (which guards a proven user-visible bug class on every entity every frame), so this stays a recommendation only. zstd/PNG/pak decode bounds and the E221/E224 parsers are lower value: their verifiers already cover bounds with fixed vectors, and no user-visible bug class is open there.

## Deferred / risks

- Covered scope is still the no-collision tick path; the E219b/c collision solver, friction, speed limit, force regions, and multi-tick sequences are verified by other E219 verifiers, not by this property.
- `main.blood` is being edited concurrently (working tree carries an uncommitted E227a block that appends after the covered code); the recorded SHA is the audited snapshot.
- The workflow checker may still report errors from other threads' directories; this audit modified only the two skill files above.

## Next step

ORC commits the two `SKILL.md` updates and this report with the next integration commit. On the next change to `mv_*`/`move_tick_master_snapshot`, rerun `bash .agents/skills/formal-verify-movement-tick/scripts/check.sh` and move the sync SHA in `SKILL.md` only if the 532 cases still hold.
