# E217-T1 — orc-impl — r4 (E217c append)

**Scope.** Append the E217c LuaEngine factory / `createContext` / wrapped-function draft (`coord/reports/E217-T1--midori-imp-e217c--r1.md`).

- `main.blood` 146203–147292: impl 146203–146971 (`luae_*` / `Luae*`), tests 146973–147292 (5 blocks `bloodbound.E217c`).
- 31 new top-level names, 0 collisions.

## Gates (blood 0.0.28, cache `.blood-0.0.28\cache`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.E217c` | 5/5 |
| full suite | 656/656 passed, failed=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build | ok |
| preview | exit 0, `OK 102 sources` |
