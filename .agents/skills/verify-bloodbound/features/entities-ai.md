# Entity and AI modules

The E220 wave ports entities as value models with injected world, Lua, assets and network seams: EntityMap (a/b), EntityFactory (c), TileEntity/Plant (d), Object/Lua/Wire (e), the common actor controllers plus Monster (f), Npc/Humanoid/items (g) and the world roles/net deltas facade (h).

## Sub-features

- `ent-map` EntityMap registry, spatial index, queries, updateAllEntities and world step (E220a–b).
- `ent-factory` EntityFactory net/disk store+load and versioned JSON (E220c).
- `ent-tile-plant` TileEntity, TileDamageParameters and Plant (E220d).
- `ent-object` Object/ObjectDatabase, Lua model and Wire (E220e).
- `ent-controllers-monster` StatSet/StatusController/Movement/ActorMovementController and Monster/MonsterDatabase (E220f).
- `ent-npc` Npc/NpcDatabase, Humanoid/Species, items/ToolUser (E220g, closed ACCEPT 2026-12-29).
- `ent-net` E220h world roles and net deltas: `wsv_*` WorldServer facade and `wcl_*` WorldClient facade with packet seams (18 tests; integrated r13, awaiting verification).

## How to get to it (user POV)

- `main.blood` (2026-12-31 snapshot, HEAD `db25684`): E220a `73300`, E220b `73768`, E220c `74708`, E220d `75170`, E220e `77214`, E220f `80508–94875`, E220g `94875–116435`, E220h `116435–119339` (search `// ----- E220` if they moved).
- Wiki pages: `wiki/m15a-entity-map.md`, `wiki/m15b-entity-map-spatial.md`, `wiki/m15c-entity-factory.md`, `wiki/m15d-tileentity-plant.md`, `wiki/m15e-object-lua-wire.md`, `wiki/m15f-controllers-monster.md`, `wiki/m15g-*.md` (E220g), `wiki/m15h-world-roles-net-deltas.md` (E220h).
- Reports: `coord/reports/E220-T1--orc-impl--r1..r13.md` (r13 is E220h), `--codex-ver-entity--r1.md`, `--opencode-ver-entity--r1.md`, `--ver-e220e--r1/r2.md`, `--ver-e220f-*`, `--ver-e220g-*`, `--midori-statechart--r1.md` (TLA+ model of E220h).

## Driving it with shell

Preconditions:

- `doctor.sh` ended with `ok: check`.

- **Run the whole E220 wave.** Run `blood.exe test --engine native main.blood -k 'bloodbound.E220'`. Output ends with `failed=0`; record `picked`/`passed` (prefix counts on 2026-12-31: E220a 4, E220b 10, E220c 6, E220d 11, E220e 21, E220f 46, E220g 56, E220h 18; `-k 'bloodbound.E220f'` prints `picked=46 executed=46 passed=46 failed=0`).
- **Run one part.** Run `blood.exe test --engine native main.blood -k 'bloodbound.E220f'` for controllers + Monster, `-k 'bloodbound.E220g'` for Npc/Humanoid/items (56 tests), or `-k 'bloodbound.E220h'` for world roles/net deltas (18 tests).
- **Check the section boundaries.** Run `grep -n '^// ----- E220' main.blood` and confirm impl1–impl4 plus the test sections are present.
- **Check the verified snapshot.** Run `sha256sum main.blood` and compare with the SHA recorded in the latest `coord/reports/E220-T1--orc-impl--r*.md`; E220f closure was `70fe0e87b8d7ea96c7d9d2b83dac8a3ea775889e5a203d5334dd3dcf7b305dac` (94 242 lines), E220h integration is r13 on the `e5893950…` snapshot (134 585 lines on 2026-12-31).

## Gotchas

- `blood test -k 'bloodbound.E220'` matches E220a–E220h together; record the actual picked count.
- Value tests inject Lua replies, RNG, assets and collisions; a test that reaches for a real asset file or wall clock is wrong.
- The E220f verifier reports show why the closure needs two independent r2 reports (controllers and Monster) plus a mutation probe; a single green test run does not prove parity.
- Do not edit `OpenStarbound/source` while comparing; it is the read-only reference.
- Scratch probes need one `.blood` file per directory (plus `package.blood`, `workspace.blood`, `pkg/`).
