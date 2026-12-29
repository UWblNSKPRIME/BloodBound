# Entity and AI modules

The E220 wave ports entities as value models with injected world, Lua, assets and network seams: EntityMap (a/b), EntityFactory (c), TileEntity/Plant (d), Object/Lua/Wire (e), and the common actor controllers plus Monster (f). Npc is E220g.

## Sub-features

- `ent-map` EntityMap registry, spatial index, queries, updateAllEntities and world step (E220a–b).
- `ent-factory` EntityFactory net/disk store+load and versioned JSON (E220c).
- `ent-tile-plant` TileEntity, TileDamageParameters and Plant (E220d).
- `ent-object` Object/ObjectDatabase, Lua model and Wire (E220e).
- `ent-controllers-monster` StatSet/StatusController/Movement/ActorMovementController and Monster/MonsterDatabase (E220f).
- `ent-npc` Npc/NpcDatabase (E220g, in progress).

## How to get to it (user POV)

- `main.blood`: E220a ~72670, E220b ~73138, E220c ~74078, E220d ~74540, E220e ~76584, E220f 79878–89534, E220f tests 89535–94242 (line numbers on the 2026-12-29 snapshot; search `// ----- E220` if they moved).
- Wiki pages: `wiki/m15a-entity-map.md`, `wiki/m15b-entity-map-spatial.md`, `wiki/m15c-entity-factory.md`, `wiki/m15d-tileentity-plant.md`, `wiki/m15e-object-lua-wire.md`, `wiki/m15f-controllers-monster.md`.
- Reports: `coord/reports/E220-T1--orc-impl--r1..r9.md`, `--codex-ver-entity--r1.md`, `--opencode-ver-entity--r1.md`, `--ver-e220e--r1/r2.md`, `--ver-e220f-controllers--r1.md`, `--ver-e220f-monster--r1.md`, `--ver-e220f-ctrl--r2.md`, `--ver-e220f-mon--r2.md`.

## Driving it with shell

Preconditions:

- `doctor.sh` ended with `ok: check`.

- **Run the whole E220 wave.** Run `blood.exe test --engine native main.blood -k 'bloodbound.E220'`. Output ends with `failed=0`; record `picked`/`passed` (E220f alone is 46 blocks: `-k 'bloodbound.E220f'` prints `picked=46 executed=46 passed=46 failed=0`).
- **Run one part.** Run `blood.exe test --engine native main.blood -k 'bloodbound.E220f'` for controllers + Monster, or `-k 'bloodbound.E220e'` for Object/Lua/Wire (21 tests).
- **Check the section boundaries.** Run `grep -n '^// ----- E220' main.blood` and confirm impl1–impl4 plus the test sections are present.
- **Check the verified snapshot.** Run `sha256sum main.blood` and compare with the SHA recorded in the latest `coord/reports/E220-T1--orc-impl--r*.md`; E220f closure snapshot is `70fe0e87b8d7ea96c7d9d2b83dac8a3ea775889e5a203d5334dd3dcf7b305dac` (94 242 lines).

## Gotchas

- `blood test -k 'bloodbound.E220'` matches E220a–E220f together; `E220g` will join the same prefix when it lands.
- Value tests inject Lua replies, RNG, assets and collisions; a test that reaches for a real asset file or wall clock is wrong.
- The E220f verifier reports show why the closure needs two independent r2 reports (controllers and Monster) plus a mutation probe; a single green test run does not prove parity.
- Do not edit `OpenStarbound/source` while comparing; it is the read-only reference.
- Scratch probes need one `.blood` file per directory (plus `package.blood`, `workspace.blood`, `pkg/`).
