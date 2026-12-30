# E222-T1 — orc-impl — r1 (E222a: Projectile value core)

**Verdict: WIP (implementation report).** Wave E222a integrated from the BLOO-11 draft (comment-cleaned by BLOO-20, draft-verified ACCEPT by BLOO-19): 15 test blocks, gates green on snapshot `167a66fa…`. Independent wave verification pending.

## Read

- Reports: `coord/reports/E222-T1--midori-imp-e222--r1.md`, `coord/reports/E222-T1--midori-comments--r1.md`, `coord/reports/E222-T1--midori-ver-drafts--r1.md`, `coord/reports/E222-T1--codex-rcn-17--r1.md`.
- Parts: `/tmp/midori/comments/e222a/parts/impl1.blood`, `tests1.blood`.
- Wiki: `wiki/m18e-projectile.md` (new).

## What shipped

- `main.blood:123593-125290` — `prj_*`/`Prj`/`PRJ_` Projectile value core: config read/database, setup/state, accessors/setters, init/uninit/shouldDestroy/destroy action plan, configValue, damageSources, hitOther, update/tickShared (master + slave) with injected world/collision seams, getFrame/drawableFrame, forceRegions/movingCollision.
- `main.blood:125292-126443` — 15 test blocks `bloodbound.E222a ...`.

## Commands (lock wrapper, 0.0.23)

| Command | Result |
|---|---|
| `blood check main.blood` | `ok: check`, exit 0 |
| `blood test --engine native main.blood -k 'bloodbound.E222a'` | 15/15 passed |
| `blood test --engine native main.blood` | 547/547 passed |
| `blood lint main.blood` | 0 `: error lint`, 34 273 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 126 443 lines, SHA256 `167a66fa1ce2ed13ea0669571d130c1ae2fd791c3fff5d203093bc0c076c3456`.

## Deferred

E222b runtime closure (`processAction`, `createProjectile`, binary `netLoadProjectile`, net store, Lua callback wiring, render/audio/particles); E222c wiring closure; E222d world/DamageManager integration.

## Next step

Independent wave verification; next waves E223a, E224a, E225a, E226, E227a, E218 deferred, E216f.
