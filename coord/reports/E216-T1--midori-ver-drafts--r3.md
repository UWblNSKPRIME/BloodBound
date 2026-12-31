# E216-T1 (E216f follow-ups) — midori-ver-drafts — r3

**Verdict: ACCEPT (spot-verify), with one non-blocking finding.** The E216f block integrated in `6e794c8` (unchanged at tag `v0.1.0` = `cb1b14f`) is code-identical to the draft in `coord/reports/E216-T1--midori-imp-e216f--r1.md`, its 6 tests pass on the tagged snapshot, and my own independent Python MWC oracle reproduces the RandomSource seed-42 vectors it asserts. **Finding:** at the tag, the new parity functions have no production callers — ORC appended the block without rewiring, so the fixes are reachable only from tests until the (currently uncommitted) wiring lands.

## State verified

- `6e794c8` and tag `cb1b14f` have the same `main.blood` blob (SHA-256 `a88a17c5687dc645d664760474bc2b934b31f0b3f5a30f4faa94946cb386e538`, 138,224 lines).
- E216f block: lines `136092..138224` (2,133 lines), first line `// E216-T1 follow-up (IMP midori-imp-e216f, sandbox part 1)…`, ending with the last test of `bloodbound.E216f lua53x assets base methods and json pipeline`.
- Draft: `/tmp/midori/e216f/parts/impl1.blood` (1,994 lines, SHA-256 `06d7aa47…a8cc`) + `tests1.blood` (138 lines, SHA-256 `61e6741f…fdcd`).
- Diff: non-comment code lines 2,057 = 2,057 identical; full text diff is the blank separator line between impl and tests plus the trailing newline. No semantic edit by ORC.
- Key symbols: `lua53x_prelude` `136185`, `lua53x_host` `137785`, `live_lua53_patch_v2` `138033`, `live_json_v2` `138043`, prelude `formatLua` error texts `136599`/`136617`, rng bound errors `137932-137978`.

## Spot checks against the original

| Item | Original | Blood | Result |
|---|---|---|---|
| `RandomSource` algorithm | `core/StarRandom.cpp:20-41` init (LCG `69069*x+362437`, 256 words, `m_carry = seed % 809430660`, 32-gen skip), `:181-188` `gen32` (`809430660*m_data[++m_index]+m_carry`), `:58-76` `randu32/64`, `:78-90` `randd/randf`, `:93-117` bounds | `lua53x_*` host ops + prelude userdata | Independent Python re-implementation for seed 42 reproduces the asserted values: `randu32` 3898931093, `randu64` 6008446034857506604, `randi32` 3432666 — pass |
| Method set and arities | `core/scripting/StarUtilityLuaBindings.cpp:26-47` (`init`, `addEntropy`, `randu32/64`, `randi32/64`, `randf`, `randd`, `randb`, `randInt`, `randUInt`; two-arg forms) | prelude + `lua53x_host` | Match, including single-arg `randf(x)` ignoring `x` and `randUInt(0)=0` |
| Bound error texts | `StarRandom.cpp:97,103,109,115` | `137932-137978` | Exact strings |
| `formatLua` | `StarUtilityLuaBindings.cpp:75-106`: `%s`, `%%`, `nil` for missing args, `No specifier following '%'`, `Improper lua log format specifier X` | prelude `_bb.format_lua` `136599`, `136617` | Exact strings and `%s`-only substitution |
| Safe-mode env | `core/StarLua.cpp:287-391` keep lists | prelude pruning | Matches the report's table; the `lua53x safe environment and os` test passed |
| Default seed | `StarUtilityLuaBindings.cpp:131` `seed ? RandomSource(*seed) : RandomSource()` → `Random::randu64()` | `Lua53XState.global` threaded through `live_lua53_patch_v2`/`live_json_v2` | Consistent; test 1 asserts two no-arg sources give independent streams |

## Finding (non-blocking): E216f is not wired at the tag

`grep -n "lua53x_prelude\|lua53x_script\|lua53x_host\|live_lua53_patch_v2\|live_json_v2" main.blood` (tag blob) returns hits only inside lines `136092..138224` (definitions and the 6 tests). Production paths still call the old `live53_prelude`/`live53_host`/`live53_script`/`live_lua53_patch`/`live_json` (`64678`, `64867`, and E218's `pord_apply_json` at `135298` → `live_lua53_patch`). So at `v0.1.0` the Lua parity fixes (default seed, `RandomSource` methods, `formatLua`, safe env) are not on the live patch path. `git show --stat 6e794c8` shows `main.blood | 2134 +` — append-only, no caller rewire.

The working tree (after the tag, uncommitted) already adds the delegation (`live_lua53_patch` → `live_lua53_patch_v2` with `live_global_seed`, `live_json` → `live_json_v2`), so this looks like in-flight wiring rather than a rejected change. No regression from the tag: the old path behaves as before.

Minor nit: the last test's error branch writes `C:/Users/freska/AppData/Local/Temp/e216f-lua53-err-t6.txt` (hard-coded Windows path) when the Lua call fails; it is not hit on a passing run, but it is not portable.

## Commands

Probe `/tmp/midori/ver-drafts/r4/probe_cb1/` = committed tag `main.blood` blob + `package.blood`/`workspace.blood`/`pkg`/`vendor` (package files identical to the repo's current ones).

| Command | Result |
|---|---|
| `check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E220h' -k 'bloodbound.E216f' -k 'bloodbound.E218'` | `picked=42 executed=42 passed=42 failed=0` (E216f 6/6 among them) |

## Next step

Finish wiring (the uncommitted diff) and run the E216 group; no change requested to the E216f block itself.
