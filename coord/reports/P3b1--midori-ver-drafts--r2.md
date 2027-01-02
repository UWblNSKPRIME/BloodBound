# P3b-1 — midori-ver-drafts — r2 (player control over the sector grid: movement, collision, camera, position deltas)

**Verdict: ACCEPT.** Parts `/tmp/midori/p3b1/parts/impl1.blood` (578 lines) + `tests1.blood` (299 lines, 5 tests `bloodbound.P3b1 …`) compile on top of the current repo HEAD and all five tests pass. `impl1.blood` is the same file as r1 (mtime 2026-01-01; unchanged on disk), only `tests1.blood` changed (2026-01-02) — I read the three corrected expectations against the original and each one is what the original does.

## State verified

- Repo HEAD at check time: `43be5b3`, `main.blood` **169,238** lines (LF blob `6e325a4c…`), P5a-3 **not** in the repo. The author's report says "main.blood 43be5b3 171 308 lines" and "full suite 794" — neither matches the tree on disk; with the parts on the real HEAD the suite is 785.
- Probe `/tmp/midori/ver-drafts/r4/probe_p3b1/`: `43be5b3` main.blood + `impl1.blood` + `tests1.blood` = 170,115 lines, one `.blood` file at the root, `package.blood`/`workspace.blood`/`pkg/`/`vendor/` copied from BloodBound.
- Parts unchanged from r1: `impl1.blood` 578 lines; `tests1.blood` 299 lines, tests at `:47`, `:90`, `:122`, `:183`, `:215`.

## Commands (`SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, compiler 0.0.30)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P3b1'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` (27.5 s) |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=785 executed=785 passed=785 failed=0 skipped=0 refused=0`, exit 0, 87.7 s |

## The three r2 test fixes read against the original

1. **Last tile of a floor row (test 1, `tests1.blood:77-87`).** Row of blocks x 0..4 at y 0. `CollisionGenerator::getBlocksMarchingSquares` (`StarCollisionGenerator.cpp:150-215`): tile (3,0) has mask 8 (self only; right/up/upRight empty) and takes the mask-8 special case (`:182-189`: left neighbour block, left-up empty, right-up at y-1 empty) → `msp[17] = {0,1,8,7}` → `(3.5,0.5),(3.5,1.0),(4.0,1.0),(4.0,0.5)`: 4 vertices, `bounds.mx.x = 4.0`. Tiles 0..2 have mask 12 → `msp[12] = {0,1,5,6}` → `mx.x = 1.5 / 2.5 / 3.5`. The r2 asserts match; the old "sum" expectation was wrong. ✓
2. **Camera wrap (`tests1.blood:203-204`).** `WorldCamera::worldToScreen` (`StarWorldCamera.hpp:89-95`): `nearestTo(m_worldCenter, coord)` with world 256 tiles wide, centre x 4.0: 255.5 → −0.5 (distance 4.5 vs 251.5) → `(−0.5 − 4.0)·8 + 400 = 364.0`; y `(37.75 − 37.5)·8 + 300 = 302.0`. The r2 values are the original output. ✓
3. **Player walk / collide / jump (`tests1.blood:3-16`, `:122-181`).**
   - `p3m_t_grid` now fills every tile with collision kind 1 (None) before a test writes its blocks; an unset tile left at 0 (Null) is a solid null block (`WorldClient::forEachCollisionBlock`, `StarWorldClient.cpp:348-364`), and a generated empty tile is None via `p3g_fg_collision`. ✓
   - Wall stop at `pos.x = 9.0`: the floor/wall junction tile (9,0) has mask 14 and takes the hollowed-corner special case (`StarCollisionGenerator.cpp:197-206`) → `msp[20]={0,1,8,6}`, `msp[21]={6,8,3,4}` with the vertex at `(10.0, 1.0)`, so the blocking face is at x = 10.0, not 9.5. ✓
   - `on_ground` false while pressed on the wall: `result.onGround = result.correction[1] > separationTolerance` (`StarMovementController.cpp:948`) — only the vertical correction counts; a horizontal landing correction leaves it false. ✓
   - `jumping` cleared on release: `m_jumping` is the jump-hold state — set on `startJump` (`StarActorMovementController.cpp:898`), cleared in the `else` branch (`:918`); the pathfinding branch (`:764`) is not reached under plain control. The test now asserts `jumping` true on the press tick and false on the next tick with jump released while the body still rises. ✓

## Notes (non-blocking, from the r1 report and unchanged)

- Deferred: collision cache per query, object collision, lounge anchors, tech controller, encumbrance, crouch collision poly, force regions, liquid sampling, moving platforms, client delta interpolation, camera offset/smoothing, pixel-ratio sector visibility.
- Divergence: `P3mKindBuf` reads `Null` outside its window; the position delta is a plain 8-byte payload; camera world size is the P3a-1 grid size in tiles.
- Probe note from the author (extra `.blood` copies in the probe dir make the compiler load two programs) did not apply to my probe: exactly one `.blood` at the root.
- Not re-run by me: `check-comments.mjs`, `playable.mjs parts`, lint, release.

## Reproduce for ORC

```bash
cd /tmp/midori/ver-drafts/r4/probe_p3b1
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
bash $B "$C" check probe.blood
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" test --engine native probe.blood -k 'bloodbound.P3b1'
```

`cat main.blood parts/impl1.blood parts/tests1.blood > probe/probe.blood` on `43be5b3`.
