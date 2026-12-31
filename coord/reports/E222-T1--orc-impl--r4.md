# E222-T1 — orc-impl — r4 (E222c append)

**Scope.** Append the E222c projectile manager / networking draft (`coord/reports/E222-T1--midori-imp-e222c--r1.md`).

- `main.blood` 147294–148340: impl 147294–147970 (`prjm_*` / `Prjm*` / `PRJM_*`), tests 147972–148340 (6 blocks `bloodbound.E222c`).
- 35 new top-level names, 0 collisions.

## Gates (blood 0.0.28, cache `.blood-0.0.28\cache`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.E222c` | 6/6 |
| full suite | 656/656 passed, failed=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build | ok |
| preview | exit 0, `OK 102 sources` |
