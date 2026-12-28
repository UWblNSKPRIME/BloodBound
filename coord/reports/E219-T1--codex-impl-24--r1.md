# E219c / M14r3 collision candidate construction

Sandbox implementation by codex-impl-24 starting at BloodBound HEAD 2a49680. HEAD advanced externally to 18554bd during verification. The final probe still matches the current main.blood plus LF and the snippet. Append the 314-line snippet after main.blood:71563. No production edits. All line ranges below refer to the standalone snippet.

- Snippet `C:\Users\freska\AppData\Local\Temp\opencode\E219c\e219c_snippet.blood`
- SHA256 `0A9FD6B835EEBC9BE58E8E07F4F6320C95D65CBCD3EEEDA1F5C88A5C093EDAF9`
- Contract `coord/reports/E219-T1--codex-gap-23--r1.md`

## API and source map

    MvQueryPlan { r#region: RectD, tiles: RectI, sort_center: V2 }
    MvMovingSnapshot { id: MvColId, position: V2, local: PolyD, kind: i64, filter: PfrPcf }
    mv_query_plan(body: PolyD, movement: V2, cap: f64) -> MvQueryPlan
    mv_query_collisions(r#region: RectD, width: i64, blocks: Vec<CollisionBlockM>,
        moving: Vec<MvMovingSnapshot>, ignored: Vec<i64>, categories: StrSet) -> Vec<MvColPoly>

Paths are relative to OpenStarbound/source. MC and H denote game/StarMovementController.cpp and .hpp. Other Star headers are in core except where qualified.

| C++ source | Snippet | Behavior |
|---|---|---|
| MC:545-560, H:234-247, game/interfaces/StarPhysicsEntity.hpp:14-26,32-44 | 1-4 | World-space body plan and present moving slots with original entity and index. |
| StarPoly.hpp:474-476,492-497, StarVector.hpp:601-606 | 6-16,27-31,79-84 | Sum vertices left to right in f32, divide each component by f32 count. Use the original body and translated moving polygon respectively. |
| MC:556-559,1089, StarRect.hpp:283-285,368-371,462-472,570-582 | 17-32 | Narrow body, movement and unscaled cap. Pad bounds, combine with translated copy, then pad only the tile request by one before integral floor/ceil. |
| base/StarWorldGeometry.hpp:210-215,245-258, StarMathCommon.hpp:209-214,237-248 | 34-41,50,57-59,77-78 | Anchor X at Q.min. For positive width use integer half in the early guard, separate pfmod_f32 reductions and strict comparisons with floating half. Half ties retain the modulo difference sign. Y never wraps. |
| MC:1073-1106, game/StarCollisionBlock.hpp:9-18,72-80, game/StarGameTypes.hpp:164-166, StarRect.hpp:732-743 | 43-71 | Fresh list. Skip terrain None and empty geometry. Translate supplied bounds by vertex-zero delta. After inclusive overlap, zip equal-length arrays in original order and translate once. Integral space converted to f32 plus .5 gives the unshifted sort position. Preserve kind, absent ID and zero key. |
| MC:718-739,1108-1117, game/interfaces/StarWorld.hpp:223-231, game/StarForceRegions.cpp:18-24 | 72-87 | Append supplied moving order after terrain. Use lst_contains and pfr_pcf_check. Translate local vertices by nearest position, recompute bounds and test inclusively. Empty local bounds miss. Keep even kind None, original ID and zero key. |
| MC:558-560,856-869,995-1014 | 194-195,283-314 | Existing mv_sep_sort, mv_collision_separate and mv_collision_move handle keys, platform response and movement. No ordering assertion for equal keys after sorting. |

## Coverage

Fixture helpers occupy lines 89-128. Each retained fixture entry checks its initial zero key, kind, sort position and optional ID before any sort.

| Test | Lines | Gap vectors and additional checks |
|---|---|---|
| bloodbound.E219c sweep and integral | 130-151 | 1-2. Caller movement and limits, stationary padded bounds, swept Q, integral I, zero and 2^-24 padding. |
| bloodbound.E219c blocks and edges | 153-186 | 3-5. Ordered case-15 vertices, strict vs inclusive contacts, kind sequence, empty block. Synthetic inconsistent cache keeps shifted bounds while geometry lies outside Q. |
| bloodbound.E219c nearest image | 188-220 | 6-8,15. Both directions, all vertices, no Y wrap or clipping, half ties, odd guard, zero width, raw negative space and moving position. Existing sort yields 90.25 for #6. |
| bloodbound.E219c moving slots | 222-250 | 9-11. Wrapped triangle, ignored entity, absent slot, whitelist and blacklist pass/fail, retained 7:3 and 7:4, corner None, gap and empty local. |
| bloodbound.E219c float centers | 252-262 | 14. Translated large X coordinates and exact 8388609 mean checked for moving and body centers. |
| bloodbound.E219c order and reset | 264-281 | 13. Duplicate terrain, query order 9:2 then 3:0, fresh result, null and zero-width regions. |
| bloodbound.E219c solver handoff | 283-314 | 12. Two platform segments survive collection. Rising and explicit ignore give zero correction. At rest a .25 correction retains 5:1. Empty snapshots through E219b give zero motion and correction, flat slope, kind 1, no ID, ground or stuck flag. |

## Differences and boundaries

- Blood 0.0.23 rejects bare `region` as a keyword. The raw identifier `r#region` preserves the field and parameter name. Access it as `p.r#region`.
- The task explicitly specifies direct target return for width 0. C++ takes (target - source) + source there, which can round differently. At source -2.25 and target 1e-8f the task keeps the target while C++ rounds to zero. The test pins the requested behavior. Empty regions also return early per task, including zero extent. A degenerate block can still intersect a nonempty region.
- All 15 gap vectors agree with the sandbox. Assumptions are finite world inputs, nonnegative world width, nonempty planner body and matching block coordinate arrays. The collector asserts equal lengths for nonempty terrain inputs other than kind 1. No independent C++ executable run.

## Verification

Blood 0.0.23. Each command ran under `C:\Users\freska\AppData\Local\Temp\opencode\E219c` in the directory shown. Imported User-scope BLOOD_CC, VCToolsInstallDir, WindowsSdkDir, WindowsSDKVersion, UniversalCRTSdkDir, LIB and INCLUDE into Process, prepended D:\Apps\LLVM\bin to PATH and set BLOOD_NO_VERDICT_CACHE=1. Sequential gates only.

The first full check with both main.blood and probe.blood inside the same workspace was stopped after about 5m49s without output. I moved the unchanged sandbox main.blood one level up to E219c beside the snippet and reran all three full gates successfully. The final full directory contains copies of workspace.blood, package.blood and pkg plus probe.blood. Workspace members are local `.` and `pkg/lua`. Verified probe.blood text equals repository main.blood + LF + snippet. The main.blood copy and original match SHA256 `7C554609A1B93FA1CBB0CD20CCC690B98E3458EF2B1415E39CDF18062E764EC6`. Isolated uses extracted dependencies and E219a/b in base.txt followed by the same snippet.

| Directory | Command | Result |
|---|---|---|
| isolated | `blood check slice.blood` | ok: check |
| isolated | `blood test slice.blood --engine native` | 16 picked, executed and passed, 0 failed |
| isolated | `blood lint slice.blood --no-color` | Exit 1. Existing clone advice/warnings, zero lint errors. Highest diagnostic line 350, snippet starts at 624. |
| full | `blood check probe.blood` | Exit 0, ok: check |
| full | `blood test probe.blood --engine native -k 'bloodbound.E219'` | Exit 0, 16 picked, executed and passed (9 existing + 7 new), 0 failed, skipped or refused |
| full | `blood test probe.blood --engine native` | Exit 0, 335 picked, executed and passed (328 existing + 7 new), 0 failed, skipped or refused |

Logs retained in E219c as check.txt, target.txt, suite.txt, results.txt and lint.txt. No Blood commands ran in the repository.

## Deferred

The caller supplies ordered terrain and present moving slots. Live world and entity queries, cache freshness, CollisionGenerator, surface ID lookup and position mapping, velocity carry, persistence, tickMaster wiring and MoveTickIn changes remain outside this slice. No integration, build or release run. No blockers for sandbox handoff.
