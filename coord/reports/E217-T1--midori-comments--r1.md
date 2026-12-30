# E217-T1 — midori-comments (BLOO-20) — r1

**Verdict: ACCEPT (comment-only pass, behaviour unchanged).** Comment clean-up of the e217a sandbox drafts (Lua <-> Blood converters + LuaEntityContext surface); code, tests, signatures and logic untouched.

## Read
- Skill: ~/.capy/drive/user-hoshino-takanashi/skills/no-comments/SKILL.md
- AGENTS.md; docs/WORKFLOW.md §3, §7, §10; coord/status-board.md
- Drafts: /tmp/midori/e217a/parts/impl1.blood, tests1.blood
- Cleaned: /tmp/midori/comments/e217a/parts/impl1.blood, tests1.blood; diffs in /tmp/midori/comments/e217a/diffs/

## Comment classification rule applied
- KEEP: provenance citations of the read-only original (`file:line`, or the draft's in-file abbreviation like `cpp:794-801`, `M:197-200`, `S:607-618`, `A:540-559`, `F:85-112`), Deferred/Injected/Divergence markers, external constraints (SDL3 constants, libpng geometry, format grammar), numeric vector derivations.
- KILL: decorative separator lines (`// =====`, `// ----`), pure section labels, one-word captions that only restate the next statement/assertion, and a caption already enforced by its own adjacent assertion.
- No commented-out code, no TODO, no Cyrillic lines exist in these drafts.

## Counts (comment lines before -> after)
| File | Lines before | Lines after | Comments before | Comments after | Deleted |
|---|---|---|---|---|---|
| e217a/impl1 | 1889 | 1887 | 143 | 141 | 2 |
| e217a/tests1 | 649 | 645 | 68 | 64 | 4 |
| **total** | | | 211 | 205 | **6** |

## Keeps with proof
Every remaining comment line carries at least one of: an original `file:line` / `Star*.cpp` / `Star*.hpp` citation, a report/vector reference, a Deferred/Injected/Divergence marker, an external-format fact (SDL3, libpng, fmt/fast_float/Dragonbox grammar, Lua VM key rules), or an independently computed vector derivation. Provenance stays because AGENTS.md requires every claim about the original to cite the file:line actually read.

## Encode offers / encodings
- None: the deleted lines were labels/separators; remaining comments are provenance or derivations that cannot be stated as a type/test cheaper than they already are.

## Unenforced constraints
- All constraints that remained in comments are provenance citations or Deferred markers; none is an enforceable invariant that the existing tests miss. Prefix uniqueness (new symbols vs main.blood) is enforced by ORC integration review, not by a Blood test.

## Gates evidence (identical to original)
- Command: `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" check|test --engine native <probe> -k 'E217a'`
- Probe: /tmp/midori/comments/pc/e217a/probe.blood (main.blood + cleaned parts) vs /tmp/midori/comments/orig/e217a (probe.blood = main.blood + original parts).
- Logs: /tmp/midori/comments/logs/{orig,cleaned2}-e217a.log

| Run | Result |
|---|---|
| orig | === check e217a orig |
| orig | ok: check |
| orig | === test e217a orig |
| orig | ok listed=0 picked=8 executed=8 passed=8 failed=0 skipped=0 refused=0 |
| cleaned2 | === check e217a cleaned |
| cleaned2 | ok: check |
| cleaned2 | === test e217a cleaned |
| cleaned2 | ok listed=0 picked=8 executed=8 passed=8 failed=0 skipped=0 refused=0 |

## Deferred / risks
- None. Only `//` comment lines were removed; no code, string, test name or assertion changed. The diff is deletions only (no modified lines).

## Next step
- ORC applies /tmp/midori/comments/e217a/diffs/*.diff to the drafts (or takes the cleaned parts from /tmp/midori/comments/e217a/parts/).
