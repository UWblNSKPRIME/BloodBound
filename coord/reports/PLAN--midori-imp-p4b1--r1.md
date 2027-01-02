# PLAN P4b-1 — midori-imp — r1 (world disk layer: layout, atomic write, versioned chunk read, exit save)

**Verdict: IMP patch proposal (sandbox parts + tests, no repo file touched besides this report).** Wave P4b-1 of
`coord/reports/PLAN--orc-p4--r1.md`: the M20b `WsStorage` value core is written to and read from real files under
the universe directory through `std.sys.Fs`; chunk files are versioned and replaced by temp + rename, a failed
write keeps the last confirmed chunk on disk, and the world is saved on exit and reopened on start.

## Read

- Original: `game/StarWorldStorage.cpp:17-29` (`getWorldChunksUpdate`), `31-42`
  (`applyWorldChunksUpdateToFile`), `44-51` (`getWorldChunksFromFile`), `52-66` (create-world ctor:
  `device->resize(0)`, `insert(metadataKey())`), `68-77` (open-existing ctor: metadata required),
  `95-101` (destructor: `unloadAll(true)`, `db.close()`), `538-548` (`writeTileSector`);
  `game/StarUniverseServer.cpp:1763-1771` (`tempWorldFile`), `2759` (`<id>.world`), `2836-2840`
  (`unique-<id>.world`), `2921-2925` (`custom_<id>.world`, `../` rejected); `game/StarCelestialCoordinate.cpp:129-131`
  (`filename()` = `id()` with `:` → `_`); `core/StarBTreeDatabase.cpp:119-124,322` (file magic `BTreeDB5`, foreign
  file rejected); `core/StarFile.hpp:89`, `core/StarFile.cpp:97-103`, `core/StarFile_unix.cpp:186-190`,
  `core/StarFile_windows.cpp:227-247` (`overwriteFileWithRename`: temp `.new` sibling, sync, close, rename over target;
  target keeps the old bytes when the write or the rename fails).
- Blood: `main.blood:25139-25325` (`WsSector`, `ws_tile_key` 25215, `ws_entity_key` 25216, `ws_metadata_key` 25214,
  `ws_unique_key` 25281, `ws_db_get` 25293, `ws_db_put` 25302, `ws_db_remove` 25317); `25431-25545` (`ws_tile_write`
  25431, `ws_tile_read` 25440, `ws_metadata_write` 25528, `ws_metadata_read` 25535); `25551-25645` (`WsStorage` 25551,
  `ws_with_chunks` 25558, `ws_new` 25630, `ws_open` 25637); `25831-26045` (`ws_load_to`, `ws_load_sector` 26093,
  `ws_unload_to` 25977); `26159` (`ws_unload_all`); `26282` (`ws_chunks_diff`).
- Wiki/reports: `wiki/m20b-world-storage.md`, `coord/reports/PLAN--orc-p4--r1.md`,
  `coord/reports/PLAN--midori-imp-p3b2--r1.md` (uses `ws_db_put`/`ws_tile_key`/`ws_tile_write`).

## What shipped

Parts written outside the repo tree (append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`):

- `/tmp/midori/p4b1/parts/impl1.blood` — 278 lines, prefix `p4s_` / `P4s*` / `P4S_*` (collisions in `main.blood`: 0).
- `/tmp/midori/p4b1/parts/tests1.blood` — 170 lines, 4 tests `bloodbound.P4s …` + 2 helpers.
- Probe: `main.blood` 164 496 lines + 278 + 170 = 164 944 lines (`/tmp/midori/p4b1/probe/`).

### File layout (universe directory)

| Item | Original | Blood |
|---|---|---|
| Universe root | `m_storageDirectory` holds `universe.dat`, `universe.chunks`, `tempworlds.index`, the world files (`StarUniverseServer.cpp:44,77,1723,2759`) | the caller passes the universe path; this layer names only the world entry below it |
| World stem | celestial `id().replace(":", "_")` + `.world` (`StarCelestialCoordinate.cpp:129-131`, `StarUniverseServer.cpp:2759`); `unique-<id>.world` (`:2840`); `custom_<id>.world` (`:2925`); `<id>.tempworld` (`:1763-1771`) | `p4s_world_stem(kind, id)` → `.Some(stem)` for `celestial` (`:` → `_`), `unique` (`unique-`), `custom` (`custom_`), `temp` (`<id>.tempworld`); `.None` on an unknown kind or an unsafe id |
| Unsafe ids | custom world throws on `../` and `..\` (`StarUniverseServer.cpp:2921-2922`) | `p4s_id_ok`: non-empty, not `.`/`..`, no `..`, only `[A-Za-z0-9._- ]` — applied to every kind before a path is built |
| World entry | one BTree DB file `<universe>/<stem>.world` (`StarUniverseServer.cpp:2759`) | `p4s_world_dir(universe, kind, id)` = `<universe>/<stem>.world` — a directory holding the chunk files |
| Chunk store | BTree DB key → value map (`ws_db_put/get/remove`) | `<world>/chunks/<hex key>.chk`, one file per chunk key; metadata key `[0]` → `00.chk`, tile key `[1, u16be x, u16be y]` → e.g. `0100010002.chk`, entity `02…`, unique `03…` (the existing `ws_*` key codecs, no second key format) |
| Chunk value | raw chunk value bytes (`ws_tile_write`, `ws_entity_write`, `ws_metadata_write`) | the same bytes verbatim inside a 4-byte envelope `'P' '4' 'S'` + u8 layout version (`P4S_VER = 1`); `world.chunks` round-trips byte-identical |

### Atomic write

- `p4s_write_atomic(path, bytes)`: writes `<path>.new` (the `overwriteFileWithRename` default suffix, `StarFile.hpp:89`),
  then `std.sys.Fs.rename(<path>.new, path)`; any IoError on either step removes the temp and returns `false` — the
  target file is never opened for writing, so its previous bytes are the last confirmed state.
- `p4s_write_chunk(world, key, value)` = ensure `<world>/chunks` + `p4s_write_atomic(chunk file, p4s_enc(value))`; a
  successful write leaves no `.new` sibling.

### Versioned chunk read

- Envelope decode `p4s_dec(data)` → `P4sChunk { kind, version, value }`:
  - fewer than 4 bytes or wrong magic → `Corrupt`;
  - `version != P4S_VER` → `Unsupported` with the version that was found (payload not interpreted);
  - `version == 1` → `Value` with the value bytes unchanged.
- `p4s_read_chunk(world, key)` maps a read IoError to `Missing`, else decodes.
- `p4s_load_chunks(world)` lists the chunk directory, skips files that are not `.chk`, have a non-hex / odd-length
  name, fail to read, are `Corrupt` or `Unsupported`, and returns `(valid chunks, skipped count)`.
  A damaged chunk is therefore absent from the loaded set, exactly as a missing BTree entry:
  `ws_load_to` (`main.blood:25860-25873`) loads the default sector when the tile chunk is absent.

### Save on exit and load on start

- `p4s_save_chunks(world, chunks)`: writes every chunk atomically, then removes every `.chk` file whose key is no
  longer in `chunks` (the in-memory BTree equivalent of `device->resize` + commit).
- `p4s_save_update(world, old_chunks, new_chunks)`: `ws_chunks_diff` (main.blood:26282) → `Some(v)` written,
  `None` removed; mirrors `applyWorldChunksUpdateToFile` (`StarWorldStorage.cpp:31-42`).
- `p4s_create_world(world, w, h, ttl_lo, ttl_hi, genq_ttl)`: `ws_new` (metadata chunk written) then
  `p4s_save_chunks`; mirrors the create-world ctor (`StarWorldStorage.cpp:52-66`).
- `p4s_open_world(world, ttl_lo, ttl_hi, genq_ttl)`: `p4s_load_world_chunks` → `ws_open`; `None` when no chunk
  loads or the metadata chunk is absent/broken, mirroring the open-existing ctor (`StarWorldStorage.cpp:68-77`)
  where `readWorldMetadata(*m_db.find(metadataKey()))` fails on a missing key.
- `p4s_exit_save(world, s)`: `ws_unload_all(s, true, 3)` (stores every loaded sector back into `chunks`, drops
  per-sector metadata; the destructor's `unloadAll(true)`, `StarWorldStorage.cpp:95-101`), then
  `p4s_save_chunks`; returns `(storage, ok)`.

## Independent recomputations (all in `parts/tests1.blood`, pure value + temp dir, no window/audio/socket)

| Test | Input | Expected | Blood actual |
|---|---|---|---|
| `P4s world layout maps universe ids to chunk directories` | `celestial "12:34:56:3:1"`, `unique "abc"`, `custom "my_world"`, `temp "abc"`, ids `"../evil"`, `""`, `"a/b"`, `"a\\b"`, kind `"other"`; universe `U:/profile/universe`; tile key (1,2), entity key (300,2), unique key `"furniture"` | stems `12_34_56_3_1`, `unique-abc`, `custom_my_world`, `abc.tempworld`, `.None` for the four bad inputs; `U:/profile/universe/12_34_56_3_1.world/chunks/00.chk`; `0100010002.chk`; entity hex `02012c0002`; unique key hex round-trips | matches (exact strings) |
| `P4s atomic chunk write keeps the last confirmed state on failure` | world 64×32, tile chunk (1,2) written v1 `rock`, v2 `dirt`; then a directory placed at `<chunk>.new`, write v3 `sand`; then unblocked, write v3 | v1 read back (`Value`, version 1, bytes equal), no `.new` sibling; v2 replaces v1 in place; blocked write returns `false` and read still returns v2; after removing the block v3 is stored | matches |
| `P4s chunk reader rejects unknown versions and damaged files` | envelope of `rock`; version byte patched to 2; magic patched to `X`; first 3 bytes only; empty; on disk: unknown version file, bad magic file, missing key; chunks dir with corrupt tile + good metadata + good entity + `zz.chk` + `abc.chk` | encode adds exactly 4 bytes; version 2 → `Unsupported` with version 2 and empty value; short/bad magic/empty → `Corrupt`; disk reads the same; missing → `Missing`; `p4s_load_chunks` returns 2 chunks and skipped 3 | matches |
| `P4s save on exit restores the world on load` | world 64×64 created by `p4s_create_world`; tile chunk sector (0,0) `rock`, entity chunk sector (0,1) with `chest1` at (40,35) persist; save all; open; update (tile `dirt`, entity chunk removed) via `p4s_save_update`; open; `ws_load_sector` sector (0,0); `p4s_exit_save`; open | open: w/h 64/64, 3 chunks, tile bytes equal, entity decodes to `chest1` persist at x 40.0; after update: entity file gone, open gives 2 chunks, tile `dirt`; after `ws_load_sector` tiles present; exit save: tiles/metas emptied, saved; final open: tile chunk decodes to generation 4 and payload `dirt` | matches |

## Commands (probe `/tmp/midori/p4b1/probe/`, lock wrapper, compiler 0.0.30)

Probe layout: `package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from `D:/Projects/BloodStarBound/BloodBound`,
`probe.blood` = `main.blood` + `impl1.blood` + `tests1.blood`.

```bash
cd /tmp/midori/p4b1/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
bash $B "$C" check probe.blood
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy \
  bash $B "$C" test --engine native probe.blood -k 'bloodbound.P4s'
bun D:/Projects/BloodStarBound/BloodBound/scripts/check-comments.mjs \
  C:/Users/freska/AppData/Local/Temp/midori/p4b1/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p4b1/parts/tests1.blood
bun D:/Projects/BloodStarBound/BloodBound/scripts/playable.mjs parts \
  C:/Users/freska/AppData/Local/Temp/midori/p4b1/parts/impl1.blood \
  C:/Users/freska/AppData/Local/Temp/midori/p4b1/parts/tests1.blood
grep -cE 'p4s_|P4s|P4S_' D:/Projects/BloodStarBound/BloodBound/main.blood
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` |
| targeted `bloodbound.P4s` | `listed=0 picked=4 executed=4 passed=4 failed=0 skipped=0 refused=0` |
| collisions `p4s_\|P4s\|P4S_` in `main.blood` | 0 |
| `check-comments.mjs` on both parts | 0 findings (exit 0) |
| `playable.mjs parts` | ok / ok |
| temp leftover after the run (`/tmp/bloodbound-p4s-*`) | none |

No full suite, no lint, no release build (ORC runs them on integration). Tests are silent: no window, no audio,
no socket; every file is written under `std.sys.temp_dir()/<case>` and removed at the end of the test.

## Deferred / Injected / Divergence

- **Injected**: the universe path is a string supplied by the caller; the world file is a directory of chunk files
  instead of one BTree DB file (the plan's "chunk files"; the key/value bytes are the existing `ws_*` codecs and no
  second save format exists); metadata validity is whatever `ws_open` accepts.
- **Deferred**: world file quarantine on a failed open (`<file>.<epoch_ms>.fail`, `StarUniverseServer.cpp:2761-2767`),
  `tempworlds.index` and `universe.dat`, player/universe storage (P4b-2), the harness restart scenario (P4b-3),
  `world.chunks` incremental updates on the live world server, BTree block layout/compression, file locking
  (`universe.lock`), crash-durable fsync of the parent directory, timestamps.
- **Divergence**: the original commits a BTree DB in place; here each chunk is its own atomically replaced file, so a
  crash between two chunk writes can leave a mix of old and new chunks (per-file atomicity only — accepted by the
  plan's atomic-write rule); the chunk envelope adds a 4-byte magic + layout version not present in the DB file
  (the DB's own version marker is `BTreeDB5`, `StarBTreeDatabase.cpp:322`); the original `File::rename` on Windows
  swaps through a `.tmp` backup (`StarFile_windows.cpp:203-225`) while `std.sys.Fs.rename` is used directly;
  the original create-world ctor truncates the device first (`device->resize(0)`), here `p4s_create_world` overwrites
  the chunk files and drops stale ones through `p4s_save_chunks`.

## Next step

ORC: append `impl1.blood` then `tests1.blood` to `main.blood`, run the full gate (check, full test suite, lint,
release, preview, check-comments), commit. Then P4b-2 (player and universe storage) can build the character file and
the universe index beside this layout.
