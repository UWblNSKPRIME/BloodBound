# P3a-2 — midori-ver-drafts — r1 (terrain generation from WltParams into sector chunks)

**Verdict: ACCEPT.** The P3g block appended at `1e04487` is code-identical to the author draft, append-only in `main.blood`, the 5 `bloodbound.P3g` tests pass on a probe of the committed blob, and the full suite is 718/718 headless. The generation-level loop, cave-liquid seeds, finalize (ocean pressure, source clearing, biome placeholders, grass, collision) follow `StarWorldStorage.cpp` and `StarWorldGeneration.cpp`.

## State verified

- Commit `1e04487`; LF blob `2984001eb5ff6ccc141cdb3f2fcdf5dbff37d31b9e327adaf21f605407bbd5ff`, 160,324 lines.
- Block `159445..160324` (881 lines; 816 non-comment code lines) equals `/tmp/midori/p3a2/parts/impl1.blood` + `tests1.blood`; `git diff 2c21fc4 1e04487 -- main.blood` = 881 insertions, 0 deletions; `package.blood` / `vendor/` untouched.
- 77 declarations, each defined once, 0 collisions with the preceding text.
- 5 tests: sector generation levels; surface by biome selector; cave liquid levels; cave liquid in sector; finalize grass ocean and collision.

## Commands (all `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe of the committed blob)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P3g'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=718 executed=718 passed=718 failed=0 skipped=0 refused=0` |

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| Level loop | `StarWorldStorage.cpp:620-660`: generate levels `cur+1 .. target` in order, `Complete`/`Terraform` special case, adjacent-sector step-down at each level | `p3g_world_generate_sector`: `cur+1 .. min(target, Finalize)`, one pass each; BaseTiles → MicroDungeons (marks level only) → CaveLiquid → Finalize; per-sector level map in `P3gWorld` | Match for the modelled levels; adjacent step-down and `Terraform`/`Complete` are Deferred (documented). |
| BaseTiles | `:783-840` via P3a-1 | `p3g_gen_base_tiles` → `p3t_fill_sector` | Match; the template → block-info path is not bypassed. |
| Cave liquid seeds | `:1448-1466` (`caveLiquidSeeds`): frequency grid over the sector region, `staticRandomFloat(seed, x, y)` | `p3g_cave_liquid_seeds`, `p3g_sr_float` (XXH32 seed 2938728349, LE64 seed + LE32 x + LE32 y), points kept in `(x, y)` ascending order like `Set<Vec2I>` | Match; documented note that a density giving `freq < 1` yields no seeds. |
| Cave liquid fill | `:895-1019` (`generateCaveLiquid` propose/flood) | `p3g_gen_cave_liquid`, `p3g_cave_propose` | Match for the modelled propose/flood state (`open`/`bad`/`cand` sets); `p3g_determine_liquid_level` wraps x with `pmod(world_w)` while the point sets stay unwrapped (documented). |
| Finalize | `prepareSector` `:1035-1060`: ocean pressure for source liquid under the ocean; clear `source` when background is not empty (non-dungeon); placeholder variants; `replaceBiomeBlocks`; `placeBiomeGrass`; `updateCollision(biomeForegroundCollision(...))` | `p3g_gen_finalize` / `p3g_finalize_tile` | Match; `replaceBiomeBlocks` only takes the missing-biome branch and grass uses `BiomeM` from E211, both documented. |
| Collision | `StarCollisionBlock.hpp:59` block set, `StarWorldGeneration.cpp:35-49` preserved kinds and `biomeForegroundCollision` | `p3g_is_block_collision`, `p3g_collision_preserved`, `p3g_fg_collision` with injected `P3gMatDb` | Match for the injected material table (empty → None, unknown → Block). |
| Surface helper | — | `p3g_column_surface` returns -1 for an unloaded column | Documented divergence. |

## Injected / Deferred / Divergence (as reported, confirmed in the block header)

- Injected: `P3gMatDb` (material → collision kind), biome placeholders from `BiomeM`, selectors via the E207 template arena.
- Deferred: MicroDungeons generator (E223c), item/plant placement (`:1072-1130`), generation queue and adjacent-sector step-down, five selector types (E223f), asteroid/floating layouts, sector saving (P4).
- Divergence: `replaceBiomeBlocks` missing-biome branch only; `p3g_column_surface` -1 on unloaded sectors; seeds frequency < 1 yields none; `p3g_determine_liquid_level` x-wrap vs unwrapped sets.

## Notes (non-blocking)

- Tests are pure models (no window, device or file); everything ran under the dummy drivers.
- Not re-run by me: lint, release build, `playable.mjs`, preview, `check-comments`.

## Next step

No change requested for P3a-2.
