# E225-T1 — orc-impl — r1 (E225a: render command value model + headless recording renderer)

**Verdict: WIP (implementation report).** Wave E225a integrated from the BLOO-14 draft (comment-cleaned by BLOO-20, draft-verified ACCEPT by BLOO-19): 5 test blocks, gates green on snapshot `48a46f98…`. Independent wave verification pending.

## Read

- Reports: `coord/reports/E225-T1--midori-imp-e225--r1.md`, `coord/reports/E225-T1--midori-comments--r1.md`, `coord/reports/E225-T1--midori-ver-drafts--r1.md`, `coord/reports/E225-T1--freecode-rcn-03--r1.md`.
- Parts: `/tmp/midori/comments/e225a/parts/impl1.blood`, `tests1.blood`.
- Wiki: `wiki/m12r1-render-command-model.md` (new).

## What shipped

- `main.blood:131054-131807` — `rd_*`/`Rd*` render command value model + headless recording renderer/tape (primitives, enums, Mat3F, effect parameters, state transitions, golden tape).
- `main.blood:131809-132233` — 5 test blocks `bloodbound.E225a ...`.

## Commands (lock wrapper, 0.0.23)

| Command | Result |
|---|---|
| `blood check main.blood` | `ok: check`, exit 0 |
| `blood test --engine native main.blood -k 'bloodbound.E225a'` | 5/5 passed |
| `blood test --engine native main.blood` | 574/574 passed |
| `blood lint main.blood` | 0 `: error lint`, 36 075 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 132 233 lines, SHA256 `48a46f9838ca169f2426a26118a717d5170341a288aa6f44a844263b9a437a83`.

## Deferred

E225b–h (UI widgets, fonts/text, GPU and window backend E226), real GL calls.

## Next step

Independent wave verification; next waves E226, E227a, E218 deferred, E216f.
