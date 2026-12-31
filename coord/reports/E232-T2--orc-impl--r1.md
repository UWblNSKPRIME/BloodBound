# E232-T2 — orc-impl — r1

**Verdict: release fixed.** BloodBound v0.1.0 (tag `v0.1.0`, commit `6e794c8`) is the first release built and gated on the blood 0.0.28 toolchain.

## Release gates (blood 0.0.28, cache `D:\Projects\BloodStarBound\.blood-0.0.28\cache`)

| Gate | Command | Result |
|---|---|---|
| check | `blood check main.blood` | ok |
| full test | `blood test --engine native main.blood` | 597/597 passed, failed=0, skipped=0, refused=0, exit 0 |
| lint | `blood lint main.blood` | 0 `: error lint` (36 852 warnings; exit 1 is warning-only) |
| release build | `blood build --release --opt 2 -o bloodbound.exe` | ok: built bloodbound.main -> bloodbound.exe |
| preview | `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources, resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png` |

Build output: `bloodbound.exe` 854 528 bytes, SHA-256 `17a9ced8af2e934f61fd292c66817af3ce561df6948ef8413b2cf30de996515b` (binary is ignored by git, rebuilt from source).
Source: `main.blood` 138 224 lines, SHA-256 `1522661523c8cf469a9093fb51238498f096c71f1ee9d22bd6909f1e62ad414a`.

## Release contents

- Baseline: BloodBound REA reimplementation on the blood 0.0.28 toolchain (commit `96234ae`), with toolchain path and isolated cache recorded in `AGENTS.md` and `docs/WORKFLOW.md`.
- Latest integrated wave: E216f Lua 5.3 runtime parity follow-ups (`wiki/m19r-lua53-followups.md`), plus E217a, E218 r2, E219c/d, E220h r13, E221a, E222a, E223a, E224a, E225a, E226, E227a.
- README rewritten (BLOO-30): `coord/reports/README--midori-readme--r1.md`.

## Deferred (carried into v0.2 work, unchanged)

- E216-T1: rewiring the runtime callers (`live53_*`, `live_lua53_patch`, `live_json`) onto `lua53x_*`, `live_lua53_patch_v2`, `live_json_v2` with a shared global `RandSrc`.
- E218-T1: live wiring of the deferred asset layer.
- E220-T1: wave-level independent verification of E220h r13.
- E223-T1: remaining E223 waves.
- Second and later waves of E217, E221, E222, E224, E225, E226 (live adapter), E227.
- Non-blocking: `r:randUInt(math.mininteger)` u64 2^63 edge traps `integer_overflow` where the original returns 7288627453833743185.
