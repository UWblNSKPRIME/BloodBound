# M30g — P4a-4 build, place a block or object, interact with a container

Integrated 2027-01-02: `main.blood` 170 630–171 915 (`p4b_*`/`P4b*`, 5 test blocks `bloodbound.P4b`). Draft `coord/reports/PLAN--midori-imp-p4a4--r1.md` (r2); ORC report `PLAN--orc-p4a4--r1.md`.

- Block placement: `MaterialItem::fire` order and radius rule, `PlaceMaterial` apply (dungeon 65532, collision override, liquid clear), the adjacency test `p4b_adjacent_connectable` on the neighbour material's `isConnectableMaterial` (`StarWorldImpl.hpp:271-283`), and the block written back into `P3tGrid` with the held item consumed.
- Object placement: object anchors and orientations (`StarObjectDatabase.cpp:38-105`), `placeInWorld` order, the entity entering the map (`StarWorldServer.cpp:1901-1971`, `StarEntityMap.cpp:338-368`) with `p3s_srv_add_entity`.
- Interaction: container open/close/update (`StarContainerObject.cpp:156-244`), the interact permission check, every `receiveMessage` handler gated on `Containers`, and the inventory take/put path (`StarContainerInterface.cpp:194-216`).

## Deferred / Divergence (from the draft and the verdict)

The `m_blockSwap` branch of `MaterialItem::fire` is not modelled; `initialized()` is not gated; `p4b_bag_add0` caps its stacking loop at 4096 steps.
The r2 fix: the material placement adjacency uses the neighbour material's connectability (a Block-collision but non-connectable neighbour is refused), with a regression vector.

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P4b` | 5/5 |
| full suite | 794/794, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
