# Threat model: Lua FFI and mod loading boundary

Threat-model notes for the two places where untrusted input enters BloodBound: the Lua 5.3 C FFI that runs `.patch.lua` mod scripts, and the asset/mod loading layer that feeds it.

## Sub-features

Boundaries and current controls (citations are the current `main.blood` / `vendor/lua53` / `package.blood` lines):

| ID | Boundary | Input | Current control | Gap |
|---|---|---|---|---|
| `tm-lua-libs` | Lua state creation | mod-supplied Lua script | `vendor/lua53/lua53_shim.c:22-31` (`luaL_newstate` + `luaL_openlibs`) | opens `io`, `os`, `package`, `debug`; original StarLua safe mode prunes them (`StarLua.cpp:287-309,363-373`, E216 verifier report). A mod patch can read/write files through `io`. |
| `tm-lua-dofile` | Lua file loading | path argument | `lua53_dofile` exists in the shim (`lua53_shim.c:50-58`) but is not in the Blood extern surface (`main.blood:64211-64223`) | keep it off the FFI surface; audit any future binding. |
| `tm-lua-script` | Patch script execution | `.patch.lua` bytes | `live_lua53_patch` `main.blood:64678-64730`: fixed 4096-step budget, 512-byte error buffer, JSON document passed as a string, result re-decoded by bounded `live_lua_decode` | script is executed in-process with full stdlib (see `tm-lua-libs`); no AST whitelist. |
| `tm-lua-decode` | Result conversion Lua → JSON | Lua tables | depth and node-budget limits in `live_lua_decode` (`main.blood:63975`); tests assert recursive tables (64237) and huge array indices (`t.a[300000]`, 64200) fail with `.Err` | no explicit test for deeply nested tables near the depth cap; add one in the fuzz lane. |
| `tm-lua-prelude` | Fallback pure-Blood Lua (`live_lua_patch`) | patch scripts when the C runtime is absent | prelude at `main.blood:64074`; `sb.makeRandomSource()` without argument uses wall-clock seconds (E216 verifier follow-up) | not a security boundary (fallback path); parity issue only. |
| `tm-mod-scan` | Mod/asset discovery | directory names, `*.pak` | `live_allowed` (`main.blood:63824`) hides names starting with `_` or `.`; `live_scan` (`63839`) picks `contents.pak` in Workshop dirs | no symlink/TOCTOU check; the preview reads whatever the Steam folders contain. |
| `tm-mod-path` | Asset query path | `/path` strings from JSON or mods | `live_safe` (`main.blood:63827`) rejects empty segments, `..`, spaces, control chars, `\` and `:` | percent-encoding and case-fold collisions are not considered; index lookup is exact (`asrc_find_in` 43117, `live_read` 63595). |
| `tm-pak-parse` | `contents.pak` index and metadata | pak bytes | bounded index/read sizes and VLQ/depth caps (`live_index` `main.blood:63585`, E218a notes in `.blood/pak.md`); malformed input covered by E218 tests (`63612-63650`) | no fuzz run against real Workshop paks in this skill yet. |
| `tm-png-parse` | PNG decoding of assets | PNG bytes | size/dimension/expansion caps in `live_png` (`main.blood:64912`); property + mutation tests in `prop-tests.txt` | Adam7 deferred (`.blood/png.md`). |
| `tm-ffi-abi` | Blood ↔ C ABI | `lua53_*` externs | `package.blood:6-12` declares `symbols: ["lua53_*"]` and compiles the pinned 5.3.6 sources from `vendor/lua53/` | a future dependency bump must re-audit the symbol whitelist and the shim boundary. |

Trust levels: the local player controls Workshop content; mods come from the Steam Workshop and are untrusted code in the original game too. The port's current risk is therefore **parity of sandboxing**: a mod that could not touch `io`/`debug` in the original can in the current FFI state.

## How to get to it (user POV)

- A mod ships `_metadata` (JSON) and patches (`*.patch`, `*.patch.lua`) under the Workshop folders or `mods/`; the preview loads them with `./bloodbound.exe --workshop <dir>`.
- Lua entry points live in `main.blood` under E216: `live_lua_patch` (fallback VM), `live_lua53_patch` (C runtime), `live_json` (`64867`), and the `Lua53` extern block (`64211-64223`).
- Existing probes: `tests/mods/bb-standard/player.config.patch`, `tests/mods/bb-opensb/bbprobe/order.config.patch.lua`.

## Driving it with shell

Preconditions:

- `doctor.sh` ended with `ok: check`; heavy runs through the lock wrapper.

- **Run the Lua patch tests.** `blood.exe test --engine native main.blood -k 'bloodbound.E216'` prints the E216 blocks; the `lua53 original runtime keeps integers and runs patches` block (`main.blood:64724`) exercises the C FFI patch path, recursion error (64237) and error propagation (64238).
- **Confirm the open libs.** `grep -n 'luaL_openlibs' vendor/lua53/lua53_shim.c` prints `29: luaL_openlibs(L);` — evidence for the `tm-lua-libs` gap. Compare with `grep -n 'openlibs\|safe' .blood/lua*.txt` notes for the original safe-mode difference.
- **Confirm path filtering.** `grep -n 'fn live_safe\|fn live_allowed' main.blood` shows `63824` and `63827`; the E218 tests `bloodbound.E218 SBAsset6` and `filesystem safety and nulling merge` (`63922`) assert the rejects.
- **Confirm the FFI surface.** `sed -n '64211,64223p' main.blood` lists the externs: `version`, `new_state`, `close_state`, `dostring`, `set_string`, `set_i64`, `patch_start`, `patch_step`, `patch_fetch` (no `dofile`).
- **Fuzz the parsers that consume mod data.** `bash .agents/skills/verify-bloodbound/scripts/fuzz-parsers.sh 50` runs the JSON/PNG/zstd/pak/DataStream/shell fuzz lane.

## Gotchas

- Do not "fix" the sandbox by editing the original or the pinned Lua sources; the gap is a documented `Divergence` candidate for ORC/E216.
- `live_lua53_patch` needs the `Lua53` capability and `std.sys.Host`; tests call it inside `provide { Lua53 } { ... }`, not as a bare function.
- The pure-Blood fallback `live_lua_patch` is not the production path once Lua53 is linked; a finding there is a fallback-parity issue first.
- The `.filter` output of `grep` lines above is line-number evidence for the current `9a97e00` snapshot; refresh the line numbers if `main.blood` moved.
