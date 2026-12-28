# E219b / M14r2 — collisionMove gap analysis

**Recommendation:** port the complete one-substep solver on supplied world-space `Vec<MvColPoly>`, including slope selection and optional moving ID. No world, callbacks or new tick implementation. Return `{res: MoveCollRes, moving: Option<MvColId>, polys: Vec<MvColPoly>}`; last field models caller-visible sorting. Defer candidate construction to E219c. Read-only analysis; vectors are derived, not executed.

`cpp` and `hpp` = `OpenStarbound/source/game/StarMovementController.cpp` and `.hpp`; `core/` under `OpenStarbound/source/`; Blood lines refer to `BloodBound/main.blood` at E219a.

## Exact source map

| Source | Required behavior |
|---|---|
| hpp:217–247; game/interfaces/StarPhysicsEntity.hpp:32–44 | Result = movement, correction, optional `(physicsEntityId, collisionIndex)`, stuck, ground, slope, kind. Map flags by name, not positional order. Reuse separation and candidate records. |
| cpp:529–560; core/StarPoly.hpp:474–476 | Caller: `dtStep=dt/steps`, `m=relativeVelocity*dtStep`, ignore if explicit flag OR relative Y strictly positive, upward enabled only if configured AND not zero-G. Pass `C=maximumCorrection`, `P=basePlatform+velocityFactor*length(relativeVelocity)`, and original body vertex mean, not translated center or AABB center. Keep these explicit inputs. |
| cpp:856–875; core/StarPoly.hpp:262–264 | `scale=dtStep*60f`, `eps=.001f*scale`, platform limit `P*=scale` once; **never scale C**. Empty vertex list returns `(m,0,no ID,false,false,(1,0),None)` without sorting. Otherwise save original and translated copies; start total zero, kind None, ID absent, solved false. |
| cpp:876–899 | Optional single upward separation with caller ignore. Apply correction to total and check body, merge kind, take separation ID. Accept only if solved AND (`length(u)<.2f` OR `min(acos(+X dot uHat),acos(-X dot uHat))<float(pi/3)`) AND total magnitude not greater than C, where `u=m+correction`. Short-circuit small length including zero before division. Test resulting displacement, not correction. |
| cpp:901–920 | If disabled or rejected, reset check body to translated copy and total to zero, **not kind**. Up to three ordinary passes with caller ignore. Each adds correction, translates current check body once by that correction, merges kind and **clears ID even on success**. If total magnitude `>C`, force failure and break before checking solved; equality passes. Otherwise break on solved. |
| cpp:922–941 | Only if still failed and `m != (0,0)`, restart from **original body** with total `-m`, ignore platforms unconditionally, upward false. Same cap and stopping order for up to three more passes. Check cap after adding correction, not before first pass. Never acquire a fallback ID. At most 1+3+3 calls. |
| cpp:849–854,878–882,905–910,928–931,1002–1007,1028–1052 | Every call uses same sort center, scaled P and eps. Thread `sep.polys` into next call and slope scan. Merge every kind including abandoned and residual-overlap passes: Null dominates, otherwise numeric max starting None. Last accepted **present** ID within upward separation survives subsequent untagged hits, independent of kind; only an accepted upward pass exports it. |
| cpp:943–952,989–993 | Success: movement `m+total`, correction `total`, not stuck, ground iff `total.y>eps`, accumulated kind, selected ID. Failure: **zero movement, -m, no ID, stuck=true, ground=true, flat slope**, accumulated kind, even for zero movement. No zero-G mask inside solver. |

### Ground edge is required even when upward correction is disabled

`cpp:951–987`, `core/StarRect.hpp:164,681–688`, `core/StarPoly.hpp:346–348,734–739`, `core/StarLine.hpp:50–55,216–219`, `core/StarVector.hpp:456–470,481–487,601–606`:

1. Start `(1,0)`. Only on grounded success, pad final check body bounds by eps. Scan all sorted candidates with edge-inclusive bounds intersection, even ignored platforms. No kind/ID or accepted-hit filter.
2. For each closed polygon edge `a→b` in vertex order compute horizontal width `min(sideMaxX,touchMaxX)-max(sideMinX,touchMinX)`. Require strictly greater than best (initial zero). This excludes vertical/degenerate edges; first qualifying equal-width edge wins.
3. For each final body vertex `v`, `d=b-a`, `t=clamp(dot(v-a,d)/dot(d,d),0,1)`, `q=a+d*t`. Require `q.y>cp.sort_pos.y` and `lengthSquared(v-q)<=eps*eps`. Only then update best width and slope `d/length(d)`; negate both components if X is negative. Do not infer slope from correction or a body edge.

## Blood reuse and gaps

- `71034–71070,71132–71215`: `MvColId`, `MvColPoly`, `MvSep`, `mv_poly_from_v2`, `mv_poly_translate`, `mv_poly_bounds`, `mv_max_or_null`, `mv_col_poly`, `mv_sep_sort`, `mv_collision_separate`. Do not duplicate `mv_sat` (`71072–71131`) or sort independently. E219a returns a sorted clone. Preserve its tie behavior; cpp:1005–1007 specifies no secondary key. `71217–71230` has box, ID and candidate fixtures.
- Add `mv_collision_move`, result wrapper, f32 ground-edge helper and lossless `Vec<LV2>→PolyD` widening bridge for E219a calls. Use one bounded loop over two ordinary phases with distinct reset/ignore rules. Keep original, translated and current vertices distinct; do not reconstruct current from cumulative total (different rounding).
- `1355` has `LV2.magnitude`; use f32 `.acos()` (`blood/std/math_tests.blood:263`) and f32-rounded pi/3. `889–898` rectangle comparisons and min/max are reusable on widened coordinates. `938–945,1041–1045,9118–9123` are f64 line, polygon and angle analogues, not f32 kernels. Cast inputs before arithmetic; keep vertex mean, velocity length, limits, dt, angles, padding, width subtraction, dot products, projection, normalization, translations and totals f32. Narrow each widened `MvSep.correction` before addition; widen only rounded f32 values for `V2`, `PolyD`, `RectD`, E219a scalar parameters and `MoveCollRes`.
- `15953–15977,15984–16007,16028–16087` provide `MoveParamsX`, `move_zero_g`, `MoveCollRes`, `MoveTickIn`, substeps, `mv_collide_step` and state effects. `17510–17522,17597–17609` expose optional actor slope/cap fields, not a resolved collision policy in `MoveParamsX`; slope sliding is not upward correction. Pass resolved values explicitly rather than guessing defaults.
- Single-step seam: `MoveTickIn.res=.Some(out.res)`; `16049–16066` applies position before Null early exit, masks ground in zero-G, sets colliding from correction/stuck and handles response (cpp:562–590). `surf_collision_pos` and `res_surf_pos` are **positions**, not IDs (`16012–16022,16075–16081`; cpp:634–646). `16037–16050` reuses one injected result each iteration; do not precompute one result for a multi-step tick. Later call the solver inside that branch with updated body/relative velocity each step, preserving injection. No new movement, A*, or ForceRegions path.

## Proposed deterministic vectors

Use CCW `e219_box(x0,y0,x1,y1)`, default body `B=(0,0,1,1)`, original center, `dtStep=1/60`, `C=1`, `P=.25`, ignore=false, upward disabled. `F=(-2,-1,3,0)` has sort position `(.5,-.5)`, ID `(8,0)`, kind Block=5 unless overridden. G/S = ground/stuck. Default slope flat, absent ID `–`. Derived from cpp:856–1055 and Blood `71072–71215,71270–71293`.

| Case / inputs | Movement | Correction | Kind | G/S | ID |
|---|---|---|---|---|---|
| Empty body, explicit center zero, F, `m=(.5,-.25)` | `(.5,-.25)` | zero | 1 | F/F | – |
| F, `m=(0,-.25)`, upward on, C=.25; zero resulting length | zero | `(0,.25)` | 5 | T/F | (8,0) |
| Same, upward off; ordinary pass clears ID | zero | `(0,.25)` | 5 | T/F | – |
| F as Platform=2, `m=(0,-.25)`, upward on, P=.125, dtStep=1/30; scaled equality | zero | `(0,.25)` | 2 | T/F | (8,0) |
| Previous at 1/60, OR previous at 1/30 with ignore=true | `(0,-.25)` | zero | 1 | F/F | – |
| F, `m=(0,-1/1024)`; correction below eps | zero | `(0,1/1024)` | 5 | F/F | – |
| F, same `m`, dtStep=1/120; eps halved | zero | `(0,1/1024)` | 5 | T/F | – |
| F, `m=(0,-.25)`, C=.125; both phases exceed cap | zero | `(0,.25)` | 5 | T/T | – |
| F shifted up .25 (sort Y=-.25), `m=0`, upward on; vertical rejects angle, ordinary succeeds | zero | `(0,.25)` | 5 | T/F | – |
| Same shifted F, `m=(-.5,0)`, upward on; negative horizontal axis wins | `(-.5,.25)` | `(0,.25)` | 5 | T/F | (8,0) |
| Squeeze S below, `m=0`; ordinary exhausts three, no fallback | zero | zero | 0 | T/T | – |
| S, body `(0,1,1,2)`, `m=(0,-1)`, add platform H below; original-body fallback | zero | `(0,1)` | 0 | T/F | – |
| Ramp R below, `m=(0,-.125)`, upward on | ≈zero | ≈`(0,.125)` | 5 | T/F | (8,0) |

- **S**: use `71284–71285` Null `(-1,0,0,1)` and Block `(.75,0,2.75,1)` with their given sort positions/ID. Supply Block first; Null sorts before Block for both centers. First pass moves X by `-.25`; each retry pushes right `.25` then left `.25`, leaving residual Null. H is Platform `(-2,1,3,1.125)` centered `(.5,1.0625)`: merely touches translated B, overlaps original, must be ignored on fallback. Fallback succeeds at exactly C, retaining Null from failed passes. Assert raw result before M14b Null handling.
- **R**: body `(-1,0,0,1)`, Block triangle `(-2,-2),(2,-2),(2,2)` sorted at its vertex mean, ID `(8,0)`. Top edge runs leftward; expect slope `(0.70710677,0.70710677)` within `1e-6`. Repeat with sort Y=0: strict near-point gate leaves flat slope. Caller-only check: velocity `(3,-4)`, base `.125`, factor `.025` gives P=.25 before dt scaling; positive Y forces ignore.

## E219c — separable candidate construction

`cpp:1058–1071` is parameter/interpolator setup, not resolution. `cpp:556–558,1073–1106`: form union of C-padded original bounds and translated copy, enumerate integral region padded by one, skip None/empty blocks, shift poly and supplied bounds by nearest wrapped vertex-0 delta relative to region min, intersect region, retain **tile center** sort position and absent ID. Buffer recycling is not solver behavior. Preserve supplied bounds if translation rounding differs from recomputation.

`cpp:718–739,1108–1117`: append moving candidates from injected entity snapshots in query/index order; skip ignored entities, missing slots and category failures, translate local poly by wrapped nearest position, filter by bounds, sort position = translated vertex mean, preserve `(entity ID, original slot index)` and kind. `main.blood:42320` supplies an f64 nearest-point analogue; verify f32 boundary separately. Keep live world enumeration, ID-to-position lookup and surface persistence outside E219b.
