# E225-T1 — midori-ver-drafts — r1

**Verdict: ACCEPT (E225a slice).** The render-command value model + headless recorder reproduces its hashes, passes `check` and its 5 targeted tests here, and a sample of its vectors checks out against the original constructors/matrix formulas I read (no counterexample found).

Verified draft: `/tmp/midori/e225a/parts/impl1.blood` (751 lines, SHA-256 `88ea7a93…11fa`) + `tests1.blood` (428 lines, SHA-256 `b48626e6…1c16`); probe `988a4cdd…6d62` (117,716 lines) = `main.blood` snapshot `85b66d6c…3c9e` (116,537 lines) + parts. Hashes/line counts confirmed.

## Read
- Original: `application/StarRenderer.hpp:43-123`; `application/StarRenderer.cpp:1-89`; `core/StarMatrix3.hpp:120-150,395-427`.
- Blood (probe): `impl1.blood` `:1-751` — `RdMat3F` `:303-345`, quad/triangle/poly constructors, enums, recorder (`rd_renderer_*`).
- Wiki/reports: `coord/reports/E225-T1--midori-imp-e225--r1.md`, `E225-T1--freecode-rcn-03--r1.md`.

## Comparison
| Item | Original | Blood draft | Result |
|---|---|---|---|
| `RenderQuad` ctors: `(tex, min, textureScale, color, param1)`; `(tex, RectF, ...)`; flat rect; tex+4 verts | `StarRenderer.cpp:22-50` | `rd_quad_tex_min`, `rd_quad_tex_rect`, `rd_quad_rect`, `rd_quad_tex_uv` | Match on review; V1a/V1b/V1c/V2/V3 asserted in worker tests match the C++ formulas (incl. negative textureScale folding vertices, positive UVs). |
| `RenderPoly`, `renderFlatPoly`, `RenderTriangle` | `StarRenderer.cpp:53-88` | `rd_poly_new`, `rd_polyf_from_d`, `rd_tri_*` | Match on review. |
| `Mat3F` identity/rotation/translation/scaling/mul/vec2 | `StarMatrix3.hpp:123-148,395-427` | `rd_mat3f_*` `:303-345` | Match: row-major entries, rotation `c,-s,px-c*px+s*py; s,c,py-s*px-c*py`, scaling `sx,0,px-px*sx;0,sy,py-py*sy`, vec2 apply with `+ m02/m12`. |
| Enum maps (CI) + error text | `StarRenderer.cpp:5-14`; `StarBiMap.hpp:121-125,214-221` | `rd_texture_addressing_parse`, `_filtering_parse` | Match (worker V10). |
| Recorder semantics (immediate/flush/scissor/renderBuffer/effects/switchEffectConfig/setTexture) | `StarRenderer_opengl.cpp:551-805,1242-1250,1300-1360` | `rd_renderer_*` | Match per worker V12–V18; error texts compared (`parameter type mismatch`). |

## Independent recomputations

Independent arithmetic check from `StarMatrix3.hpp:127-148,418-427` (f32, row-major) and `StarRenderer.cpp:22-36`:

| Input | Expected (from C++) | Blood actual | Method |
|---|---|---|---|
| `scaling(2,3, point (5,7))` | `[[2,0,5-5*2=-5],[0,3,7-7*3=-14],[0,0,1]]` | asserted in worker V11 | read + manual |
| `translation(1,2) * scaling(2,2,(0,0))` then `vec2(3,4)` | `[[2,0,1],[0,2,2],[0,0,1]]` → `(7,10)` | worker V11 pass | manual |
| `RenderQuad(tex(4,2), min(10,10), scale -1)` | a(10,10) uv(0,0); b(6,10) uv(4,0); c(6,8) uv(4,2); d(10,8) uv(0,2) | worker V1c pass | manual |
| `RenderQuad(tex(8,4), RectF(1,2,9,6))` | b uv (8,0), c uv (8,4), d uv (0,4) | worker V2 pass | manual |

## Commands

All via the lock wrapper; probe `/tmp/midori/ver-drafts/e225a/probe` (exact copy of the worker probe, hash `988a4cdd…6d62`).

| Command | Result |
|---|---|
| `check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E225a'` | `listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0`, exit 0 |
| symbol scan of the 122 `rd_*`/`Rd*`/`RD_*` names vs current `main.blood` | 0 top-level collisions (the existing `rd_` text hits are local variables) |

## Deferred / risks
- Non-blocking divergences stated by the IMP are consistent with what I read (errors returned as values, i64 `RectI`/effect int, zeroed default `param1`, GPU-only group fallback and `setMultiSampling`/`setMainHDR` state-only, no GL bodies).
- GPU/window work is E226; text/drawable/gui waves remain E225b–h as split.

## Next step
ORC may append `parts/impl1.blood` + `parts/tests1.blood` to `main.blood`, run `check`, `-k 'bloodbound.E225a'` (expect 5/5) and the full suite; then E225b.
