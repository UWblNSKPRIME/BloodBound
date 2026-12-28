# E219b / M14r2 collisionMove sandbox

Ready for ORC to append coord/sandbox/E219b/e219b_snippet.blood after main.blood:71302. Seven new bloodbound.E219b tests cover all 13 gap cases and caller P. No production changes.

## API and source map

M and H denote OpenStarbound/source/game/StarMovementController.cpp and .hpp. Core headers are under OpenStarbound/source/core. Blood lines refer to BloodBound/main.blood before integration.

    mv_collision_move(polys: Vec<MvColPoly>, body: PolyD, movement: V2,
        ignore_platforms: bool, enable_surface_slope_correction: bool, maximum_correction: f64,
        maximum_platform_correction: f64, sort_center: V2, dt_step: f64) -> MvColMove
    MvColMove { res: MoveCollRes, moving: Option<MvColId>, polys: Vec<MvColPoly> }
    mv_ground_slope(body: Vec<LV2>, polys: Vec<MvColPoly>, eps: f32) -> LV2
    mv_poly_widen(p: Vec<LV2>) -> PolyD
    mv_slide_allowed(u: LV2) -> bool
    mv_narrow(v: V2) -> LV2
    mv_widen(v: LV2) -> V2

| Source | Snippet | Behavior |
|---|---|---|
| H:217-247, Blood:15971-15975,71034-71066 | 2-11 | Return optional moving ID alongside MoveCollRes and last sorted candidates. Widen f32 vertices exactly for E219a. |
| M:547-560,856-875 | 68-90 | Supply original vertex mean and resolved flags. Narrow inputs before arithmetic. Scale eps and P by dtStep * 60 once. C stays unchanged. Empty body preserves candidate keys. |
| M:876-899, StarVector.hpp:456-470,601-606 | 60-65,91-123 | Short-circuit displacement length below .2 before division, compare smaller f32 acos against rounded pi/3. Assign ID only after solved, angle and cap checks. |
| M:901-941, Blood:71067-71215 | 91-125 | One optional upward, up to three ordinary and three original-body passes. Last phase requires nonzero movement, starts at -movement and ignores platforms. Thread sorted polygons and Null-dominant kind across resets. Translate by each delta. Check accumulated cap after each delta. |
| M:943-993, Blood:889-892,1344-1355 | 14-58,126-136 | Ground requires correction.y > eps on success. Failure returns zero movement, -movement correction, flat slope, stuck and grounded. Ordinary, fallback and failure retain None. |
| M:954-987, StarRect.hpp:681-688, StarPoly.hpp:734-739, StarLine.hpp:50-55,216-219, StarVector.hpp:481-487 | 14-58 | Inclusive padded bounds, closed edges including ignored platforms, strictly wider horizontal overlap, clamped projection, strict height and inclusive squared distance. Normalize toward positive X. |

## Coverage and discrepancy

- Lines 138-169 cover vectors 1-3 and 8. Lines 170-186 cover 4-7 including both platform rejection variants.
- Lines 187-196 cover 9-10. **Vector 9 has an incorrect expected movement in the gap table.** With shifted F and m=(0,0), M:943-946 returns m + totalCorrection = (0,.25). The first native run failed the table's zero movement assertion. The corrected assertion checks (0,.25) for movement and correction and explicitly checks absent ID after angle rejection. The leftward case retains (8,0).
- Lines 197-216 cover 11-12, sorted order and retained Null before tick handling. A second squeeze starting at y=1.5 rejects a tagged upward pass and succeeds on fallback without an ID. Lines 217-237 cover 13 and sort Y=0 with 1e-6 ramp tolerances. Other components are exact.
- Lines 238-247 check caller P=.125+.025*5=.25 and positive-Y ignore. Lines 248-260 check upward cap rejection with successful ordinary sideways correction and with complete failure. Both assert no ID.

## Verification

Blood 0.0.23, user toolchain variables per PIPELINE.md:72-73, D:/Apps/LLVM/bin prepended to PATH, BLOOD_NO_VERDICT_CACHE=1. Initial blood check probe.blood and blood test slice.blood --engine native attempts in the enclosing workspace were stopped after prolonged execution. Separate sandbox workspace manifests resolved that issue. The full probe initially lacked lua.Value and related bindings, then used copies of the real package.blood, workspace.blood and pkg/lua/*.blood. Verified full probe text equaled unchanged main.blood plus a newline and the final snippet.

| Command in sandbox package | Result |
|---|---|
| full / blood check probe.blood | exit 0 |
| full / blood test probe.blood --engine native -k bloodbound.E219b | exit 0, 7/7 |
| isolated / blood check slice.blood | exit 0 |
| isolated / blood test slice.blood --engine native | exit 0, 9/9 including E219a |
| isolated / blood test slice.blood --engine native --release | exit 0, 9/9 |
| isolated / blood lint slice.blood and blood lint slice.blood --no-color | exit 1, existing E219a clone warnings/advice. No E219b diagnostics in final slice. |

Slice used Blood lines 14,870,877,889-892,1038,1338-1339,1344-1346,1354-1355,6689-6690,15971,47511,71027-71302 and the snippet. Temporary files removed. No independent C++ executable comparison, full production suite or game build was run. E219a sort tie behavior is inherited.

## ORC gate and E219c

After appending, run blood check main.blood, blood test main.blood --engine native -k bloodbound.E219b, blood test main.blood --engine native and normal lint/release gates. Blood:15953-15977,16012-16087 support single-step MoveTickIn.res=.Some(out.res). The tick handles Null, zero-G masking and response. Recompute per substep when wired into the loop. Keep moving IDs separate from surf_collision_pos and res_surf_pos, which are positions.

M:550-560 assigns the caller's velocity-dependent P, ignore override, zero-G slope gate and swept bounds. E219c owns M:1073-1117 candidate construction, including wrapped tile geometry, supplied bounds, tile centers and moving snapshots with polygon centers and IDs. World enumeration, ID-to-position lookup and persistence remain outside this solver.
