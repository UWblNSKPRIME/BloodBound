# M20c WirePane swing / WireConnector (E51)

Sources: frontend/StarWireInterface.cpp:204-330 (WirePane::swing,
connecting), StarWireInterface.hpp (WirePane state: m_connecting,
m_sourceDirection, m_sourceConnector, m_nodeSize), game/StarWiring.hpp:48-66
(WireConnector::SwingResult Connect=0/Mismatch=1/Protected=2/Nothing=3).
loadNetwork TTL propagation was already ported in M20b.

## Ported
- wire_swing(g, ents, protected_tiles, node_size, st, pos, primary):
  pos x-wrapped via WorldGeom; protected tile -> Protected + arming
  cleared; node hit = centerOfTile(tile + nodeOffset) rect
  (node_size centered) containing pos (edges inclusive);
  nearest by squared wrapped distance, bestDist init 10000, first
  containing node wins its slot; per entity inputs scanned before
  outputs (order preserved).
- Primary: no match -> Nothing; not armed -> arm (source dir/ent/
  node) + Connect; armed + same direction or same entity ->
  Mismatch (arming kept); armed + opposite/other entity ->
  Connect with the output side leading the pair (cpp connectWire
  argument normalization).
- Secondary: disarms first; nearest CONNECTED node only ->
  disconnect-all target + Connect; otherwise Nothing.
- wire_best_node shared by both modes (connected_only flag).

## Injected (documented)
WorldClient query/connectWire/disconnectAllWires/isTileProtected are
the ents list (tile + node offsets + connection counts), the
protected set, and the returned connect pair / disconnect target.
node_size is a parameter (original reads it from pane metrics).

## Deferred (unchanged)
Real WorldStorage sector loading/regions, rendering (renderWire),
node colors, serialization (M22).
