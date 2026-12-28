# E219-T2 · E219a collisionSeparate · independent verification

**ACCEPT** for the documented ready-polygon slice at BloodBound 9884893fc6509e6ea01be6d1c7aab3d0f853d668. No blocking divergence or production fix. The wiki contains a numerical error. Equal sort keys can change the selected ID, explicitly deferred in wiki/m14r-collision-separate.md lines 35 and 69.

## Scope and commands

Ran from D:/Projects/BloodStarBound/BloodBound. Read sibling OpenStarbound at 0644f066c341b582c7e2b62b9be500d6dff1a939. Checked git rev-parse HEAD and git diff --exit-code 9884893 -- main.blood wiki/m14r-collision-separate.md (clean). No changes to either implementation. Temporary harnesses outside the repositories were removed.

| Command | Independent result |
|---|---|
| blood check main.blood | ok, exit 0 |
| blood test main.blood --engine native -k bloodbound.E219a | 2 picked, 2 passed, exit 0 |
| blood test main.blood --engine native | 321 picked, 321 passed, exit 0 |
| blood test probe.blood --engine native | isolated unchanged slice plus extra assertions, 3/3, exit 0 |
| g++ -w -std=c++20 -ffp-contract=off -I../OpenStarbound/source/core -x c++ - -o ../e219verify.exe then ../e219verify.exe | GCC 15.2, all ten calls matched the Blood assertions |

Initial native attempts refused 2 and 321 tests because clang.exe was absent from PATH. Imported the user toolchain variables per PIPELINE.md 72–73, prepended D:/Apps/LLVM/bin to PATH and set BLOOD_NO_VERDICT_CACHE=1. Both reruns had zero failures, skips and refusals. Blood warned that it used its user cache. No release or preview result is inferred from these runs.

The C++ stdin harness included StarPoly.hpp, extracted H 227–243,246–247 and M 849–854,995–1056 verbatim for the structs and method logic, and used the original Star geometry, List and sort. To link standalone after missing exception symbols, it used std::optional of an integer pair for Maybe/ID, the same enum ordinals and an aborting fatalError stub. Presence semantics were checked separately against StarMaybe.hpp 206–208. The scratch Blood package extracted main.blood 14,870,877,889–892,1038,1339,6690,47511,71027–71302 and appended one extra test. No game runtime was required.

## Source map

Paths relative to OpenStarbound/source. M and H denote game/StarMovementController.cpp and .hpp. P, V, R denote core/StarPoly.hpp, StarVector.hpp and StarRect.hpp. Blood lines refer to main.blood.

| Source lines | Blood lines | Verified behavior |
|---|---|---|
| H 217–225,244–245 | 71027–71033 | CollisionResult and collisionMove outside this slice |
| H 227–232,234–241,246–247 | 71034–71037,71132–71138,71161,71214–71215 | MvSep also returns the sorted list. MvColPoly constructs bounds from ready vertices and stores f32-rounded position widened to V2 |
| game/interfaces/StarPhysicsEntity.hpp 32–45, core/StarMaybe.hpp 206–208, M 1033–1034 | 71034–71036,71166,71189 | Only presence matters. No valid() check. Last accepted present ID wins |
| game/StarCollisionBlock.hpp 9–18, H 243, M 849–854 | 47511,71067–71070,71167,71190,71207 | Null 0 absorbs either operand. Otherwise numeric max across None 1, Platform 2, Dynamic 3, Slippery 4, Block 5 |
| P 363–366,492–497, V 569–574,609–611, R 272–274,381–384 | 870,877,1038,1339,6690,71039–71066 | Cast every coordinate before operations. Add to each vertex in f32, rebuild extrema, widen exactly to RectD. Empty uses inverted double extrema instead of float extrema, equivalent for finite f32 broad phase |
| R 732–742, M 1012–1014,1042–1044 | 889–892,71170–71176,71198–71204 | Strict comparisons on both axes reject touching. Ignore platforms before SAT. Residual always excludes platforms |
| P 546–554,574–575,608–617,665–666 | 71072–71077,71091,71098 | Initial best and minimum +FLT_MAX, maximum −FLT_MAX, zero direction. C++ extrema ±3.4028234663852886e38 match both literals |
| P 577–599,668–690, V 146–148,461–471,481–487,504–508,577–582,601–606,675–677 | 71078–71090,71123–71129 | Body first, then obstacle. Last-to-first edge first, previous minus current. Skip zero edges. Rotate (−y,x), divide each component by sqrt(x²+y²) unless zero, negate body axes only |
| P 555–572,618–639 | 71091–71108 | x product plus y product, body minimum, obstacle maximum, high minus low. Strict minimum retains earliest equal axis. Nonpositive overlap also competes in directed mode |
| P 641–663, V 585–598 | 71109–71122 | Dot with +Y reduces to axis.y. Skip perpendicular axes. Compare absolute projection with sign or only nonnegative projection. Explicit sign matches finite nonzero ratio apart from possible signed zero in x |
| P 601–606,692–697 | 71037,71130–71131 | Hit iff best positive, scale selected direction by best |
| M 995–1000,1009–1011 | 71161–71169 | Body copy and bounds, zero correction, absent ID, None, no hit, f32 platform limit |
| M 1002–1007, V 461–466,577–582,882–884, core/StarAlgorithm.hpp 177–180 | 71136–71160,71162,71214 | Both operands rounded before subtraction. Recompute dx²+dy² in f32 for every item. Ascending strict less. Blood clones and returns the list instead of mutating the caller as the comment at 71030–71032 suggests |
| M 1016–1026 | 71177–71183 | Upward overrides platform sign choice. Otherwise platforms choose sign and other kinds use ordinary SAT. Platform hit requires 0 < y ≤ L |
| M 1028–1037 | 71184–71193 | Translate current body, rebuild bounds, add each correction in contact order in f32, update optional ID and fold kind |
| M 1039–1056, V 461–466, core/StarMathCommon.hpp 115–117 | 71194–71215 | Default true. Blood squares f32 tolerance only when needed. Ordinary SAT on final body. First hit with magnitude² strictly above ε² folds kind, marks failure and stops. ID and correction unchanged. Widen final correction once |

## Recomputed vectors

Fixtures at 71217–71230. Unit body, center (0.5,0.5) except 6b center zero. Keys shown in processing order. Dash means absent ID. All outputs below are from the independent C++ run, including fields the native tests omit.

| Case and Blood lines | sortDistance | Correction | Solved | Kind | ID |
|---|---|---|---|---|---|
| 1 71232–71241 | 0.5625 | (0,0.25) | yes | Platform | 7,2 |
| 1a 71243–71245 | 0.5625 | (0,0.25) | yes | Platform | 7,2 |
| 1b 71247–71250 | 0.5625 | (0,0) | yes | None | – |
| 2 71252–71256 | 0.390625 | (0,0) | yes | None | – |
| 3 71258–71262 | 0.5625 | (0,0) | yes | None | – |
| 4 71264–71268 | 0.5625 | (0,1.75) | yes | Platform | – |
| 5 71270–71281 | 0.5625, 1.265625 | (0,2.125) | yes | Block | 8,0 |
| 6 71283–71289 | 1, 1.5625 | (−0.25,0) | no | Null | 9,1 |
| 6a 71290–71293 | 1, 1.5625 | (−0.25,0) | yes | Block | 9,1 |
| 6b 71295–71302 | 281474976710656 | (0,0) | yes | None | – |

Case 2 rejects +0.375. Case 3 selects −0.25 and rejects it. Case 4 forces +1.75. In 5 Dynamic moves +0.25, then Block adds +1.875 without clearing the ID. In 6 the initially touching Null becomes a residual after Block. Its 0.0625 exceeds 2⁻²⁰ but equals 0.25² in 6a. In 6b 16777217 rounds to 16777216 before squaring, giving 2⁴⁸.

## Extra probes and limits

* Both harnesses rejected L=0.24999999 (f32 0.24999998509883881) and accepted 0.249999999 (f32 0.25). The latter distinguishes an f64 comparison. Wiki line 49 should say 0.25000001 rounds to **0.25**. The quoted 0.25000002980232239 is the next float above it. The existing 71244–71245 assertion passes even without rounding. Wiki line 7 counts nine checks but there are ten calls. Lines 18–25 should use the map above. Line 29 should place limit and tolerance casts at 71169 and 71196.
* Both harnesses returned (0.15384617447853088,0.23076926171779633) for triangle (−1,−1),(2,−1),(−1,1). Replacing Dynamic in 5 with Null and assigning Block ID (11,4) yielded Null, (0,2.125), ID (11,4) in both.
* Empty obstacle skipped in both. Interior point (0.5,0.5) gave (+0.5,0) in both, including a repeated-point Blood box. C++ horizontal segment (0,0.25)–(1,0.25) and a box with repeated top-right vertex each gave (0,+0.25). No nonzero edges on either side leaves best at max and direction zero in raw SAT, but two point boxes cannot pass strict bounds. Empty raw SAT beyond the null-box path, NaNs and overflow are excluded by wiki line 69.
* C++ case 6 with Null replaced by Platform stayed solved with Block and ID (9,1). Ignoring case 1's platform alongside case 6's Block preserved both sorted keys and produced (−0.25,0), Block, ID (9,1).
* **Observable deferred difference.** Twenty identical case 1 platforms with sort position (0,0), keys 0.5 and IDs (1,0) through (20,0) selected (11,0) under this libstdc++ sort and (1,0) under stable insertion. Both corrected (0,0.25). M 1005–1007 and core/StarAlgorithm.hpp 177–180 do not guarantee tie order. Blood 71148–71158 preserves it. Exact tied-scene replay would require a specified reference sort implementation. World lookup, moving geometry construction and collisionMove remain outside E219a per wiki 66–69.
