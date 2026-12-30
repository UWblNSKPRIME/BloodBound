# E221-T1 — orc-impl — r1 (E221a: PlayerInventory value core)

**Verdict: WIP (implementation report).** Wave E221a integrated from the BLOO-7 draft (comment-cleaned by BLOO-20): 7 test blocks, gates green on snapshot `02d7d459…`. Independent wave verification pending.

## Read

- Reports: `coord/reports/E221-T1--midori-imp-e221--r1.md`, `coord/reports/E221-T1--midori-comments--r1.md`, `coord/reports/E221-T1--codex-rcn-16--r1.md`.
- Parts: `/tmp/midori/comments/e221a/parts/impl1.blood`, `tests1.blood`.
- Wiki: `wiki/m16s-player-inventory.md` (new).

## What shipped

- `main.blood:121871-123005` — `pinv_*`/`Pinv*` PlayerInventory value core (constructor config/bags/currencies/custom bar, allowed checks, filters, slots, retrieve, stack/take/exchange/consume, currency wrap, iteration summary cleanup, links).
- `main.blood:123056-123591` — 7 test blocks `bloodbound.E221a ...`.

## Commands (lock wrapper, 0.0.23)

| Command | Result |
|---|---|
| `blood check main.blood` | `ok: check`, exit 0 |
| `blood test --engine native main.blood -k 'bloodbound.E221a'` | 7/7 passed |
| `blood test --engine native main.blood` | 532/532 passed |
| `blood lint main.blood` | 0 `: error lint`, 33 704 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 123 591 lines, SHA256 `02d7d459e968901de180dcf9c44a026178920333763ba293f0cc1d027f93d9f7`.

## Deferred

E221b–l (add/consume/take/available/normalizeBag; custom bar/action bar; condense/sort/load/store snapshots; net store/delta; item subclasses; Player state/lifecycle/update/glue; player storage; integration wiring).

## Next step

Independent wave verification; next waves E222a, E223a, E224a, E225a, E226, E227a, E218 deferred, E216f.
