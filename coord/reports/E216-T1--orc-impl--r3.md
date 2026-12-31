# E216-T1 — orc-impl — r3

**Scope.** ORC integration of the comment-cleaned E216f Lua 5.3 runtime parity draft (IMP midori-imp-e216f, `coord/reports/E216-T1--midori-imp-e216f--r1.md`; independent draft verification `coord/reports/E216-T1--midori-ver-drafts--r1.md`, verdict ACCEPT).

**Blast radius.** Append-only; pre-append name scan found 0 collisions for the draft's new top-level names (`lua53x_*`, `Lua53X*`, `live_lua53_patch_v2`, `live_json_v2`, `RandSrc` helpers) and 0 `bloodbound.E216f` test titles.

## Integration

| Part | `main.blood` range | Lines |
|---|---|---|
| `parts/impl1.blood` | 136092–138085 | 1 994 |
| `parts/tests1.blood` | 138087–138224 | 138 |

`main.blood` after: 138 224 lines, SHA-256 `1522661523c8cf469a9093fb51238498f096c71f1ee9d22bd6909f1e62ad414a`.

## Gates (blood 0.0.28, cache `.blood-0.0.28\cache`, through the machine lock wrapper)

| Gate | Command | Result |
|---|---|---|
| check | `blood check main.blood` | ok |
| targeted | `blood test --engine native main.blood -k "bloodbound.E216f"` | listed=0 picked=6 executed=6 passed=6 failed=0 skipped=0 refused=0 (exit 0) |
| full | `blood test --engine native main.blood` | 597/597 passed, failed=0, exit 0 |
| lint | `blood lint main.blood` | 0 `: error lint`, 36 852 `: warning lint` |
| release | `blood build --release --opt 2 -o bloodbound.exe` | ok, 854 528 bytes, SHA-256 `17a9ced8af2e934f61fd292c66817af3ce561df6948ef8413b2cf30de996515b` |
| preview | `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources, resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png` |

## Deferred

- Caller rewiring: `live53_prelude`/`live53_script`/`live53_host`/`live_lua53_patch`/`live_json` (main.blood 64226–64900, plus the live patch path at 135298) still drive the runtime path. Moving them onto `lua53x_*`, `live_lua53_patch_v2` and `live_json_v2` with a shared global `RandSrc` is a separate integration step and stays deferred with E216-T1.
- Non-blocking edge from the draft report: `r:randUInt(math.mininteger)` u64 2^63 traps `integer_overflow` in `live53_i64` where the original returns `7288627453833743185`.

## Docs

- wiki: `wiki/m19r-lua53-followups.md`
