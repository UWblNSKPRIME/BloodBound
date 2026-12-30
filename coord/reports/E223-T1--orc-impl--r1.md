# E223-T1 — orc-impl — r1 (E223a: WorldLayout value core)

**Verdict: WIP (implementation report).** Wave E223a integrated from the BLOO-12 draft (comment-cleaned by BLOO-20, draft-verified ACCEPT by BLOO-19): 17 test blocks, gates green on snapshot `a23c5ff9…`. Independent wave verification pending. Same commit records the E219-T1 closure (E219d r2 ACCEPT) and the E219d r2 verifier report.

## Read

- Reports: `coord/reports/E223-T1--midori-imp-e223--r1.md`, `coord/reports/E223-T1--midori-comments--r1.md`, `coord/reports/E223-T1--midori-ver-drafts--r1.md`, `coord/reports/E223-T1--freecode-rcn-01--r1.md`.
- Parts: `/tmp/midori/comments/e223a/parts/impl1.blood`, `tests1.blood`.
- Wiki: `wiki/m13u-world-layout.md` (new).

## What shipped

- `main.blood:126445-128247` — `Wly*`/`wly_*` WorldLayout value core: `WorldRegionLiquids`/`WorldRegion` JSON, `BlockNoise`, `WorldLayout` JSON/roundtrip, cell lookup and weighting, `expandRegionInLayer`/preview/expand, `setLayerEnvironmentBiome`, `buildRegion`, `addLayer` (single + terrestrial), `finalize`, terrestrial/asteroids/floating-dungeon layouts, `addBiomeRegion`.
- `main.blood:128249-129204` — 17 test blocks `bloodbound.E223a ...`.

## Commands (lock wrapper, 0.0.23)

| Command | Result |
|---|---|
| `blood check main.blood` | `ok: check`, exit 0 |
| `blood test --engine native main.blood -k 'bloodbound.E223a'` | 17/17 passed |
| `blood test --engine native main.blood` | 564/564 passed |
| `blood lint main.blood` | 0 `: error lint`, 35 270 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 129 204 lines, SHA256 `a23c5ff98e58d7fb13f4f82e9cd3dddac05bf768c7f87d8709388a906aacadb9`.

## E219-T1 closure (same commit)

`coord/reports/E219-T1--ver-e219d--r2.md` (BLOO-5): **ACCEPT** — B1 fix confirmed against the original `WorldGeometry::yclamp`, 21 vectors and both counterexamples pass, check ok, targeted 23/23, full 517/517. With E219c closed ACCEPT in `81cb45a` and E219a/E219b closed earlier, **E219-T1 is closed**.

## Deferred

E223b WorldParameters/WorldTemplate, E223c DungeonGenerator, E223d WorldGeneration integration, E223e TMX/Image part readers + real databases, E223f unified terrain selector arena.

## Next step

Independent wave verification; next waves E224a, E225a, E226, E227a, E218 deferred, E216f.
