# E222-T1 — midori-comments (BLOO-20) — r1

**Verdict: ACCEPT (comment-only pass, behaviour unchanged).** Comment clean-up of the e222a sandbox drafts (Projectile value core); code, tests, signatures and logic untouched.

## Read
- Skill: ~/.capy/drive/user-hoshino-takanashi/skills/no-comments/SKILL.md
- AGENTS.md; docs/WORKFLOW.md §3, §7, §10; coord/status-board.md
- Drafts: /tmp/midori/e222a/parts/impl1.blood, tests1.blood
- Cleaned: /tmp/midori/comments/e222a/parts/impl1.blood, tests1.blood; diffs in /tmp/midori/comments/e222a/diffs/

## Comment classification rule applied
- KEEP: provenance citations of the read-only original (`file:line`, or the draft's in-file abbreviation like `cpp:794-801`, `M:197-200`, `S:607-618`, `A:540-559`, `F:85-112`), Deferred/Injected/Divergence markers, external constraints (SDL3 constants, libpng geometry, format grammar), numeric vector derivations.
- KILL: decorative separator lines (`// =====`, `// ----`), pure section labels, one-word captions that only restate the next statement/assertion, and a caption already enforced by its own adjacent assertion.
- No commented-out code, no TODO, no Cyrillic lines exist in these drafts.

## Counts (comment lines before -> after)
| File | Lines before | Lines after | Comments before | Comments after | Deleted |
|---|---|---|---|---|---|
| e222a/impl1 | 1704 | 1699 | 53 | 48 | 5 |
| e222a/tests1 | 1187 | 1153 | 106 | 72 | 34 |
| **total** | | | 159 | 120 | **39** |

## Keeps with proof
Every remaining comment line carries at least one of: an original `file:line` / `Star*.cpp` / `Star*.hpp` citation, a report/vector reference, a Deferred/Injected/Divergence marker, an external-format fact (SDL3, libpng, fmt/fast_float/Dragonbox grammar, Lua VM key rules), or an independently computed vector derivation. Provenance stays because AGENTS.md requires every claim about the original to cite the file:line actually read.

## Encode offers / encodings
- Test comment "StringMap keys() is sorted (Map = std::map)" was already enforced by the adjacent assertion -> deleted as encoded by the existing test (encoded, 1 line).

## Unenforced constraints
- All constraints that remained in comments are provenance citations or Deferred markers; none is an enforceable invariant that the existing tests miss. Prefix uniqueness (new symbols vs main.blood) is enforced by ORC integration review, not by a Blood test.

## Gates evidence (identical to original)
- Command: `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" check|test --engine native <probe> -k 'E222a'`
- Probe: /tmp/midori/comments/pc/e222a/probe.blood (main.blood + cleaned parts) vs /tmp/midori/comments/orig/e222a (probe.blood = main.blood + original parts).
- Logs: /tmp/midori/comments/logs/{orig,cleaned2}-e222a.log

| Run | Result |
|---|---|
| orig | === check e222a orig |
| orig | ok: check |
| orig | === test e222a orig |
| orig | ok listed=0 picked=15 executed=15 passed=15 failed=0 skipped=0 refused=0 |
| cleaned2 | === check e222a cleaned |
| cleaned2 | ok: check |
| cleaned2 | === test e222a cleaned |
| cleaned2 | ok listed=0 picked=15 executed=15 passed=15 failed=0 skipped=0 refused=0 |

## Deferred / risks
- None. Only `//` comment lines were removed; no code, string, test name or assertion changed. The diff is deletions only (no modified lines).

## Next step
- ORC applies /tmp/midori/comments/e222a/diffs/*.diff to the drafts (or takes the cleaned parts from /tmp/midori/comments/e222a/parts/).
