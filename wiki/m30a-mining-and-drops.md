# M30a — P4a-1 mining a tile and spawning the drop

Integrated 2027-01-02: `main.blood` 164 497–165 198 (`p4h_*`/`P4h*`/`P4H_*`, 37 declarations, 4 test blocks `bloodbound.P4h`). Draft `coord/reports/P4a-1--BLOO-66--r1.md`; ORC report `PLAN--orc-p4a1--r1.md`.

- `p4h_tool_params` describes the held tool; `p4h_mine` is `MiningTool::fire`, `p4h_damage_tiles` applies tile damage and `p4h_update` runs the per-tick progress. `p4h_destroy_block` removes the tile and `p4h_spawn_drop`/`p4h_spawn_drops` build an `IdropState` and spawn an `EF_TYPE_ITEM_DROP` entity through `p3s_srv_add_entity`.
- Tiles come from the P3a-1 grid, drop descriptors from `idrop_*`, recipe and item lookups from `idb_*`; the world Lua path stays `_bb` → `p3l_host`.

## Deferred / Injected / Divergence

As reported in the draft: tile damage is applied through the grid without a separate damage-update packet; the drop entity spec is passed through the P3a-3 seam (`p3s_srv_add_entity`), not `EntityFactory`.

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P4h` | 4/4 |
| full suite | 748/748, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
