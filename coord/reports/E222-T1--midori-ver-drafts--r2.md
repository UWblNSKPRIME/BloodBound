# E222-T1 (E222b) — midori-ver-drafts — r2

**Verdict: ACCEPT.** E222b (`c78596a`, lines `139971..142403`) is integrated code-identical to the reported draft, its 10 tests pass on the wave-2 snapshot, and a read of `processAction` / `tickShared` and the projectile action bodies against `StarProjectile.cpp` matches the original control flow, arithmetic and error texts. My own independent vectors (option pick predicted by an independent MWC oracle, mid-list failure keeping earlier drops, loop counts, unknown command) pass.

## State verified

- Commit `c78596a`; `git show c78596a:main.blood` = 142,403 lines (LF blob SHA-256 `6e9d3652a083e2281c1353e7d112f4bbc9725cdd2584538c90ee8a2b58070208`; the working copy with CRLF hashes differently, so the ORC-cited `26931b6d…` is the CRLF form — same 142,403 lines).
- E222b block `139971..142403` (2,433 lines); draft `/tmp/midori/e222b/parts/impl1.blood` (1,560 lines, SHA-256 `8fe8a884…5b98`) + `tests1.blood` (872 lines, SHA-256 `b4def617…df93`). Non-comment code lines: 2,203 = 2,203 identical.

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| Action parse | `StarProjectile.cpp:576-585`: object → `getString("action").toLower()`; else `action.toString().toLower()` | `prj_process_action` `140855-140872` | Match, incl. `JsonException` text for a non-object/non-string `action`. |
| Command gates | tile/applysurfacemod/liquid/projectile/explosion/item `isSlave()` early-return; spark/particle/sound/light `!isClient()` return; spawnmonster `isMaster()` + client particle | dispatch `140873-140951` | Match. |
| `tile` | `:594-622`: `quantity` default 1, `materialId`, `findEmptyTiles(lastNonCollidingTile, radius 2, totalDrops)`, debug log, `allowEntityOverlap` default true, `Random::shuffle`, zip, `modifyTile(PlaceMaterial{Foreground,mat,{}})` else item drop + `addEntity(originConnection)` | `prj_act_tile` `140351+` | Match on the modelled pieces (tile array/entity creation are seams). |
| `projectile` | `:679-734`: defaults, inherit factors, `offset`/`offsetRange` (two `Random::randf(lo,hi)` draws), referenceVelocity, initial position/direction, `angle`/`fuzzAngle`/`angleAdjust` with `Constants::pi` as double, `autoFlip*` using `withAngle(rotation)[0] < 0`, setSourceEntity(source,false), power multiplier, team inherit when no world entity, `delaySteps/60` | `prj_act_projectile` `140542-140757` | Match; the f32/double mixed-promotion reproduces the original expression types, and the rotation-vector test uses the raw rotation (not the adjusted angle) as in C++. |
| `option` / `actions` / `loop` / `config` / unknown | `:855-879`: `Random::randFrom(options)` = `randUInt(size-1)`; list in order; `int count` while > 0; `assets()->json(file)`; `StarException("Unknown projectile reap command …")` | `140909-140990` | Match. `config` missing asset fails `AssetException No such asset '…'` (asset table seam). |
| `spawnmonster` eager default | `:802`: `parameters.getFloat("level", m_parameters.getFloat("level", 0.0f))` evaluates the inner default even when `level` is present | `prj_act_spawnmonster` `140758+` | Match (bad `m_parameters.level` errors even with an explicit `level`). |
| `tickShared` | `:882-914`: rotation update unless orientationLocked/sticking/apparent velocity zero; `animationTimer += dt`; `setFrame`; effect emitter source/direction/tick(dt, mode); `collisionEvent.pullOccurred()` consumes and runs `actionOnCollide` (params override config); repeat periodic uses `wrapTick()` (fixed timestep) and stays, one-shot uses `tick(dt)` and is removed when it fires | `prj_tick_shared` `124626-124673` | Match; order of phases and the periodic queue push (`periodic` source) match. |
| Pending execution | C++ runs the queued WorldActions in order (`:175-190`); an exception inside `processAction` aborts the remaining queue | `prj_run_pending` `140992+` | Model keeps the failing entry and the rest queued and merges earlier effects — a defensible superset of the C++ abort semantics. |

## Independent vectors (my test, appended to probe `probe_w2i`)

`/tmp/midori/ver-drafts/r4/indep_w2.blood`, test `bloodbound.E222b independent checks`:

| Vector | Expected (derived from the original) | Result |
|---|---|---|
| `option` with 3 choices, rng seed 31 | my Python MWC replica of `RandomSource` gives `randUInt(2) = 1` → second option `b` | pass |
| `actions` with `[item first, item (no name), item never]` | drops = `first` only; `JsonException No such key in Json::get("name")` | pass |
| `loop` count 3 / count −1 | 3 drops / 0 drops, ok | pass |
| unknown command `bogus` | `StarException Unknown projectile reap command bogus` | pass |

## Commands

Probe `/tmp/midori/ver-drafts/r4/probe_w2/` = committed wave-2 `main.blood` + package files; `probe_w2i` = `probe_w2` + my test.

| Command | Result |
|---|---|
| `check probe.blood` (w2) | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E217b' -k 'bloodbound.E227b' -k 'bloodbound.E221b' -k 'bloodbound.E222b'` | `picked=28 executed=28 passed=28 failed=0` (E222b 10/10) |
| `check probe.blood` (w2i) | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E221b' -k 'bloodbound.E222b'` (w2i) | `picked=21 executed=21 passed=20 failed=1` — the only failure is my E221b overstack counterexample (see `E221-T1--midori-ver-drafts--r3.md`), not E222b |

## Deferred (unchanged)

Real Lua VM for the callback tables (native dispatch model), particle/audio asset payloads, monster database, NetElement bodies, render side effects.

## Next step

No change requested for E222b.
