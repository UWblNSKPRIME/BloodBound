# P4a-1 — BLOO-66 — r1 (mining and drops: tool use on a tile → tile damage state → block destruction → item drops)

**Verdict: draft parts ready (value core + tick, headless).** Wave P4a-1 of
`coord/reports/PLAN--orc-p4--r1.md`: `blood check` ok, `bloodbound.P4h` 4/4, 0 collisions, 0 comment
findings. Prefix `p4h_` / `P4h*` / `P4H_*`.

## 1. What / where

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/p4a1/parts/impl1.blood` | 462 | 37 definitions, prefix `p4h_` / `P4h*` / `P4H_*` |
| `/tmp/midori/p4a1/parts/tests1.blood` | 240 | 4 tests `bloodbound.P4h …` + `p4h_t_*` helpers |

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`.
Snapshot: `main.blood` 164 496 lines, SHA256 `1d5d39659cfbfc9a595c39107bc24474b9efb776057fc8257a9eebb6a840e5c7`;
probe = 165 198 lines. Collisions `p4h_|P4h|P4H_` against `main.blood`: **0**.
Parts SHA256: impl `8043ec1294713aa7f0df030b46bb0679f9e02a6942316c12faa5d290d0689e3e`,
tests `27a0f5960e4c12e028a557d2919452dd5f1a6f57897a7c26b2a693fc93ababae`.
No repo file except this report was touched; main.blood/coord/wiki/git untouched.

### Sources read

`OpenStarbound/source/game/StarTileDamage.hpp` (18-153), `StarTileDamage.cpp` (9-253); `StarTools.cpp`
(52-147 MiningTool::fire + durabilityStatus, 407-498 BeamMiningTool::fire); `StarWorldServer.cpp`
(1279-1304 replaceTile, 1365-1473 damageTiles, 1686-1693 isTileProtected, 2251-2326 destroyBlock,
2487-2547 updateDamagedBlocks); `StarWorldImpl.hpp` (226-254 tileDamageParameters / damageWouldDestroy);
`StarMaterialDatabase.cpp` (385-404 materialItemDrop / modItemDrop); `StarItemDrop.cpp` (19-44
createRandomizedDrop); `base/StarWorldGeometry.hpp` (157-177 xwrap); `game/StarWorldTiles.hpp/.cpp`
(WorldTile fields, ServerTile::updateCollision); `game/StarLiquidTypes.cpp` (25-29 LiquidStore::endless);
`game/StarMaterialTypes.hpp` (EmptyMaterialId 65535, NoModId 65535, isRealMaterial/isRealMod);
`game/StarGameTypes.hpp` (TileDamageResult None 0 / Protected 1 / Normal 2; TileLayer Foreground 0 /
Background 1; DestroyedBlockDungeonId 65531).

Blood reused (no edits): E81 `tileAreaBrush` `tds_brush`, `TileDmg`/`TileDmgParams`/`TileDmgStatus`
+ `tds_damage`/`tds_recover`/`tds_dead`/`tds_healthy`/`tdp_sum`, E82 `tds_brush`; `tool_durability_status`/
`tool_change_durability` (StarTools); `eg_item_iv`/`eg_item_set_instance_value`; `idrop_create_randomized_drop_desc`/
`IdropState`/`idrop_can_take`; `wlt_block_info` (template → block info); `p3t_grid_*` grid; `p3s_srv_*`
(`p3s_srv_add_entity`/`p3s_spec_at`, `P3sSrv.protected_ids` from P3a-4 `world.setTileProtection`);
`liq_store_endless`; `rs_randf01`; `EF_TYPE_ITEM_DROP`.

### What counts as mining

1. **Tool params** (`p4h_tool_params`): the MiningTool instance values `tileDamageType` (default
   `blockish`), `tileDamage` (default 1.0) or `tileDamageBlunted` (default 0.1) when
   `durabilityStatus() == 0`, `harvestLevel` (default 1), `durabilityPerUse` (default 1.0); radii from
   the built `EgTool` (`blockRadius`, `altBlockRadius`). `durabilityStatus()` is the existing
   `tool_durability_status` (missing `durability` is an error, as upstream throws on `toFloat`).
2. **Fire** (`p4h_mine` = `MiningTool::fire`): no-op unless `ready`; requires admin or `inToolRange`;
   layer = Primary→foreground / Secondary→background; `radius = shifting ? alt : block`; square brush
   `tds_brush(radius, aim, true)`; Build permission false → result `Protected` (durability is still
   spent, as upstream); `damageTiles` → `Normal`/`Protected`/`None`; `used = result != None`; non-admin
   used fire runs `tool_change_durability(durabilityPerUse)`.
3. **Tile damage** (`p4h_damage_tiles` = `damageTiles` tile layer): x-wrapped, deduplicated positions;
   a protected tile (tile dungeon in `P3sSrv.protected_ids`, `protect_enabled` default true) has
   damage type forced to `Protected` (factor 0 → no progress, `tds_dead` false); per-tile params =
   `p4h_tile_params` (foreground: material, or mod params, or `mod.sum(material)` when the mod breaks
   with the tile, material params for penetrating damage, `modDamageParameters` only otherwise);
   `tds_damage` per hit; result = max(None, Protected, Normal); `tileBroken:<x>,<y>:<layer>:<material>:<dungeon>:<harvested>`
   is emitted when the status dies and a source entity is given.
4. **Tick** (`p4h_update` = `updateDamagedBlocks`): for each tracked tile, foreground then background:
   dead → `destroyBlock(layer, pos, harvested, !penetrating(dtype))` and `createRandomizedDrop` per
   descriptor at `centerOfTile(pos) = (x+0.5, y+0.5)`; damaged → `tds_recover` with the stored damage
   type's params; no real material → reset; healthy tiles are forgotten.

### What falls into drops

`p4h_destroy_block` (= `destroyBlock`): collected descriptors are `materialItemDrop` (`mat.item_drop`
when the id is real and the string is non-empty, count 1) and `modItemDrop`; `destroy_mod_first` with a
mod that does not break with the tile drops the mod and clears the mod only, keeping the block; else
both drops and the layer is cleared (`fg/bg = 65535`, hue/var 0, mod 65535, foreground collision
`CollisionKind::None = 1`). A tile with both layers empty re-reads `wlt_block_info(template, x, y)`:
`oceanLiquid != 0 && !encloseLiquids && y < oceanLiquidLevel` → `liq_store_endless(ocean, oceanLevel - y)`
(liquid 2, level 1.0, pressure 13, source true at (3,2) of the open-ocean template). `dungeon` becomes
`DestroyedBlockDungeonId = 65531`. `gen_items = harvested` (harvest level below the material's
`requiredHarvestLevel` → the block breaks without drops).

`p4h_spawn_drop` / `p4h_spawn_drops`: `rs_randf01` angle → `idrop_create_randomized_drop_desc` (the
`idrop_*` value core) → `IdropState` kept in `P4hWorld.drops` (id, state) and an `EF_TYPE_ITEM_DROP`
entity added through `p3s_srv_add_entity(world.srv, p3s_spec_at(EF_TYPE_ITEM_DROP, drop.pos_x, drop.pos_y,
WSV_CEM_SLAVE_ONLY), 0u64, 0i64)` (so it lands in `WsvServer.map` and `srv.events` gets `add:<id>`).
An item id the item db does not know becomes `perfectlygenericitem` via the existing PGI fallback.

## 2. Comparison

| Item | Original | Blood | Result |
|---|---|---|---|
| tool damage fields | `instanceValue("tileDamageType","blockish")`, `tileDamage` 1.0 / `tileDamageBlunted` 0.1 at durability 0, `harvestLevel` 1 (`StarTools.cpp:81-89`) | `p4h_tool_params` from the same instance values | match (unknown type name falls back to blockish — Divergence) |
| brush | `tileAreaBrush(radius, aimPosition, true)` | `tds_brush(radius, aim, true)` (E82) | match (already verified E82) |
| permission | no Build → `TileDamageResult::Protected`, `used = result != None`, durability still spent unless admin (`:91-97`) | same | match |
| range | admin or `inToolRange()`; outside → no damage (`:65`) | same | match |
| damage parameters | `material` / `mod` / `mod.sum(material)` / penetrating → material (`StarWorldImpl.hpp:226-242`) | `p4h_tile_params` | match |
| tile protection | dungeon in `protectedIds` → type `Protected` (`StarWorldServer.cpp:1376-1377,1686-1693`) | same over `P3sSrv.protected_ids` | match |
| result | `max` over tiles of None/Protected/Normal, real-material layers only | same | match |
| `tileBroken` message | pos, layer name, material, dungeonId, harvested (`:1426-1433,1448-1455`) | event string `tileBroken:…` on `P4hMineRes.events` when `source_entity` is given | match for the tile layer |
| destroyBlock | mods/drops/clear/collision/liquid/dungeon (`:2251-2326`) | `p4h_destroy_block` | match |
| ocean refill | `blockInfo` → `LiquidStore::endless` (`:2309-2313`) | `wlt_block_info` → `liq_store_endless` | match (template path, not copied constants) |
| tick | `updateDamagedBlocks` (`:2487-2547`) | `p4h_update` | match |
| drop spawn | `ItemDrop::createRandomizedDrop(desc, center)` | `idrop_create_randomized_drop_desc` + `EF_TYPE_ITEM_DROP` entity | match over the `idrop_*` core |

## 3. Independent vectors (`parts/tests1.blood`)

World 20×50, sector 0,0 loaded; material 100 (`stone`, factors blockish/beamish/plantish = 1.0,
recovery 0.25, harvest 1, totalHealth 4), 200 (`dirt`), mods 300 (not breaking, `dirt`, factor 2.0,
health 2) and 301 (breaks with tile); tool `miner` (blockRadius 1, alt 2, durability 10).

| Test | Input | Expected | Actual |
|---|---|---|---|
| `P4h mining breaks a tile into a drop` | 4 fires (aim (3,25), radius 1, non-admin in range, Build) on fg 100 bg 100; then `p4h_update(dt 0)` | pct 0.25 → 0.5 → 0.75 → 1.0 dead; durability 1.0 → 0.9 per fire; event `tileBroken:3,25:foreground:100:65535:true`; after tick fg 65535, bg 100, collision 1, dungeon 65531, 1 drop id 1 `stone`×1 takeable, entity `itemDrop` at the drop position within 0.25 of (3.5, 25.5), `add:1` event, dmg list empty | matches |
| `P4h protection permission range and durability` | shifting alt radius 2 at (3,25); protected dungeon 7 on (2,24); Build=false; out of range; `ready=false`; admin out of range; blunted tool (durabilityHit 10); custom tool (plantish 2, harvest 3) | 4 tiles damaged (no (1,25)); protected → result Protected, pct unchanged, status `protected`, later healthy tile still normal; Build=false → Protected, pct unchanged, durability 0.9; out of range → used false/result None, durability 1.0; not ready → no-op; admin → Normal, durability 1.0; blunted amount 0.1; custom dtype 1 / 2.0 / harvest 3 | matches |
| `P4h destroy block mods ocean refill and recovery` | fg mod 300 destroy_mod_first; mod 301; `gen_items=false`; open-ocean template at (3,2) and (3,20); 1 hit then `p4h_update(1.0)`, `(10.0)`; harvestLevel 0 tool 4 fires then tick | mod → drops [dirt], block kept; then [stone], block cleared + collision 1; breaking mod → [stone, dirt]; `gen_items=false`/background empty → no drops; (3,2): both destroyed → liq 2 / level 1.0 / pressure 13 / source true, (3,20) stays 0; pct 0.25 → 0.1875 with factor 0.5, then entry removed; unharvested death → no drop, fg 65535 | matches |
| `P4h drops spawn with randomized position and item db` | `p4h_spawn_drop` stone, dirt, unknown `ghost`, `eg_desc_null()` | ids 1, 2; distance from (10.5,20.5) in (0.2499, 0.2501) and dy ≥ 0; entity type `itemDrop` at the state position; rng index advances; `ghost` → PGI fallback drop id 3; null descriptor → no drop and no entity; next id 4 | matches |

## 4. Commands (probe `/tmp/midori/p4a1/probe/`, lock wrapper, compiler 0.0.30)

Probe: `probe.blood` = `main.blood` + `impl1.blood` + `tests1.blood`; `package.blood`, `workspace.blood`,
`pkg/`, `vendor/` copied from the repo.

```bash
cd /tmp/midori/p4a1/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
bash $B "$C" check probe.blood                                          # ok: check
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy \
  bash $B "$C" test --engine native probe.blood -k 'bloodbound.P4h'     # 4/4
bun D:/Projects/BloodStarBound/BloodBound/scripts/check-comments.mjs \
  C:/Users/freska/AppData/Local/Temp/midori/p4a1/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p4a1/parts/tests1.blood     # 0 findings
bun D:/Projects/BloodStarBound/BloodBound/scripts/playable.mjs parts \
  /tmp/midori/p4a1/parts/impl1.blood /tmp/midori/p4a1/parts/tests1.blood # ok / ok
grep -cE 'p4h_|P4h|P4H_' D:/Projects/BloodStarBound/BloodBound/main.blood # 0
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` |
| targeted `-k 'bloodbound.P4h'` | `listed=0 picked=4 executed=4 passed=4 failed=0 skipped=0 refused=0` |
| collisions `p4h_|P4h|P4H_` in `main.blood` | 0 |
| `check-comments.mjs` on both parts | 0 findings |
| `playable.mjs parts` | ok / ok |

No full suite, no lint, no release build (append-only, no existing block edited; ORC runs them on
integration). Tests are silent: no window, no audio, no file, no socket — value models only.

## 5. Deferred / Injected / Divergence

- **Injected**: material/mod tables (`P4hMatDb`: per material damage params, item drop, foregroundOnly;
  per mod damage params, item drop, breaksWithTile) replace `MaterialDatabase`, which is not ported;
  the item db, `/itemdrop.config` JSON and the global config JSON are passed to `p4h_world_new`; the
  random angle comes from `P4hWorld.rng` (`rs_randf01`, the same generator `idrop_*` already takes);
  the drop entity spec comes from `p3s_spec_at(EF_TYPE_ITEM_DROP, …)` and is added with server
  connection 0; a tool is the existing `EgItem` (MiningTool instance values through `eg_item_iv`).
- **Deferred**: entity tile damage in `damageTiles` (objects/plants break paths, `damageTiles` on
  entities, `tileEntityBroken`), `rootSource` redirection, `damageWouldDestroy`/`replaceTile` (block
  placement, P4a-4), `isTileConnectable`, neighbor updates (`checkEntityBreaks`, liquid engine,
  falling blocks), `queueTileUpdates`/`queueTileDamageUpdates` net packets, the client-side prediction
  of damaged tiles, `replaceTiles`, `BeamMiningTool` fire, liquid collection, sounds/particles and the
  swing cooldown (`ready` is an input), durability item consumption in an inventory (the returned
  tool just has its `durabilityHit` updated, count 0 on break, as `tool_change_durability` already does),
  legacy random burn/old drop pickup (P4a-2), tile damage save/load.
- **Divergence**: unloaded sectors are skipped (upstream `modifyTile` loads the sector); the position
  set is de-duplicated in first-seen order instead of `Set<Vec2I>` iteration order; an unknown
  `tileDamageType` name falls back to `blockish` instead of throwing `Key '<name>' not found in
  Map::get()`; a real material/mod absent from `P4hMatDb` yields `tdp_default()` (no damage, health 0);
  `modBreaksWithTile` is a per-mod table flag; drop entities carry the `p3s_spec_at` default box
  (−0.4,0 .. 0.4,1.8) instead of the ItemDrop meta box; events are recorded strings (`tileBroken:…`,
  `add:<id>`, `dropErr:…`) instead of entity script messages.
- **Risks**: `P4hWorld` embeds `P3sSrv` by value, so every op copies the grid chunks (fine for the
  model, not for a hot server loop); production wiring must feed the real MaterialDatabase values into
  `P4hMatDb` and pass the live `EgItemDb`.

## 6. Next step

ORC (BLOO-2): append `parts/impl1.blood` then `parts/tests1.blood` to `main.blood` (append-only, 0
`p4h_/P4h/P4H_` collisions on snapshot `1d5d3965…`, 164 496 lines), run `check`, `test -k
'bloodbound.P4h'`, full `test`, `lint`, release build/preview. Then P4a-2 (pickup and inventory moves)
can consume `P4hWorld.drops` through `pinv_*`.
