# E220-T1 — midori-comments (BLOO-20) — E220h r1

**Verdict: ACCEPT (comment-only pass, behaviour unchanged).** Comment cleanup of ORC's uncommitted E220h diff in main.blood (WsvServer/WclClient value model + tests).

## Read
- Working-tree diff: `git -C D:/Projects/BloodStarBound/BloodBound diff -- main.blood` (2,904 added lines, 221 added comment lines)
- Snapshot of main.blood used for the patch: /tmp/midori/comments/main.snapshot.blood

## Deletions (6 comment lines, all pure test labels)
- `    // load error`
- `    // read error`
- `    // missing client`
- `    // unknown id: no-op`
- `    // destroy missing id: no-op`
- `    // missing id: no-op`
All other added comments are provenance citations (StarWorldServer.cpp / StarWorldClient.cpp / StarEntity.cpp / StarMap.hpp ranges), Divergence/Deferred markers, or vector derivations and stay.

## Patch
- /tmp/midori/comments/main-e220h-comments.diff (unified diff against the snapshot; apply with `git apply` / `patch -p0`; hunk holds only the 6 deleted lines).

## Commands
| Command | Result |
|---|---|
| `git diff -- main.blood \| grep -c '\+' \| grep '//'` | 221 added comment lines |

## Deferred / risks
- main.blood is a live shared file; if ORC rewrote the file since the snapshot, re-anchor by content (each deletion is a whole-line exact match in the test blocks, lines > 117000).

## Next step
- ORC applies the diff with its next main.blood edit.
