# E217-T1 — midori-ver-drafts — r2

**Verdict: ACCEPT.** The E217a draft (Lua↔Blood converters + `LuaEntityContext` surface) reproduces its hashes, passes `check` and its 8 targeted tests here, my own independent vector test passes, and the code integrated in `main.blood` (commit `dabb316`) is the draft with only comment cleanup.

Verified draft: `/tmp/midori/e217a/parts/impl1.blood` (1,888 lines, SHA-256 `183bac38…2466`) + `tests1.blood` (648 lines, SHA-256 `ce10d7d2…868e`); probe 121,833 lines (SHA-256 `f00c8638…653b`) = `main.blood` snapshot `e5893950…4af2` (119,297 lines) + parts.

## Read
- Original: `Core/StarLua.hpp:38-47,753-911,951-988,1620-1625,1952-1959`; `core/StarLexicalCast.hpp:15-45`; `core/StarLuaConverters.hpp:33-260`; `game/scripting/StarLuaEntityContext.cpp:22-970`; `game/StarGameTypes.cpp:14-17`.
- Blood (probe): `impl1.blood:282-345` (`luab_f64_fmt`), `:491-580` (`luab_maybe_to_*`, `luab_maybe_of_maybe_*`), `:1436-1547` (`luab_entity_methods`, 96 entries), `luab_method_find`, `luab_entity_*_error` texts, `luab_entity_convert_arg`, `luab_entity_dispatch`.
- Integrated: `git show dabb316:main.blood` lines 119339-121225 (impl) and 121225+ (tests).

## Comparison
| Item | Original | Blood draft | Result |
|---|---|---|---|
| Value model, equality, VM keys | `StarLua.hpp:38-47,1620-1625` | `LuabVal`, `luab_val_eq`, `luab_key_norm` | Match (structural fallback for detached tables documented). |
| `luaMaybeTo<T>` conversions | `StarLua.hpp:753-911` | `luab_maybe_to_bool` `:491`, `luab_maybe_to_i64` `:499`, `luab_maybe_to_f64` `:514`, `luab_maybe_to_str_n` `:545` | Match: bool nil/false→false else true; int truncates float and tries string int then float; double takes int/float and string double then int; string takes string or `fmt::to_string` number, NUL-truncated wrapper. |
| Lexical cast strictness | `StarLexicalCast.hpp:17-39` (`fast_float::from_chars`, `ptr == last`) | `luab_parse_i64_full` / `luab_parse_f64_full` | Match: no leading space, no `+`, trailing junk rejected; `"007"` → 7. |
| Entity method table | `StarLuaEntityContext.cpp:22-970`, 96 `registerMethod` calls | `luab_entity_methods` `:1436-1540` | Match: I extracted both name lists — 96 names, identical order. Spot-checked signatures (`uniqueId` `LuaNullTermWrapper<Maybe<String>>`, `getParameter(String, Maybe<Json>)→Json`, `statusProperty(String, Json)→Maybe<Json>`, `currency(String)→Maybe<uint64_t>`, `hasCountOfItem(Json, Maybe<bool>)→Maybe<uint64_t>`, `loungingEntities(Maybe<size_t>)→Maybe<List<EntityId>>`, `containerConsumeAt(size_t,int)→Maybe<bool>`, `containerSwapItems(Json,size_t,bool)→Json`, `movingCollision(size_t)→Maybe<PhysicsMovingCollision>`) — all agree. |
| Wrapper-local error texts | `StarLuaEntityContext.cpp:168,171,180,533,554` | `luab_entity_*_error` | Exact strings. |
| JSON / jcont / color / variant / callbacks converters | `StarLua.cpp:137-207,1351-1579`; `StarLuaConverters.hpp:165-260`; `StarLuaConverters.cpp:50-59` | `luab_*_json*`, `luab_j*`, `luab_from_color`, `luab_*_var_*` | Match on worker tests; key 0 / >262144 guarded as documented divergence. |

## Independent recomputations

My own test `bloodbound.E217a independent vectors` (`/tmp/midori/ver-drafts/e217a/indep_test.blood`), values derived from `StarLua.hpp:753-911` and `fmt 10.0.2` rules:

| Input | Expected (from C++) | Blood actual | Result |
|---|---|---|---|
| `luab_maybe_to_bool` nil / false / true / int 0 / "" | false / false / true / true / true | equal | pass |
| `luab_maybe_to_i64` float 0.9 / −0.9 / −7.25 | 0 / 0 / −7 | equal | pass |
| `luab_maybe_to_i64` string "0" / "-0012" | 0 / −12 | equal | pass |
| `luab_maybe_to_f64` int 5 / "7" / "-2.5" / bool | 5.0 / 7.0 / −2.5 / None | equal | pass |
| `luab_maybe_of_maybe_i64` nil / 2.9 | `Some(None)` / `Some(Some(2))` | equal | pass |
| `luab_f64_fmt` 7.0 / 0.1 / −0.0 / 1e15 / 1e16 / 1e-5 / 2.5 | `7` / `0.1` / `-0` / `1000000000000000` / `1e+16` / `1e-05` / `2.5` | equal | pass |

## Commands

All via the lock wrapper.

| Command | Result |
|---|---|
| worker probe `/tmp/midori/ver-drafts/e217a/probe`: `check probe.blood` | `ok: check`, exit 0 |
| same: `test --engine native probe.blood -k 'bloodbound.E217a'` | `picked=8 executed=8 passed=8 failed=0`, exit 0 |
| `probe_i` (probe + my independent test): `check` + same filter | `check_exit=0`; `picked=9 executed=9 passed=9 failed=0`, exit 0 |
| integrated snapshot `probe_main` (`git show dabb316:main.blood`, 121,869 lines): `check` + `-k 'bloodbound.E217a'` | `ok: check`; `picked=8 executed=8 passed=8 failed=0`, exit 0 |
| `diff` integrated impl vs draft | only 2 comment lines removed; tests chunk differs only in removed comments |
| `git show HEAD:main.blood` (707eced) still contains the integrated impl and test blocks | true |

## Deferred / risks
- Non-blocking: the report's documented divergences stand (host seam `LuabHostReply` for game I/O, return kinds 27/28 pass-through, readable type names instead of `typeid(T).name()`, key 0 / >262144 guarded, structural table equality, f64 format relies on `std.text.push_f64_shortest`).
- `luab_entity_dispatch` failures are returned as result fields, not thrown.

## Next step
ORC already integrated E217a (dabb316); no action needed for this slice. Continue with E217b/c as planned.
