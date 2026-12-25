# E93 M09e: cell()/cellAtIndex() API for light arrays

## Sources read (original)
- `OpenStarbound/source/base/StarCellularLightArray.hpp` — declarations 91-95; impls 268-296: `cell(x,y)` asserts `x < m_width && y < m_height` and returns `m_cells[x * m_height + y]` (column-major); `cellAtIndex(index)` asserts `index < m_width * m_height`.

## Ported
- `LightArrayC.cell` / `cell_mut` / `cell_at_index` / `set_cell` / `set_cell_at_index` and the `LightArrayS` counterparts: same column-major indexing as `LightArrayC.idx` (x*height+y).
- Bounds: original asserts (debug-only starAssert) and unchecked UB in release; Blood returns `None` on reads and `false` on writes, leaving storage unchanged (documented divergence).
- `cell_mut` models the mutable `cell()` overload as a bounds probe (Blood values are copied on read; mutation goes through the explicit setters).

## Notes
- M09 deferred note "cell()/cellAtIndex API" is closed for both colored and scalar arrays.

## Test
`test "E93 light cell index api"` — column-major invariant cell(2,3)==cellAtIndex(11) on a 3x4 array, neighbour untouched, out-of-range None/false for both arrays, set_cell_at_index write visible via cell(0,0).

Gate: 156/156 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
