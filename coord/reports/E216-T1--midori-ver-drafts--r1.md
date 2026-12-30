# E216-T1 — midori-ver-drafts — r1

**Verdict: ACCEPT.** The `lua53x_*` / `live_*_v2` follow-up draft matches the original on every checked path: the MWC `RandomSource` including default-seed and no-arg `init`/`addEntropy` draws, `formatLua`/`toString` formatting, safe-mode pruning, JSON edges, `checkPatchArray` groups/refs, and `live_json_v2`; artifacts, check and the worker's 6 targeted tests reproduce here, and 43 independent RNG asserts pass. One non-blocking edge (N1): `randUInt(math.mininteger)` (u64 2^63) traps.

Verified draft: `/tmp/midori/e216f/parts/impl1.blood` (1,994 lines, SHA-256 `06d7aa47…a8cc`) + `tests1.blood` (138 lines, SHA-256 `61e6741f…fdcd`); probe `22594041…c603` (118,669 lines) = `main.blood` snapshot `85b66d6c…3c9e` (116,537 lines) + parts. Hashes and prefix confirmed byte-identical to the worker report.

## Read
- Original: `core/scripting/StarUtilityLuaBindings.cpp:26-47,75-104,131,186-197,210-221`; `core/StarRandom.cpp:8-117,130-147,179-196`; `core/StarLua.cpp:1-46,280-400`; `core/StarLua.hpp:768-866`; `core/StarFormat.hpp:42-46`; `core/StarAssetPath.cpp:22-65`; `base/StarAssets.cpp:1127-1160,1173-1215`; `core/StarJsonPatch.cpp:1-140`.
- Blood (probe): `impl1.blood` `:30-1952`; worker probe `probe.blood:116538-118669`; existing `rs_*` (`main.blood:2194-2235`), `live53_i64` (`:64593-64608`).
- Wiki/reports: `coord/reports/E216-T1--midori-imp-e216f--r1.md`, `E216-T1--ver-lua53--r1.md`, `E216-T1--orc-impl--r2.md`.

## Comparison
| Item | Original | Blood draft | Result |
|---|---|---|---|
| MWC `RandomSource` init/gen32/randu32/64/randi32/64/randf(f32)/randd/randb/randInt/randUInt | `StarRandom.cpp:12-117` | `rs_*` (`main.blood:2194-2235`) + `lua53x_randf32` (`impl1:64`) + `lua53x_host rng.*` (`:1802-1894`) | Match: my independently written Python model agrees on all 43 checked values (below). |
| Default seed / no-arg `init()` / no-arg `addEntropy()` | `StarUtilityLuaBindings.cpp:33,36,131`; `StarRandom.cpp:8-10,26-28` | `Lua53XState.global` in `lua53x_host` (`:1767-1801`); prelude `rng_make`/`obj.init`/`obj.addEntropy` | Match: explicit seeds draw nothing from the global stream; no-arg forms draw one `randu64` from it (`rs_randu64(state.global)`). |
| `addEntropy(uint64)` post-draw carry + `seed ^= randu64()` | `StarRandom.cpp:45-61` | `lua53x_add_entropy` (`impl1:49-61`) | Match (carry/`.index` from the post-draw state). |
| `randInt(max)` single-arg → `randUInt(int64→u64)` | `StarUtilityLuaBindings.cpp:42-43`; `StarRandom.cpp:82-84` | `lua53x_host rng.randint` 1-bound branch (`:1869-1873`) using `lua53x_i64_to_u64` | Match for `-5` (`-56442874168060746`, then `randu32` `551566632`). |
| `formatLua` / `%s` / `%%` / error texts | `StarUtilityLuaBindings.cpp:75-104`; `StarLua.cpp:8-38` (ostream prec 6) | prelude `format_lua` + `stream_value` (`%.6g`) | Match on `%s`/`%%`/nil/missing/bool/int/float/`-0`/`1e+06`/tables and both error strings. |
| `LuaConverter<String>` | `StarLua.hpp:822-866`; `StarFormat.hpp:42-46` (`fmt::to_string`) | prelude `to_string_conv`/`fmt_shortest` | Match: shortest round-trip floats (`1/3` → `0.3333333333333333`), integers via `%d`. |
| Safe-mode env | `StarLua.cpp:287-391` | prelude `:9-38` (keep lists, `os.time` injection, `protect_lib`, `shared`, `jarray…`) | Match: `_G` whitelist (no `_G` itself, no `io/package/debug/load*`), `os` = clock/difftime/time/date, library `__metatable=false`, `unpack` nil in Lua 5.3, `table.unpack` present. |
| JSON prelude + `checkPatchArray` + `applyJsonPatches` | `StarLua.cpp:1346-1563`; `StarAssets.cpp:1127-1160,1173-1215`; `StarJsonPatch.cpp:44-116` | prelude `_bb.encode/decode`/`jarray…`; `lua53x_check_patch_array`, `lua53x_load_refs`, `lua53x_host` | Match on worker tests 4-5 (nested group rollback, ref load fail, invalid op/type, `search`), and `applyOperation` ignores `externalRef` as in `StarJsonPatch.cpp:50`. |
| `assets.*` + `live_json_v2` | `StarAssets.cpp:168-253,1187-1222,1493-1526`; `StarAssetPath.cpp:22-65` | `lua53x_split_subpath`, `lua53x_origin` (`:1601-1613`), `live_json_v2` (`:1952-1994`) | Match on worker test 6 (live index asset, `path:sub`, missing errors) and `split_subpath` rules (`:`/`?`). |

## Independent recomputations

My own Python MWC model (`/tmp/midori/ver-drafts/e216f/oracle.py`, written from `StarRandom.cpp`, no Blood output used), compiled into `/tmp/midori/ver-drafts/e216f/ver_test.blood` (`bloodbound.VER216f half 0`, `half 1b`):

| Input | Expected (my oracle) | Blood actual | Method |
|---|---|---|---|
| seed 0, 13 calls in order `randu32, randu64, randi32, randi64, randf, randd, randb, randUInt(10), randUInt(0), randInt(-10,10), randUInt(3,7), randf(-2.5,2.5), randd(-1e9,1e9)` | `1431563245, 5098511357211531684, -114235246, -1208865657142420210, 0.47220906615257263, 0.7062883196758659, true, 6, 0, 0, 7, 2.0464701652526855, 543044783.5865982` | all 13 equal | pass (`half 0`) |
| seed 2^64−1 (`-1` in Lua) same 13 calls | `823592230, 4035635413256122474, -1049035351, 6585143078193186036, 0.4545249938964844, 0.3962290997228768, false, 3, 0, 2, 5, 2.0477585792541504, 733643505.9436433` | all 13 equal | pass (`half 0`) |
| seed 4242424242424242 same 13 calls | `851187111, 6791603988943128842, -862980474, -8563835740105934644, 0.18366652727127075, 0.5246333079131317, false, 6, 0, -9, 4, -0.5308537483215332, -870060002.1285262` | all 13 equal | pass (`half 0`) |
| global seed 99, `makeRandomSource(7); addEntropy(); randu64()` | `-3646773854553441202` | equal | pass (`half 1b`) |
| global seed 99 (2nd draw), `makeRandomSource(7); init(); randu32()` | `611592624` | equal | pass (`half 1b`) |
| seed 5, `randInt(-5)` then `randu32()` | `-56442874168060746`, `551566632` | equal | pass (`half 1b`) |
| seed 8, `randUInt(2^63)` | `7288627453833743185` | **trap**: `integer_overflow in live53_i64` (`probe.blood:64604`) | FAIL (`half 1`) → N1 |

## Commands

All via `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" …`.

| Command | Result |
|---|---|
| worker probe `/tmp/midori/e216f/probe`: `check probe.blood` | `ok: check`, exit 0 |
| worker probe: `test --engine native probe.blood -k 'bloodbound.E216f'` | `listed=0 picked=6 executed=6 passed=6 failed=0 skipped=0 refused=0`, exit 0 |
| `/tmp/midori/ver-drafts/e216f/probeh0`: `test --engine native probe.blood -k 'bloodbound.VER216f'` | `picked=1 executed=1 passed=1 failed=0`, exit 0 |
| `/tmp/midori/ver-drafts/e216f/probeh1b`: same filter | `passed=1 failed=0`, exit 0 |
| `/tmp/midori/ver-drafts/e216f/probeh1`: same filter (includes `randUInt(math.mininteger)`) | `failed=1`: `blood trap: integer_overflow in bloodbound.live53_i64 at probe.blood:64604` |
| `python collide.py`-style name scan vs current `main.blood` (119,337 lines at 19:30Z) | 0 collisions for the 24 top-level names; 0 `E216f` test titles |

## Deferred / risks
- **N1 (non-blocking, low):** `sb.makeRandomSource(5)`: `r:randUInt(math.mininteger)` (= u64 0x8000000000000000) traps `integer_overflow` in `live53_i64` because the Lua integer is serialized to decimal text and re-parsed as i64. Original: `StarUtilityLuaBindings.cpp:45-46` converts `LuaInt(-2^63)` to `uint64_t 2^63` and returns a value (oracle: `7288627453833743185` for seed 8). Fix is optional: route `randUInt` bounds through a u64 parser instead of `live53_i64`.
- Caller rewiring is ORC work: the five base functions (`live53_prelude`, `live53_host`, `live53_script`, `live_lua53_patch`, `live_json`) still exist; switch them to the `*_v2` functions and remove the old ones.
- Worker-deferred items unchanged: `assets.byExtension/getConfiguration*/image/frames/scan`, patch ordering/`.patchlist`/onLoad/postLoad registration, context caching, `pushGlobalContext`, Image patch path, `SBAsset6` limits, E217.

## Next step
ORC may append `parts/impl1.blood` + `parts/tests1.blood` to `main.blood`, run `check`, `bloodbound.E216f` (expect 6/6) and the full suite, then rewire the five callers. N1 can be ignored or fixed during integration.
