# E218-T1 — orc-impl — r1 (E218 deferred asset layer)

**Verdict: WIP (implementation report).** The E218 deferred asset-layer draft from BLOO-8 (comment-cleaned by BLOO-20, draft-verified ACCEPT by BLOO-19) is integrated: 10 test blocks, gates green on snapshot `7dff2e6b…`. Independent verification pending.

## Read

- Reports: `coord/reports/E218-T1--midori-imp-e218--r1.md`, `coord/reports/E218-T1--midori-comments--r1.md`, `coord/reports/E218-T1--midori-ver-drafts--r1.md`, `coord/reports/E218-T1--codex-rcn-13--r1.md`, `coord/reports/E218-T2--codex-ver-03--r1.md`.
- Parts: `/tmp/midori/comments/e218/parts/impl1.blood`, `tests1.blood`.
- Wiki: `wiki/m05t-asset-layer-deferred.md` (new).

## What shipped

- `main.blood:134587-135712` — `apng_*` PNG decode incl. Adam7 and distinct format/limit outcomes; `pakh_*` pak descriptor lifetime; `wsd_*` workshop/Root discovery order and directory metadata blocking; `pord_*` patch registration, `.patchlist`, load planner.
- `main.blood:135714-136090` — 10 test blocks `bloodbound.E218 ...`.

## Commands (lock wrapper, 0.0.23)

| Command | Result |
|---|---|
| `blood check main.blood` | `ok: check`, exit 0 |
| `blood test --engine native main.blood -k 'bloodbound.E218'` | 18/18 passed |
| `blood test --engine native main.blood` | 591/591 passed |
| `blood lint main.blood` | 0 `: error lint`, 36 825 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 136 090 lines, SHA256 `7dff2e6b62a4fd710c67a381128006abc8de32592dd59018a1b699d3c134c0ac`.

## Deferred

Wiring the new decoders into the live asset open/png/json pipeline (`live_png`/`live_open`/`live_args`/`live_json`) — notes in the draft report.

## Next step

Independent verification; next: blood 0.0.28 toolchain switch, E216f draft, E232-T2 final release.
