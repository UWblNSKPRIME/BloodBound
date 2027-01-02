# PLAN P4b-2 — midori-imp — r1 (player and universe storage: character file, universe directory index)

**Verdict: IMP patch proposal (sandbox parts + tests, no repo file touched besides this report).** Wave P4b-2 of
`coord/reports/PLAN--orc-p4--r1.md`: the character file (`StarPlayerStorage.cpp:159-174`), character select over the
stored characters, the ship world beside it, the universe directory (`universe.dat`, `tempworlds.index`,
`<uuid>.clientcontext`) and a save-kind index, all over the P4b-1 `p4s_*` disk layer and the existing `vj_*`/`vdb_*`
versioned-JSON layer.

## Read

- Original: `game/StarPlayerStorage.cpp:15-96` (ctor: create dir, `clearPlayerFiles`, scan `.player`, uuid key,
  duplicate skip, validation, `metadata` order), `:98-100` (destructor `writeMetadata`), `:102-156` (count / at /
  by-name), `:159-179` (`savePlayer`: cache compare, `uuid.hex()` stem, `VersionedJson::writeFile`), `:181-195`
  (`maybeGetPlayerData`/`getPlayerData`), `:213-240` (`deletePlayer`: `.player`/`.shipworld`), `:242-268`
  (`loadShipData`/`applyShipUpdates`), `:270-273` (`moveToFront`), `:306-313` (`uuidFileName`), `:315-324`
  (`writeMetadata`); `game/StarUniverseServer.cpp:42-79` (universe root, `universe.chunks`, `universe.lock`),
  `:1587-1589` (`<uuid>.clientcontext`), `:1601-1634` (`universe.dat` save/load, `.fail` quarantine, defaults),
  `:1717-1771` (`tempworlds.index` load/save, `tempWorldFile`), `:2275-2285` (client context read, `.fail`);
  `game/StarRoot.cpp:386,547` (storage root, `modstorage`); `game/StarCharSelection.cpp:76-120` (select list,
  by-name filter, plates); `game/StarEntityFactory.cpp:19-30,147-159` (`EntityStorageIdentifiers` →
  `PlayerEntity`); `game/StarPlayer.cpp:237-290,2612-2645` (`diskLoad`/`diskStore` keys: `uuid`, `identity`,
  `inventory`, `movementController`); `game/StarMovementController.cpp:227-239` (`storeState.position`);
  `game/StarModStorage.cpp:153-166` (mod file `<escaped mod>.json`); `core/StarFile.hpp:89`
  (`.new` overwrite suffix); `game/StarVersioningDatabase.cpp` (`ClientContext`/`UniverseSettings`/`TempWorldIndex`
  identifier check, injected through `vdb_load`).
- Blood: `main.blood:165206-165646` (P4b-1 `p4s_*`: `p4s_join` 165206, `p4s_write_atomic` 165350,
  `p4s_load_chunks` 165378, `p4s_save_chunks` 165402, `p4s_save_update` 165433, `p4s_load_world_chunks` 165453,
  `p4s_world_dir` 165243); `:16527-16725` (`VJson`, `vj_write`/`vj_read`, `vj_file_write` 16681, `vj_file_read`
  16692); `:16858-16984` (`vdb_new`, `vdb_make_current` 16896, `vdb_load` 16978); `:7740-7900` (json accessors),
  `:8475` (`jp_obj_set`), `:9326` (`star_json_equal`), `:26282` (`ws_chunks_diff`), `:50363-50425`
  (`USetM`, `uset_from_json` 50412, `uset_to_json` 50418), `:51926` (`part_json_to_vec2f`), `:134267`
  (`wsd_is_dir`), `:156592` (`p2a_ctx_default`).
- Wiki/reports: `coord/reports/PLAN--orc-p4--r1.md`, `coord/reports/PLAN--midori-imp-p4b1--r1.md`,
  `coord/reports/PLAN--midori-imp-p2a--r1.md`, `wiki/m16s-player-inventory.md` (E221d store/load snapshot is
  Deferred, so the inventory stays raw JSON here), `wiki/m04b9-modstorage.md` (mod file name).

## What shipped

Parts written outside the repo tree (append order for ORC: `impl1.blood` then `tests1.blood` at the end of
`main.blood`):

- `/tmp/midori/p4b2/parts/impl1.blood` — 512 lines, prefix `p4u_` / `P4u*` / `P4U_*` (collisions in `main.blood`: 0).
- `/tmp/midori/p4b2/parts/tests1.blood` — 288 lines, 5 tests `bloodbound.P4u …` + 4 helpers.
- Probe: `main.blood` 165 646 lines (SHA256 `99d95a58…f54cf`, P4b-1 `p4s_*` already in it) + 512 + 288 = 166 446
  lines (`/tmp/midori/p4b2/probe/`).

### Player directory (`<storage>/player`, `StarRoot.cpp:386,547`)

| Item | Original | Blood |
|---|---|---|
| Character file | `<dir>/<uuidFileName>.player`, VersionedJson id `PlayerEntity` (`StarPlayerStorage.cpp:173-175`, `StarEntityFactory.cpp:20`) | `p4u_store_save` → `vdb_make_current(db, "PlayerEntity", content)` → `vj_file_write` → `p4s_write_atomic` (`<dir>/<stem>.player`.new` then rename) |
| Stem | `uuid.hex()` unless the uuid was loaded from another name (`:168-169,306-313`) | `names: Vec<(uuid, stem)>` maps it; a loaded file's own stem (name minus `.player`) is kept, a new uuid gets its hex |
| No-change save | `playerCacheData != newPlayerData` skips the write (`:167-177`) | `star_json_equal` on the cached content skips the write; the cache is updated before the write, so a failed write is not retried with equal data (original throws there — see Divergence) |
| Select scan | ctor scans `*.player`, `Uuid(content.uuid)`, duplicate uuid skipped, `vdb_load` identifier check (`:35-79`) | `p4u_store_open`: `p4u_read_vj` → `vdb_load(db, vj, "PlayerEntity", outcomes)` → `p4u_hex_uuid(content.uuid)` (32 hex); bad file / wrong id / bad uuid / duplicate uuid skipped; `clear_files=true` removes non-directory entries and returns |
| Order metadata | `<dir>/metadata` plain JSON `{"order":[uuid hex…]}`, listed uuids move to the back (`:82-95,315-324`); written in the destructor (`:98-100`) | `p4u_order_apply` on open; `p4u_store_write_metadata` / `p4u_store_close` write `metadata` atomically; a missing or unparsable metadata resets to `{}` |
| Character select | `playerUuidListByName` (name prefix, lowercased) → `loadPlayer` (`StarCharSelection.cpp:100-118`) | `p4u_store_list_by_name` (ASCII lowercase prefix, `""` = all) and `p4u_store_views` → `P4uView { uuid_hex, name, species, has_inventory, inventory_keys, has_position, position }` from `uuid`, `identity.name`, `identity.species`, `inventory` object, `movementController.position` (`StarPlayer.cpp:2620-2644`, `StarMovementController.cpp:227-232`) |
| Move to front | `toFront` + `writeMetadata` (`:270-273`) | `p4u_store_move_to_front` |
| Delete | cache entry removed, `<stem>.player` and `<stem>.shipworld` removed, backups (`:213-240`) | `p4u_store_delete` (false when the uuid is not stored); the backup cycle is Deferred |
| Ship world | `<dir>/<stem>.shipworld` chunk DB; `loadShipData`, `applyShipUpdates` (`:242-268`) | `p4u_ship_world` = `<dir>/<stem>.shipworld` is a p4s chunk directory: `p4u_ship_load` = `p4s_load_world_chunks`, `p4u_ship_save` = `p4s_save_update` only when `ws_chunks_diff` is non-empty |

### Universe directory (`<storage>/universe`, `StarUniverseServer.cpp:42-79`)

| File | Original | Blood |
|---|---|---|
| `universe.dat` | VersionedJson `UniverseSettings`, content = `UniverseSettings::toJson()` + `time`; bad file renamed `<file>.<epoch_ms>.fail` and defaults loaded (`:1601-1634`, `StarUniverseSettings.cpp:33-40`) | `p4u_universe_save_settings(universe, db, USetM, time)` = `uset_to_json` + `time` → `vdb_make_current(db, "UniverseSettings")` → atomic write; `p4u_universe_load_settings(universe, db, cfg, outcomes, now_ms)` → `Option<(USetM, f64)>`; unreadable / wrong id / wrong version / `uset_from_json` error → `p4u_quarantine` (`<file>.<now_ms>.fail`), absent file → `None` without quarantine |
| `tempworlds.index` | VersionedJson `TempWorldIndex`, object `printed world id → [deleteTime a, deleteTime b]`; same quarantine (`:1717-1761`) | `p4u_temp_worlds_save(universe, db, Vec<(id, a, b)>)`, `p4u_temp_worlds_load` → `Option<Vec<(id, a, b)>>`, malformed entry → quarantine + `None` |
| `<uuid hex>.clientcontext` | VersionedJson `ClientContext`, content = `storeServerData()` keys; read failure quarantined (`:1587-1589,2275-2285`, `p2a_ctx_default` 156592) | `p4u_ctx_save(universe, uuid_hex, db, content)`, `p4u_ctx_load(universe, uuid_hex, db, outcomes, now_ms)`; missing file → `None` without a `.fail` file |
| `universe.chunks`, `universe.lock` | Celestial master DB, lock file (`:65,77`) | named only: `P4U_UNIVERSE_CHUNKS`, `P4U_UNIVERSE_LOCK`; the BTree catalog and the lock are Deferred (P4b-1 Deferred list keeps them) |
| Save-kind index | player / ship / world / mod directories under the storage root (`StarRoot.cpp:386,547`) | `p4u_kind_of(name)` → `player` (`.player`), `ship` (`.shipworld`), `world` (`.world`/`.tempworld`/`.system`), `context` (`.clientcontext`), `mod` (`.json`, ModStorage), `settings` (`universe.dat`), `catalog` (`universe.chunks`), `tempindex`, `lock`, `metadata`, `backup`, `temp` (`.new`), `other`; `p4u_dir_index(dir)` returns `(name, kind)` sorted by name |

## Independent recomputations (all in `parts/tests1.blood`, pure value + temp dir, no window/audio/socket)

| Test | Input | Expected | Blood actual |
|---|---|---|---|
| `P4u character file round-trips through save, select and metadata order` | empty player dir; uuid `00112233…eeff` (16 bytes; 31-char and `z`-prefixed uuids rejected); content Ann/human, inventory 2 keys, position [12.5, 3.0]; save; blocked `.new` directory; save Ann2; unblock; save Ann2 again; save Ann3 at [21.0, 4.5]; close; reopen; duplicate dir + `bad.player` + `short.player` + clear | first save ok, file `00112233….player` id `PlayerEntity` v1, no `.new`; blocked save ok=false and the file still says Ann; second equal save ok=true and the file still says Ann; Ann3 save ok=true; metadata `order` = `[hex1]`; reopen: 1 entry, stem = hex, view Ann3/human/inventory 2/pos 21.0, 4.5; duplicate dir: 1 entry 1 name; clear → 0 and stays 0 | matches |
| `P4u select lists by name, moves to front and deletes characters` | Ann `1111…`, Anna `2222…`, Bob `3333…`; `p4u_store_list_by_name` `ann`/`ANN`/`""`/`zz`; move Bob to front; ship chunks saved for Anna; delete Anna twice; reopen | 2 / 2 / 3 / 0, first two `1111…`,`2222…`; after move first view `3333…`, metadata `order[0]` = `3333…`, reopen order Bob, Ann; delete ok, cache 2, `.player` and `.shipworld` gone; second delete false; reopen 2 | matches |
| `P4u ship world chunks use the world chunk layout` | metadata + tile chunk (`rock`) into `<stem>.shipworld`; update to tile `dirt` only; empty diff; missing ship | chunk file `…/<stem>.shipworld/chunks/00.chk`; load 2 chunks matching the stored bytes; update leaves 1 chunk `dirt` and drops the metadata chunk; empty diff ok; missing → 0 chunks | matches |
| `P4u universe settings, temp index and client context quarantine bad files` | settings uuid `aabb…`, flag `beamdown`, time 1234.5; garbage `universe.dat`; stale version 0 `universe.dat`; absent file; temp index 2 entries; garbage index; context for `5555…`; other uuid `6666…`; garbage context; fixed `now_ms` per case | load 1234.5 + uuid; garbage → `None` + `universe.dat.1700000000000.fail`, original gone; version 0 → `None` + `.1700000000001.fail`; absent → `None` with no new fail file; index round-trips `(InstanceWorldId:abc, 10, 20)`, `(InstanceWorldId:inst-1, 300, 400)`; garbage → `None` + `.fail`; context equals the saved object; other uuid `None` with no file; garbage context → `None` + `.1700000000007.fail` | matches |
| `P4u storage index classifies player, ship, world and mod saves` | 17 name samples + a temp universe dir with 6 files | kinds: player/ship/world×4/mod×1/settings/catalog/tempindex/lock/context/metadata/backup/temp/other; index sorted `1_2_3.system` world, `deadbeef.clientcontext` context, `modid.json` mod, `notes.txt` other, `unique-abc.world` world, `universe.dat` settings | matches |

## Commands (probe `/tmp/midori/p4b2/probe/`, lock wrapper, compiler 0.0.30)

Probe layout: `package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from `D:/Projects/BloodStarBound/BloodBound`,
`probe.blood` = `main.blood` (165 646 lines) + `impl1.blood` + `tests1.blood`.

```bash
cd /tmp/midori/p4b2/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
bash $B "$C" check probe.blood
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy \
  bash $B "$C" test --engine native probe.blood -k 'bloodbound.P4u'
bun D:/Projects/BloodStarBound/BloodBound/scripts/check-comments.mjs \
  C:/Users/freska/AppData/Local/Temp/midori/p4b2/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p4b2/parts/tests1.blood
bun D:/Projects/BloodStarBound/BloodBound/scripts/playable.mjs parts \
  C:/Users/freska/AppData/Local/Temp/midori/p4b2/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p4b2/parts/tests1.blood
grep -cE 'p4u_|P4u' D:/Projects/BloodStarBound/BloodBound/main.blood
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` (15.9 s) |
| targeted `bloodbound.P4u` | `listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` (33.3 s) |
| collisions `p4u_\|P4u` in `main.blood` | 0 |
| `check-comments.mjs` on both parts | 0 findings (exit 0) |
| `playable.mjs parts` | ok / ok |
| temp leftover after the run (`/tmp/bloodbound-p4u-*`) | none |

No full suite, no lint, no release build (ORC runs them on integration). Tests are silent: no window, no audio,
no socket; every file is written under `std.sys.temp_dir()/bloodbound-p4u-*` and removed at the end.

## Deferred / Injected / Divergence

- **Injected**: the versioning database is a `VDb` value passed by the caller (`vdb_new` current versions:
  `PlayerEntity` 1, `UniverseSettings` 1, `TempWorldIndex` 3, `ClientContext` 1 in the tests); `outcomes` is the
  update-script table of `vdb_load`; the storage root and directory names (`player`, `universe`, `modstorage`) are
  strings from the caller (`StarRoot::toStoragePath` is not modelled); the universe flag-action config is a JSON
  value passed to `p4u_universe_load_settings`; `now_ms` is an injected clock for the `.fail` suffix; the character
  content is the `Player::diskStore()` JSON supplied by the caller (no `EntityFactory::diskLoadEntity`).
- **Deferred**: `EntityFactory::diskLoadEntity` validation loop (`StarPlayerStorage.cpp:56-79`) and
  `EntityFactory::loadVersionedJson` Lua updates; `loadPlayer` (in-memory Player entity), `playerUuidAt`,
  `playerUuidByName` (exact-one-match rule), `Text::stripEscapeCodes` in the name filter; `backupCycle` and
  `playerBackupFileCount` backups; `deletePlayer` backups (`backup/<uuid>.player.bakN`); `universe.chunks`
  (CelestialMasterDatabase BTree), `universe.lock` acquisition, `tempworlds.index` unindexed-file cleanup
  (`StarUniverseServer.cpp:1737-1748`), `custom_<id>.world` client-side files (`StarUniverseClient.cpp:840`);
  `m_inventory->store()`/`load` binding into `pinv_*` (E221d Deferred — the inventory is read as opaque JSON with
  a key count); `setMetadata`/`getMetadata`; `File::rename` on a world entry, `shipworld` quarantine on a failed
  load (`StarPlayerStorage.cpp:248-255`); `ShipUpgrades`-style field validation.
- **Divergence**: `p4u_store_save` returns `(store, ok)` where the original throws on a write failure; the cache is
  updated before the write exactly like the original, so the next equal save is skipped and the old file stays
  until the content changes; an invalid `order` entry in `metadata` is skipped instead of aborting the whole
  `order` block; the player directory is created with `make_dir_all` (original `File::makeDirectory`); the ship
  world is a `p4s_*` chunk directory instead of one BTree DB file; `p4u_kind_of("*.new")` reports the overwrite
  temp sibling as `temp`; the metadata file is compact JSON (`Value.encode`).

## Next step

ORC: append `impl1.blood` then `tests1.blood` to `main.blood`, run the full gate (check, full test suite, lint,
release, preview, check-comments), commit. Then P4b-3 (restart-and-return scenario in the harness) can drive
`p4u_store_save` + `p4u_store_close` on exit and `p4u_store_open` + `p4u_store_views` on the next launch.
