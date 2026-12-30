# E226-T1 — orc-impl — r1 (E226: window/context host value model)

**Verdict: WIP (implementation report).** First E226 slice integrated from the BLOO-15 draft (comment-cleaned by BLOO-20, draft-verified ACCEPT by BLOO-19): 2 test blocks, gates green on snapshot `3b73c419…`. The Captain's backend/loader policy is recorded in the wiki.

## Read

- Reports: `coord/reports/E226-T1--midori-imp-e226--r1.md`, `coord/reports/E226-T1--midori-comments--r1.md`, `coord/reports/E226-T1--midori-ver-drafts--r1.md`, `coord/reports/E226-T1--codex-rcn-18--r1.md`.
- Parts: `/tmp/midori/comments/e226/parts/impl1.blood`, `tests1.blood`.
- Wiki: `wiki/m23g-window-gpu-backend.md` (new; loader policy recorded: SDL3 + OpenGL primary via dynamic C shim, Win32/WGL fallback, `SDL3.dll` bundled next to the exe).

## What shipped

- `main.blood:132235-132481` — window/context host value model (`SdlPlatform` lifecycle, window flags, GL version probe, controller state, tick-rate monitor).
- `main.blood:132483-132643` — 2 test blocks `E226 ...` (registered under `bloodbound.`).

## Commands (lock wrapper, 0.0.23)

| Command | Result |
|---|---|
| `blood check main.blood` | `ok: check`, exit 0 |
| `blood test --engine native main.blood -k 'E226'` | 2/2 passed |
| `blood test --engine native main.blood` | 576/576 passed |
| `blood lint main.blood` | 0 `: error lint`, 36 185 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 132 643 lines, SHA256 `3b73c419f112c6127022b141c48bbd3e0df96093fb761826dd5f1e59b4b7bc67`.

## Deferred

Live SDL3/Win32 adapter (dynamic `SDL3.dll` loader shim, bundling), GL renderer internals, audio subsystem (E227).

## Next step

Independent wave verification; next waves E227a, E218 deferred, E216f.
