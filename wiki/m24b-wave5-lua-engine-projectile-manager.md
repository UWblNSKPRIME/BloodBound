# M24b — wave 5 appends: E217c (LuaEngine factory) and E222c (projectile manager/network)

| Wave | `main.blood` range | Report |
|---|---|---|
| E217c — LuaEngine factory, `createContext`, wrapped functions | 146203–147292 | `coord/reports/E217-T1--midori-imp-e217c--r1.md`, `E217-T1--orc-impl--r4.md` |
| E222c — projectile manager and networking path | 147294–148340 | `coord/reports/E222-T1--midori-imp-e222c--r1.md`, `E222-T1--orc-impl--r4.md` |

Originals: `core/StarLua.cpp` LuaEngine factory / createContext / createWrappedFunction (`wiki/m19m-luaengine-create-factory.md`); `game/StarProjectileManager*.cpp` and the projectile networking path (`wiki/m18e-projectile.md`).

## Gates (blood 0.0.28, cache `.blood-0.0.28\cache`, `main.blood` 148 340 lines, SHA-256 `9efe1e7270b8c62441e4e60d05fee354d1239c5b0414a20a048c8c479a58976d`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.E217c` / `bloodbound.E222c` | 5/5 · 6/6 |
| full suite | 656/656 passed, failed=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build / preview | ok · `OK 102 sources` exit 0 |
