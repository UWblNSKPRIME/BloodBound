# M15d PathController over the A* search (E77)

Sources: game/StarActorMovementController.cpp:640-663 (pathMove), 749-799 (tickMaster path branch), 1089-1246 (PathController::findPath), 1248-1356 (move), 1358-1429 (validateEdge), 1444-1452 (onGround); search core from E47/M15c (core/StarAStar.hpp:121-270, game/StarPlatformerAStar.cpp:78-537).

## Ported (pctl_* over PathCtl state; world queries injected via WorldQ)
- pctl_new/pctl_reset/pctl_pathfinding/pctl_cur_action (cpp:1089-1127): pathfinding() is path-is-Nothing; curAction reads the current edge action.
- pctl_find_path (cpp:1129-1246): end-of-path new-target reset (>0.001), new-path trigger (no target, no path, or target moved >2.0), airborne-with-gravity refusal, reached-goal early return, synchronous explore via pf_find_path, fast-forward/splice merging onto the current path, bridge path from the current position, first-edge validation, empty path = reached goal.
- pctl_move_step (cpp:1248-1356): per-action velocities via the E43 actor_path_velocities helper, edgeProgress advance with timer carry-over, next-edge validation on advance, Jump suppression resets, facing from delta sign, end-of-path snap to the last target with completion.
- pctl_validate_edge (cpp:1358-1429): Walk needs ground at source, Swim needs liquid at target, Land ground-or-liquid, Drop ground-and-not-solid at source; the polyCollision/movingCollision part is modelled by the injected valids/liquids sets and the door-opening branch by a flag (documented).
- pctl_path_move (cpp:640-663, 749-799 glue): find (if needed) then one move step; already-at-goal returns zero velocity at the actor position.

## Deferred (documented)
The original PathFinder explores incrementally across ticks (explore(pathExploreRate)); the port searches synchronously in one call, so the intermediate still-searching state does not occur mid-search. Real world geometry queries (rectTileCollision, liquidLevel, entity door messages) stay injected through WorldQ.

## Test
M15d path controller: pathfinding initial state, airborne refusal, grounded find + curAction, move-step walk velocity/facing, stepping to completion, reached-goal on re-find, Jump suppression, Walk ground validation, pathMove glue.