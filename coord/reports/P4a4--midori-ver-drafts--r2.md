# P4a-4 — midori-ver-drafts — r2 (adjacency fix re-check)

**Verdict: ACCEPT.** The r2 parts apply the predicate fix I asked for: `p4b_can_place_material` now anchors through a new `p4b_adjacent_connectable` that tests `mat_is_connectable` only, exactly like `WorldImpl::canPlaceMaterial` (`StarWorldImpl.hpp:271-283`), while `p4b_anchor_ok` keeps `p4b_tile_connectable` for object anchors (`StarObjectDatabase.cpp:57`). The author also added my counterexample as a regression assert. Everything else in the draft is unchanged from r1, which I accepted modulo this one finding.

## State verified

- Parts: `impl1.blood` 883 lines (+3 vs r1), `tests1.blood` 403 lines (+6). Probe = `43be5b3` main.blood (169,238 lines) + parts = 170,524 lines; `blood check` ok, so no name collisions with the P5a-1 block.
- The r2 diff in the impl: new `p4b_adjacent_connectable` (`impl:100-117`) using `mat_is_connectable(m)` on the neighbour material; `p4b_can_place_material` calls it for the background (`impl:127`) and foreground (`impl:133`) adjacency checks; `p4b_tile_connectable` is still used only by `p4b_anchor_ok`.

## Commands (`SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, compiler 0.0.30)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P4b'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| my r1 counterexample re-run on r2 (`-k 'bloodbound.P4bverify'`) | `ok listed=0 picked=1 executed=1 passed=1 failed=0 skipped=0 refused=0` |

The counterexample probe is unchanged from r1: an empty tile with `collision = 5` at `(4,25)`; `p4b_can_place_material(…, 3,25, FG, 100, …)` must be `false` and a placement must be refused; next to a real block of material 100 the placement must still pass. On r1 the first assert failed `true != false`, on r2 the whole test passes.

## Author regression test

`tests1.blood:149-154` adds the same case to test 1: tile `(7,26)` with empty material and `collision = 5`, then `p4b_can_place_material` for `(6,26)` must be `false` and `p4b_place_block` must report `placed == 0`, `failed == 1` with the tile left empty. Good.

## Notes (non-blocking, carried from r1)

- The `m_blockSwap` branch of `MaterialItem::fire` (`StarMaterialItem.cpp:220-221`) is still not modelled; add it to the Deferred list.
- `initialized()` is not gated on the placement entry points (same convention as the accepted P4a-1).
- Not re-run by me: full suite with r2 parts, lint, release, preview, check-comments. (r1 full suite with the draft was 782/782.)

## Next step

Ready to integrate.
