# E218 deferred asset layer — PNG Adam7, pak descriptor lifetime, workshop/Root discovery, patch planner

Status: **implemented, awaiting independent verification** (ORC integration r1 2026-12-31). Draft by BLOO-8 (`E218-T1--midori-imp-e218--r1.md`), comment-cleaned by BLOO-20 (`E218-T1--midori-comments--r1.md`), draft-verified ACCEPT by BLOO-19 (`E218-T1--midori-ver-drafts--r1.md`). Report: `coord/reports/E218-T1--orc-impl--r1.md`.

Originals: `base/StarImage.cpp` (25-119), `base/StarPackedAssetSource.cpp` (71-86, 92-94, 96-167), `base/StarAssets.cpp` (149-150, 283-310, 327-424, 1114-1152, 1187-1222), `base/StarDirectoryAssetSource.cpp` (7-94), `game/StarRoot.cpp` (306-312, 389-395, 603-745), `client/StarClientApplication.cpp` (866-886).

## Line map (`main.blood`, 136 090 lines)

| Part | Code | Tests |
|---|---|---|
| `apng_*`/`ApngResult` PNG decode (Adam7 + format/limit errors) | `134587-134940` | 10 blocks `135714-136090` |
| `pakh_*`/`PakhIndex` pak descriptor lifetime | `134942-135010` | (in the 10 blocks) |
| `wsd_*`/`WsdDirIndex` workshop/Root discovery order, directory metadata blocking | `135012-135290` | (in the 10 blocks) |
| `pord_*`/`Pord*` patch registration, `.patchlist`, load planner | `135292-135712` | (in the 10 blocks) |

Draft range in the report probe: impl 116538-117448, tests 117449-118048 (snapshot `85b66d6c`).

## Semantics covered

- PNG decode including Adam7 (7 passes with libpng offsets/steps, unfilter per pass, palette→RGB, gray→RGB, tRNS→alpha, strip16 high byte, rows reversed bottom-up); format vs limit error classes distinct (`File {} is not a png image!`, `Internal error reading png.`, and port limits 64 MiB input, 32768 dimensions, 16777216 pixels).
- Pak descriptor survives path replacement; error and case collision handling (`StarPackedAssetSource.cpp:71-86,92-94,96-167`).
- Workshop/Root discovery order, directory metadata blocking, case rules, root order on disk (`StarRoot.cpp:603-745`, `StarDirectoryAssetSource.cpp:7-94`, `StarClientApplication.cpp:866-886`).
- Patch registration, patch order, `.patchlist`, `applyJsonPatches` order, load script phases, memory source (`StarAssets.cpp:327-424, 1187-1222`).

## Deferred

Wired in r2 (`coord/reports/E218-T1--orc-impl--r2.md`): `live_png` and `live_present` use `apng_decode`, and `live_args` builds the workshop source list with `wsd_collect`/`wsd_scan_dir` (listing byte-identical: 102 sources). Still open: `live_open`/`live_local` through `PakhIndex`, and `live_json` through the `pord_*` patch planner.

## Tests

10 blocks `bloodbound.E218 ...`: apng adam7 vectors match independent grids; apng format vs limit errors are distinct; pakh descriptor survives path replacement; pakh errors and case collision; wsd scan entries and workshop subscription order; wsd directory index blocks metadata and keeps case rules; wsd collect root order on disk; pord addSource patch order and patchlist; pord apply json order patchlist and lua; pord load script phases and memory source.

## Gates (ORC, 2026-12-31, r1)

| Gate | Result |
|---|---|
| `blood check main.blood` | `ok: check` |
| Targeted `-k 'bloodbound.E218'` | 18/18 passed |
| Full `blood test --engine native main.blood` | 591/591 passed |
| `blood lint main.blood` | 0 `: error lint`, 36 825 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 136 090 lines, SHA256 `7dff2e6b62a4fd710c67a381128006abc8de32592dd59018a1b699d3c134c0ac`.

## Verification

- Draft verification: `coord/reports/E218-T1--midori-ver-drafts--r1.md` (ACCEPT, 0 blockers).
- Independent wave verification: pending.
