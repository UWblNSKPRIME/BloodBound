# E216-T1 — midori-comments (BLOO-20) — r1

**Verdict: ACCEPT (comment-only pass, behaviour unchanged).** Comment clean-up of the e216f sandbox drafts (Lua 5.3.6 C FFI runtime parity fixes); code, tests, signatures and logic untouched.

## Read
- Skill: ~/.capy/drive/user-hoshino-takanashi/skills/no-comments/SKILL.md
- AGENTS.md; docs/WORKFLOW.md §3, §7, §10; coord/status-board.md
- Drafts: /tmp/midori/e216f/parts/impl1.blood, tests1.blood
- Cleaned: /tmp/midori/comments/e216f/parts/impl1.blood, tests1.blood; diffs in /tmp/midori/comments/e216f/diffs/

## Comment classification rule applied
- KEEP: provenance citations of the read-only original (`file:line`, or the draft's in-file abbreviation like `cpp:794-801`, `M:197-200`, `S:607-618`, `A:540-559`, `F:85-112`), Deferred/Injected/Divergence markers, external constraints (SDL3 constants, libpng geometry, format grammar), numeric vector derivations.
- KILL: decorative separator lines (`// =====`, `// ----`), pure section labels, one-word captions that only restate the next statement/assertion, and a caption already enforced by its own adjacent assertion.
- No commented-out code, no TODO, no Cyrillic lines exist in these drafts.

## Counts (comment lines before -> after)
| File | Lines before | Lines after | Comments before | Comments after | Deleted |
|---|---|---|---|---|---|
| e216f/impl1 | 1995 | 1995 | 41 | 41 | 0 |
| e216f/tests1 | 139 | 139 | 0 | 0 | 0 |
| **total** | | | 41 | 41 | **0** |

## Keeps with proof
Every remaining comment line carries at least one of: an original `file:line` / `Star*.cpp` / `Star*.hpp` citation, a report/vector reference, a Deferred/Injected/Divergence marker, an external-format fact (SDL3, libpng, fmt/fast_float/Dragonbox grammar, Lua VM key rules), or an independently computed vector derivation. Provenance stays because AGENTS.md requires every claim about the original to cite the file:line actually read.

## Encode offers / encodings
- Comment "All names are new (prefix lua53x_ / live_*_v2 / Lua53X*) so main.blood stays untouched until ORC integrates" (impl1:23-24): a name-collision check could be a script/lint comparing identifiers against main.blood; not cheap inside Blood test scope. Reported open, comment kept.
- Comment citing main.blood:38960 for rs_add_entropy is stale: the function is at main.blood:38962 now. Flagged, not fixed.

## Unenforced constraints
- All constraints that remained in comments are provenance citations or Deferred markers; none is an enforceable invariant that the existing tests miss. Prefix uniqueness (new symbols vs main.blood) is enforced by ORC integration review, not by a Blood test.

## Gates evidence (identical to original)
- Command: `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" check|test --engine native <probe> -k 'E216f'`
- Probe: /tmp/midori/comments/pc/e216f/probe.blood (main.blood + cleaned parts) vs /tmp/midori/comments/orig/e216f (probe.blood = main.blood + original parts).
- Logs: /tmp/midori/comments/logs/{orig,cleaned2}-e216f.log

| Run | Result |
|---|---|
| orig | === check e216f orig |
| orig | ok: check |
| orig | === test e216f orig |
| orig | ok listed=0 picked=6 executed=6 passed=6 failed=0 skipped=0 refused=0 |
| cleaned2 | === check e216f cleaned |
| cleaned2 | ok: check |
| cleaned2 | === test e216f cleaned |
| cleaned2 | ok listed=0 picked=6 executed=6 passed=6 failed=0 skipped=0 refused=0 |

## Deferred / risks
- None. Only `//` comment lines were removed; no code, string, test name or assertion changed. The diff is deletions only (no modified lines).

## Next step
- ORC applies /tmp/midori/comments/e216f/diffs/*.diff to the drafts (or takes the cleaned parts from /tmp/midori/comments/e216f/parts/).
