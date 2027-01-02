# P4a-4 — midori-ver-drafts — r1 (block and object placement, container interaction) — draft check

**Verdict: ACCEPT with one fix required before integration.** The draft `/tmp/midori/p4a4/parts/impl1.blood` (880 lines) + `tests1.blood` (397 lines) compiles clean on top of `fa73512` main.blood, all 5 `bloodbound.P4b` tests pass, and the placement, object and container logic follows the originals in order and in constants. One function diverges and has a counterexample: `p4b_can_place_material` accepts an adjacency anchor whose material is not connectable when its collision is Block or Platform, where `WorldImpl::canPlaceMaterial` only counts `isConnectableMaterial`.

## State verified

- Draft parts: impl `1..880`, tests `1..397`; probe = `fa73512` main.blood (168,717 lines) + impl + tests = 169,994 lines. No duplicate names against main.blood (check ok).
- 5 test blocks (`bloodbound.P4b …`): block placement consumes the held block and rewrites the tile; multiplace radius, background layer and collision override; places a container object and opens it; container messages respect the Containers permission; container moves items to and from the inventory.

## Commands (`SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, compiler 0.0.30)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P4b'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| full suite with the draft `test --engine native probe.blood` | `ok listed=0 picked=782 executed=782 passed=782 failed=0 skipped=0 refused=0`, exit 0, 88 s |
| counterexample probe (`-k 'bloodbound.P4bverify'`) | 1 test, **fails** `true != false` — see Finding |

Reproduce (ORC): `cat main.blood /tmp/midori/p4a4/parts/impl1.blood /tmp/midori/p4a4/parts/tests1.blood > probe.blood`, then the two commands above.

## Read: original vs draft

| Item | Original | Draft | Result |
|---|---|---|---|
| `MaterialItem::fire` | `game/items/StarMaterialItem.cpp:180-246`: `ready()` gate; layer = primary or not two-handed → Foreground else Background; `calcRadius` (`:410-415`: 1 unless multiplace, else block/alt radius by shift); collision kind from override or material; per-position `placementHueShift` (`:491-499`: item value, else biome hue); modifications capped at `count()`; `applyTileModifications(mods, collisionKind <= Platform)`; consume `placed` | `p4b_place_block` impl `:217-273` | Match, including the radius rule keyed on `multiplace && count > 1`, the `<= Platform` entity-overlap flag, the count cap and `consume(placed)`. Test 2 pins radius 2 / alt radius 1, the Background layer only when two-handed, the override kind, the liquid clear on a liquid-blocking material and the biome hue. |
| Multi-step drag | `:207-236` (steps from `m_lastAimPosition` diff) | not modelled | Deferred as declared. |
| Block swap | `:220-221` (`m_blockSwap` branch calling `blockSwap`) | not modelled | Not in the declared Deferred list — see Notes. |
| `canPlaceMaterial` | `game/StarWorldImpl.hpp:256-311`: real material; `canPlaceInLayer`; Background needs empty or platform material and adjacency to `isConnectableMaterial(background)` or connectable foreground; Foreground needs empty or platform, `tileIsOccupied` unless overlap allowed, `spaceIsOccupied` 0.999 rect, adjacency to `isConnectableMaterial(foreground)` or connectable background | `p4b_can_place_material` impl `:118-132` | Geometry, constants and layer rules match; the adjacency test does not — see Finding. |
| `World::canModifyTile` / validation | `StarWorldImpl.hpp:364-385`: `allowTileOverlap` only when the override exists and is below `Dynamic`; protected tiles refused (`StarWorldServer.cpp:1261-1265`) | `p4b_can_place_block` `:136-140`, `p4b_apply_mods` `:147-203` | Match; the retry loop mirrors `splitTileModifications`' repeated pass and reports the unapplied tiles (test 1 pins `failed == 1` on an occupied and on a protected tile). |
| `PlaceMaterial` apply | `StarWorldServer.cpp:1901-1971`: clear mod on empty, liquid drop when the material blocks flow, `dungeonId = ConstructionDungeonId` (65532), collision from override or material | `p4b_apply_mods` `:159-186` | Match; test 1 pins `dungeon == 65532`, `collision == 5`, test 2 the liquid clear. |
| Object anchors and orientation | `game/StarObjectDatabase.cpp:38-105`: placement valid = `tileIsOccupied` or protected; anchors use `isTileConnectable(layer)` (material **or** collision) with tilled/soil/material extra checks; direction affinity tried first, then any orientation | `p4b_anchors_ok` `:300-313`, `p4b_find_orientation` `:316-336` | Match (`p4b_tile_connectable(layer, false)` is the right predicate here); tilled and soil anchors are Deferred as declared. Test 3 pins the anchored shelf refused without its material and placed with it. |
| `ObjectItem::placeInWorld` | `game/items/StarObjectItem.cpp:66-107`: ready; `canPlace` = (admin or in range) and Build permission and `canPlaceObject`; `floor(aim)`; direction affinity from walking direction; `consume(1)` then `addEntity`; an uninstantiable object logs and returns true | `p4b_place_object` `:409-462` | Match; test 3 pins the entity at the floored position, the second placement refused, the no-Build and out-of-range refusals, the admin path, both door orientations and the unknown object name event. |
| Entity occupancy | `game/StarEntityMap.cpp:338-368` (`tileIsOccupied` over TileEntity spaces, `spaceIsOccupied` over collision areas) | `p4b_tile_is_occupied` `:78-83` (collision ≥ Dynamic or any entity in the rect) | Injected simplification, declared in the comment; test 2 pins the blocked NPC cell and the `Empty` override letting placement through. |
| Interact permission | `game/StarWorldServer.cpp:620-640`: allowed when the connection has Interact, or when the entity lacks the Interact requirement or is not persistent | `p4b_interact_allowed` `:685-689` | Match. |
| `ContainerObject` open/close/update | `game/objects/StarContainerObject.cpp:77-91` (auto-close countdown), `:232-244` (`openFrameIndex`, count++, `autoCloseCooldown`) | `p4b_container_open/close/update` `:633-680` | Match; test 3 pins open twice, close twice, and the countdown wrap back to closed. |
| `ContainerObject::interact` | `:202-207`: Containers permission → `OpenContainer` else `None` | `p4b_container_interact` `:693-698` | Match. |
| `ContainerObject::receiveMessage` | `:156-200`: every handler is gated on the Containers permission, unknown or denied messages fall through unhandled | `p4b_msg_*` `:764-833` | Match; test 4 pins add/put/take/swap/take-by-descriptor/consume-at/clear, the denial path for each and the unknown-entity case. |
| Inventory side | `frontend/StarContainerInterface.cpp:194-216`: take from the slot, add to the inventory, put the leftover back into the container | `p4b_take_slot_to_inv` `:839-856`, `p4b_put_slot_to_container` `:858-880` | Match; test 5 pins the round trip, the leftover return, the denied put and the full-inventory refusal leaving the container untouched. |

## Finding (fix before integration)

**`p4b_can_place_material` adjacency uses the wrong predicate (impl `:93`, `:124`, `:130`).**
`WorldImpl::canPlaceMaterial` (`StarWorldImpl.hpp:271-283`) accepts an adjacent tile only when `isConnectableMaterial(foreground ? tile.foreground : tile.background)` is true — the material alone. The draft calls `p4b_tile_connectable(..., fg)` which is `WorldTile::isConnectable(layer, materialOnly=false)` and also accepts `collision == Block` or `collision == Platform` in the foreground (`impl:90-96`). That predicate is right for object anchors (`StarObjectDatabase.cpp:57`) but not here.

Counterexample (own probe, `-k 'bloodbound.P4bverify'`): an empty tile with `collision = 5` (Block) at `(4,25)` next to an empty target `(3,25)`; `p4b_can_place_material(...)` returns `true` where upstream returns `false` (`fail cases=1: true != false`). The same call would let `p4b_place_block` place a block that upstream refuses.

Fix: in the two adjacency lines of `p4b_can_place_material` use `mat_is_connectable(...)` on the neighbour's material only (keep `p4b_tile_connectable` for `p4b_anchor_ok`), and add a test with a Block-collision, non-connectable-material neighbour expecting refusal.

## Injected / Deferred (as declared in the block header)

- Injected: `P4bMatDb` (collision kind, can-place-in-layer, blocks-liquid per material), `P4bObjDb` (orients, spaces, anchors, container slots/open frame/auto-close), `biome_hue` passed in for the background hue fallback, entity occupancy as "any entity box occupies its tiles".
- Deferred: brush swing cooldown, place sounds, the multi-step drag, tilled and soil anchors, the container crafting tick and item aging.

## Notes (non-blocking)

- The `m_blockSwap` branch of `MaterialItem::fire` (`StarMaterialItem.cpp:220-221`, `:252-…`) is not modelled and is not in the declared Deferred list; add it there.
- `initialized()` is not gated on the placement entry points, same convention as the accepted P4a-1 mining code.
- `p4b_bag_add0` bounds its stacking loop at 4096 steps; harmless, but a fixed cap rather than a structural one.
- `p4b_take_slot_to_inv` / `p4b_put_slot_to_container` cover the direct take/put path; the pane's swap-slot expectations (`ExpectingSwap`) are outside the model.
- Not re-run by me: lint, release, preview, check-comments.
