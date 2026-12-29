# E216/M19p — Original Lua 5.3.6 through C FFI (hybrid runtime)

Status: **Lua53 prototype ACCEPT** (E216-T1 r2, implementation commit `8a1cd50`; independent verifier `ver-lua53` r1 **ACCEPT**, report `coord/reports/E216-T1--ver-lua53--r1.md`, snapshot `main.blood` 116 189 lines SHA256 `0379dc5e…`). E216-T1 remains `in_progress` for the deferred blockers 2–4, 9–10 and E217 bindings. The original Lua 5.3.6 from OpenStarbound runs inside BloodBound through C FFI and executes `.patch.lua` in the live preview; `pkg/lua` stays as the fallback and long-term pure-Blood VM.

Originals: `OpenStarbound/source/extern/lua` (Lua 5.3.6, `extern/lua.h:18-21`), `extern/lua.h`, `extern/luaconf.h`, `extern/lualib.h`, `extern/lauxlib.h`; `base/StarAssets.cpp:168-171,253-254` (`assets` global), `:327-424` (patch registration), `:1132-1215` (Lua/JSON patch application), `:1105-1118` (Image patch); `core/StarLua.cpp:287-309` (stdlib open), `core/scripting/StarUtilityLuaBindings.cpp:46-47,131` (`randUInt`, `makeRandomSource`).

## What was built

| Piece | Where | Lines |
|---|---|---|
| Unmodified Lua 5.3.6 sources (33 `.c` + headers, copied byte-for-byte from `extern/lua` + 4 public headers) | `vendor/lua53/` | 59 files |
| Thin C ABI (state, chunks, globals, i64 callbacks, coroutine patch driver) | `vendor/lua53/lua53_shim.c/.h` | 256 / 39 |
| `ffi: Ffi { symbols: ["lua53_*"], common: Link { c_sources: [33 lua + shim], include_dirs: ["vendor/lua53"] } }` | `package.blood` | — |
| `extern service Lua53` | `main.blood:64214-64224` | 11 ops |
| Lua prelude: `jarray/jobject/jremove/jsize/jresize`, `_bb_import/_bb_export`, JSON decode/encode (comments, int64, UTF-8 escapes, 262144 array budget, depth 96), `os.time`, `sb.*`, `assets.exists/json` | `main.blood:64226-64564` | 334 Lua lines |
| Host bridge helpers: `live53_text`, `live53_split`, `live53_json`, `live53_i64`, `live53_host` (ops `assets.exists`, `assets.json`, `log`, `rand.seed`, `rand.draw`, `json.merge`, `json.equal`, `json.query`) | `main.blood:64565-64666` | — |
| Script assembly and patch driver: `live53_script`, `live_lua53_patch` | `main.blood:64667-64723` | — |
| `live_json` routes `.patch.lua` to `live_lua53_patch` (was `live_lua_patch` on `pkg/lua`) | `main.blood:64867-64900` | — |
| `live_args` and `main` provide `Lua53` | `main.blood:64804,6677` | — |

## Architecture

- Blood compiles the C sources itself (`c_sources`), so no prebuilt binary is committed; the C toolchain is the LLVM on `D:` (`/d/Apps/LLVM/bin` on `PATH`).
- Every Lua call that can raise (`luaL_loadbufferx`, `lua_pcall`, `lua_resume`) is wrapped inside the C shim, so Lua `longjmp` never crosses Blood frames.
- Host requests cannot be plain C→Blood callbacks: a Blood `fn` passed to C cannot hold services or capabilities (`std.sys.Host`, `std.ffi`), so it cannot read assets. Instead the patch runs inside a Lua coroutine: `assets.exists`, `assets.json`, `sb.logInfo/logWarn/logError`, `sb.jsonMerge/jsonEqual/jsonQuery`, `sb.makeRandomSource` and `randUInt` call `_bb_host(op, arg)` which yields `(op, arg)` to `lua53_patch_step`; Blood serves the request with full capabilities (`live53_host`), then resumes the coroutine with the answer. Step cap 4096; a failed request raises a Lua error in the patch.
- RNG draws use the same `rs_new`/`rs_randuint` (`RandSrc`) as the `pkg/lua` path, one fresh source list per patch call.
- JSON↔Lua conversion happens in the Lua prelude: the document arrives as JSON text (`std.json.Value.encode`), integers stay Lua 5.3 integers (`math.type == 'integer'`), floats print with `%.17g` and Blood re-encodes the final value with its own encoder. JSON comments (`//`, `/* */`) are skipped like `StarJson` does.
- `pkg/lua` is untouched; its four E216 tests still run and the new tests assert the two engines produce equal results on the same inputs.

## E216-T2 blockers

Closed by the original runtime:

- **1 (part)**: `assets.exists`, `assets.json`, `sb.logInfo/logWarn/logError` exist. Real stock patches now pass: `/interface/opensb/charcreation/charcreation.config` (was `attempt to index a nil value`) and `/cinematics/story/finale/finale.cinematic` (was the same; now 126 panels, last `endTime` 250.9 with `/opensb/credits/contributors.json`). Still open: `pushGlobalContext("assets", ...)` registration from Lua.
- **5 (integers)**: 9007199254740993 survives JSON→Lua→arithmetic→JSON as an integer (`bloodbound.E216 lua53 original runtime keeps integers and runs patches`).
- **6, 7, 8 (VM/library behaviour)**: `%q`/`%a`/`%g`, `__eq` selection, `xpcall` args, `error` level, `table.sort`/`concat` metamethod access are the original `lstrlib.c`, `lbaselib.c`, `ltablib.c`, `lvm.c` code, not a reimplementation.

Known divergence (non-blocking, follow-up): `sb.makeRandomSource()` without argument uses `os.time()` seconds, while original `StarUtilityLuaBindings.cpp:131` + `StarRandom.cpp:8-10` seed `RandomSource()` from `Random::randu64()` (`monotonicTicks * 1099511628211 ^ rand()`); two no-arg calls in one second give identical sources in Blood. Stock `title.config.patch.lua` passes `os.time()` explicitly.

Still open (deferred in `coord/tasks.json` E216-T1): `pushGlobalContext("assets", ...)`; patch assignment order/`.patchlist`/`onLoad`/`postLoad`/registration from Lua; per-source/path patch context cache and IOException skip; JSON patch nested group rollback and string references; Image patch path (`original:process`, `image:copyInto`); SBAsset6 limits boundary tests.

## Tests

- `bloodbound.E216 lua53 original runtime keeps integers and runs patches` (`main.blood:64724`)
- `bloodbound.E216 lua53 matches pkg/lua on rng json and sort` (`main.blood:64746`)
- `bloodbound.E216 lua53 runs stock title patch identical to pkg/lua` (`main.blood:64760`) — embeds the real `interface/windowconfig/title.config.patch.lua`
- Existing `pkg/lua` blocks (`main.blood:64175-64212`) still pass.

## Gates (2026-12-29, commit `8a1cd50`)

| Gate | Result |
|---|---|
| `blood check main.blood` | `ok: check` |
| `blood test --engine native main.blood -k 'bloodbound.E216'` | 7/7 passed |
| `blood test --engine native main.blood` | 442/442 passed at `8a1cd50`; 498/498 at E220g r11 snapshot (includes 7 E216) |
| `blood lint main.blood` | 0 `: error lint`, 25 631 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, 851 456 B, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |
| `--json` on title / graphicsmenu / charcreation / finale | all exit 0, JSON returned (12 184 / 19 066 / 17 799 / 136 698 bytes) |

## Independent verification (ver-lua53 r1, 2026-12-29)

**Verdict: ACCEPT** (`coord/reports/E216-T1--ver-lua53--r1.md`). Verified on snapshot `main.blood` 116 189 lines SHA256 `0379dc5e82a50e8f9a74c4989b9ccce193bdbf7cc7efe47c6ccc1d1701e43fb4`:

- `vendor/lua53` is byte-identical to `OpenStarbound/source/extern/lua` (33 Lua `.c` + 22 headers; 4 public headers identical; only shim/README/public headers added).
- Shim keeps `luaL_loadbufferx`/`lua_pcall`/`lua_resume` inside C so no Lua `longjmp` crosses Blood frames; ABI matches `lua53_shim.h`.
- i64/float transport, JSON prelude helpers, host bridge and `.patch.lua` routing match the original for stock patches.
- Independent recomputations: title/graphicsmenu/charcreation/finale JSON outputs and all 12 added finale panels match hand-derived expectations; `diff -rq` clean; gates `check` ok, E216 7/7, full 497/497 at that snapshot.

Non-blocking findings recorded by the verifier (follow-ups, not grounds for rejection): `sb.makeRandomSource()` default seed differs from `Random::randu64()`; `RandomSource` exposes only `randUInt`; `sb.log*` are no-ops without `formatLua` semantics; `assets` only has `exists`/`json` (and returns raw unpatched bytes); host requests only work inside the `patch()` coroutine; `os`/`io`/`debug`/`package` sandbox differs from StarLua safe mode; JSON prelude edge cases (non-numeric `jarray` keys, negative keys, malformed literals, hard limits); `pkg/lua` has no automatic fallback; prototype single active patch coroutine/static buffers; no dedicated lua53 tests for some VM edge cases (closed by byte-identical source identity).

## Known limits of the prototype

- The C shim keeps one active patch coroutine and its pending strings in static storage (one patch at a time, single-threaded); multiple concurrent Lua states need per-state storage.
- JSON decode/encode errors report the line of the `json_error` helper, not the offending token.
- The prelude is assembled as Blood string pushes (`live53_prelude`) rather than a separate embedded file.
- `lua53_shim.c` still exposes `lua53_call_i64`/`lua53_register_i64`/`lua53_dostring`/`lua53_dofile` for the E217 binding layer; only the patch driver and `dostring` path are wired into Blood today.

## E217 plan

Port the StarLua binding/converter layer on top of `Lua53`: Blood→Lua values through the prelude helpers or a C table-walker added to the shim; Lua→Blood callbacks through host ops (coroutine yield) or the i64/string C trampolines; `LuaEntityContext`, `Root`/`World`/`Player` bindings as host ops with typed request JSON. Wave-by-wave as E217 cards require separate commits and wiki pages.
