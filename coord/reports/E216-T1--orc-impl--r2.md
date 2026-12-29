# E216-T1 — orc-impl — r2

**Verdict: WIP (implementation report).** Original Lua 5.3.6 from OpenStarbound now runs in BloodBound through C FFI as the primary `.patch.lua` runtime; `pkg/lua` stays as fallback. Independent verification of this round has not run yet.

## Read

- Original: `OpenStarbound/source/extern/lua` (Lua 5.3.6, `extern/lua.h:18-21`), `extern/lua.h`, `luaconf.h`, `lualib.h`, `lauxlib.h`; `base/StarAssets.cpp:168-171,253-254,327-424,1105-1118,1132-1215`; `core/StarLua.cpp:287-309`; `core/scripting/StarUtilityLuaBindings.cpp:46-47,131`.
- Blood: `main.blood:64214-64723` (new), `main.blood:64804,64867-64900,6677` (wiring), `package.blood`, `vendor/lua53/`.
- Wiki/reports: `wiki/m19a-lua-runtime.md`, `wiki/m19p-lua53-c-runtime.md`, `coord/reports/E216-T2--codex-ver-02--r1.md`, `coord/reports/E216-T1--codex-rcn-11--r1.md`.

## What changed

- `vendor/lua53/`: byte-for-byte copy of the 33 `.c` and headers of OpenStarbound `extern/lua` (Lua 5.3.6) plus the four public headers; `lua53_shim.c/.h` is the only added code (state, chunks, globals, i64 callbacks, coroutine patch driver).
- `package.blood`: `ffi: Ffi { symbols: ["lua53_*"], common: Link { c_sources: [33 lua + shim], include_dirs: ["vendor/lua53"] } }`.
- `main.blood`: `extern service Lua53`; Lua prelude with `jarray/jobject/jremove/jsize/jresize`, transport import/export, JSON decode/encode (comments, int64, UTF-8 escapes, 262144 array budget, depth 96), `os.time`, `sb.*`, `assets.exists/json`; host loop `live53_host` (ops `assets.exists`, `assets.json`, `log`, `rand.seed`, `rand.draw`, `json.merge`, `json.equal`, `json.query`); `live_lua53_patch`; `live_json` routes `.patch.lua` to it; `live_args`/`main` provide `Lua53`.
- Host requests are served by Blood via a Lua coroutine: `_bb_host(op, arg)` yields to `lua53_patch_step`; Blood answers with `std.sys.Host` capabilities and resumes. Reason: a C→Blood `fn` callback cannot hold services/capabilities, so it cannot read assets; all error-raising Lua calls stay inside `lua_pcall`/`lua_resume` in C so longjmp never crosses Blood frames.

## Comparison with E216-T2 blockers

| Blocker | Result |
|---|---|
| 1 assets.exists/assets.json/sb.logInfo, makeRandomSource() default | CLOSED (part): real `charcreation.config.patch.lua` and `finale.cinematic.patch.lua` now exit 0; `pushGlobalContext("assets", ...)` still open |
| 2 patch order/.patchlist/onLoad/postLoad/registration from Lua | open (still fixed suffix list in `live_json`) |
| 3 context cache per source/path; IOException skip | open |
| 4 JSON patch nested groups/string refs | open (JsonPatch code unchanged) |
| 5 i64 literals | CLOSED: original Lua 5.3.6 integer subtype; 9007199254740993 exact in test |
| 6 `%q` non-strings, `%a/%A`, `%g/%G` | CLOSED: original `lstrlib.c` |
| 7 `__eq`, `xpcall` args, `error` level | CLOSED: original `lvm.c`/`lbaselib.c` |
| 8 `table.sort`/`concat` metamethods | CLOSED: original `ltablib.c`/`lstrlib.c` |
| 9 Image patches | open |
| 10 SBAsset6 limits boundary tests | open |

## Commands

| Command | Result |
|---|---|
| `blood check main.blood` | `ok: check` |
| `blood test --engine native main.blood -k 'bloodbound.E216'` | 7/7 passed (4 pkg/lua + 3 C Lua) |
| `blood test --engine native main.blood` | 442/442 passed |
| `blood lint main.blood` | 0 `: error lint`, 25 631 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, 851 456 B, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |
| `./bloodbound.exe --workshop ... --json /interface/opensb/charcreation/charcreation.config` | exit 0, 17 799 B JSON (failed before on `pkg/lua`: attempt to index a nil value) |
| `./bloodbound.exe --workshop ... --json /cinematics/story/finale/finale.cinematic` | exit 0, 136 698 B JSON, 126 panels, last `endTime` 250.9 (failed before: attempt to index a nil value) |
| `./bloodbound.exe --workshop ... --json /interface/windowconfig/title.config` | exit 0, 12 184 B JSON |
| `./bloodbound.exe --workshop ... --json /interface/windowconfig/graphicsmenu.config` | exit 0, 19 066 B JSON |

## Independent recomputations

| Input | Expected | Blood actual | Method |
|---|---|---|---|
| `title.config.patch.lua` on 3 buttons | same JSON as `pkg/lua`; quit 20→15, options 0→15, rightAnchored unchanged | equal, 15/15/2, `skyBackdropDarken[3]=64` | test `lua53 runs stock title patch identical to pkg/lua` |
| seed 17 `randUInt(3000)`, `randUInt(3,8)` | same as `pkg/lua` | equal | test `lua53 matches pkg/lua on rng json and sort` |
| 9007199254740993 | integer survives | 9007199254740993 | test `lua53 original runtime keeps integers and runs patches` |
| `/cinematics/story/finale/finale.cinematic` | OpenStarbound credits appended after vanilla | 126 panels, last end 250.9, contributor names present | `--json` run |

## Deferred / risks

- `pushGlobalContext("assets", ...)`; patch assignment order/`.patchlist`/`onLoad`/`postLoad`; context cache and IOException skip; JSON patch nested groups/string refs; Image patches; SBAsset6 boundary tests (all remain in E216-T1 deferred).
- Prototype limits: one active patch coroutine per process (static pending buffers in the shim); JSON errors report the helper line; no multi-state concurrency.
- E217 bindings are not started; the shim keeps `call_i64`/`register_i64`/`dofile` for that layer.

## Next step

Independent verification of `8a1cd50` (check/test/lint/build/preview + stock patches), then E216 blockers 2–4, 9–10 on top of the C Lua runtime, then E217 bindings (converters, LuaEntityContext, Root/World/Player) as separate waves/commits.
