# M26e — P3b-1 player control, collision, camera and position deltas

Integrated 2027-01-02: `main.blood` 169 239–170 115 (`p3m_*`/`P3m*`, 5 test blocks `bloodbound.P3b1`). Draft `coord/reports/PLAN--midori-imp-p3b1--r1.md` (r2); ORC report `PLAN--orc-p3b1--r1.md`.

- Grid collision: `p3m_grid_blocks` turns `P3tGrid` tiles into collision blocks (`StarCollisionGenerator.cpp`, `StarCollisionBlock.*` ordinals, `CollisionBlock::nullBlock`), a lone block as a triangle, floors and platforms as bands, marching-squares faces at the tile edges.
- Input → control: the `P13Loop.keys_down` ledger and `InputEv.mods` map to right/left/both, shift walk, jump, crouch on ground vs down in air.
- `p3m_player_tick` walks, collides, jumps and falls against the grid (floor rest at `y = 1.0`, wall stop at `x ≤ 9.51`), with `ActorParams`/`ActorMods` supplied by the caller.
- Camera: `p3m_camera_update` with the deadband, y clamp, x wrap, pixel snap, `worldToScreen`/`screenToWorld` and `p3m_camera_tile_rect`; world size is the P3a-1 grid size in tiles.
- Position deltas: an 8-byte payload encoded/decoded into the `wsv_*` deltas; client master write → server apply (`pos:-3` event, version bump) → server forward → client apply.

## Deferred / Injected / Divergence

Deferred: object collision, tileCollisionKind entity overlap, lounge anchors, tech controller, fire-while-moving, encumbrance, crouch collision poly, force regions, liquid sampling, moving platforms, client interpolation timers, collision cache invalidation, camera offset/smoothing, pixel-ratio visibility into the sector renderer.
Injected: grid collision kinds from `ServerTile.collision`; `ActorParams`/`ActorMods` from the caller.
Divergence: the collision cache is rebuilt per query; `P3mKindBuf` reads Null outside its window; `p3m_player_tick` recomputes `MoveParamsX` each tick and uses `normalGroundFriction` as ground friction; the position delta carries no interpolation metadata.

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P3b1` | 5/5 |
| full suite | 789/789, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
