# E225a / M12r1 — Render command value model + headless recording renderer

Status: **implemented, awaiting independent verification** (ORC integration r1 2026-12-31). Draft by BLOO-14 (`E225-T1--midori-imp-e225--r1.md`), comment-cleaned by BLOO-20 (`E225-T1--midori-comments--r1.md`), draft-verified ACCEPT by BLOO-19 (`E225-T1--midori-ver-drafts--r1.md`). Report: `coord/reports/E225-T1--orc-impl--r1.md`.

Originals: `application/StarRenderer.hpp` (1-171), `application/StarRenderer.cpp` (1-89), `application/StarRenderer_opengl.hpp` (1-290), `application/StarRenderer_opengl.cpp` (95-156, 305-370, 366-545, 545-601, 621-707, 708-725, 760-805, 1242-1250, 1300-1360), `core/StarMatrix3.hpp` (1-440), `core/StarBiMap.hpp` (1-60, 115-145, 205-240).

Wave split: E225a (this wave, `rd_*`/`Rd*`), E225b–h in the draft report.

## Line map (`main.blood`, 132 233 lines)

| Part | Code | Tests |
|---|---|---|
| `rd_*`/`Rd*` render command value model + headless recording renderer | `131054-131807` | 5 blocks `131809-132233` |

## Semantics covered

- Render primitives: vertices, triangles, quads, polys, factories, primitives, texture/texture group/render buffer/effect parameter types and name maps (`StarRenderer.cpp:5-88`).
- Enums, Mat3F, effect parameters; renderer state: immediate flush, scissor, render buffer, texture, state and effects (`StarRenderer_opengl.cpp` cited lines), golden recording tape (headless renderer/tape).

## Injected / deferred / divergences

- **Deferred**: GPU backend/window (E226), UI widgets/fonts/text (E225b–h), real GL calls — the wave records a deterministic command tape.

## Tests

5 blocks `bloodbound.E225a ...`: render primitives constructors and factories; enums mat3f and effect params; renderer immediate flush and scissor tape; render buffer texture and state; renderer effects scriptables and golden tape.

## Gates (ORC, 2026-12-31, r1)

| Gate | Result |
|---|---|
| `blood check main.blood` | `ok: check` |
| Targeted `-k 'bloodbound.E225a'` | 5/5 passed |
| Full `blood test --engine native main.blood` | 574/574 passed |
| `blood lint main.blood` | 0 `: error lint`, 36 075 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 132 233 lines, SHA256 `48a46f9838ca169f2426a26118a717d5170341a288aa6f44a844263b9a437a83`.

## Verification

- Draft verification: `coord/reports/E225-T1--midori-ver-drafts--r1.md` (ACCEPT, 0 blockers).
- Independent wave verification: pending.
