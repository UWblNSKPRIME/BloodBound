# M14b — MovementController tickMaster pure core

Source: StarMovementController.cpp tickMaster (:477-696); params StarMovementController.hpp:18-70; CollisionKind StarCollisionBlock.hpp:9-18 (Null=0 None=1 Platform=2 Dynamic=3 Slippery=4 Block=5). Closes M14 deferred tickMaster/collisions core.

## Ported
- MoveParamsX extends M14 MoveParams (gravityEnabled/collisionEnabled/sticky/bounce/stopOnFirstBounce/slopeSliding/restDuration/maxMovementPerStep); move_base builds base.
- MoveState pos/vel/surf_vel/surf_pos/resting/rest_ticks/colliding/stuck/null_colliding/on_ground/sticking/correction/surface_slope.
- move_tick_master in original order: zeroG (:481); surface-carry from injected surface position (:489-499); rest countdown (:501-506); relativeVelocity=0 when resting, originalMovement, subtract surfaceVelocity (:509-512); reset correction/slope (:514-516); steps by maxMovementPerStep (:518-527, rest->0); substep loop: no-collision free move + flag reset (:533-543), injected collisionMove result - pos+=movement, Null breaks (:562-567), colliding/onGround/stuck flags, correction accumulates (:571-579); sticking cleared if not colliding (:625-626); newVelocity=relative+surface (:628); surface pos/vel refresh from res_surf_pos (:639-646); passive forces AFTER integration - buoyancy gravity + slope sliding (:652-662); rest entry (:667-674, eps 0.0001); friction (:676-691); setVelocity clamp (:693).
- mv_collide_step (:581-621): sticky (-normCorr*stickyForce/mass*dtSteps, break; not for Slippery); bounce (adjustment along correctionDirection scaled by bounceFactor, stopOnFirstBounce breaks); else per-axis cancel toward zero limited by correction/dt.
- move_zero_g, mv_axis_cancel_axis helpers.

## Tests
M14b movement tickMaster core: free pass kind=None; no-poly free move; hit with correction colliding + axis-cancel keeps vel.x=1; zero vel + zero corr enters rest (rest_ticks=rest_duration); Null sets null_colliding; bounce factor 1 vel(1,0) corr(0.5,0) -> vel.x=-1 break; sticky force10 mass2 dtSteps0.5 -> vel.x=-2.5 break; zeroG at world_g=0.

## Boundaries (documented)
- World queries (gravity(position), liquidLevel, geometry, queryCollisions, collisionMove) are injected via MoveTickIn; no real world/block collisions - pure tick arithmetic.
- Jump state not ported (in original it lives outside tickMaster, in entity controllers).
- Divergence: zero relative velocity with nonzero correction yields NaN velocityDirection in original; here guarded to zero vector.

## E219d (snapshot mode)
- E219d adds a parallel pure snapshot seam `move_tick_master_snapshot` + `mv_tick_step` (main.blood:71879-72669), which runs real collision substeps over an explicit immutable scene (fresh plan/collection/solve per executed step). Legacy `move_tick_master` and its injected fixtures are unchanged. See wiki/m14r-tick-snapshot.md.
