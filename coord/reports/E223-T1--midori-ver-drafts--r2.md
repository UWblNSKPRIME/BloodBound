# E223-T1 (E223b) — midori-ver-drafts — r2

**Verdict: ACCEPT.** E223b (`1f5dab5`, lines `148343..152095`) is integrated code-identical to the reported draft, its 9 tests pass on the committed snapshot, and an independent test recomputed `seedFor` with my own XXH64 from the original C++ and matched.

## State verified

- Commit `1f5dab5` (`main.blood` 152,095 lines; LF extraction `git show 1f5dab5:main.blood | tr -d '\r'`, SHA-256 `1bd36d3bc2c33f5fcd73f6b192ed04d70d4efbd895bcb0692cddeb0009ebc5a8`; ORC's `2b80d289…` is the CRLF working copy, as in earlier waves).
- E223b block `148343..152095` (3,753 lines, LF hash `f731242b…`); draft `/tmp/midori/e223b/parts/impl1.blood` + `tests1.blood` (3,753 lines, `2638887b…`). Non-comment code lines 3,527 = 3,527 identical.
- Names: 237 declarations (`fn`/`type`/`const`/`test`) in the block; 0 collisions with any identifier in lines 1..148342.
- Probe `/tmp/midori/ver-drafts/r4/probe_w6` built from the committed blob (`probe.blood` = `git show 1f5dab5:main.blood`), run via the machine lock wrapper:
  - `check probe.blood` → `ok: check`, exit 0
  - `test --engine native probe.blood -k 'bloodbound.E223b'` → `ok listed=0 picked=9 executed=9 passed=9 failed=0 skipped=0 refused=0`, exit 0

## Independent recomputation

Wrote `/tmp/midori/ver-drafts/xxh.py` (XXH64 straight from `core/StarXXHash.hpp`) and computed `seedFor` vectors from `StarWorldTemplate.cpp:595-597` + `StarStaticRandom.hpp` (`staticRandomU64(seed=1997293021376312589, LE64(m_seed) ++ LE32(xwrap x) ++ LE32(y) ++ "Block")`), then assert them in `probe_w6i/probe.blood` (`wlt_template_new_size(100, 50, cfg, 99)`, my own template config values):

| (x, y) | xwrap | Expected (my XXH64) | Blood `wlt_seed_for` |
|---|---|---|---|
| (37, -12) | 37 | 10504394425945585119 | equal |
| (0, 0) | 0 | 7817465003894637439 | equal |
| (999999, 999999) | 99 | 16317564971157242062 | equal |
| (-1000000, 123) | 0 | 11448841615819598673 | equal |

Also asserted `wlt_surface_level` = 25.0 (= `world_h / 2`, `cpp:143-147`), `wlt_underground_level` = 0, `wlt_threat_level` = 0, and `seed` round trip through `wlt_template_base`. Command: `test --engine native probe.blood -k 'indep.E223b'` → `picked=1 executed=1 passed=1 failed=0`.

## Read: original vs integrated (spot checks)

| Item | Original | Blood | Result |
|---|---|---|---|
| `seedFor` | `StarWorldTemplate.cpp:595-597`: `staticRandomU64(m_seed, xwrap(x), y, "Block")`; `xwrap` = `pmod(x, size[0])` (`base/StarWorldGeometry.hpp:157-163`) | `wlt_seed_for` (`150897`), `wlt_int_xwrap` | Match; 4 vectors above. |
| `getBlockInfo` | `StarWorldTemplate.cpp:704-855` | `wlt_get_block_info` (`150967`) | Match: flat weighting on raw x/y, block noise + blend noise offset, `biomeTransition` vs `biomeTransitionThreshold`, terrain select over `flatWeighting` (skip NullSelector), `quintic2(ct.second, terrainSelect, ct.first)`, cave attenuation, liquids from the **flat** primary region, `encloseLiquids` ocean rule, sub-block selectors on `primaryBlock.x - blendNoiseOffset`, `blockPos[1]`, ore selectors on raw x/y, first-hit break. |
| `blockInfo` / `isOutside` / `isOutside(RectI)` | `:285-287`, `:354-366` | `wlt_block_info`, `wlt_is_outside`, `wlt_is_outside_rect` | Match: x wrapped, y passed through. |
| `WeightedPool::selectUniques` | `core/StarWeightedPool.hpp:140-152`: `min(desired, size)`, `++seed` per draw, `staticRandomDouble(seed)`, `target <= acc`, ascending index order | `wlt_pool_select_uniques` (`149819`) | Match, including the ascending sort of indices. |
| `TerrestrialWorldParameters::operator=` | `StarWorldParameters.cpp:140-160` | `wlt_terrestrial_assign` (`149337`) | Match, including the quirk (only derived fields copied; destination's base kept). |
| `binnedChoiceFromJson` | `StarJsonExtra.cpp:418-431` | `wlt_binned_choice` (`149593`) | Match; tie order is a documented Divergence (upstream `std::sort` unstable). |

## Notes (non-blocking)

- Errors are returned as strings (project convention), `int` JSON casts keep i64, selectors short of `subBlocks`/`ores` stop the loop — all listed by the draft report as Divergences and consistent with the surrounding code.
- ORC's claimed gates (full 665/665, lint 0, release, `--workshop` preview) were not re-run by me; I ran `check` and the two targeted filters above.

## Deferred (unchanged)

DataStream `read`/`write` and `netStore/netLoad*` of the three parameter types; `m_blockCache` memoization (`getBlockInfo` recomputes); `SkyParameters`/`CelestialParameters` value cores (raw JSON); logger calls returned as error text.

## Next step

No change requested for E223b.
