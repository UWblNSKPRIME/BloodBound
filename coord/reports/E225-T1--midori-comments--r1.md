# E225-T1 — midori-comments (BLOO-20) — r1

**Verdict: ACCEPT (comment-only pass, behaviour unchanged).** Comment clean-up of the e225a sandbox drafts (render command value model + headless recording renderer); code, tests, signatures and logic untouched.

## Read
- Skill: ~/.capy/drive/user-hoshino-takanashi/skills/no-comments/SKILL.md
- AGENTS.md; docs/WORKFLOW.md §3, §7, §10; coord/status-board.md
- Drafts: /tmp/midori/e225a/parts/impl1.blood, tests1.blood
- Cleaned: /tmp/midori/comments/e225a/parts/impl1.blood, tests1.blood; diffs in /tmp/midori/comments/e225a/diffs/

## Comment classification rule applied
- KEEP: provenance citations of the read-only original (`file:line`, or the draft's in-file abbreviation like `cpp:794-801`, `M:197-200`, `S:607-618`, `A:540-559`, `F:85-112`), Deferred/Injected/Divergence markers, external constraints (SDL3 constants, libpng geometry, format grammar), numeric vector derivations.
- KILL: decorative separator lines (`// =====`, `// ----`), pure section labels, one-word captions that only restate the next statement/assertion, and a caption already enforced by its own adjacent assertion.
- No commented-out code, no TODO, no Cyrillic lines exist in these drafts.

## Counts (comment lines before -> after)
| File | Lines before | Lines after | Comments before | Comments after | Deleted |
|---|---|---|---|---|---|
| e225a/impl1 | 752 | 752 | 79 | 79 | 0 |
| e225a/tests1 | 429 | 429 | 35 | 35 | 0 |
| **total** | | | 114 | 114 | **0** |

## Keeps with proof
Every remaining comment line carries at least one of: an original `file:line` / `Star*.cpp` / `Star*.hpp` citation, a report/vector reference, a Deferred/Injected/Divergence marker, an external-format fact (SDL3, libpng, fmt/fast_float/Dragonbox grammar, Lua VM key rules), or an independently computed vector derivation. Provenance stays because AGENTS.md requires every claim about the original to cite the file:line actually read.

## Encode offers / encodings
- None: the deleted lines were labels/separators; remaining comments are provenance or derivations that cannot be stated as a type/test cheaper than they already are.

## Unenforced constraints
- All constraints that remained in comments are provenance citations or Deferred markers; none is an enforceable invariant that the existing tests miss. Prefix uniqueness (new symbols vs main.blood) is enforced by ORC integration review, not by a Blood test.

## Gates evidence (identical to original)
- Command: `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" check|test --engine native <probe> -k 'E225a'`
- Probe: /tmp/midori/comments/pc/e225a/probe.blood (main.blood + cleaned parts) vs /tmp/midori/comments/orig/e225a (probe.blood = main.blood + original parts).
- Logs: /tmp/midori/comments/logs/{orig,cleaned2}-e225a.log

| Run | Result |
|---|---|
| orig | === check e225a orig |
| orig | ok: check |
| orig | === test e225a orig |
| orig | ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0 |
| cleaned2 | === check e225a cleaned |
| cleaned2 | ok: check |
| cleaned2 | === test e225a cleaned |
| cleaned2 | ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0 |

## Deferred / risks
- None. Only `//` comment lines were removed; no code, string, test name or assertion changed. The diff is deletions only (no modified lines).

## Next step
- ORC applies /tmp/midori/comments/e225a/diffs/*.diff to the drafts (or takes the cleaned parts from /tmp/midori/comments/e225a/parts/).
