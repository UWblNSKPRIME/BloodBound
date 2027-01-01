# COMMENTS — midori-comments (BLOO-20) — Phase C — r1

**Verdict: ACCEPT (comment-only pass, behaviour unchanged).** Narrative comment sheets added after `d3a740c` (E218c, P1a-2, P1a-3/p13_*) cleaned in `main.blood` at HEAD `ee7b870` (sha256 `edf98d4f9e5481e5…`, 153,831 lines): 65 comment lines removed; `blood check` ok and full native suite `681/681 passed, failed=0` both before and after. Diff is in `/tmp/midori/comments3/p1a-comments.diff`.

## Read
- Skill: `~/.capy/drive/user-hoshino-takanashi/skills/no-comments/SKILL.md`; CREW.md comment policy (2027-01-01)
- `main.blood` snapshot: `/tmp/midori/comments3/main.snapshot.blood`
- New block ranges: E218c 151813–152335; P1a-2 152335–152343; P1a-3 152838–153831

## Changes (all comment-only)
| Lines (snapshot) | Before | After |
|---|---|---|
| 151813–151822 | 10-line E218c header with wiring catalogue | 1 provenance line (StarAssets.cpp:327-424…; StarPackedAssetSource.cpp:71-86…) |
| 151824–151826, 151829–151831, 151877–151878, 151890–151891, 151905–151907, 151996–151998 | 8 multi-line narrative blocks | 6 one-line provenance comments |
| 152061, 152127–152129, 152170–152171, 152200–152201, 152236–152237, 152270–152271, 152296–152297 | 7 E218c test narrative captions + title | deleted (restated the assertions) |
| 152335–152343 | P1a-2 9-line header (Policy / C ABI shim / Exit codes catalogue) | 1 provenance line (StarMainApplication_sdl.cpp:481-605,1343-1345; vendor/sdl3/sdl3_shim.c) |
| 152838–152850 | P1a-3 13-line header (Source of truth / Seam / Injected / Divergence / Deferred) | 1 provenance line (StarMainApplication_sdl.cpp:646-797,1074-1160,1362-1378; StarApplication.hpp:52-79) |
| 153357, 153524, 153541 | prose labels (`Model application input handler…`, `p13_frame_diff…`, `Renderer bridge…`) | deleted |
| 153556–153558 | P1a-3 tests 3-line header | 1 vector provenance line |
| 1551–1558 | legacy 8-line worklist rationale block | 1-line invariant note (cit-free prose block flagged by new rule) |
| 131880, 138045, 144712 | legacy `// Source of truth:` | `// Original:` (same provenance, keyword rule) |

Counts: comment lines 9,930 → 9,865 (−65 = 48 removed by shortening 11 blocks + 17 deleted in 10 blocks). Code, strings and tests untouched; no non-comment line changed.

## Enhanced scanner: `scripts/check-comments.mjs`
New rules added on top of `separator / commented-out-code / label / restatement`:
- `narrative-keyword` — any comment line matching `Policy:`, `Exit codes:`, `C ABI shim:`, `Wiring applied:`, `Source of truth:` (header-sheet catalogues).
- `narrative-block` — a maximal run of ≥4 consecutive comment-only lines with ≥3 prose sentences (≥9 words ending `.`/`,`) and no `file:line` citation in the block.

Files (PROPOSED — ORC copies into repo, since only ORC writes `scripts/`):
- `/tmp/midori/comments3/scripts/check-comments.mjs` (+ diff `scripts/check-comments.mjs.diff`)
- `/tmp/midori/comments3/scripts/check-comments.test.mjs` (+ diff `scripts/check-comments.test.mjs.diff`), 8/8 tests pass (`bun test`), fixtures use the real P1a-2 policy/exit-code sheet and a real E218c test paragraph, plus a kept single provenance line.

Evidence:
- on snapshot `main.snapshot.blood`: 1 `narrative-block` (line 1551) + 8 `narrative-keyword` (legacy Source-of-truth ×3, P1a-2 ×3, P1a-3 ×1, …), exit 1;
- on `main.cleaned.blood`: **0 findings, exit 0**.

## Verification
| Run | Result |
|---|---|
| `blood check` before | `ok: check` |
| full test before | `ok picked=681 executed=681 passed=681 failed=0` |
| `blood check` after | `ok: check` |
| full test after | `ok picked=681 executed=681 passed=681 failed=0` |
| `bun scripts/check-comments.mjs main.cleaned.blood` | 0 findings, exit 0 |
| `bun test check-comments.test.mjs` | 8 pass, 0 fail |

Commands: wrapper `blood-run.sh` with `/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe`; probe `/tmp/midori/comments3/probe/` (package.blood, workspace.blood, pkg/, vendor/, one probe.blood). Logs: `/tmp/midori/comments3/logs-before.txt`, `logs-after.txt`.

## Deferred / risks
- Diffs are snapshot-relative (HEAD ee7b870, sha256 edf98d4f…); if `main.blood` moved, re-anchor by comment text.
- Functional limits of heuristics: prose blocks that carry at least one `file:line` citation and no keyword marker are not flagged; single-sentence prose comments on their own line are allowed by policy; test-caption comments with numeric vectors stay (they document independent vectors).
- Legacy narrative blocks that predate this pass and carry citations remain; new rules do not flag them.

## Next step
- ORC applies `/tmp/midori/comments3/p1a-comments.diff` to `main.blood`, replaces `scripts/check-comments.mjs` and `scripts/check-comments.test.mjs` with the versions under `/tmp/midori/comments3/scripts/`, then runs `bun scripts/check-comments.mjs main.blood` (expect 0) and the gates.
