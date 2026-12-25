# M14g Path-following states (E43)

Source: game/StarActorMovementController.cpp:749-799 (path branch of
tickMaster), :1248-1356 (PathController::move velocity switch);
PlatformerAStarTypes.hpp (Action enum: Walk, Jump, Arc, Drop, Swim, Fly,
Land).

## Ported (pure branch, world queries injected)
- actor_path_velocities(action, delta, src/tgt edge vel, jump_supp, run,
  params, mods, cur_vel, dt) -> Option<(srcVel, tgtVel)>:
  Jump -> None when jumpingSuppressed (cpp:1267-1271, move() resets and
  returns Nothing); Arc -> edge velocities as-is; Drop -> (0, targetVel);
  Fly -> delta.normalized() * min(flySpeed, speedAlongAngle + airForce/
  mass * dt) for both (cpp:1280-1288); Swim -> delta.normalized() *
  flySpeed * (1 - liquidImpedance) (cpp:1290-1292); Walk -> delta.
  normalized() * (run ? runSpeed : walkSpeed) * speedModifier
  (cpp:1293-1297); default -> (0,0).
- actor_path_states(s, action, run_ctrl, vel_y, in_liquid, ctrl_face,
  path_face, cur_facing) -> (ActorStates, onGround):
  walking/running by action+run (cpp:760-761); flying = Fly||Swim;
  falling = (Arc && vy<0) || Drop; jumping = Arc && vy>=0
  (cpp:762-764); onGround = Walk||Drop||Jump (cpp:766); Land/Jump ->
  liquid/ground from inLiquid and onGround &= !inLiquid (cpp:768-772),
  else liquid = (a==Swim), ground = a!=Arc && a!=Swim (cpp:774-775);
  no action -> walking/running false (cpp:777-780). Facing:
  controlFace or path facing or current (cpp:781-782; path face 0 =
  the Nothing case), movingDir = path facing or current (cpp:783).
- actor_path_tick(...): gating of cpp:749-753 — appliedForceRegion or a
  still-pathfinding controller yields None (the tick falls through to
  normal movement); otherwise Some(states, onGround), the branch that
  in the original ends tickMaster early (cpp:785-793).

## Deferred
The A* search itself (PlatformerAStar PathFinder neighbors/costs against
the live world, cpp findPath/explore/move edge walking with timers) is
the next chunk; this stage ports the following-side state machine only.

## Test
"M14g path following states": all seven actions' flags, facing
precedence, tick gating, and per-action velocities (walk/run speed,
swim = flySpeed, fly accel clamp, jump suppression -> None).
