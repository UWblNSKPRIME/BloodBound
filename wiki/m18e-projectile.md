# E222a / M18e — Projectile value core

Status: **implemented, awaiting independent verification** (ORC integration r1 2026-12-30). Draft by BLOO-11 (`E222-T1--midori-imp-e222--r1.md`), comment-cleaned by BLOO-20 (`E222-T1--midori-comments--r1.md`), draft-verified ACCEPT by BLOO-19 (`E222-T1--midori-ver-drafts--r1.md`). Report: `coord/reports/E222-T1--orc-impl--r1.md`.

Originals: `game/StarProjectileDatabase.cpp` (9-74, 75-175), `game/StarProjectileDatabase.hpp` (13-123), `game/StarProjectile.cpp` (26-33, 70-359, 404-514, 555-577, 878-913, 917-967, 970-995), `core/StarJsonPath.cpp` (37-73), `core/StarJsonExtra.cpp` (212-226).

Wave split: E222a (this wave, `prj_`/`Prj`/`PRJ_`), E222b runtime closure (`processAction` dispatch, `createProjectile`, `netLoadProjectile`, net store, Lua callback wiring, render/audio/particles), E222c wiring closure (`WireProcessor::process`, wire Lua callbacks, sector/tile seam), E222d world/DamageManager integration.

## Line map (`main.blood`, 126 443 lines)

| Part | Code | Tests |
|---|---|---|
| `prj_*`/`Prj` Projectile value core | `123593-125290` | 15 blocks `125292-126443` |

## Semantics covered

- **Config** (`StarProjectileDatabase.cpp:75-175`): physics query path, `jsonMerge` movement settings, damagePoly scale 1/8, light colour/position/type, `timeToLive` default by animationLoops, `damageKindImage` relative to directory, emitters set, scripts relative, statusEffectArea; defaults, overrides, variants and 14 error texts.
- **Database** (`StarProjectileDatabase.cpp:9-74`): scan with duplicate/error logs, sorted keys, config/damageKindImage/gravityMultiplier/create, `ProjectileDatabaseException` text.
- **Setup** (`StarProjectile.cpp:917-967`): params overrides, processing split at first `?`, `damageTeam` explicit-null quirk, movementSettings merge with `physicsEffectCategories:["projectile"]`, sorted forces/collisions.
- **State and accessors** (`StarProjectile.cpp:26-33, 140-166, 404-480`): accessors/setters, reference velocity bookkeeping, initial direction/velocity, source entity team inheritance.
- **Lifecycle and update** (`StarProjectile.cpp:79-125, 168-241, 244-263, 265-359, 878-913`): init/uninit, shouldDestroy, destroy action plan, `damageSources`, `hitOther`, update/tickShared (master + slave) with injected world/collision seams, gravity/acceleration/reference velocity, collisions/bounce/fall-down/null, hydrophobic/tracking/limit/slave/periodic, `getFrame`/`drawableFrame`, force regions and moving collisions, `configValue`.

## Injected / deferred / divergences

- **Injected**: world collision/gravity/liquid/timer callbacks (`seam fn` arguments to `prj_update`), physics config table, `/default_movement.config`, script callback replies.
- **Deferred**: `processAction` command dispatch (E222b), `createProjectile` and binary `netLoadProjectile` (E222b), netStore/netGroup (E222b), real Lua VM (callbacks logged + replies injected), render/audio/particles, assets loading of `/projectiles/physics.config`.
- **Divergences**: map key order in database listing sorted to match `std::map::keys`.

## Tests

15 blocks `bloodbound.E222a ...`: config defaults; config overrides; config variants and errors; database; setup defaults and overrides; init setters and uninit; damageSources core; hitOther; update master basic; update gravity acceleration reference; update collisions bounce falldown null; update hydrophobic tracking limit slave periodic; frames; force regions and moving collisions; accessors.

## Gates (ORC, 2026-12-30, r1)

| Gate | Result |
|---|---|
| `blood check main.blood` | `ok: check` |
| Targeted `-k 'bloodbound.E222a'` | 15/15 passed |
| Full `blood test --engine native main.blood` | 547/547 passed |
| `blood lint main.blood` | 0 `: error lint`, 34 273 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 126 443 lines, SHA256 `167a66fa1ce2ed13ea0669571d130c1ae2fd791c3fff5d203093bc0c076c3456`.

## Verification

- Draft verification: `coord/reports/E222-T1--midori-ver-drafts--r1.md` (ACCEPT, 0 blockers).
- Independent wave verification: pending.
