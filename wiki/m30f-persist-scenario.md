# M30f — P4b-3 restart-and-return scenario (`--persist-run`, `playable.mjs persist`)

Integrated 2027-01-02: `main.blood` 167 877–168 714 (`p4z_*`/`P4z*`/`P4Z_*`, 5 test blocks `bloodbound.P4z`) plus the `--persist-run DIR` wiring in `live_args` (locals, help line, option parse, the session branch after the title branch); `scripts/playable.mjs` gains the `persist` scenario revision 1. Draft `coord/reports/PLAN--midori-imp-p4b3--r1.md`; ORC report `PLAN--orc-p4b3--r1.md`.

- `p4z_persist_session(dir)` reads `dir/request.json` (`{step, profile, seed, source}`), prints one line and writes `dir/<step>.log`. One process launch = one step; profiles live under `<runDir>/profiles/{main,clean,error}`, never the Steam profile.
- Steps: **play** (20×50 world `12_34_56_3_1.world`, mine `(3,25)` → drop → pickup into `extra:0:stone:1`, leave the sector via `ws_tiles_set` + `ws_unload_to(0)` + `p3t_grid_unload`, entity `chest1` at `(0,1)`, exit through `p4s_exit_save` + `p4u_store_save/close`, 7 chunks); **reopen** (five compare groups: uuid, world, tile `fg 65535`/`dungeon 65531`, object `chest1`, slots); **clean** (fresh profile, same seed, zero edits); **repeat** (two cycles, equal snapshots, no `.new`); **error** (`.new` blocked by directories → writes return false → the last confirmed state is readable; after unblocking, the new state is saved).
- Harness checks: `persist.play/reopen/clean/repeat/error` (`kind: "persist"`, writes `request.json` and runs `bloodbound.exe --persist-run DIR`) and `persist.files` (`kind: "persist-files"`, reads the profile: 7 chunk files, the character file, metadata order, no stale `.new`). `runCheck` now takes the run seed, and the report header uses the scenario command instead of a hard-coded `baseline`.

## Deferred / Injected (from the draft)

The profile root and step come from `request.json`; the world is the P4h fixture with `p4z_world` terrain fill; the persist run does not go over a live `P3sSrv` session (P3b-2 is not in `main`).

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P4z` | 5/5 |
| full suite | 777/777, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
| `playable.mjs persist --seed 42` | 6/6 (run `20270102T094929Z-42`) |
