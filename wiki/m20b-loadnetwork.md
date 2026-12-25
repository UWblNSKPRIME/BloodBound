# M20b — WireProcessor loadNetwork TTL propagation

Source: StarWireProcessor.cpp:13-63 process() rescan loop + loadNetwork/doLoad recursion.

Abstract headless model (no WorldStorage/entities): sectors = {id, loaded, ttl Option}; entities = index id with sector id (-1 = no sector), network_loaded flag, ins/outs connection rows (target entity ids; -1/unresolvable = missing target).

- `wire_do_load(s, ctx, pos)` mirrors doLoad: pos OOR or sector missing/-1 -> false. Sector already Loaded -> fold its TTL into running max (highestTtl). Sector not loaded -> mark loaded (original loadSector + populateWorking of sector entities; here loading is just the flag — entities already enumerated, documented abstraction). Entity missing -> false; networkLoaded already -> true WITHOUT traversing (stop condition). Else mark loaded, record sector in network set, descend inbound rows then outbound rows; failed child -> record dropped (from,to) and remove that ONE connection occurrence from the row (removeNodeConnection).
- `load_network(root)`: run doLoad; if highest TTL set, assign it to ALL visited sectors (network lives/dies together, cpp :110-114).
- `load_all()`: process() rescan-until-stable loop — repeat load_network for every unloaded entity while the loaded count changes.

Invariants tested: TTL max propagates to unloaded sectors reached (sector 2 gets 9.0 even though it had no TTL); dead-end connection (id 99) dropped exactly once and row shrunk; root in missing sector loads nothing; already-loaded networkLoaded entities are not re-traversed.

Deferred: real WorldStorage sector loading/regions, populateWorking output snapshots (M20), entity evaluate (M20 tick), removeNodeConnection multi-occurrence semantics beyond first.
