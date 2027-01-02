# P5a-2 — midori-ver-drafts — r3 on main (`d7dd168`)

**Verdict: ACCEPT.** The integrated block at `d7dd168` is byte-identical to the r3 parts I checked as a draft, and the committed blob passes every gate on main: `check` ok, `bloodbound.P5a2` 2/2 plus `P5a1` 3/3, full suite **799/799** (92.2 s solo), and the repo `bloodbound.exe --mods-plan --clean` finishes in seconds with the known `assets.parseJson` error of the OpenStarbound postLoad script.

## State verified

- Repo HEAD `d7dd168` (`fix: P5a-2 host ops without per-call index clones (mods plan 6m30s to 3s)`), parent `ac43d55`.
- `git show d7dd168:main.blood` LF = 173,422 lines, SHA-256 `1573ab0e24bf5c7775fd7e3b0a456201af20e472dfad3501190d185367dc6938` (ORC reported the CRLF hash `58d54c7d…`).
- `main.blood:172400-173422` (1,023 lines) equals `parts/impl1.blood` (873) + `parts/tests1.blood` (150) byte for byte (`diff --strip-trailing-cr` exit 0). Only `main.blood` changed in the commit (plus coord/wiki/docs).
- Probe `/tmp/midori/ver-drafts/r4/probe_p5a2m/probe.blood` = the committed blob, one `.blood` at the root.

## Commands (`SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, compiler 0.0.30)

| Command | Result |
|---|---|
| `blood check probe.blood` (committed blob) | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P5a2 ' -k 'bloodbound.P5a1'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| full suite `test --engine native probe.blood` (solo) | `ok listed=0 picked=799 executed=799 passed=799 failed=0 skipped=0 refused=0`, 92.2 s |
| `./bloodbound.exe --mods-plan --clean` (repo exe, built 19:24) | exit 0, whole process 4.3 s wall; output: `[0] base (50387 entries) …packed.pak`, `[1] opensb_base (directory) ../OpenStarbound/assets/opensb`, `run postLoad from ../OpenStarbound/assets/opensb (1 scripts)`, `/scripts/opensb/assets/postload.lua error line=63 [string "/scripts/opensb/assets/postload.lua"]:63: attempt to call a nil value (field 'parseJson')`, `lua_error Exception while running postLoad scripts from asset source '../OpenStarbound/assets/opensb': …`, `BloodBound: mods plan ok sources=2 calls=1 scripts=1 errors=1 exit=0` |

The live output matches the ORC note and the P5a-1 plan wording. The `assets.parseJson` field is the next missing op (not in the P5a-2 scope); the plan reports it as one script error and keeps `ok`.

## Read: r3 change (unchanged from the draft check, `P5a2--midori-ver-drafts--r3.md`)

- `p5a2_base_exists` / `p5a2_base_read` replace `live_asset`/`live_exists` on the host-op paths: safe-path check first, then `assets.order` from the top, dir sources by `stat` + read, pak sources by `entries.lookup_str(lower(query))` span read with `read_exact_at` on `fd_raw` (256 MiB guard added).
- `LiveAssets` is passed by value through `p5a2_host_ops` → `p5a2_chunk_ok` → `p5a2_load_call` → `p5a2_group` → `p5a2_run` instead of `assets.clone()` per call; the `P5a2Mem` field clones are replaced by passing `gone`/`layers`/`current` directly; `p5a2_all_paths` uses a `seen` map.
- `assets.bytes` returns `lua53x_err("No such asset '<path>'")` itself for a failed base read — same text the delegated `lua53x_host` arm returned (`main.blood:137126-137129`).
- Parity: missing / unsafe path texts identical; two edge divergences only (an invalid highest-priority directory entry is skipped rather than reported; a pak read failure says `Cannot read SBAsset6 asset`).

## Notes (non-blocking)

- The 2.97 s / 5.06 s profiling numbers are ORC's measurements; my only measurement is the 4.3 s wall for `--mods-plan --clean` on the repo exe.
- `assets.parseJson` (and other `assets.*` fields the OpenStarbound postLoad script uses beyond these) remains for a later wave.
- Not re-run by me on main: lint, release build, preview, `check-comments`, `playable.mjs mods --matrix g1` (it was 7/7 and 8/8 on `a023ff3`; the r3 commit only touches the P5a-2 block).
