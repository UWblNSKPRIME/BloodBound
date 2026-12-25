# M24d RpcPromise model (E71)

Sources: core/StarRpcPromise.hpp (258 lines, fully read; no .cpp - all inline templates).

## Ported (RpcP state values; Result=f64, Error=str instantiation)
Original has reference semantics (shared Value behind mutex, hpp:85-93) with Keeper callbacks (hpp:20-32,139-162). Port threads immutable states through keeper ops (documented; mutex omitted):
- States: rp_pending/rp_fulfilled/rp_failed/rp_chained (kind 0/1/2/3). createPair/createFulfilled/createFailed (hpp:57-59,139-186) map to these constructors.
- Keeper fulfill/fail/chain (hpp:22-24,96-108): act only while unfinished; on finished promises they are no-ops returning the state (original throws RpcPromiseException, hpp:150-151,157 - documented divergence).
- Queries finished/succeeded/failed/result/error (hpp:189-236) recurse through chained promises exactly as the original.
- wrap (hpp:238-258): original registers callbacks applying the function on fulfillment; here the mapped value is an injected outcome - success maps to it, failure propagates, pending (or chained-pending) stays pending. Documented.
- AutoFailRpcPromiseKeeper (hpp:111-136): done-flag wrappers rpk_fulfill_k/fail_k/chain_k set done=true; rpk_autofail_destroy fails an unfinished promise with "Keeper destroyed" (destructor semantics, hpp:133-134).

## Test
M24d rpcpromise: pending queries, fulfill-once + late-op no-ops, fulfilled/failed constructors, chain recursion (success/pending/failure), wrap map/propagate/pending, autofail destroy message and done-preservation.