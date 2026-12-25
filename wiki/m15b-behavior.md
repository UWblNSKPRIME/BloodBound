# M15b — Behavior tree core (Blackboard + composites)

Source of truth: `OpenStarbound/source/game/StarBehaviorState.hpp/.cpp`.

## Blackboard
- Entry = {type tag, key, LuaVal}. `bb_set`: nil value REMOVES the entry (cpp `remove` on nil); `bb_get` missing -> nil.
- `bb_params_built/has_params`: per-node params-built flag cached once (cpp `parameters()` built once per node id).
- Ephemerals: `bb_set_output(..., ephemeral)` registers the key; `bb_take_ephemerals` moves the list out; `bb_clear_ephemerals(held)` sets nil for every held (type,key) NOT re-registered during the run (cpp: for `e in ephemerals` if `!m_ephemeral.contains(e)` then `setValue(nil)`).

## Composite state machine
Status tags: 0 Invalid, 1 Success, 2 Failure, 3 Running. Kinds: 0 action, 1 decorator, 2 sequence, 3 selector, 4 parallel, 5 dynamic, 6 randomize.

- Action: status = preset[fn_idx] (Lua coroutine replaced by injected table — the only structural divergence).
- Decorator in this subset = passthrough of its single child (cpp decorator init/resume thread protocol NOT ported).
- Sequence: start Success; for each child: Failure/Running stops with that status, Success advances index. Selector mirrors (start Failure; Success/Running stops).
- Parallel: children run until one decides: sequence-style thresholds `succeed/fail` counts; still-running -> Running.
- Dynamic: if current child fails -> advance index; if a LATER child succeeds/runs... cpp resets later children and jumps back when an earlier child returns non-Failure. Implemented as in cpp `runDynamic`.
- Randomize: picks child `rs_randuint(rng, n-1)` once, stored as index.
- Track reset: result status != Running ⇒ child state discarded (fresh state next tick), matching cpp composite reset on completion.

## Runner
`BehaviorRunner`: `run` = take ephemerals → run root → clear ephemerals (held snapshot). RNG threaded as a value (deterministic tests).

## Tests
Sequence/selector early exits, parallel thresholds, dynamic index rules, randomize in-range with fixed seed, blackboard nil-removal and ephemeral take/clear lifecycle.
