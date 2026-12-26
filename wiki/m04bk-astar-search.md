# E179 / M04bk — StarAStar Search generic model

Original read in full: core/StarAStar.hpp (274 lines).

## New model (ast_*)

The M15c pf_find_path (main.blood:21051) is the domain PathFinder instantiation built on this template (StarNode/WorldQ neighbors, pf_heuristic, pf_validate_end); it is retained unchanged. This block adds the generic Search<Edge,Node> transcription with Node = V2 (exact ==) and Edge = AstEdge{cost,src,tgt,tag}. Callbacks become tables: heuristic = Manhattan distance to the goal (ast_heu_manhattan), neighbors = the flat edge list filtered by source in list order (ast_neighbors), goalReached = exact node equality, validateEnd = per-edge flag tag!=0 (ast_edge_valid).

- Score ctor: g = f = DBL_MAX, h = 0 (hpp:103) - ast_score_new.
- start: meta[start] = {0, h(start,goal), h}; open set/queue seeded with start (hpp:121-140).
- explore loop (hpp:142-244) transcribed with parallel Vecs standing in for Map/Set/priority_queue:
  - failure check first: (maxNodesToSearch && closed.size > max) || (openQueue empty && no earlyExploration) -> finished; returnBestIfFailed scans closedSet in insertion order, skipping nodes whose cameFrom edge fails validateEnd, picks strictly smallest hScore, result = reconstructPath(best); returns false (hpp:149-173).
  - pop: earlyExploration.take() wins over the queue; otherwise min-f pop (ties: first inserted wins, matching this model's linear pick) (hpp:182-192).
  - goalReached(current) -> finished, result = reconstructPath(current), return true (hpp:197-201).
  - relax: neighbors skipped when target already closed OR already in nodeMeta (hpp:209 - first-visit wins; a later cheaper edge to the same target is NOT relaxed, the gScore comparison below is unreachable for known targets in this model):
    newG = cur.g + edge.cost; cameFrom/score (g,h,f=g+h) recorded in meta BEFORE the maxFScore check, which then continues without enqueueing (hpp:213-223).
  - early exploration: f <= cur.f and no early node -> store early node, do not enqueue; f <= cur.f and stored early f > new f -> push stored early node to open queue/set, store new one; otherwise enqueue to open (hpp:228-241).
- reconstructPath: walk cameFrom edges backward from the node, reverse at the end; a node whose meta has no cameFrom stops the walk (hpp:258-270) - ast_reconstruct.
- findPath = start + explore() + result (hpp:252-256) - ast_find_path; ast_find_path_cfg takes an AstSearch config; ast_explore_once is an alias shape; ast_result_of reads the stored result field.

Behavior note (verified by test): because of the first-visit skip, a 4-edge graph 0->1->2->3 (cost 1 each) plus a direct 0->3 edge (cost 5) yields the single direct edge when it appears first in the neighbor list, even though it is more expensive - this is the original explore() behavior, not an optimal-path guarantee.

Gate: blood test 242/242 (E179 single test covers Score defaults, Manhattan heuristic, neighbors filter order, linear-graph findPath via both ast_find_path and ast_explore_once/ast_new config, maxFScore blocking, returnBest under maxFScore with no closed nodes, start==goal empty path, empty-neighbor list, and returnBestIfFailed with validateEnd rejecting the only closed node's coming edge). blood check/build ok.