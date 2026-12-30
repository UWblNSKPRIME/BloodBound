# E217-T1 — orc-impl — r1 (E217a: Lua converters + LuaEntityContext surface)

**Verdict: WIP (implementation report).** Wave E217a integrated from the BLOO-6 draft (comment-cleaned by BLOO-20): 8 test blocks, gates green on snapshot `e732532c…`. Independent wave verification pending.

## Read

- Reports: `coord/reports/E217-T1--midori-imp-e217--r1.md`, `coord/reports/E217-T1--midori-comments--r1.md`, `coord/reports/E217-T1--codex-rcn-12--r1.md`.
- Parts: `/tmp/midori/comments/e217a/parts/impl1.blood`, `tests1.blood` (comment-cleaned copies).
- Wiki: `wiki/m19q-lua-bindings-entity.md` (new).

## What shipped

- `main.blood:119339-121224` — `LuabVal` model, table and VM-key ops, scalar converters, fixed/variant/color/callbacks/userdata converters, JSON converters + jcont ops, `LuaEntityContext` 96-method descriptor table and dispatch, wrapper-local error texts, host seam `LuabHostReply`.
- `main.blood:121230-121869` — 8 test blocks `bloodbound.E217a ...`.
- Append-only: 211 new top-level names, 0 collisions with `main.blood` (name scan before append).

## Commands (lock wrapper, 0.0.23)

| Command | Result |
|---|---|
| `blood check main.blood` | `ok: check`, exit 0 |
| `blood test --engine native main.blood -k 'bloodbound.E217a'` | 8/8 passed |
| `blood test --engine native main.blood` | 525/525 passed |
| `blood lint main.blood` | 0 `: error lint`, 33 207 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 121 869 lines, SHA256 `e732532cdcaa29ae6a2890b093e4e6b6a97ed9636a5d15fb004f30d764bb3a91`.

## Deferred

Live Lua 5.3 bridge (E217g), `LuaContext` paths/callbacks/methods/userdata (E217b), `LuaEngine` (E217c), Root/sb/http (E217d), World (E217e), game bindings + `StarLuaGameConverters` return kinds 27/28 (E217f).

## Next step

Independent wave verification; next waves E221a, E222a, E223a, E224a, E225a, E226, E227a, E218 deferred, E216f to be integrated from their cleaned drafts.
