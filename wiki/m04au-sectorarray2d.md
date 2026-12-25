# E163 / M04au — SectorArray2D

The sparse sectorised 2D array ported from original OpenStarbound as an i64 value model: a MultiArray of sector slots, each either null or a SectorSize-squared column-major payload.

## Source read

- `StarSectorArray2D.hpp:1-483` (full; header-only template).

## What was ported

- Geometry (hpp:159-196): `width/height = sectors * SectorSize`; `sectorValid` is a plain `<` comparison with NO clamping (an out-of-range sector is simply invalid; `hasSector` asserts validity in the original and the model answers false instead); `sectorFor` = integer division; `sectorRange` max is `(min + size + SectorSize − 1) / SectorSize` — the non-inclusive upper corner rounded UP, so a rect ending exactly on a sector boundary reports one PAST the last touched sector (tested: full 8x8 on 2x2 sectors of 4 -> max (2,2)); `sectorCorner` = id * SectorSize.
- Storage: elements live column-major inside a sector, `elements[x*SectorSize + y]` (hpp:133-142) — `get(1,0)` reads slot 4 of a 4x4 sector, `get(0,2)` slot 2 (both tested). `loadSector` with a null payload REMOVES the sector from the loaded set (hpp:224-231); `copySector` returns none for an absent sector; `takeSector` swaps out and removes from the loaded set (hpp:242-249); `discardSector` resets (hpp:251-255). The loaded set is modelled insertion-ordered; the original HashSet `values()` order is hash order — only membership/count are observable-equivalent.
- `evalColumnsPriv` (hpp:346-401): width/height 0 -> immediate true; sectors walked x-outer/y-inner; per sector the column callbacks run x = minXi..maxXi with columnSize = maxYi−minYi+1; unloaded sectors are skipped unless evalEmpty, then called with a null column. A false callback stops everything and returns false. Callbacks are injected as flat continue-flags consumed in call order (missing -> true).
- `eval` (hpp:323-342) is evalColumns with a per-element lambda: the stop flag is consumed PER ELEMENT, so a false mid-column halts the whole walk at that element (tested: [true,false] over a 2x2 rect stops after 2 element calls, not 2 column calls).
- `evalColumnsPrivPar` (hpp:408-475): one WorkerPool job per x-sector-column; a false inside a job stops only that job — the other columns still run — and the function ALWAYS returns true (the futures only `finish()`, their bool results are discarded). Modelled exactly: parallel variant consumes one flag per first-visit of each x column, skips the rest of that column on false, and reports cont_all = true.

## Test

`bloodbound.E163 sectorarray2d model` — dimensions, sector validity/for/range/corner incl. the round-up max quirk, get on unloaded sector, load + column-major get addressing, set on loaded vs unloaded, copy/payload/take/discard, null-load removal, evalColumns empty-rect/loaded/unloaded+evalEmpty/partial-overlap column sizes and stop-on-false, eval per-element stop, parallel always-true with per-column stop.

