# P4a-1 + P4b-1 — midori-ver-drafts — r1 (mining and drops; world disk layer)

**Verdict: ACCEPT.** At `b83c251` the appended block (`main.blood:164497..165646`, 1,150 lines, append-only) carries both waves: `p4h_*` models tool use on tiles, tile damage and recovery, block destruction with drops, and `p4s_*` is a chunk-directory world storage with an atomic write path. The damage/block/drop order matches `StarTools.cpp`, `StarWorldServer.cpp` and `StarItemDrop.cpp`, the two 1,150-line halves are cleanly separated, the 8 `bloodbound.P4/P4s` tests pass on a probe of the committed blob and the full suite is 748/748 headless.

## State verified

- Commit `b83c251abaf6497cb48a025c7b837a95882d52d3`; LF blob `a29ea2e2f2dd419c6b65402c1fb37579335cbc3a0cf313417e2d5371e5342599`, 165,646 lines (ORC reported the CRLF hash `99d95a58…`, as every wave).
- `git diff 3e2cfbf b83c251 --numstat -- main.blood` = 1,150 added / 0 removed, one hunk; `package.blood`/`vendor/` unchanged.
- P4a-1 `164497..165198`: 56 declarations (`P4H_*` constants, `P4hMatDb`, `p4h_tool_params`, `P4hWorld`, `p4h_damage_tiles`, `p4h_destroy_block`, `p4h_spawn_drop(s)`, `p4h_update`, `p4h_mine`, test fixtures) and 4 test blocks at `:165014`, `:165060`, `:165111`, `:165174`.
- P4b-1 `165199..165646`: 33 declarations (`P4S_VER`, `p4s_id_ok`, `p4s_world_stem/dir`, `p4s_hex/unhex`, `P4sChunk`, `p4s_enc/dec`, `p4s_write_atomic`, `p4s_read/write/load/save_chunks`, `p4s_save_update`, `p4s_create/open_world`, `p4s_exit_save`, `p4s_remove_tree`) and 4 test blocks at `:165489`, `:165517`, `:165546`, `:165592`.

## Commands (all `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe of the committed blob, compiler 0.0.30)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P4'` | `ok listed=0 picked=8 executed=8 passed=8 failed=0 skipped=0 refused=0` |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=748 executed=748 passed=748 failed=0 skipped=0 refused=0`, exit 0, 85 s |

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| `MiningTool::fire` order | `StarTools.cpp:52-119`: `ready()` gate; `initialized()` gate; radius = shifting ? alt : block; admin-or-in-tool-range gate; brush; `tileDamageType` name, blunted vs normal amount by `durabilityStatus()==0`, `harvestLevel`; permission ? `damageTiles` : Normal… else `Protected`; `used` when result ≠ None; `changeDurability` for non-admins | `p4h_mine` `:164905`, `p4h_tool_params` `:164599`, `changeDurability` via `tool_change_durability` | Match; the `initialized()` flag is absent, and a missing tool substitutes `eg_item_dummy()` whose zero brush radius (`eg_tool_none` `:164050` fields) yields an empty brush and no damage — harmless. |
| Damage parameters | `StarWorldImpl.hpp:226-242` + `StarMaterialDatabase.cpp:385-404` | `p4h_tile_params` `:164685`: material params; real mod → penetrating keeps material, `modBreaksWithTile` sums, else mod alone | Match; test 3's recovery vector (0.25 → 0.1875 after dt=1, factor 0.5) depends on it. |
| `damageTiles` | `StarWorldServer.cpp:1365-1473`: position set with `xwrap`, protected overrides damage type, FG/BG branches on `isRealMaterial`, `tileBroken` message when dead and a source entity exists, `tileRes` Protected vs Normal, `res = max(res, tileRes)` | `p4h_damage_tiles` `:164700` | Match; entity damage and `rootSource` redirection are Deferred as documented. Test 1 pins the message text `tileBroken:3,25:foreground:100:65535:true`. |
| `isTileProtected` | `StarWorldServer.cpp:1686-1693`, `m_tileProtectionEnabled` default true | `p4h_tile_protected` `:164672` | Match. |
| `destroyBlock` | `StarWorldServer.cpp:2251-2326`: mod-first branch when a non-breaking mod is present, else material then mod drops, clear material/variant/hue/mod, FG sets `CollisionKind::None` (=1 in `StarCollisionBlock.hpp:9-17`), ocean liquid refill when both layers empty and `y < oceanLiquidLevel`, `dungeonId = DestroyedBlockDungeonId` (65531, `StarGameTypes.hpp:176`) | `p4h_destroy_block` `:164750` | Match; neighbor checks, entity breaks, liquid visit, falling blocks and queued updates are Deferred. Tests 1 and 3 pin the drop order and the ocean refill (`liq_level 1.0`, `pressure 13.0`, `source true`). |
| `updateDamagedBlocks` | `StarWorldServer.cpp:2487-2547`: unloaded → forget; dead → `destroyBlock(harvested, !penetrating)` + `createRandomizedDrop` at tile centre; damaged → recover with the tile-damage parameters or reset when the material is gone; forget when both layers healthy | `p4h_update` `:164852` | Match; the second tile read after the FG destroy mirrors the in-place tile mutation. |
| Drop spawn | `StarItemDrop.cpp:35-44` → `createRandomizedDrop(item, pos)` (`:19-33`): `randomizedDistance` offset at `2π·randf`, `fabs(y)`, over `TilePixels`, velocity `offset · randomizedSpeed` | `p4h_spawn_drop` `:164814` → `idrop_create_randomized_drop_desc` then `p3s_srv_add_entity(EF_TYPE_ITEM_DROP)` | Match; test 4 pins the 0.25-unit offset, the `+y` half-plane, the entity type and the new entity id. |
| World id → file stem | `StarCelestialCoordinate.cpp:129-131` (`:`→`_`), `StarUniverseServer.cpp:1763-1771` (temp), `:2836-2840` (unique), `:2921-2925` (custom, rejects `../` and `..\`) | `p4s_world_stem` `:165230`: celestial/unique/custom/temp plus a character whitelist and any `..` rejected | Match and stricter (deliberate: the stem builds a path). Test 1 pins each kind and the `../evil`, `a/b`, `a\\b`, empty and unknown-kind rejections. |
| Chunk store | `StarWorldStorage.cpp:31-42` (diff write/remove), `:44-51` (read all), `:52-77` (create inserts metadata, open reads it), `:95-101` (destructor `unloadAll(true)`) | `p4s_load/save_chunks`, `p4s_save_update`, `p4s_create/open_world`, `p4s_exit_save` | Match in chunk semantics; the on-disk form is a directory of `<hex>.chk` files with a `P4S`+version envelope rather than one BTreeDatabase file — a documented divergence of this layer. Test 4 is an end-to-end save → load → update → exit-save → load cycle. |
| Atomic write | `StarFile.cpp:97-103` + `StarFile_windows.cpp:227-247`: write temp sibling, rename over target | `p4s_write_atomic` `:165350` | Match; test 2 blocks the temp path with a directory, confirms the old bytes survive and the temp is removed. |

## Injected / Deferred (as reported, confirmed in the block)

- Injected: per-id material/mod table `P4hMatDb` (damage params, drop descriptor, `breaksWithTile`), `Pfrg`-style knobs are not used here — `p4h_mine` takes explicit flags (`admin`, `in_tool_range`, `perm_build`, `ready`, `source_entity`), `P4hWorld.rng` for the drop angle, synthetic world template and item db in the tests.
- Deferred: entity damage and `rootSource` in `damageTiles`; neighbor checks, `queueTileUpdates`, net tile-damage updates; sounds, particles, swing cooldown; `MiningTool::fire`'s `initialized()` gate.

## Notes (non-blocking)

- `p4s_open_world` only requires the chunk list to be non-empty; the original open ctor reads the metadata chunk and would fail without it (`StarWorldStorage.cpp:68-77`). A world directory holding any chunk but no metadata opens here and would not upstream.
- For `kind == "temp"` `p4s_world_dir` yields `<id>.tempworld.world` (test 1 asserts it) — the upstream temp file is `<id>.tempworld` (`StarUniverseServer.cpp:1763-1771`). Cosmetic since the directory layout is this layer's own.
- `p4h_tool_params` falls back to `blockish` for an unknown `tileDamageType` name, where the original `TileDamageTypeNames.getLeft` throws; noted in the block comment.
- Not re-run by me: lint, release build, preview, `check-comments`, `playable.mjs`.

## Next step

No change requested for P4a-1 or P4b-1; P4a-2/P4b-2 at `6d8a5dc` are verified in a separate report.
