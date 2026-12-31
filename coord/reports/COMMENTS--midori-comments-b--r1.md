# COMMENTS — midori-comments (BLOO-20) — Phase B — r1

**Verdict: ACCEPT (comment-only pass, behaviour unchanged).** Full `main.blood` comment audit at snapshot HEAD `e33a929` (working tree, sha256 `2b80d28918906ac835aa…`, 152,096 lines): 256 comment lines deleted and 1 stale line reference fixed; `blood check` ok and full native suite `665/665 passed, failed=0` both before and after. Diffs are deletion-only plus one comment-text fix; ORC applies them.

## Read
- Skill: `~/.capy/drive/user-hoshino-takanashi/skills/no-comments/SKILL.md`
- AGENTS.md; docs/WORKFLOW.md §3, §7, §10
- `main.blood` snapshot: `/tmp/midori/comments2/main.snapshot.blood` (copy of the shared checkout's working tree; note `main.blood` was still uncommitted-modified by ORC at snapshot time, `git status` showed ` M main.blood`)
- Comment counts: 10,102 → 9,846 comment lines (-256 = -2.5%).

## Policy applied
- KEEP: provenance citations (`file:line`, `Star*.cpp/.hpp`, `main.blood:N`), `Deferred`/`Injected`/`Divergence` markers, external constraints (SDL, libpng, fmt, fast_float, Lua VM), numeric vector derivations.
- KILL: decorative separator lines, commented-out code, one-word/short label comments that only restate the next statement, empty `//` lines.

## Chunks (newest first, 10,000-line windows)
| Chunk | Lines | Deletions | Diff |
|---|---|---|---|
| 01 | 150001–152096 | 0 | `/tmp/midori/comments2/chunks/chunk01.diff` (empty) |
| 02 | 140001–150000 | 8 | chunk02.diff |
| 03 | 130001–140000 | 10 | chunk03.diff |
| 04 | 120001–130000 | 2 | chunk04.diff |
| 05 | 110001–120000 | 70 | chunk05.diff |
| 06 | 100001–110000 | 8 | chunk06.diff |
| 07 | 90001–100000 | 58 | chunk07.diff |
| 08 | 80001–90000 | 6 | chunk08.diff |
| 09 | 70001–80000 | 16 | chunk09.diff |
| 10 | 60001–70000 | 2 | chunk10.diff |
| 11 | 50001–60000 | 38 | chunk11.diff |
| 12 | 40001–50000 | 0 | chunk12.diff (empty) |
| 13 | 30001–40000 | 3 | chunk13.diff |
| 14 | 20001–30000 | 19 | chunk14.diff |
| 15 | 10001–20000 | 8 | chunk15.diff |
| 16 | 1–10000 | 0 | chunk16.diff (empty) |
| **total** | | **256** (+1 line-reference fix) | |

All chunk diffs sit next to a cleaned copy: `/tmp/midori/comments2/main.cleaned.blood`, deletion line list `/tmp/midori/comments2/deletions.txt` (original snapshot line numbers).

## Deletion breakdown
- 248 one-word/short label comments (e.g. `// uninit`, `// errors`, `// toJson after mutations`, `// DamageRequest JSON`).
- 4 separator lines (`// ====…`, lines 80073, 80075, 80756, 80758).
- 2 empty `//` lines (135557, 135572).
- 1 commented-out code line: 76723 `//   return jsonMerge(base.query(key, Null), value);`.
- 1 stale reference fixed (Phase A flag): 135600 `main.blood:38960` → `main.blood:38962` for `rs_add_entropy` (now at 38962; comment only, behaviour unchanged).

## Verification (identical before/after)
| Run | Command | Result |
|---|---|---|
| check before | `blood check probe.blood` on snapshot | `ok: check` |
| full test before | `blood test --engine native probe.blood` | `ok picked=665 executed=665 passed=665 failed=0` |
| check after | `blood check probe.blood` on `main.cleaned.blood` | `ok: check` |
| full test after | `blood test --engine native probe.blood` | `ok picked=665 executed=665 passed=665 failed=0` |
| per-chunk cumulative checks | `blood check` after each chunk 01..16 | 16 × `ok: check` |

Wrapper used: `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" …` (current toolchain 0.0.28 per AGENTS.md). Probe: `/tmp/midori/comments2/probe/` (`package.blood`, `workspace.blood`, `pkg/`, `vendor/`, one `probe.blood`). Logs: `/tmp/midori/comments2/logs-before.txt`, `logs-after.txt`, `logs-chunks.txt`.

## Mechanical guard (future protection)
- Script: `/tmp/midori/comments2/scripts/check-comments.mjs` (bun, no deps). Flags `separator`, `commented-out-code`, `label`, `restatement`; prints `file:line: rule: text`; exit 1 on findings; `--json` supported.
- Tests/fixtures: `/tmp/midori/comments2/scripts/check-comments.test.mjs` — 5 tests using real main.blood examples incl. kept provenance (`StarProjectile.cpp:170-174`, `Deferred: E222b`, `V4: …`), 5/5 pass (`bun test`).
- Self-check on snapshot: 253 findings (248 label, 4 separator, 1 commented-out-code); on cleaned `main.blood`: 0 findings (exit 0).
- Integration for ORC: `/tmp/midori/comments2/scripts/check-workflow-comments.patch.md` — add `import { scanText }` and one `err("comments", …)` block to `scripts/check-workflow.mjs` section 10; pre-commit already runs the checker. Do not enable before this cleanup lands, or the gate will fail on the 253 findings.
- Patterns the heuristic cannot catch (left to review): prose comments that paraphrase a code block without being a bare label; vector-caption comments in tests that restate the expectation in words while carrying a number (kept by policy); a label wrapped inside a multi-line comment block; line-number citations that drift after edits (needs a symbol-resolution lint, see open work).

## no-prose (BLOO-45) exchange — things to encode in code rather than prose
- The comment policy sentence itself is now executable: `scripts/check-comments.mjs` (above).
- Doc claims that cite `main.blood:N` line numbers drift (this pass found one stale ref). Offer: a lint that resolves `main.blood:N` references in docs/wiki to the expected symbol name instead of trusting the number.
- AGENTS gate commands and paths are repeated across docs (WORKFLOW §5, verify skill); a single script (`doctor.sh`/gate script) could own the command list and docs link to it.

## Deferred / risks
- Snapshot-based diffs: if ORC's `main.blood` diverges from `2b80d289…`, apply by content (each deletion is a whole comment line).
- Full suite on `main.blood` needs `vendor/` in the probe dir and the 0.0.28 toolchain; a probe without `vendor/` refuses all native tests ("native link input is missing").
- Phase B only removed heuristic-safe categories; large-scale deletion of paraphrasing prose was deliberately not attempted without per-line judgement.

## Next step
- ORC applies the 13 non-empty chunk diffs (e.g. `patch -p0 < chunks/chunk05.diff`) to `main.blood`, runs `blood check` + full test, and if accepted adds `scripts/check-comments.mjs` + its test and the `check-workflow.mjs` hook.
