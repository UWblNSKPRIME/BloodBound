ACCEPT

# E219-T2 · codex-ver-13 · E219b collisionMove · 2026-12-28

No blocking discrepancy in E219-T1 at c29bc13. Scope: one substep on supplied world-space candidates. M/H denote OpenStarbound/source/game/StarMovementController.cpp and .hpp; core headers are in OpenStarbound/source/core; B denotes BloodBound/main.blood.

## Findings

- H:217-247 → B:15971,71034-71036,71305-71314,71371-71388. The wrapper separates the optional ID and final list from MoveCollRes. As in M:856-875 and StarPoly.hpp:262-264, an empty body returns the narrowed movement, zero correction, None kind, false flags, flat slope, no ID and untouched keys. Float scale = dtStep*60, eps = .001*scale and P *= scale once; C is not scaled.
- B:71039-71066,71132-71146,71161-71169,71196-71197,71389-71416: original vertices and movement narrow before translation. The current body is updated by each delta, not reconstructed from total. Widening already-rounded vertices, P and eps for E219a and narrowing its correction before accumulation preserves float values; center narrows before subtraction. RectD compares widened float bounds. Outputs widen after float arithmetic.
- M:876-899 → B:71363-71368,71395-71424. One optional upward pass. For solved passes, test length of m+delta strictly below .2 or smaller horizontal angle strictly below float(pi/3), then enforce the total cap. The ±X dot products reduce to ±x/magnitude (StarVector.hpp:456-470,601-606; StarMathCommon.hpp:13). Blood skips the unused angle for short/unsolved displacements, avoiding division by zero; its extra cap check on already rejected upward passes cannot change the outcome.
- M:849-854,901-941 → B:71067-71070,71394-71428. Ordinary restarts at translated/zero, fallback only for nonzero movement at original/-m, always ignoring platforms. Each gets at most three calls. Both update before checking >C, which overrides solved; equality fits. Kind remains Null-dominant across all attempts and the sorted list carries forward. C++ stores a provisional ID at M:882 then clears it at M:910; Blood commits only accepted upward IDs. Ordinary, fallback and failure cannot leak IDs.
- M:943-952,989-993 → B:71429-71438. Success returns m+total, total, not stuck, grounded iff total.y>eps. Failure returns zero, -m, stuck and grounded, flat slope. Both retain kind.
- M:952-987 → B:889-892,1344-1355,71317-71361. Only grounded success scans the final body against every sorted candidate, including ignored platforms. Float padding and inclusive bounds precede closed edges; strict increase of clipped horizontal width from zero preserves ties. Projection clamps dot(v-a,d)/dot(d,d) to [0,1], q=a+d*t. Require q.y>sortY and distance²<=eps². Normalize d, flip if x<0. Breaking after the first qualifying vertex per edge is equivalent because width and direction are edge constants. See StarPoly.hpp:346-348,734-739; StarLine.hpp:50-55,216-219; StarRect.hpp:164,570-575,681-688,732-740,879-880; StarVector.hpp:481-487.
- M:995-1056 and StarPoly.hpp:546-697 are served by unchanged E219a (B:71072-71215), not a second SAT/sort implementation. Inherited limitation: stable insertion at B:71148-71158 vs std::sort at StarAlgorithm.hpp:178-179; no equal-key order guarantee in M:1002-1007. Squeeze keys are distinct.

## Commands and results

From D:/Projects/BloodStarBound/BloodBound, imported User BLOOD_CC, VCToolsInstallDir, WindowsSdkDir, WindowsSDKVersion, UniversalCRTSdkDir, LIB, INCLUDE into the process, prepended D:/Apps/LLVM/bin to PATH and set BLOOD_NO_VERDICT_CACHE=1. Serial runs; only workspace-store warning (user cache).

| Command | Observed |
|---|---|
| `git show --stat c29bc13` | only main.blood, 261 additions |
| `git diff 9884893 c29bc13 --unified=0 -- main.blood` | single insertion after 71302, including blank separator; no E219a edits |
| `git diff c29bc13 --stat -- main.blood` | empty |
| `blood check main.blood` | ok: check, exit 0 |
| `blood test --engine native main.blood -k 'bloodbound.E219'` | picked/executed/passed 9/9/9, exit 0 |
| `blood test --engine native main.blood` | picked/executed/passed 328/328/328, exit 0 |

Both suites failed/skipped/refused 0. Did not rerun sandbox, lint, release, preview or a game client; wiki/m14r-collision-move.md:84-92 records other runs.

## Independent C++ probe

`C:/Users/freska/AppData/Local/Temp/opencode/e219b-verify/`, `powershell -ExecutionPolicy Bypass -File run.ps1`: clang++ -std=c++17 -DNDEBUG -ffp-contract=off with original core and extern includes, probe.cpp → probe.exe, ran successfully (exit 0). Extracted H:217-247 and M:849-1056 verbatim into solver.hpp with a public controller shell, local kind constants and pair ID. Original StarPoly.hpp and dependencies provide SAT, vectors, rectangles, lines, lists, Maybe and sort. Initial include-path issue corrected; C++20 lacked std::result_of, C++17 required three StarException link stubs for invalid Maybe access (constructor aborts; not reached). No geometry or solver substitutions.

Compared printed output manually to B:71441-71563: all 18 solver calls agree. G/S = ground/stuck; 0 denotes zero vector, signed zero compares equal. Slopes flat except 13a.

| Case | Movement | Correction | Kind | G/S | ID |
|---|---|---|---|---|---|
| 1 empty, key untouched at 0 | (.5,-.25) | 0 | 1 | 0/0 | – |
| 2 upward | 0 | (0,.25) | 5 | 1/0 | 8:0 |
| 3 ordinary | 0 | (0,.25) | 5 | 1/0 | – |
| 4 P=.125 at 1/30 → .25 | 0 | (0,.25) | 2 | 1/0 | 8:0 |
| 5 at 1/60 and ignored at 1/30 | (0,-.25) | 0 | 1 | 0/0 | – |
| 6 eps=.001 | 0 | (0,1/1024) | 5 | 0/0 | – |
| 7 eps=.0005 | 0 | (0,1/1024) | 5 | 1/0 | – |
| 8 C=.125 | 0 | (0,.25) | 5 | 1/1 | – |
| 9 vertical rejection | (0,.25) | (0,.25) | 5 | 1/0 | – |
| 10 left | (-.5,.25) | (0,.25) | 5 | 1/0 | 8:0 |
| 11 squeeze | 0 | 0 | 0 | 1/1 | – |
| retry rejected upward | 0 | (0,1.5) | 0 | 1/0 | – |
| 12 fallback C=1 | 0 | (0,1) | 0 | 1/0 | – |
| 13a/b sortY=-2/3 or 0 | 0 | (0,.125) | 5 | 1/0 | 8:0 |
| rejected wall | (.375,0) | (-.125,0) | 5 | 0/0 | – |
| rejected floor | 0 | (0,.25) | 5 | 1/1 | – |

11 sorted kind@distance²: 0@1, 5@1.5625. 12: 2@.19140625, 0@2, 5@2.5625. 13a slope (.7071067691,.7071067691); 13b (1,0). Extra C++-only equality case m=(0,-.001f) at 1/60: correction.y=.001000000047, not grounded, consistent with strict > at B:71434.

## Tests, wiki and limits

- B:71454-71471 checks the untouched key, ID changes and cap failure; 71473-71488 distinguishes dt scaling and ignore; 71490-71498 distinguishes angle outcomes; 71500-71518 verifies ordering, retained Null and fallback; 71520-71539 checks closing-edge orientation and strict height; 71551-71563 distinguishes ordinary success from failure after cap rejection. These use independent expected fields, not solver-derived expectations. Squeeze does not directly count iterations, and the dt cases bracket rather than equal eps.
- B:71541-71549 is only a caller arithmetic example: speed 5 gives P=.25 and changing Y changes ignore, consistent with M:547-553. It cannot detect a wiring regression. Six blocks exercise the solver, one checks this formula. Wiki:7,39-55,59-72 groups variants under 13 rows and two extra themes, not 15 invocations. The extra retry at B:71508-71511 is not separately tabulated.
- `coord/reports/E219-T1--codex-gap-21--r1.md:50` incorrectly gives zero movement for 9. M:945, B:71493-71495, `coord/reports/E219-T1--codex-impl-22--r1.md:31` and wiki/m14r-collision-move.md:51,57 agree on (0,.25). No remaining incorrect expected movement in the wiki.
- Nonblocking wiki source-map nits: wiki/m14r-collision-move.md:20 should cite B:71384-71388 for empty return; :43 uses explicit zero center (B:71457), not the :39 default. Rows :46-47 actually use C=.25 (B:71477-71481), not default 1; :54-55 use changed body centers (.5,1.5) and (-.5,.5) at B:71513,71528. Outcomes are correct. Wiki:76 includes unrelated M:1058-1071 (parameters/interpolators), not candidate construction.
- Deferred to E219c or later: caller flags/limits and swept bounds (M:547-560), wrapped tile and moving candidates (M:718-739,1073-1117), world lookup, ID-to-position persistence and live per-substep wiring. B:16028-16062 still consumes an injected result and handles Null separately. No integration verdict implied.
