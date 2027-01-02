# P4a-4 — midori-imp — r1 (block/object placement and container interaction)

**Verdict: IMP patch proposal (sandbox parts + tests).** Wave P4a-4 of `coord/reports/PLAN--orc-p4--r1.md`:
place a held material block into `P3tGrid` (consume the item, record the tile), place an object item as
an `EF_TYPE_OBJECT` entity, and interact with a container object (open, take, put, swap, clear).
`blood check` ok, `bloodbound.P4b` 5/5, 0 collisions, 0 comment findings.

## 1. What / where

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/p4a4/parts/impl1.blood` | 883 | prefix `p4b_` / `P4b*` / `P4B_*`, 85 definitions (60 fn, 16 struct, 9 const) |
| `/tmp/midori/p4a4/parts/tests1.blood` | 403 | 15 helpers `p4b_t_*` / `p4b_has_slot` + 5 tests `bloodbound.P4b …` |

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood` (probe 169 238 + 883
+ 403 = 170 524 lines against `main.blood` SHA256
`4bb0e39c5b1de68c05484b87abac08d54b6029928e97eaac65234f15066f8d40`). No manifest change, no new C file,
no repo file touched. Parts SHA256: impl `340e8b75accb3cc9ac6021930d316f8b8dba4c116af1ad93e94aded551049d3a`,
tests `5d490c8af62ef939debba45b1c06812e44c7110edd99f88c916db503e7b8bf59` — after the VER fix below.

Read: `game/items/StarMaterialItem.cpp:180-246` (`fire`), `:410-444` (`calcRadius`/`canPlace`),
`:491-500` (`placementHueShift`); `game/StarWorldImpl.hpp:256-311` (`canPlaceMaterial`),
`:364-385` (`validateTileModification`), `:403-428` (`splitTileModifications`); `game/StarWorld.cpp:75-80`,
`game/StarWorldTiles.cpp:6-20` (`isConnectable`), `game/StarCollisionBlock.hpp:20-38`
(`TileCollisionOverride`/`collisionKindFromOverride`), `game/StarMaterialTypes.hpp:32,42`;
`game/StarWorldServer.cpp:490-518` (`ModifyTileList`), `:1261-1270` (`validTileModifications`/
`applyTileModifications`), `:1901-1971` (`doApplyTileModifications` PlaceMaterial),
`:621-641` (`EntityInteract` permission rule); `game/items/StarObjectItem.cpp:47-107`
(`fire`/`placeInWorld`/`canPlace`); `game/StarObjectDatabase.cpp:34-105` (`placementValid`,
`anchorsValid`, `findValidOrientation`), `:438-452` (`canPlaceObject`/`createForPlacement`);
`game/StarObjectDatabase.hpp:30-105`; `game/StarEntityMap.cpp:290-368` (`interactiveEntityNear`,
`tileIsOccupied`, `spaceIsOccupied`); `game/StarPlayer.cpp:1504-1562` (`bestInteractionEntity`,
`interactWithEntity`), `:990-999`; `game/objects/StarContainerObject.cpp:41-109` (init/update),
`:156-244` (`receiveMessage`, `interact`, `containerOpen/Close`), `:501-553` (bag handlers);
`frontend/StarContainerInteractor.cpp:4-95`; `frontend/StarContainerInterface.cpp:59-88,194-248`;
`frontend/StarMainInterface.cpp:405-440`; `game/StarInteractionTypes.hpp:10-45`.
Blood read: `p4h_*` (P4a-1: `P4hWorld`, `p4h_tile_protected`, `p4h_loaded`, `p4h_iv_*`), `p4p_*` (P4a-2),
`pinv_*`, `eg_item_*`, `eg_j_to_*`, `p3t_grid_*`, `p3s_srv_add_entity`, `p3s_spec_at`, `em_query_rect`,
`em_entity`, `WsvEntSpec`, `EF_TYPE_OBJECT`, `mat_is_real`, `mat_is_connectable`, `mat_hue_from_degrees`,
`tds_brush`.
Wiki/reports: `coord/reports/PLAN--orc-p4--r1.md`, `coord/reports/PLAN--midori-imp-p3a4--r1.md`,
`wiki/m30a-mining-and-drops.md`, `wiki/m30c-pickup-and-inventory.md`.

### What changes in the world

- **Block placement** (`p4b_place_block`): `MaterialItem::fire` over the held `EG_IT_MATERIAL` item.
  Layer = foreground when primary fire or the item is not two-handed, else background; brush is
  `tds_brush(radius, aim, true)` with radius `blockRadius`/`altBlockRadius` only while multiplace is
  enabled (allowMultiplace or a block-collision material) and `count > 1`, else 1; per-tile
  `PlaceMaterial{layer, materialId, hue, collisionOverride}` (capped to `count`), applied through
  `p4b_apply_mods` (fixed-point loop like `doApplyTileModifications`). Each applied tile gets `fg`/`bg`,
  hue (item `materialHueShift` or the injected biome hue), variant 0, `collision` from override or the
  material collision kind, `dungeon = 65532 (ConstructionDungeonId)`, and with `blocksLiquidFlow` the
  liquid store is cleared. Placed blocks are consumed from the item (`count -= placed`).
- **Object placement** (`p4b_place_object`): `ObjectItem::placeInWorld` — `canPlace` (admin or in tool
  range, Build permission, `canPlaceObject`), orientation choice with direction affinity, entity spec
  from the orientation's spaces bound box, `addEntity` through `p3s_srv_add_entity` with the owner's
  origin connection, item `consume(1)`. Container configs also create the world container with
  `slotCount` empty slots.
- **Container interaction**: target pick (`p4b_best_interaction`, aim box distance + source range,
  `p4b_interact_allowed` WorldServer rule), `p4b_container_interact` → `OpenContainer` only with the
  Containers permission; `containerOpen`/`containerClose` counters and the `update` auto-close
  countdown; message handlers `addItems`/`putItems`/`takeItems`/`swapItems`/`clearContainer`/
  `consumeItems`/`consumeItemsAt` gated by the Containers permission; `p4b_take_slot_to_inv` and
  `p4b_put_slot_to_container` move items between a container slot and `Pinv`, putting the remainder back.

### Comparison

| Item | Original | Blood (`impl1.blood`) | Result |
|---|---|---|---|
| place material layer | primary or !twoHanded → FG, else BG | same | equal |
| multiplace radius | `!multiplaceEnabled ? 1 : shifting ? alt : block` | same, `multiplace && count > 1` | equal |
| collisionOverride | Empty/Platform/Block → kind; allowTileOverlap when kind < Dynamic | same over `ovr` 0/1/2/5 | equal |
| canPlaceMaterial | layer, empty/object-platform slot, adjacency by `isConnectableMaterial` only (`StarWorldImpl.hpp:271-283`), entity overlap by collision kind | same; adjacency reads `mat_is_connectable` on the neighbour material (VER fix: was the collision-based `WorldTile::isConnectable`, now only used for anchors); entity overlap from EmMap bound boxes | equal predicate, Injected entity occupancy |
| apply PlaceMaterial | protection, re-check, set material/hue/collision/dungeon, fixed point retry | same; neighbor updates/entity breaks deferred | equal over the value core |
| place object | canPlace → createForPlacement → consume(1) → addEntity(origin) | same over injected object table; unknown name fails instead of throwing | Divergence (unknown name) |
| placementValid | tileIsOccupied(FG, checkCollision) or protected for each space | collision ≥ Dynamic or any entity box overlap, or protected | Injected |
| anchorsValid | connectable + optional material (+ tilled/soil) | connectable + optional material | tilled/soil Deferred |
| `interact` | Containers permission → OpenContainer else None | same | equal |
| container open/close | open frame, count++, auto-close cooldown | same | equal |
| messages | Containers permission gate, bag put/take/swap/clear/consume | same, denied message returns unhandled | equal |
| take/put with inventory | ContainerPane take → giveItem, spill back to container | `p4b_take_slot_to_inv` / `p4b_put_slot_to_container` | equal |

### Independent vectors (`parts/tests1.blood`)

| Test | Input | Expected | Blood actual |
|---|---|---|---|
| `P4b block placement consumes the held block and rewrites the tile` | stoneblock ×5 at (3,25) next to a block at (4,25); then no Build, out of range, `ready=false`, occupied tile, protected dungeon 7, neighbour with Block collision and empty material | placed 1, tile fg 100 / hue 0 / var 0 / collision 5 / dungeon 65532 / bg 65535, item 5→4; refusals place 0, occupied and protected `failed=1` with item unchanged; the Block-collision empty-material neighbour is not a connectable anchor (`canPlaceMaterial` false, placed 0 failed 1); `canModifyTile` true/false; None item and non-material item errors | matches |
| `P4b multiplace radius, background layer and collision override` | dirtblock ×4 and ×2 with blockRadius 2 at (7,25); shifting (alt 1); secondary-fire BG; one-handed secondary FG; NPC at (9,25) with plain vs collisionOverride Empty; liquid tile + blocks_liquid material; hue 128 | 4 tiles (6,24),(7,24),(6,25),(7,25); ×2 → (6,24),(7,24); shifting → 1 tile, 3 left; BG fills bg only; one-handed secondary fills fg; NPC blocks plain, override Empty places with collision 1; liquid cleared; hue 128 | matches |
| `P4b places a container object and opens it` | chest ×2 at (10.4,25.2) dir left; again on same tile; no Build; out of range; admin; door dir −1 vs +1; shelf anchor missing/present; unknown name `ghostbox`; best interaction; permission pair; interact action; open ×2, close ×2, auto-close update ×3 | entity id 1, box 1×1 at (10,25), slots 4, item 2→1, second placement false, admin far true; door box 1 vs 2 wide (box_mx.x 2.0); shelf false then true; `objectErr:ghostbox` event; aim (10.5,25.5) → Some(1), far → None; `OpenContainer` only with Containers; opened 2/count 1/cooldown 3, count 2, back to 1 and 0; update 3→0 closes | matches |
| `P4b container messages respect the Containers permission` | add 5 then 7 pebbles (maxStack 10), put sand 3, take 3, swap-combine 7+4, swap out, swap sand, denied add/take/clear/unknown entity, consume descriptor 4 / 99, consumeAt 1 / 9, clear | slot0 5→10, slot1 2; sand in slot 2; take 3 leaves 7; combine leaves 1; swap out returns 2; denied `handled=false` with bag untouched; consume 4 leaves 6, 99 false; consumeAt leaves 5, 9 false; clear returns 3 items and empties slots 0..2 | matches |
| `P4b container moves items to and from the inventory` | container pebble 3 → take to inventory (`extra:0`), put 2 back from that slot, put with permission false, full inventory take | take moves 3 (container slot empty, inventory slot 3); put 2 → container 2, inventory 1; denied put leaves inventory 1; full inventory: inventory keeps 10, container back to 2, item None | matches |

## Commands (probe `/tmp/midori/p4a4/probe/`, lock wrapper, compiler 0.0.30)

Probe: `probe.blood` = `main.blood` (168 717 lines) + `impl1.blood` + `tests1.blood`; `package.blood`,
`workspace.blood`, `pkg/`, `vendor/` copied from the repo, one `.blood` at the probe root.

```bash
cd /tmp/midori/p4a4/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
bash $B "$C" check probe.blood
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" test --engine native probe.blood -k 'bloodbound.P4b'
bun D:/Projects/BloodStarBound/BloodBound/scripts/check-comments.mjs \
  C:/Users/freska/AppData/Local/Temp/midori/p4a4/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p4a4/parts/tests1.blood
bun D:/Projects/BloodStarBound/BloodBound/scripts/playable.mjs parts \
  /tmp/midori/p4a4/parts/impl1.blood /tmp/midori/p4a4/parts/tests1.blood
grep -cE "p4b_|P4b[A-Z_]|P4B_" D:/Projects/BloodStarBound/BloodBound/main.blood
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` |
| targeted `bloodbound.P4b` | 5/5 passed, failed=0 (listed=0 picked=5 executed=5) |
| full `test --engine native probe.blood` | 785/785 passed, failed=0 |
| collisions `p4b_\|P4b[A-Z_]\|P4B_` in `main.blood` | 0 |
| `check-comments.mjs` on both parts | 0 findings |
| `playable.mjs parts` | ok / ok |

No full suite, no lint, no release build (ORC runs them on integration). Tests are silent: no window, no
audio, value/entity-map driven.

## Deferred / Injected / Divergence

- **Injected**: material placement view (`P4bMatDb`: canPlaceInLayer, collision kind, blocksLiquidFlow)
  and object configs (`P4bObjDb`: spaces, anchors, container slots/openFrameIndex/autoCloseCooldown) as
  tables, as P4a-1 injected the material damage table; entity occupancy from `EmMap` bound boxes
  (`TileEntity::spaces` and `collisionArea` absent); entity spec from `p3s_spec_at`-style `WsvEntSpec`;
  biome hue for items without `materialHueShift` supplied by the caller; direction as `-1/1`.
- **Divergence**: unknown object names fail placement with `objectErr:<name>` instead of throwing from
  `ObjectDatabase::getConfig`; bag `put`/`swap`/`take` out of range return the input unchanged instead
  of `std::vector::at` throwing; `p4b_take_slot_to_inv` returns `item = None` when the whole stack
  bounced back into the container.
- **Deferred**: the `m_blockSwap` branch of `MaterialItem::fire` (block swap with the beam axe, `StarMaterialItem.cpp:215-216,252-345`); `world.placeObject` Lua binding (the `p3l_dispatch` table is fixed in main.blood);
  multi-step brush drag (`m_lastAimPosition` steps), place/container sounds and particles, item swing
  cooldown; nearby tile updates, entity-break checks, liquid/falling-block agent visits; tilled/soil
  anchors, `placementIgnore`/material spaces, object initial items and treasure pools, container
  crafting (`startCrafting`/`tickCrafting`), item aging/`m_lostItems` drops, `burnContainerContents`,
  `applyAugment`, furniture `lounge`/`sit`, interaction target line-of-sight (`canReachEntity`
  collision walk), container pane UI, `EntityInteractPacket` transport.
- **Risks**: `p4b_tile_is_occupied` treats any entity box as a blocking occupant, so tile entities with
  non-colliding spaces would over-block block placement until `TileEntity` lands; entity occupancy uses
  the map's stored rects, so a wrapped-world entity near the seam relies on `em_query_rect` splitting.

## Next step

ORC (BLOO-2): append `parts/impl1.blood` then `parts/tests1.blood` to `main.blood` (append-only, zero
`p4b_/P4b/P4B_` collisions on snapshot `4bb0e39c…`, 169 238 lines), run `check`, `test -k
'bloodbound.P4b'`, full `test`, `lint`, release build/preview. After that the Lua `world.placeObject`
binding and the real `EntityFactory` object/container load can replace the injected tables.
