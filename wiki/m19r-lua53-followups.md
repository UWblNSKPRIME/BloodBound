# M19r — Lua 5.3 runtime parity follow-ups (E216f)

Sandbox wave IMP midori-imp-e216f (report `coord/reports/E216-T1--midori-imp-e216f--r1.md`, independent check `coord/reports/E216-T1--midori-ver-drafts--r1.md`, verdict ACCEPT). Appended to `main.blood` at commit for E216f:

- implementation: `main.blood` lines 136092–138085 (`lua53x_prelude`, `lua53x_script`, `lua53x_host`, `live_lua53_patch_v2`, `live_json_v2`, `Lua53XState`, `RandSrc` helpers, `_bb.format_lua`/`_bb.to_string`, `checkPatchArray`/`applyJsonPatches`/`Assets::json` parity helpers);
- tests: `main.blood` lines 138087–138224, six blocks named `bloodbound.E216f ...`.

## What it adds (parity with the read-only original)

- `sb.makeRandomSource()` default seed from the injected global `Random::randu64` stream; no-arg `init`/`addEntropy` draws carry over between sources (StarUtilityLuaBindings.cpp:26-47, 131-135; StarRandom.cpp:8-117).
- Full `RandomSource` userdata: `init`, `addEntropy`, `randu32/64`, `randi32/64`, `randf`, `randd`, `randb`, `randInt`, `randUInt` single- and two-arg, with original bound error texts.
- `formatLua`/`toString` and `sb.logInfo/logWarn/logError`, including top-level and nested-coroutine host ops.
- Safe-mode environment pruning to the original keep list, `os` reduced to `clock/difftime/time/date` with injected `os.time`, protected stdlib metatables, `json_decode/json_encode` and `_bb_*` internals hidden from user code (StarLua.cpp:287-391).
- JSON prelude edges: `jarray`/`jobject`/`jremove`/`jsize`/`jresize`, negative and non-numeric keys, malformed literals, BOM skip (StarLua.cpp:1346-1563).
- `checkPatchArray` groups and external refs, `applyJsonPatches` externalRef handling (base/StarAssets.cpp:1127-1215, core/StarJsonPatch.cpp:44-116).
- `Assets` base methods and the `assets.json` subPath pipeline (base/StarAssets.cpp:168-253, 1493-1526; core/StarAssetPath.cpp:22-65).

## Gates (blood 0.0.28, isolated cache `.blood-0.0.28\cache`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| `blood test --engine native main.blood -k "bloodbound.E216f"` | listed=0 picked=6 executed=6 passed=6 failed=0 skipped=0 refused=0 |
| full suite `blood test --engine native main.blood` | 597/597 passed, failed=0, exit 0 |
| `blood lint main.blood` | 0 `: error lint` (36 852 warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, 854 528 bytes |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

`main.blood` after the append: 138 224 lines, SHA-256 `1522661523c8cf469a9093fb51238498f096c71f1ee9d22bd6909f1e62ad414a`; `bloodbound.exe` SHA-256 `17a9ced8af2e934f61fd292c66817af3ce561df6948ef8413b2cf30de996515b`.

## Rewiring (E216-T1 r4)

The runtime callers now use the E216f code (`main.blood` after r4: 137 750 lines):

- `live_lua53_patch` (`main.blood:64275`) delegates to `live_lua53_patch_v2`; `live_json` (`main.blood:64422`) delegates to `live_json_v2` with one shared global `RandSrc` seeded from `live_global_seed(seconds)` (`main.blood:64271`).
- Superseded v1 definitions removed: `live53_prelude`, `live53_host`, `live53_script`.
- Test failure-branch debug writes use relative file names instead of an absolute `C:/Users/...` path.
- Gates after rewiring: check ok, `bloodbound.E216` 13/13, full 597/597, lint 0 errors, release ok, preview `OK 102 sources` exit 0. Report `coord/reports/E216-T1--orc-impl--r4.md`.

## Known non-blocking edge

`r:randUInt(math.mininteger)` on the 2^63 bound traps `integer_overflow` instead of returning `7288627453833743185`; the original accepts it. Not fixed.
