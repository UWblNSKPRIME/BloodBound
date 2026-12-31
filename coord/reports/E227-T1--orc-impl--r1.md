# E227-T1 — orc-impl — r1 (E227a: headless audio core + fake output sink)

**Verdict: WIP (implementation report).** Wave E227a integrated from the BLOO-16 draft (comment-cleaned by BLOO-20, draft-verified ACCEPT by BLOO-19): 5 test blocks, gates green on snapshot `0e7bdedb…`. Independent wave verification pending.

## Read

- Reports: `coord/reports/E227-T1--midori-imp-e227--r1.md`, `coord/reports/E227-T1--midori-comments--r1.md`, `coord/reports/E227-T1--midori-ver-drafts--r1.md`, `coord/reports/E227-T1--codex-rcn-19--r1.md`.
- Parts: `/tmp/midori/comments/e227/parts/impl1.blood`, `tests1.blood`.
- Wiki: `wiki/m11s-headless-audio-core.md` (new).

## What shipped

- `main.blood:132645-133914` — headless audio core: `Audio`/`UncompressedAudioImpl` PCM clip + byte cursor, `parseWav`, perceptual helpers, read/seek/copy/resample; `Mixer` read/update value core; fake SDL output sink with injected application PCM seam.
- `main.blood:133916-134585` — 5 test blocks `bloodbound.E227a ...`.

## Commands (lock wrapper, 0.0.23)

| Command | Result |
|---|---|
| `blood check main.blood` | `ok: check`, exit 0 |
| `blood test --engine native main.blood -k 'bloodbound.E227a'` | 5/5 passed |
| `blood test --engine native main.blood` | 581/581 passed |
| `blood lint main.blood` | 0 `: error lint`, 36 521 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 134 585 lines, SHA256 `0e7bdedbf79b8d4edaeffc9337c23c86e47bbe301e11a334dd9ef7c79d827ef7`.

## Deferred

E227c (Vorbis compressed audio), E227d (real SDL3 device), remaining E227b scope from the draft report.

## Next step

Independent wave verification; next waves E218 deferred, E216f; then the blood 0.0.28 toolchain switch once the compile gate reports.
