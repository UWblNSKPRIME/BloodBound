# M20 — WireProcessor snapshot

Source: StarWireProcessor.cpp:13-63, StarWiring.hpp, StarWireEntity.hpp. INVARIANT: process() snapshots ALL output states first (populateWorking), evaluate reads ONLY snapshot, changes apply next tick => order-independent incl cycles. WireDirection other() flips 0<->1. Node indices independent per direction (in-index 1 != out-index 1). Missing node/index read -> false. Blood: WireProc{outs: Vec<Vec<bool>>}, wire_tick(p, link_src, link_idx) evaluates each node once against snapshot, -1 src = unconnected false. Deferred: loadNetwork TTL solver, WireConnector tool, serialization (M22), node colors.

WireConnector tool (WirePane::swing) ported in M20c (wiki/m20c-wire-swing.md); loadNetwork TTL in M20b. Rendering/node colors remain deferred.
