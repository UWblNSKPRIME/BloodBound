# PLAN P4b-3 — midori-imp — r1 (persist scenario: leave the sector, exit, relaunch, compare)

**Verdict: IMP patch proposal (sandbox parts + tests + harness wiring spec, no repo file touched besides this report).**
Wave P4b-3 of `coord/reports/PLAN--orc-p4--r1.md`: the `persist` scenario over P4a-1 mining, P4a-2 pickup, P4b-1
world chunks and P4b-2 character storage. A Blood driver runs one step per process launch (`--persist-run DIR`),
so every relaunch is a real new process reading the profile from disk. The harness scenario drives five steps
(play, reopen, clean, repeat, error) on a run-local profile under the harness run directory; it never touches the
Steam profile.

## Read

- Original: `game/StarPlayerStorage.cpp:159-174` (character save/select by uuid), `game/StarWorldStorage.cpp:394-404`
  (sync/commit), `:819,852` (sector sync/unload tiles to the db); plan §P4b
  (`docs/playable-release-plan.md:133`) "уйти из сектора, выйти, перезапустить на том же профиле, сверить
  uuid/мир/тайл/объект/слоты; контрольный чистый профиль с тем же seed; повтор записи и чтения; ошибка записи
  сохраняет последнее подтверждённое состояние".
- Blood: `main.blood:164511-165198` (P4h `p4h_mine`, `p4h_update`, `p4h_dmg_get`, `p4h_t_world` 164992,
  `p4h_t_matdb` 164962), `:165202-165646` (P4s `p4s_create_world` 165465, `p4s_open_world` 165458,
  `p4s_exit_save` 165472, `p4s_write_atomic` 165350, `p4s_chunk_file` 165290), `:165652-166482` (P4p
  `p4p_pickup_scan` 165732, `p4p_request_drop` 165768, `p4p_give_item` 165719), `:25139-26330` (`WsStorage`,
  `ws_tile_write_tiles` 27658, `ws_tile_read_tiles` 27669, `ws_unload_to` 25977, `ws_load_sector` 26093),
  `:158455-158530` (`P3tGrid`), `:166482-167281` (P4u `p4u_store_open` 166669, `p4u_store_save` 166718,
  `p4u_store_close` 166744, `p4u_player_view` 166764), `:159469` (`p1bc_title_session` is the `--title-run DIR` model).
- Wiki/reports: `wiki/m30b-world-disk-layer.md`, `wiki/m30d-player-and-universe-storage.md`,
  `coord/reports/PLAN--midori-imp-p4b1--r1.md`, `coord/reports/PLAN--midori-imp-p4b2--r1.md`,
  `coord/reports/PLAN--midori-imp-p3b2--r1.md` (sector store/restore sequence reused: `ws_tiles_set` →
  `ws_tile_write(gen, tile_ver, payload)` → `ws_tile_read` → `ws_tile_read_tiles`).

## What shipped

Parts (append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`):

- `/tmp/midori/p4b3/parts/impl1.blood` — 697 lines, prefix `p4z_` / `P4z*` / `P4Z_*` (collisions in `main.blood`: 0).
- `/tmp/midori/p4b3/parts/tests1.blood` — 141 lines, 5 tests `bloodbound.P4z …` + 2 helpers.
- Probe: `main.blood` 167 281 lines (P4a-1, P4a-2, P4b-1, P4b-2 already integrated) + 697 + 141 = 168 119 lines
  (`/tmp/midori/p4b3/probe/`). Parts SHA256: impl `bed64230…49d9a`, tests `753e2c35…dd7be`.

### Steps (`p4z_persist_session(dir)` → one result line, `dir/<step>.log`)

The driver reads `dir/request.json` (`step`, `profile`, `seed`, optional `source`), runs the step and prints one
line; the harness rewrites the request before every launch. Profiles: `profiles/main` (played), `profiles/clean`
(control), `profiles/error` (copy of main), all under the harness run directory.

| step | what it does | result line (observed) |
|---|---|---|
| `play` | fresh profile: `p4s_create_world` 20×50 (`12:34:56:3:1` → `12_34_56_3_1.world`), fill sectors (0,0)/(0,1) from the template; mine tile (3,25) to break with the `miner` tool (P4h), tick → drop; `p4p_pickup_scan` → `p4p_request_drop` → `p4p_give_item` puts stone 1 into the inventory; leave sector (0,0): `ws_tiles_set` + `ws_unload_to(0)` stores `0100000000.chk` and unloads the grid chunk; sector (0,1) holds tiles + the persistent entity `chest1` at (10.5, 36.5); exit: `p4s_exit_save` (unload all + 7 chunk files) and `p4u_store_save`/`close` (character `0011…eeff.player`, position (10.5, 35.5), inventory JSON from the Pinv) | `BloodBound: persist play ok uuid=00112233445566778899aabbccddeeff world=20x50 chunks=7 tile=3,25:65535:65531 object=chest1 slot=extra:0:stone:1 exit=0` |
| `reopen` | new process, same profile: `p4s_open_world` + `ws_load_sector` (0,0) and (0,1) → tile chunk decode, entity list, `p4u_store_open` → character content; compare 5 groups (below) | `BloodBound: persist reopen ok matched=5 uuid=00112233445566778899aabbccddeeff world=20x50 chunks=7 tile=3,25:65535:65531 object=chest1 slot=extra:0:stone:1 exit=0` |
| `clean` | fresh profile, same seed 42: same world generation and save, no mine, no entity, no character; edits counted (mined tile not stone / dungeon set / bg empty / entity present / character present / slot present) | `BloodBound: persist clean ok edits=0 tile=3,25:100:65535 uuid=none exit=0` |
| `repeat` | two cycles on the played profile: open world → `p4s_exit_save`, open store → `p4u_store_save` (unchanged content skipped by the cache rule) → `p4u_store_close`; capture after each cycle equals the first; no `.new` leftovers | `BloodBound: persist repeat ok writes=2 reads=2 equal=1 leftovers=0 exit=0` |
| `error` | copy `source` → `profile`; confirmed snapshot; block `<tile chunk>.new` and `<uuid>.player.new` with directories; attempt a new tile edit at (4,25) through `p4s_exit_save` and a character rename Ann→Ann2 through `p4u_store_save` (both return false); remove the blocks; reopen: snapshot equals the confirmed one; retry both saves without blocks → ok; reopen: tile (4,25) empty/destroyed and name Ann2 | `BloodBound: persist error ok blocked=2 kept=1 retry=1 exit=0` |

### What is compared on reopen (`p4z_match_count`, 5 groups)

1. **uuid** — character hex `00112233445566778899aabbccddeeff` read from the `.player` file keyed by uuid.
2. **мир (world)** — `p4s_open_world` metadata w/h 20×50, 7 chunk files, tile chunk generation 4.
3. **тайл (tile)** — `3,25` fg 65535, dungeon 65531, bg 100, collision 1 (the mined tile; clean control keeps 100/65535).
4. **объект (object)** — persistent entity `chest1` at (10.5, 36.5) from entity chunk `0200000001.chk` (`p=true`).
5. **слоты (slots)** — `inventory` JSON in the character file: `extra[0] = stone ×1`, `slot_total = 1`.

The log also records name/species/position (10.5, 35.5), tile bg/collision and the entity coordinates.

### How the write error is modelled

`p4z_write_atomic` (`StarFile_windows.cpp:227-247`) writes `<path>.new` then renames. The error step places a
directory at `<tile chunk>.new` and at `<uuid>.player.new`, so both writes fail and the targets are never opened:
the world chunk still holds the confirmed bytes and the player file still says `Ann`; after removing the block the
same edits save and the new state is read back. The source profile is not modified (the step works on a copy).

## Independent recomputations (`parts/tests1.blood`)

| Test | Input | Expected | Blood actual |
|---|---|---|---|
| `P4z persist play leaves the sector and reopens the same character` | `p4z_leave` on a fresh grid; `p4z_play(root, 42)`; capture; disk checks; `p4z_reopen` | leave: grid sector (0,0) unloaded, tile chunk stored; snapshot: uuid/Ann/human, 20×50, 7 chunks, gen 4, tile 65535/100/65531/1, chest1 (10.5, 36.5) persist, slot `extra:0:stone:1` ×1, pos (10.5, 35.5), edit tile 100; files: tile/entity/player present, 0 `.new`; reopen ok; snapshots equal | matches |
| `P4z clean profile with the same seed has no edits` | `p4z_clean(root, 42)`; capture; `p4z_play` with the same seed | clean: 0 edits, tile 100/65535, bg 100, 5 chunks, gen 4, no entity, no character, 0 slots; played: tile 65535/65531, same bg and edit tile | matches |
| `P4z repeated write and read keeps the same state` | play → `p4z_repeat` → `p4z_reopen` | `ok`, 2 cycles written, 2 reads equal, 0 `.new` leftovers, reopen ok | matches |
| `P4z write error keeps the last confirmed state` | play → `p4z_error(play, copy)` | blocked both, kept equal, retry stored; copy: tile (4,25) 65535/65531, name Ann2, chest + slot intact; source still edit tile 100 / Ann; 0 `.new` | matches |
| `P4z persist session reads request and logs each step` | `request.json` written for play/reopen/clean/repeat/error/nope, `p4z_persist_session(dir)` | exit 0 for the five steps with the exact result lines above (and `play.log`…); `nope` → exit 2, `persist nope fail` | matches |

## Commands (probe `/tmp/midori/p4b3/probe/`, lock wrapper, compiler 0.0.30)

Probe layout: `package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from
`D:/Projects/BloodStarBound/BloodBound`, `probe.blood` = `main.blood` + `impl1.blood` + `tests1.blood`.

```bash
cd /tmp/midori/p4b3/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
bash $B "$C" check probe.blood
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy \
  bash $B "$C" test --engine native probe.blood -k 'bloodbound.P4z'
bun D:/Projects/BloodStarBound/BloodBound/scripts/check-comments.mjs \
  C:/Users/freska/AppData/Local/Temp/midori/p4b3/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p4b3/parts/tests1.blood
bun D:/Projects/BloodStarBound/BloodBound/scripts/playable.mjs parts \
  C:/Users/freska/AppData/Local/Temp/midori/p4b3/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p4b3/parts/tests1.blood
grep -cE 'p4z_|P4z|P4Z_' D:/Projects/BloodStarBound/BloodBound/main.blood
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` (15.9 s) |
| targeted `bloodbound.P4z` | `listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` (43.2 s) |
| collisions `p4z_\|P4z\|P4Z_` in `main.blood` | 0 |
| `check-comments.mjs` on both parts | 0 findings (exit 0) |
| `playable.mjs parts` | ok / ok |
| temp leftover after the run (`/tmp/bloodbound-p4z-*`) | none (every test removes its `std.sys.temp_dir()` root) |

No full suite, no lint, no release build (ORC runs them on integration). Tests are silent: no window, no audio,
no socket; every profile is under `std.sys.temp_dir()/bloodbound-p4z-*`.

## Changes for ORC

### 1. `main.blood` — wire `--persist-run DIR` in `live_args` (4 lines, same shape as `--title-run`)

At `main.blood:64366` after `let title_dir = ""`:
```blood
    let persist_dir = ""
```
In the help text at `main.blood:64374` append before `\n")?`:
```
  --persist-run DIR     run one persist step from DIR/request.json, write DIR/<step>.log
```
At `main.blood:64389` after the `--title-run` branch:
```blood
            else if arg == "--persist-run" { persist_dir = value.clone() }
```
After the title block (`main.blood:64426`):
```blood
    if persist_dir != "" {
        e218c_live_close(assets)
        let r = p4z_persist_session(persist_dir.clone())
        std.sys.Stdio.write_out(r.msg.clone())?
        std.sys.Stdio.write_out("\n".clone())?
        return r.exit_code
    }
```

### 2. `scripts/playable.mjs` — `persist` scenario (revision 1)

- Add the scenario to `SCENARIOS`:
```js
  persist: {
    command: "persist",
    revision: 1,
    checks: [
      { id: "persist.play", kind: "persist", step: "play", profile: "main",
        expect: /BloodBound: persist play ok uuid=00112233445566778899aabbccddeeff world=20x50 chunks=7 tile=3,25:65535:65531 object=chest1 slot=extra:0:stone:1 exit=0/ },
      { id: "persist.reopen", kind: "persist", step: "reopen", profile: "main",
        expect: /BloodBound: persist reopen ok matched=5 uuid=00112233445566778899aabbccddeeff world=20x50 chunks=7 tile=3,25:65535:65531 object=chest1 slot=extra:0:stone:1 exit=0/ },
      { id: "persist.clean", kind: "persist", step: "clean", profile: "clean",
        expect: /BloodBound: persist clean ok edits=0 tile=3,25:100:65535 uuid=none exit=0/ },
      { id: "persist.repeat", kind: "persist", step: "repeat", profile: "main",
        expect: /BloodBound: persist repeat ok writes=2 reads=2 equal=1 leftovers=0 exit=0/ },
      { id: "persist.error", kind: "persist", step: "error", profile: "error", source: "main",
        expect: /BloodBound: persist error ok blocked=2 kept=1 retry=1 exit=0/ },
      { id: "persist.files", kind: "persist-files", profile: "main" },
    ],
  },
```
- `runCheck(check, runDir, timeoutMs, seed)` (pass `opts.seed` from the call site) gets one new branch:
```js
  if (check.kind === "persist") {
    const dir = path.join(runDir, "persist");
    mkdirSync(dir, { recursive: true });
    const profile = path.join(runDir, "profiles", check.profile);
    mkdirSync(path.dirname(profile), { recursive: true });
    const request = { step: check.step, profile, seed };
    if (check.source) request.source = path.join(runDir, "profiles", check.source);
    writeFileSync(path.join(dir, "request.json"), JSON.stringify(request));
    const r = exe(["--persist-run", dir, "--workshop", WORKSHOP], timeoutMs);
    const output = `${r.stdout ?? ""}${r.stderr ?? ""}`;
    writeBounded(path.join(runDir, "logs", `${check.id}.log`), output);
    const exitCode = r.status ?? (r.error ? 1 : 0);
    const ok = exitCode === 0 && check.expect.test(output);
    return { id: check.id, ok, exitCode, timedOut: r.error?.code === "ETIMEDOUT" || Boolean(r.signal),
      durationMs: Date.now() - started, log: path.relative(runDir, path.join(runDir, "logs", `${check.id}.log`)),
      expected: String(check.expect), actual: output.trim().split(/\r?\n/).slice(-1).join("").slice(0, 300) };
  }
```
- `persist-files` check (reads the played profile on disk; no process):
```js
  if (check.kind === "persist-files") {
    const prof = path.join(runDir, "profiles", check.profile);
    const files = (d) => (existsSync(d) ? readdirSync(d) : []);
    const chunks = files(path.join(prof, "universe", "12_34_56_3_1.world", "chunks"));
    const players = files(path.join(prof, "player"));
    const need = ["00.chk", "0100000000.chk", "0100000001.chk", "0200000000.chk", "0200000001.chk", "03fc223d74.chk", "0400000001.chk"];
    const problems = need.filter((n) => !chunks.includes(n)).map((n) => `missing ${n}`);
    if (chunks.some((n) => n.endsWith(".new")) || players.some((n) => n.endsWith(".new"))) problems.push("stale .new");
    if (!players.includes("00112233445566778899aabbccddeeff.player")) problems.push("player file");
    const meta = JSON.parse(readFileSync(path.join(prof, "player", "metadata"), "utf8"));
    if (JSON.stringify(meta.order) !== JSON.stringify(["00112233445566778899aabbccddeeff"])) problems.push("metadata order");
    return { id: check.id, ok: problems.length === 0, exitCode: 0, timedOut: false, durationMs: Date.now() - started,
      log: "", expected: "7 chunk files, character file, metadata order, no .new",
      actual: problems.length ? problems.join("; ") : `chunks ${chunks.length} players ${players.length}` };
  }
```
- Optional: `report.md` header line uses `baseline r${scenario.revision}` hard-coded; change to
  `scenario.command`. The owner's answer on where the test profile lives is not needed: the profiles are created
  under `<runDir>/profiles/` in the harness run directory (never the Steam profile).

## Deferred / Injected / Divergence

- **Injected**: the profile root and the step come from `request.json`; the world is the 20×50 P4h fixture
  (`p4h_t_world`, `p4p_t_idb`) with `p4z_world` terrain fill; the `--persist-run` dispatch is the 4-line
  `live_args` patch above (ORC applies); the chest entity is a persistent `WsEnt` in the sector's entity chunk
  (object placement/interaction is P4a-4, not in `main`); the tile (4,25) edit of the error step is the P4h
  destroy result shape applied directly to the chunk tiles.
- **Deferred**: P4a-3 crafting and P4a-4 placing/interaction inside the scenario (so the "placed block" is the
  mined tile and the "object" is the `chest1` entity); inventory restore into a live `Pinv` (P4b-2 keeps the
  inventory as opaque JSON, E221d store/load Deferred — the scenario reads the JSON); real assets (workshop item
  and template databases) for the persist step; `universe.dat`/`tempworlds.index`/`.clientcontext` writes during
  the scenario (P4b-2 covers them, the scenario uses the world + player dirs); shipworld; a real second process
  over a live `P3sSrv` session (P3b-2 is not in `main`); the `--persist-run` CLI flag itself (patch above).
- **Divergence**: the world file holds 7 chunk files after a play (metadata, tile (0,0), tile (0,1), two entity
  chunks — one empty for the left sector — the unique index and the sector unique list); the scenario models
  "exit" as `p4s_exit_save` + character save/close and "leave the sector" as `ws_tiles_set` +
  `ws_unload_to(0)` + `p3t_grid_unload` rather than a live client camera crossing (P3b-2 not integrated);
  the reopen step reads both sectors through `ws_load_sector` instead of a client sector request; the repeat
  step re-saves the loaded state (unchanged character content is skipped by the P4b-2 cache rule, the world
  chunks are rewritten) instead of replaying the edits.

## Next step

ORC: append `impl1.blood` then `tests1.blood` to `main.blood`, apply the `live_args` patch above and the
`scripts/playable.mjs` persist scenario, run the full gate (check, full test suite, lint, release, preview,
check-comments), then `bun scripts/playable.mjs persist --seed 42` and commit.
