# P3b-1 — player control over the sector grid: movement, collision, camera, position deltas (draft r2)

Owner: Midori (BLOO-4) thread "P3b-1 — управление персонажем". Wave: P3b-1 of P0–P8.
Authored parts only; ORC appends them to `main.blood`.

## 1. What was delivered and where (r2)

Parts (written by this thread, outside the repo tree):

- `/tmp/midori/p3b1/parts/impl1.blood` — 578 lines, prefix `p3m_` / `P3m*` (51 declarations)
- `/tmp/midori/p3b1/parts/tests1.blood` — 299 lines, 5 tests `bloodbound.P3b1 …`

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`.

Prefix collision check against `main.blood` (`grep -cE 'p3m_|P3m'`): **0**.

### r2 changes (integration feedback: 3 of 5 red)

Code (`impl1.blood`) is unchanged from r1. All three failures were wrong test expectations
in `tests1.blood`; each one is a property of the original that the test spelled wrongly:

1. `grid collision geometry`: the last tile of a floor row is not a mask-12 band — it has
   mask 8 and takes the original `upLeft` corner special case (`StarCollisionGenerator.cpp:186-193`,
   msp row 17), so its block spans x `3.5..4.0`. The four floor-row blocks end at
   `bounds.mx.x` = 1.5 / 2.5 / 3.5 / 4.0. Test now asserts each tile instead of a wrong sum.
2. `camera clamp and tile rect`: `worldToScreen(255.5, 37.75)` with centre `(4.0, 37.5)` — the
   nearest wrap difference is `251.5 - 256 = -4.5` -> `x = 364.0` (the test had 12.0); y = 302.0.
   Also dropped a pixel-ratio assert that called `update` with `target == pixel`.
3. `player walk collide jump`: three expectation errors, found on the probe:
   - the test grid left every unset tile at collision kind 0 (`Null`), which the collision
     generator turns into `nullBlock`s (solid). A generated world's empty tiles are `None` (1)
     (`p3g_fg_collision`: empty material -> `P3G_COLLISION_NONE`). The helper `p3m_t_grid` now
     fills the grid with kind 1 before a test sets its blocks.
   - a body pressed against the corner of a wall stops where the smoothed corner block puts the
     face (the mask-14 hollow corner, msp rows 20/21, has an edge at `x = 10.0`), so the wall
     stop is at x = 9.0, not 9.5; and while touching the wall the landing correction is
     horizontal, so `on_ground` is false on that tick — upstream `on_ground = correction[1] >
     separationTolerance` (`StarMovementController.cpp:948`). The jump/land assertions now run
     on the wall-free grid.
   - `JumpState.jumping` is the jump-hold state: releasing jump clears it
     (`StarMovementController.cpp:883-913`), so `jumping` is true on the press tick and false
     after the key is released, while the body is still rising.

### Sources read

`OpenStarbound/source/game/StarCollisionGenerator.cpp` (9-243), `StarCollisionBlock.cpp/.hpp`
(CollisionKind ordinals, `CollisionBlock::nullBlock`), `StarWorldClient.cpp` (342-365
`tileCollisionKind`/`forEachCollisionBlock`, 2408-2445 `freshenCollision`, 1755-1788
`queueUpdatePackets`), `StarWorldServer.cpp` (2399-2449 update packets), `StarWorldTiles.hpp`
(WorldTile default `collision = Null`), `StarWorldCamera.hpp` (85-124) + `StarWorldCamera.cpp`
(5-46), `StarActorMovementController.cpp` (698-993), `StarMovementController.cpp` (342-696),
`StarPlayer.cpp` (740-810 `moveLeft…`, 888-1010 `update`, 1771-1865 `processControls`,
2890-2908 `cameraPosition`), `StarTechController.cpp` (150-228), `StarClientApplication.cpp`
(1352-1424 `updateCamera`), `StarInputEvent.hpp` (155-168 KeyMod).

Reused models: P3a-1 `P3tGrid`/`p3t_*` (`main.blood:158112-158790`), P3a-2 `p3g_*`
(`159445-160324`), P1a-3 `P13Loop`/`P13_KEY_*`/`p13_key_pressed` (`152370-153831`), E34 `actor_*`/
`ActorParams`/`ActorMods` (`17502`, `20315-20490`), E219d `move_tick_master_snapshot`/
`MvTickScene`/`MvQueryPlan` (`71877-72120`), M14c `jump_apply` (`17391`), E220h `wsv_*`/`wcl_*`
(`115686-119337`).

## 2. Movement and collision formulas (original → Blood)

| Item | Original | Blood | Result |
|---|---|---|---|
| Tile collision kind | `WorldClient::tileCollisionKind` → `ServerTile::getCollision()` (`StarWorldClient.cpp:342-346`); an unloaded tile is `CollisionKind::Null` (`StarWorldTiles.hpp:211`) | `p3m_tile_kind`: unloaded sector → `P3M_COL_NULL` (0), else `ServerTile.collision`; ordinals copied from `StarCollisionBlock.hpp:11-20` (`Null 0, None 1, Platform 2, Dynamic 3, Slippery 4, Block 5`) | Match. |
| Collision buffer | `CollisionGenerator::populateCollisionBuffer` (`StarCollisionGenerator.cpp:216-228`): `region ± BlockInfluenceRadius(2)` | `p3m_kind_buffer` (`x0-2 .. x1+2`, `y0-2 .. y1+2`) | Match. |
| Marching squares | `getBlocksMarchingSquares` (`:96-215`): mask bits `up=1, upRight=2, right=4, self=8` on `kind >= Dynamic`; `msv[9]` half-tile centre grid; `msp[22][6]` vertex lists; squared top and hollowed bottom corner special cases 16-21; block kind = `max` of the 4 corner kinds | `p3m_ss_blocks0` + `p3m_ss_block` + `p3m_msv`/`p3m_msp_row` (the 22 rows packed as 6 nibbles, value 9 = end), `kind = max4(corners)` | Match; test pins a lone block (mask 8 → triangle `(0.5,0.5),(0.5,1.0),(1.0,0.5)`) and a floor row tile (mask 12 → band `y 0.5..1.0`, so the walk surface of tile row 0 is `y = 1.0`). |
| Platform pieces | `getBlocksPlatforms` (`:23-95`): `kind == Platform`, 10-branch ladder with `right/left/above/below` and corner tests, 2-vertex polygons; the branch `upRight && downRight && !upLeft && !upRight` is unsatisfiable upstream and preserved as written | `p3m_plat_blocks0` + `p3m_line_block` | Match (the dead branch is kept and noted in the header comment). |
| Block emission | `World::forEachCollisionBlock` (`StarWorldClient.cpp:348-364`): Null tile → `CollisionBlock::nullBlock(pos)`, otherwise the tile's collision cache; generator output = marching squares then platforms | `p3m_grid_blocks`: buffer → marching squares → platform pieces, then per tile in region order: Null → `cblock_null_block`, else the pieces with `sx/sy == tile` | Match for the modelled cache (Deferred: `collisionCacheDirty` invalidation, the grid has no edits). |
| Control from keys | `Player::processControls` (`StarPlayer.cpp:1771-1865`) through `TechController::tickMaster` (`StarTechController.cpp:200-228`): `moveLeft/moveRight` (mutually exclusive), `run = !shifting`, on ground and down and not jump → `controlCrouch`, else down → `controlDown`, jump and not down → `controlJump` | `p3m_ctrl_from_keys`: `move_dir = ±1` only when exactly one of left/right is held; `run = (mods & (LShift|RShift)) == 0` (`KeyMod` LShift 0x1, RShift 0x2, `StarInputEvent.hpp:155-168`); crouch on ground, `down` otherwise; jump only without down | Match for the modelled subset (lounge anchors, fire while moving, tech, encumbrance Deferred). |
| Player tick | `ActorMovementController::tickMaster` (`:698-993`) then `MovementController::tickMaster` (`StarMovementController.cpp:477-696`): jump profile select + `jump_apply`, fly or ground ambulation (`approachXVelocity` on `groundForce`/`liquidForce`/`airForce`), then the physics tick with a fresh collision plan | `p3m_player_tick`: `actor_apply_suppression` → `actor_jump_profile_select` → `jump_apply` → `actor_fly_apply` (when `ctrl.fly`) or `actor_ambulate_apply` (when `move_dir != 0`) → `move_tick_master_snapshot` (`E219d`) → `actor_states_after`; facing via `actor_facing` | Match for the modelled phases; speed-limit/rest wake up in `p3m_apply_vel` mirrors `setVelocity`'s 0.0001 wake (`StarMovementController.cpp:365-376`). |
| Collision scene | `MovementController::tickMaster` queries `forEachCollisionBlock(RectI::integral(region.padded(1)), …)` with the `mv_query_plan` tile range | `p3m_blocks_at`: `mv_query_plan(body, vel*dt, max_correction).tiles` → `p3m_grid_blocks`; scene width/height = grid size in tiles (`P3tGrid.w/h`), `max_correction = maximumCorrection ?? 0.25`, platform correction from `maximumPlatformCorrection*`, `ignored = []`, `categories = strset_new()`, no moving slots | Match. |
| Rest / gravity / substeps | `tickMaster` body (already verified as E219d) | `move_tick_master_snapshot` unchanged | Reused. |

## 3. Camera clamped to the sector border

`P3mCamera` mirrors `WorldCamera` (`StarWorldCamera.cpp:5-46`, `StarWorldCamera.hpp:85-124`):

- `p3m_camera_set_center(c, pos, force)`: half-pixel deadband
  `1/(TilePixels*pixelRatio*2)`; `x` wrapped by `pfmod(x, worldWidth)` (`xwrap`),
  `y` clamped to `[screenH/(ratio*2), worldH - screenH/(ratio*2)]` so the screen never
  leaves the world box (the sector border); then the grid snap —
  `round(c*ratio)/ratio` for an even screen side, `(round(c*ratio + 0.5) - 0.5)/ratio` for
  an odd one — with `ratio = TilePixels(8) * pixelRatio`.
- `p3m_camera_update(c, dt)`: pixel-ratio ease `target + (pixel - target) * exp(-20*dt)`,
  snap to target within `0.0125`, re-clamp on change (original `StarWorldCamera.hpp:104-110`).
- `worldScreenRect`, `worldTileRect` (`floor(min)`, `ceil(size/(8*pr) + frac)`), `tileMinScreen`,
  `worldToScreen` (nearest wrap via `pfmod` + half-world shift), `screenToWorld`.
- The camera world size is the grid size in tiles (`g.w × g.h`), so a single-sector grid
  clamps to that sector.

## 4. How the player position reaches the wsv_* deltas

The E220h delta payload is opaque bytes carried by callback seams; the position delta is
therefore a codec plus the two sides of the master/slave exchange:

- `p3m_pos_encode(pos: LV2) -> Vec<u8>`: 8 bytes, `x` then `y` as little-endian f32 bits
  (`ds_w_u32le` of `to_bits()`); `p3m_pos_decode` is the inverse (`std.f32.from_bits`),
  `.None` unless exactly 8 bytes.
- `p3m_pos_write(id, from_ver, rules, pos) -> WsvWriteOut`: the entity `writeNetState`
  equivalent — delta = encoded position, version = `from_ver + 1`.
- `p3m_pos_delta_read(id, delta, lead, rules) -> WsvErr`: the `readNetState` gate — an empty
  delta is valid (tracked but unchanged), 8 bytes valid, anything else
  `EntityException "bad position delta"` (used as the `read` callback of the wsv/wcl models,
  so a malformed payload fails the packet before anything is applied).
- Client master write `p3m_client_pos_update(c, id)`: `StarWorldClient.cpp:1755-1788` for
  the player — the tracked master's version is taken from `master_net_version`, the delta
  written, the version advanced, an `WsvUpdateSetPkt{for_connection = client_id}` produced
  with the delta (packet produced even when nothing changed, as upstream).
- Server receive `p3m_server_apply_pos(s, client_id, deltas, lead)`:
  `wsv_handle_entity_update_set` with `p3m_pos_delta_read`, then each decoded position is
  written into the server `EmMap` entity (`em_index` + `entries[i].pos`) with event `pos:<id>`.
- Server forward `p3m_server_forward_pos(s, entity_id, client_id)`: `writeNetState` for a
  tracked slave (`StarWorldServer.cpp:2435-2442`) — version taken from the client's
  `slaves_net_version`, delta = the entity's stored position, packet `for_connection =
  wsv_connection_for_entity(entity_id)`, version advanced.
- Client receive `p3m_client_apply_pos(c, for_connection, deltas, lead)`:
  `wcl_handle_entity_update_set` with the same read gate, then the decoded position is
  written into the client `EmMap` entity (`pos:<id>` event).

## 5. Tests (5 blocks, `bloodbound.P3b1 …`)

1. `grid collision geometry` — unloaded sector → null blocks; lone block triangle; floor band
   (surface `y = 1.0`); platform line `(2,6)-(3,6)`; 4-tile floor row emits 4 blocks in tile order.
2. `input to control mapping` — right/left/both, shift walk (`mods 1` and `2`), jump, crouch on
   ground vs down in air, down+jump cancels both.
3. `player walk collide jump` — idle rest on the floor at `y = 1.0` and `on_ground`; walk right
   into the wall column at `x = 10`, which stops the body at `x = 9.0` (the mask-14 corner piece
   has an edge at `10.0`), facing 1, `walking`; jump on the wall-free grid raises (`vel.y > 0`,
   `jumping` while held, cleared on release) then lands at `y = 1.0` with `on_ground`; fall from
   `y = 6` lands and `on_ground`.
4. `camera clamp and tile rect` — deadband, y clamp `37.5`, x wrap `257 → 1.0`, pixel snap,
   `worldTileRect (-46,0)-(54,75)`, `worldToScreen (404,302)`, `screenToWorld` inverse, nearest
   wrap to `255.5 → 12`, `tileMinScreen`, pixel-ratio ease.
5. `position delta sync` — encode/decode round trip and malformed rejection; client master write
   → server apply (map pos, `pos:-3` event, version bump); server forward → client 2 apply; bad
   payload fails and leaves the stored position untouched.

All tests are pure models: no window, no device, no file, no socket.

## 6. Verification (r2, probe = main.blood 43be5b3 171 308 lines + parts = 172 185 lines)

Probe: `/tmp/midori/p3b1/probe/` with `package.blood`, `workspace.blood`, `pkg/`, `vendor/`
copied from BloodBound and exactly one `.blood` file at the root (`probe.blood`; extra copies
had been left in the probe dir in r1 and made the compiler load two 160k-line programs).

Commands (compiler `D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe`, lock wrapper):

```
cd /tmp/midori/p3b1/probe
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe" check probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe" test --engine native probe.blood -k 'bloodbound.P3b1'
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe" test --engine native probe.blood
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` (exit 0) |
| targeted `-k 'bloodbound.P3b1'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| full suite | `ok listed=0 picked=794 executed=794 passed=794 failed=0 skipped=0 refused=0` |
| prefix scan `grep -cE 'p3m_\|P3m' main.blood` | 0 |
| `bun scripts/check-comments.mjs impl1.blood tests1.blood` | 0 findings (exit 0) |
| `bun scripts/playable.mjs parts impl1.blood tests1.blood` | `ok impl1.blood`, `ok tests1.blood` |
| parts size | 578 + 299 lines, 51 declarations, 5 test blocks |

Reproduce the probe: `cat main.blood parts/impl1.blood parts/tests1.blood > probe/probe.blood`
with `package.blood`, `workspace.blood`, `pkg/`, `vendor/` next to it and no other `.blood`
file in the directory. All tests are pure models: no window, no device, no file, no socket.

## 7. Deferred / Injected / Divergence

- **Injected**: grid collision kinds come from `ServerTile.collision` set by P3g material
  collision; `ActorParams`/`ActorMods` are supplied by the caller (the future asset-driven
  profile); input comes from the `P13Loop.keys_down` key ledger and `InputEv.mods`.
- **Deferred**: `on_ground` for a body pressed against a wall is false (a horizontal landing
  correction: upstream `StarMovementController.cpp:948`), collision-cache rebuild per query
  (the generator runs over the `mv_query_plan` tile range on every substep instead of a
  per-tile dirty cache), object collision (`ServerTile::objectCollision`), `tileCollisionKind` entity
  overlap, lounge anchors, tech controller, fire-while-moving / stop-while-firing, encumbrance,
  crouch collision poly (the body poly is a single box per call), force regions, liquid
  sampling (the fraction is passed in), moving platforms (`MvMovingSnapshot` list is empty),
  delta interpolation timers on the client (the position is written straight into the map),
  `collisionCacheDirty` invalidation, camera offset/smoothing from `ClientApplication::updateCamera`
  (`cameraXOffset`, `cameraPositionSmoother`, `cameraSmoothRadius/Deadzone`), pixel-ratio
  visibility into the sector renderer.
- **Divergence**: the collision cache is rebuilt per query instead of cached per tile;
  `P3mKindBuf` reads `Null` outside its window (upstream UB); `p3m_player_tick` recomputes
  `MoveParamsX` from `ActorParams` each tick and uses `normalGroundFriction` as the ground
  friction regardless of ambulating; the position delta is a plain 8-byte payload and carries no
  interpolation metadata (upstream `NetElement` interpolation is not modelled); camera world size
  is the P3a-1 grid size in tiles.

## 8. Next step

ORC: append `impl1.blood` + `tests1.blood` at the end of `main.blood` (`impl1.blood` is
code-identical to r1; `tests1.blood` carries the r2 expectation fixes), then run the full suite
on the integrated tree. Deferred items above are unchanged from r1.
