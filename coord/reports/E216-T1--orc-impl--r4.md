# E216-T1 — orc-impl — r4 (rewiring onto the v2 Lua 5.3 runtime)

**Scope.** Wire the production callers onto the E216f runtime and drop the superseded v1 path, as the follow-up left open by `coord/reports/E216-T1--orc-impl--r3.md` and the non-blocking finding of `coord/reports/E216-T1--midori-ver-drafts--r3.md`.

## Changes in `main.blood`

- `live_lua53_patch` (64275) now delegates to `live_lua53_patch_v2(..., live_global_seed(seconds), 0u64)?`; the 40-line v1 step loop is gone.
- `live_json` (64422) now delegates to `live_json_v2(assets, query, seconds, mut g, 0u64)` with `g = rs_new(live_global_seed(seconds))`, so every live `.patch.lua` application runs on the E216f runtime and shares one global `RandSrc` per resolved asset document.
- New `live_global_seed(seconds: i64) -> u64` (64271): `seconds ^ 5135045865138733579`. Blood traps `integer_overflow` on a checked 64-bit multiply, so the seed mixer is a pure xor.
- Removed the superseded `live53_prelude` (13 300 chars of Lua prelude), `live53_host` and `live53_script` definitions (-480 lines total); `live53_text`/`live53_split`/`live53_json`/`live53_i64` stay, they are still used.
- Test portability nit from the verifier: the E216 / E216f failure-branch debug writes no longer target an absolute `C:/Users/...` path; they write `bloodbound-e216-err-<n>.log` / `bloodbound-e216f-err-<n>.log` relative to the working directory. No absolute Windows path is left in `main.blood`.

`main.blood` after: 137 750 lines, SHA-256 `bae7e5ef0d803dcb255eb335faceaaeab20be7abb6128cb4683727832601a28b`.

## Gates (blood 0.0.28, cache `.blood-0.0.28\cache`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| `blood test --engine native main.blood -k "bloodbound.E216"` | picked=13 executed=13 passed=13 failed=0 |
| full suite | 597/597 passed, failed=0, skipped=0, refused=0, exit 0 |
| `blood lint main.blood` | 0 `: error lint`, 36 852 `: warning lint` |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA-256 `a6abd7319886ea235aa6f46533ab969861bf2148ac71aedea7215d440357e12e` |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

## What this closes

- The E216f runtime now has production callers: `live_lua53_patch` and `live_json` go through `lua53x_*` / `lua53x_patch_run` / `live_lua53_patch_v2` / `live_json_v2`.
- The live `.patch.lua` path in the world patch flow (`main.blood:135298` before the edit, now inside the rewritten `live_lua53_patch`) shares that runtime.

## Deferred / not covered

- A single long-lived process-global `RandSrc` is not threaded through the whole runtime; each `live_json` / `live_lua53_patch` call reseeds from `live_global_seed(seconds)`, which is time-derived like the original's startup seed but not a single process-wide stream. Parity for a single patch application (the only consumer of `makeRandomSource()` without arguments today) holds.
- Non-blocking edge still open: `r:randUInt(math.mininteger)` u64 2^63 traps `integer_overflow` where the original returns `7288627453833743185`.
