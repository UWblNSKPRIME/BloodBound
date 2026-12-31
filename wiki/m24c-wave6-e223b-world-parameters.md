# M24c — wave 6 append: E223b WorldParameters and WorldTemplate value core

| Wave | `main.blood` range | Report |
|---|---|---|
| E223b — WorldParameters + WorldTemplate value core | 148343–152095 | `coord/reports/E223-T1--midori-imp-e223b--r1.md`, `E223-T1--orc-impl--r2.md` |

Originals: `game/StarWorldParameters.hpp:10-189`, `.cpp:11-716`; `game/StarWorldTemplate.hpp:18-225`, `.cpp:16-883`; `game/StarSkyTypes.hpp:35-57`, `StarSkyTypes.cpp:32-84`. Value model: `WltParams` variant `{ kind, terr, ast, fd }` over the parameter structs, `wlt_world_template_*` helpers, and the explicit-asset seams (no `Root::singleton`).

Tests: 9 blocks `bloodbound.E223b` — color pool json, terrestrial params json, asteroids/floating params json, generate terrestrial, generate asteroids/floating, template blank/celestial, template block info, template floating asteroids json preview, player start.

## Gates (blood 0.0.28, cache `.blood-0.0.28\cache`, `main.blood` 152 095 lines, SHA-256 `2b80d28918906ac835aa6637a087490b9601ad52b255277756db201110b92ffd`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.E223b` | 9/9 |
| full suite | 665/665 passed, failed=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build / preview | ok · `OK 102 sources` exit 0 |
