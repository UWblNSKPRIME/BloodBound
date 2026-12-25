# M14f — Actor fly / ambulation / facing / anchor (E34)

Source: game/StarActorMovementController.cpp tickMaster non-anchor branch
(:698-993); anchor branch :710-723; suppression :728-736; path override
:738-747; liquid selection :826-827; fly :832-847; non-fly ambulation
:922-955; facing :958-968; state recompute :970-989.

## Model
Blood value semantics over existing MoveParams/MoveState (f64),
ActorParams/ActorMods (M14d), JumpProfile/JumpState (M14c).
ActorCtrl mirrors m_control* fields; ActorStates mirrors the net-element
bools (walking/running/crouching/flying/falling/canJump/jumping/
groundMovement/liquidMovement) plus moving/facing directions
(-1 Left, 0 none, 1 Right).

## Ported
- actor_apply_suppression: movementSuppressed clears move/run/crouch/down/
  jump/fly/pathMove (jumpAnyway preserved, matches C++ which does not clear
  m_controlJumpAnyway in this block).
- actor_ctrl_has_manual: any manual control present (pathOverride trigger).
- actor_liquid_movement / actor_liquid_impedance: pct >= minimumLiquidPercentage
  (absent => 1.0 default; original dereferences Maybe and would throw),
  impedance = liquidImpedance * pct.
- actor_fly_velocity: nonzero controlFly normalized * flySpeed, zero stays zero.
- actor_fly_apply: liquid: approach toward flyVel*(1-imp)*speedMod with
  liquidForce*liquidMovementModifier; air: flyVel*speedMod with airForce.
  Returns velocity + moving direction from flyVel.x sign.
- actor_ambulate_target: +/- (run|walk)*speedMod, *=moveSpeedMultiplier,
  *= (1-impedance) in liquid.
- actor_ambulate_apply: only if target != 0 and ambulationWouldAccelerate
  (|target+surfVx| > |vx| or sign differs); accel groundForce*groundMod on
  groundDry, liquidForce*liquidMod in liquid, else airForce; approach target
  = target + surfaceVelocity.x.
- actor_jump_profile_select: liquid profile with speed *= (1-impedance)
  (:855) and liquidJumpModifier; air profile with airJumpModifier.
- actor_facing: controlFace, else updatedMovingDirection, else path facing
  (injected); suppressed => 0 sentinel (keep previous, documented).
- actor_states_after: groundMovement = !sustainReady; running/walking/
  crouching only under groundMovement; flying = controlFly present; falling =
  vy < fallStatusSpeedMin && !groundMovement; canJump = rejumpReady &&
  (!sustainReady || multiJump of selected profile).
- actor_anchor_velocity / actor_anchor_states: (anchorPos-pos)/dt and the
  all-false anchored state set.

## Deferred (documented)
- PathController following (:749-811) and pathMove/controlPathMove
  (:642-673) — PlatformerAStar not ported.
- Full tickMaster wiring with tickMaster physics (M14b) and jump (M14c):
  this module provides the branch computations; caller composes them.
- Liquid-applied applyMCParameters (:812 via applyMCParameters), rotation /
  approach-velocity lists (:816-824) stay with the caller.
