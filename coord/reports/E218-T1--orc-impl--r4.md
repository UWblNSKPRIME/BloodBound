# E218-T1 — orc-impl — r4 (re-delivered E218c compiles and passes its own tests, but regresses a full-suite timeout)

**Outcome: still not integrable.** The re-delivered draft (`/tmp/midori/e218c/parts`, report `E218-T1--midori-imp-e218c--r1.md`) now compiles cleanly after the six wiring edits from `make_probe.sh`, and `bloodbound.E218` is 22/22 on the current tree. But the full suite drops to 668/669: `bloodbound.E216f lua53x assets base methods and json pipeline` times out at 30 s (the test alone takes ~41 s wall with compile).

## Root cause

`live_json_v2` now delegates to `e218c_live_json`, which builds the pord registry through `e218c_live_pord_reg`. For a directory source, `e218c_live_patchlists` calls `e218c_live_dir_paths` → `wsd_dir_index_fs`, which walks the whole source tree. The E216f test builds a single directory source at `"."` (the repository root, 16 734 files) and calls `live_json_v2` several times, so each call re-walks the repo.

Before E218c the same call was a suffix loop over ten names; the cost has gone from ~0 to tens of seconds per call on a directory source.

## Gates observed on the wired tree

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| `bloodbound.E218` | 22/22 |
| full suite | 668/669 — the E216f timeout above |
| `blood lint main.blood` | 0 `: error lint` |
| release build | ok |
| preview `--workshop …` | `OK 102 sources`, exit 0 |
| `scripts/check-comments.mjs` | 0 findings |

## What the author needs to change

The directory listing must not be recomputed per `live_json` call:

- either carry the `.patchlist` set (or the whole `WsdDirIndex` listing) in `LiveAssets`/`LiveIndex`, filled once when the source is opened in `live_open`;
- or, if a per-call check stays, restrict it to the target's own directory chain instead of the whole tree, and only when the source metadata declares patchlists.

A regression test would be worth adding: a `.patchlist` in a directory source must still be picked up, and a `live_json` call on a directory source with >10k files must stay well under a second.

`main.blood` is left at the committed state (`d3a740c`, 151 839 lines, 665/665).
