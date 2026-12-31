# M24a — second wave appends: E217b, E227b, E221b, E222b

Appended to `main.blood` in one integration commit (append-only, name scan before each append: 0 collisions). `main.blood` after the append: 142 403 lines.

| Wave | `main.blood` range | Report | Draft |
|---|---|---|---|
| E217b — LuaContext paths, callback/method registration, userdata registration | 137753–138375 | `coord/reports/E217-T1--midori-imp-e217b--r1.md` | `/tmp/midori/e217b/parts` |
| E227b — MainMixer settings/producers (groups, mute, world queues, client read errors) | 138377–138884 | `coord/reports/E227-T1--midori-imp-e227b--r1.md` | `/tmp/midori/e227b/parts` |
| E221b — PlayerInventory item transfer (`addItems`, `addToBags`, `itemsCanFit`, `hasItem`, `availableItems`, `normalizeBag`) | 138886–139965 | `coord/reports/E221-T1--midori-imp-e221b--r1.md` | `/tmp/midori/e221b/parts` |
| E222b — Projectile runtime closure (netStore/netLoad, `processAction`, `tickShared`, render/lights, callbacks) | 139971–142403 | `coord/reports/E222-T1--midori-imp-e222b--r1.md` | `/tmp/midori/e222b/parts` |

## Originals ported

- E217b: `StarLua.cpp` LuaContext path/callback/method registration, `StarLuaConverters` userdata registration.
- E227b: `StarAudioManager`/`StarMixer` group volumes, mute transitions, world sound queues and attenuation (see `wiki/m11s-headless-audio-core.md`).
- E221b: `game/StarPlayerInventory.cpp:201-416`, `game/StarItemDatabase.cpp:75-88`, `game/StarItemBag.cpp:88-304`, `game/StarItem.cpp:81-147` (see `wiki/m16s-player-inventory.md`).
- E222b: `game/StarProjectile.cpp:34-56, 58-68, 365-395, 576-880, 882-914, 1002-1033`, `game/StarProjectileDatabase.cpp:61-66` (see `wiki/m18e-projectile.md`).

## Gates (blood 0.0.28, cache `.blood-0.0.28\cache`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.E217b` | 5/5 |
| targeted `bloodbound.E227b` | 5/5 |
| targeted `bloodbound.E221b` | 8/8 |
| targeted `bloodbound.E222b` | 10/10 |
| full suite | 625/625 passed, failed=0, skipped=0, refused=0 |
| `blood lint main.blood` | 0 `: error lint` |
| `blood build --release --opt 2 -o bloodbound.exe` | ok |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

## Deferred

Later waves of each card: E217c+ (context consumption), E227c+ (sound/audio device layer), E221c+ (bag operations and equipment), E222c+ (projectile manager and networking). Independent wave-level verification is handed to BLOO-19.
