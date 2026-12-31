# E218-T1 (E218 r2) — midori-ver-drafts — r3

**Verdict: ACCEPT (spot-verify).** E218 r2 (`88e229f`) is integrated code-identical to the draft I verified in `E218-T1--midori-ver-drafts--r1.md`, and its 18 tests pass on the tag `v0.1.0` snapshot.

## State verified

- Commit `88e229f`: `main.blood` blob SHA-256 `4df9df688041f169fc5621478080f655742a290a7711f3eae544a981ec97e872`, 136,090 lines.
- E218 r2 block: lines `134587..136090` (1,504 lines) — `apng_decode` `134627`, `pakh_open` `134813`, `wsd_scan_entries` `134924`, `wsd_dir_ignored` `135029`, `pord_add_source` `135178`; the file ends at the last E218 test.
- Same block position in the tag `cb1b14f` blob (E216f was appended after it at `136092`).
- Draft: `/tmp/midori/e218/parts/impl1.blood` (911 lines, SHA-256 `f1bcae22…6894`) + `tests1.blood` (600 lines, SHA-256 `d46ecb01…4711`) — the exact files verified in round 1.
- Diff: non-comment code lines 1,443 = 1,443 identical in both `88e229f` and `cb1b14f`.

## What r1 already proved (still holds for this code)

My own 13 interlaced PNG vectors from an independent Adam7 encoder/PIL 12.3 cross-check matched `apng_decode` byte-for-byte; pak descriptor lifetime (open fd survives path replacement), directory index, root/workshop ordering, `addSource` patch suffix order and load-script phases were reviewed against `base/StarImage.cpp:25-119`, `base/StarPackedAssetSource.cpp`, `base/StarDirectoryAssetSource.cpp`, `base/StarAssets.cpp`, `game/StarRoot.cpp:603-745`, `client/StarClientApplication.cpp:866-886`.

## Spot checks this round

| Item | Original | Blood | Result |
|---|---|---|---|
| Directory metadata ignore | `base/StarDirectoryAssetSource.cpp:26-27,74-80`: patterns `^/_metadata$`, `^/\.metadata$` passed to `String::regexMatch(pattern, false, false)` — `core/StarString.cpp:727-735` sets `case_sensitive=false`, `full=false` | `wsd_dir_ignored` `135029-135031` CI equality against `/_metadata`, `/.metadata` | Equivalent because the patterns are anchored; case-insensitive confirmed |
| PNG error texts | `core/StarImage.cpp:29-30,51-54` (`File {} is not a png image!`, `Internal error reading png.`) | `apng_decode` `134627` | Exact in tests |
| Tests on the tag snapshot | — | 18 `bloodbound.E218` tests | 18/18 pass (inside the 42/42 run) |

Two notes, neither blocking:

- A directory literally named `/_metadata` is skipped by `wsd_dir_index_build` (`135038`), whereas the original recurses into it and filters only the file paths; only reachable if a directory path is fed as a relative path, which the current callers do not do.
- E218's `pord_apply_json` calls the old `live_lua53_patch` (`135298`). That is correct for the tag; after ORC lands the E216f wiring (old name delegates to `live_lua53_patch_v2`), the E218 patch path picks up the parity fixes without an E218 change. See `E216-T1--midori-ver-drafts--r3.md`.

## Commands

Probe `/tmp/midori/ver-drafts/r4/probe_cb1/` = committed tag `main.blood` + package files.

| Command | Result |
|---|---|
| `check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E220h' -k 'bloodbound.E216f' -k 'bloodbound.E218'` | `picked=42 executed=42 passed=42 failed=0` (E218 18/18) |

## Next step

No change requested for E218 r2.
