# M20d AnimatedPartSet core + NetworkedAnimator state facade (E76)

Sources: base/StarAnimatedPartSet.hpp:1-190, base/StarAnimatedPartSet.cpp:10-91 (ctor), 129-155 (setActiveState/restartState), 195-233 (index/update), 235-258 (finishAnimations), 260-270 (mode strings), 272-310 (freshenActiveState), 312-401 (freshenActivePart + processTransforms), 403-426 (decompose/recompose); core/StarMatrix3.hpp:287-299 (translate/rotate/scale = op * mat); game/StarNetworkedAnimator.cpp:304-420 (state facade), 1411-1505 (setupNetStates), 1507-1527 (net load/store), 1533-1542 (mergeIncludes).

## Ported (aps_* over the M20 state model; Blood values immutable, so freshening is recomputed on read instead of dirty-flag caching)
- aps_from_config (cpp:10-91): stateTypes/states/parts parsed from the JSON config; version>0 non-Object entries skipped; states sorted by key; default falls back to firstKey; stateTypes sorted by decreasing priority (stable); ctor applies setActiveState(default,true,false) per type; partState String alias resolved via sibling lookup (cpp:72-73).
- aps_set_active/restart/set_enabled (cpp:97-155): timer/frameProgress reset only when name changes, alwaysStart, or reverse changes; returns whether the state changed.
- aps_update (cpp:210-233): End clamps timer at cycle, Loop wraps with fmod (floor-based pfmod; identical for timer>=0), Transition swaps to transitionState with timer=0 and no frameProgress reset.
- aps_finish (cpp:235-258, one type): End sets timer=cycle, Transition walks the chain (bounded at 64 steps here), Loop breaks immediately.
- aps_active_view (cpp:272-310): frame/nextFrame/frameProgress with reverse mirroring and Loop wrap-around of nextFrame.
- aps_state_props (cpp:295-306): stateTypeProps merged with stateProps, then frameProperties[frame]/[nextFrame] overrides.
- aps_part_view (cpp:312-401): partProps, then first (type,state) match in priority order wins (disabled types skipped); partStateProps + frameProps merge; version>0 transforms processed (reset/translate/rotate/rotateDegrees/scale/transform, cpp:363-381) with interpolated decompose/lerp/recompose (cpp:403-426) at frameProgress or 1 without an active state.
- aps_get_state_frame_property / aps_get_part_frame_property (cpp:432-448): frameProps, then state/partState props, then type/part props, else Null.
- NetworkedAnimator facade subset: anim_set_state (cpp:312-320: wasUpdated + startedEvent on change), anim_net_store (cpp:1519-1527 for version>=1: only updated types emit (name,index,reverse), wasUpdated cleared), anim_net_load (cpp:1507-1517: pulled-or-initial applies setActiveStateIndex), anim_merge_includes (cpp:1533-1542 over already-resolved include values: includes folded in order, config merged last and wins).

## Deferred (documented)
Renderer-side setupNetStates fields (particles, lights, sounds, effects, transformation/rotation groups), Lua bindings for the animator, and the full NetworkedAnimator dynamic-target/audio machinery stay deferred. Original throws (missing type/state get, unknown animation mode) are modelled as false/None/End - documented divergences.

## Test
M20d animated part set: priority/key ordering and defaults from ctor, setActiveState change semantics, Loop fmod wrap and End clamp, Transition in update, priority first-match part props, frameProperties overrides, state/part frame-property getters, animator setState event flag, net store/load round trip, mergeIncludes precedence.