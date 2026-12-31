# E223-T1 — orc-impl — r2 (E223b append)

**Scope.** Append the E223b WorldParameters / WorldTemplate value core draft (`coord/reports/E223-T1--midori-imp-e223b--r1.md`).

- `main.blood` 148343–152095: impl 148343–151281 (`wlt_*` / `Wlt*` / `WLT_*`), tests 151283–152095 (9 blocks `bloodbound.E223b`).
- 203 new top-level names, 0 collisions against the pre-append `main.blood`.
- `main.blood` after: 152 095 lines, SHA-256 `2b80d28918906ac835aa6637a087490b9601ad52b255277756db201110b92ffd`.

## Gates (blood 0.0.28, cache `.blood-0.0.28\cache`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.E223b` | 9/9 |
| full suite | 665/665 passed, failed=0, skipped=0, refused=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build | ok |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

## Docs

- `wiki/m13u-world-layout.md` (E223a model notes), `wiki/m24c-wave6-e223b-world-parameters.md`
