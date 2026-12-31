# BloodBound workflow

How agents port OpenStarbound to Blood. Read `AGENTS.md` first; this file is the deep reference for roles, the wave loop, gates, verification and state invariants.

## 1. Purpose

Reproducibly port one OpenStarbound C++ module into Blood with proof of parity, never editing the original, and close it only after an independent `ACCEPT`.

- Input: task card `E###-T#` in `coord/tasks.json`, original sources, current `main.blood`, game/Workshop assets.
- Output: code and tests in `main.blood`, a wiki page, coord records, a rebuilt dashboard, commit(s) and push, and an independent verifier report with `ACCEPT`.

## 2. Paths

| What | Path |
|---|---|
| Workspace root | `D:\Projects\BloodStarBound` |
| Repository root (code, working directory) | `D:\Projects\BloodStarBound\BloodBound` |
| Original, read-only | `D:\Projects\BloodStarBound\OpenStarbound\source` |
| Main code | `BloodBound\main.blood` |
| Game assets | `D:\Steam\steamapps\common\Starbound\assets\packed.pak` |
| Workshop | `D:\Steam\steamapps\workshop\content\211820` |
| Reports | `BloodBound\coord\reports\` |
| Dashboard | `BloodBound\coord\dashboard\`, `http://localhost:7317` |
| Scratch / temp | `C:\Users\freska\AppData\Local\Temp\opencode\...` and `~/.capy/work/` |
| Blood compiler cache | `D:\Projects\BloodStarBound\.blood-cache` (outside git; never commit) |

## 3. Roles and write rights

| Role | Does | May write |
|---|---|---|
| **ORC** — orchestrator | assigns tasks, integrates code, runs gates, owns coord, commits and pushes | `main.blood`, `wiki/*`, `coord/*`, git |
| **RCN** — recon | reads the original, records the contract and edge cases | only its own report |
| **IMP** — implementation | writes code/tests in a sandbox or a parts file | its own report/parts; never the main checkout |
| **VER** — verifier | checks code against the original and recomputes vectors independently | only its own report |
| **DASH** | fixes/improves the dashboard | only `coord/dashboard/*` |

Hard rules:

1. One writer per file. `main.blood` is written by ORC only.
2. RCN/IMP/VER never run git and never edit other agents' files.
3. The implementation author cannot be the only verifier.
4. An undefined original symbol is never invented: it becomes `Deferred` or an explicitly documented injected seam.
5. `OpenStarbound/source` is never modified.
6. Other threads and agents may work in the same checkout: never revert their uncommitted changes; read `git status` before staging and stage only your files.

## 4. Tools and environment

- Shell: bash on Windows (Git Bash). Export the cache in every shell:
  `export BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-cache'` (the 0.0.28 toolchain uses its own cache `D:\Projects\BloodStarBound\.blood-0.0.28\cache`).
- Compiler: `"/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe"` (blood 0.0.28, experimental Windows build, switched 2026-12-31; isolated cache `D:\Projects\BloodStarBound\.blood-0.0.28\cache`; the previous 0.0.23 binary at `/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe` stays for reference. The PowerShell `blood` profile function is optional; direct calls work).
- Commands: `blood check main.blood`; `blood test --engine native main.blood -k '<prefix>'`; `blood test --engine native main.blood`; `blood lint main.blood`; `blood build --release --opt 2 -o bloodbound.exe`; `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820`.
- `blood lint` exits 1 when warnings exist. Count errors with `grep -c ': error lint' <log>`; the count must be 0.
- Never run two heavy `blood.exe` runs (`check`, `test`, `lint`, `build`) at the same time on this machine.
- Never install anything on `C:`; toolchain and cache live on `D:`.
- Scratch probe directory: exactly one `.blood` file at its root (`probe.blood`) plus `package.blood`, `workspace.blood` and `pkg/` copied from `BloodBound`. Otherwise the workspace picks up every `.blood` file and fails.
- Bun runs `coord/dashboard/build.mjs` and `scripts/check-workflow.mjs`; Python 3 is available for coord queries.
- Capy subagents: `tools.subagent.create` (up to 10 tasks per call), `tools.message.agent` (resume/reply), `tools.subagent.list`/`get`, `waitFor`. Read-only workers run on the shared machine; writers get a fresh machine. A `queued` subagent starts on its own; stop with `tools.subagent.stop`. A stopped subagent keeps its snapshot; resume it with the new snapshot hash.
- Subagent briefs must be self-contained: role, task id, snapshot `HEAD`/SHA256, allowed write paths, exact original `file:line`, independent vectors, report path, and the report format.

## 5. Task contract

Before starting, ORC checks:

- [ ] `coord/tasks.json` has a card with `id`, `deps`, `status`, `acceptance`, `artifacts`.
- [ ] Every `deps` entry is `done` or listed in `external_done`, or a Deferred contract is explicitly accepted.
- [ ] Exact original `file:line` ranges are known, not just file names.
- [ ] Previous module wiki and the latest reports for the task are read.
- [ ] `HEAD` is recorded; the working tree has no foreign uncommitted edits or temp files that would be mixed in.
- [ ] For VER, the agent is not the implementation author.

If something is missing, the task does not start: status `blocked` with `blocked_reason`.

## 6. The wave loop

### Step 1. Claim

ORC moves `todo -> claimed`, sets `owner/provider/model`, `heartbeat`, `updated_at`, and appends a `claim` row to `coord/action-log.jsonl`. The agent reads `AGENTS.md`, its card, the original and the relevant wiki, and confirms `agent_id`, role, plan and criteria.

### Step 2. Recon (when the contract is incomplete)

RCN reads the original, writes the behaviour (call order, defaults, error texts, types, overflow, RNG order), edge cases and independent vectors, and lists unportable dependencies as `Deferred/Injected`. Output: `coord/reports/<task>--<agent>--r1.md` with a "Read in original: file:lines" section.

### Step 3. Implementation

- Large waves split into disjoint parts by prefix (for example E220f: `mo_`, `stcv_`, `mvc_`/`amc_`, `mon_`; E220g: items/ToolUser, Humanoid/Species, Npc). Each IMP subagent writes `implN.blood` + `testsN.blood` under `%TEMP%/opencode/<wave>-orc/parts/` and probes in its own `subN/` directory.
- Blood allows forward references, so parts can call each other regardless of order; ORC integrates in dependency order and reconciles names.
- Keep the original semantics, including the non-obvious: JSON key order, required vs default/null, signed/unsigned and overflow, RNG draw order, exact error strings, original quirks (reproduce, do not "fix" silently).
- Missing subsystems get explicit injected seams, never hidden imitation.
- Tests cover normal path, errors, boundaries, round-trip, regressions, with independently computed vectors.
- Drafts are checked in a probe (`blood check probe.blood`, targeted tests) until green before ORC integration.

### Step 4. Integration (ORC only)

Find every called helper in `main.blood`, append the parts at the right place, remove temp files, and never copy an old sandbox over newer main content.

### Step 5. Gates

Run from `BloodBound` with the cache exported:

| Gate | Expectation |
|---|---|
| `blood check main.blood` | `ok: check` |
| Targeted tests `-k '<new prefix>'` | all new tests passed, `failed=0` |
| Full `blood test --engine native main.blood` | all tests passed; the count grows with modules (439/439 on the E220f snapshot; record the actual number) |
| `blood lint main.blood` | 0 lines with `: error lint`; warnings are allowed and exit 1 alone is not a blocker |
| `blood build --release --opt 2 -o bloodbound.exe` | `ok: built bloodbound.main -> bloodbound.exe`; record size and SHA256 (an unchanged SHA means DCE, not a failed build) |
| `./bloodbound.exe --workshop ...` | exit 0, `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png` |

Any red mandatory gate blocks the commit: save the log, the cause and the next step in the report/action log.

### Step 6. Commit code

`git add main.blood` and commit `<task> <rN>: <semantics and tests>`; push. No `push --force`, no `commit --amend` for published history, no temp files. The pre-commit hook runs the workflow checker (see §9).

### Step 7. Wiki, plan, coord, dashboard

1. Update `wiki/m##-<module>.md`: line map of `main.blood`, semantics with original references, deferred/injected, tests and vectors, verification section (verdicts, commits, gates).
2. Update the module line in `wiki/00-plan-modules.md`.
3. Update `coord/tasks.json`, `coord/agents.json`, `coord/status-board.md` and append to `coord/action-log.jsonl`.
4. Rebuild and validate the dashboard: `bun coord/dashboard/build.mjs`, `bun .agents/skills/verify-bloodbound/scripts/dash-check.mjs coord/dashboard/index.html`.
5. Commit wiki/coord/dashboard with the report; push.

### Step 8. Independent verification

Launch a verifier that is not the author (Capy subagent or another agent) with the snapshot `HEAD` and SHA256, the code ranges, what changed since the last round, original `file:line`, mandatory independent vectors (boundaries/overflow), the report path, the ban on editing code, and the `ACCEPT`/`REJECT` requirement with a `file:line` table.

For large waves use two independent verifiers (one per half) and, where useful, a mutation probe (revert a fix or delete a branch and confirm a test fails).

### Step 9. Verdict branch

**ACCEPT**: ORC reads the report, confirms the gates are green and every blocker is closed; `review -> done`; set `commit` and `artifacts` (wiki + reports) in `tasks.json`; update `agents.json`, `status-board.md`, action log (`accept`, `commit`); rebuild the dashboard; commit and push. Only then does the next module start.

**REJECT**: record the verdict, set the task back to `in_progress`; for every blocker write a minimal counterexample (input, expectation, actual, original and Blood lines); fix in a new commit; add regression tests for the counterexamples; rerun gates, wiki/coord/dashboard; launch `r<N+1>`.

## 7. Report template

```markdown
# <task> — <agent> — r<N>

**Verdict: ACCEPT / REJECT.** <one sentence: is the module closed>

## Read
- Original: file:lines
- Blood: main.blood:lines
- Wiki/reports: paths

## Comparison
| Item | Original | Blood | Result |
|---|---|---|---|

## Independent recomputations
| Input | Expected | Blood actual | Method |
|---|---|---|---|

## Commands
| Command | Result |
|---|---|

## Deferred / risks
...

## Next step
...
```

IMP/RCN reports use the same shape with a patch proposal and changed ranges instead of a verdict.

## 8. Definition of Done

A module is closed only when all hold:

- [ ] Every ported behaviour is backed by an original `file:line` citation.
- [ ] Tests cover normal path, errors, boundaries and independent vectors; overflow/sign checked separately.
- [ ] `blood check` ok; targeted and full runs green.
- [ ] Lint 0 errors; release build succeeds; preview prints the expected lines and exits 0.
- [ ] VER returned `ACCEPT` with independent recomputations, not only a read of the author's code.
- [ ] Wiki has the current line map, deferred list, tests, verdict history and gates.
- [ ] `tasks.json` is `done` with `commit` and wiki in `artifacts`; action log, agents, status-board updated.
- [ ] Dashboard rebuilt and client-script check passed.
- [ ] Commits pushed; no temp files committed.
- [ ] All divergences are named: `Deferred`, `Injected`, `Divergence`.

## 9. State invariants and the workflow checker

`bun scripts/check-workflow.mjs` validates the repository state (exit 0 clean, exit 1 with `rule-id` messages otherwise; `--root <dir>` checks another copy):

- `tasks-json`: valid JSON, unique ids, required fields, status vocabulary, deps resolve to tasks or `external_done`.
- `artifact-missing`, `artifact-empty`: every path-like artifact of a task (`coord/`, `wiki/`, `docs/`, `.agents/`, `scripts/`) exists and non-empty markdown is non-empty.
- `tasks-head`: `tasks.json` `head` is an ancestor of git `HEAD`.
- `action-log`: every line is valid JSON with `ts` and `action`; rows newer than the cutover (`2026-12-29T00:00:00Z`) also carry `agent_id`, `task_id`, a canonical `action`, `status` in the vocabulary and a non-empty `result`.
- `reports`: every file in `coord/reports/` is non-empty (names not matching `<task>--<agent>--rN.md` warn).
- `agents-json`: parses and lists agents with `agent_id`, `role`, `status`.
- `status-board`: exists and is non-empty.
- `dashboard`: the embedded snapshot counters match coord files (tasks total/done, reports count, wiki count, action-log length) and its recorded `head` is an ancestor of git `HEAD`.
- `docs`: `docs/GOALS.md`, `docs/PRINCIPLES.md`, `docs/WORKFLOW.md` exist; `docs/decisions.tsv` has the 6-column header and every row has 6 cells with an ISO timestamp.
- `skills`: every `.agents/skills/<name>/SKILL.md` has frontmatter `name` and `description`; `verify-bloodbound` feature links resolve.
- `hygiene`: no committed `.blood` files besides `main.blood`, `package.blood`, `workspace.blood` and `pkg/`.
- `pipeline-pointer`: root `PIPELINE.md`, if present, mentions `docs/WORKFLOW.md`.

Warnings (printed, exit stays 0): legacy action-log rows before the cutover without canonical fields; `done` tasks without `commit`; `done` tasks without a verifier report in `artifacts`; report names off the `<task>--<agent>--rN.md` pattern.

The git pre-commit hook `.githooks/pre-commit` runs the checker and blocks commits on errors. Install it once per clone: `bash scripts/install-hooks.sh` (sets `git config core.hooksPath .githooks`). `--no-verify` is allowed only in an emergency and must be recorded in `coord/action-log.jsonl`.

Self-test: `bun scripts/test-check-workflow.mjs` copies the checked files (including `.git`) to a temp dir, requires exit 0 on the clean copy, then seeds 22 violations (tasks, action log, reports, agents, status board, dashboard drift, decisions, docs, skills, pipeline pointer, stray `.blood`) and requires each one to fail with its rule id.

## 10. Constraints

- Nothing installed on `C:`; use the existing LLVM/MSVC/Windows SDK on `D:`.
- Do not modify `OpenStarbound/source`, game assets or foreign repositories.
- Never store or request secrets in chat, prompts, reports, commands or file names.
- No git operations by RCN/IMP/VER.
- No parallel writers to `main.blood`; no parallel heavy Blood processes.
- Never claim a check that was not run; a visual result without a screenshot is not confirmed.
- Reply to the user in their language; before tool calls a short status; final message: what changed, how to verify, what remains.
- New documents, skills, scripts, wiki pages and reports are written in English; historical Russian wiki pages and reports are kept as evidence and not translated.

## 11. Copy-paste subagent prompt

```text
Role: <RCN|IMP|VER>, agent_id=<id>, task=<E###-T#>, client_request_id=<task-agent-rN>.
Repo: D:\Projects\BloodStarBound; code: BloodBound/main.blood (read-only for you unless you are ORC).
Original (read-only): OpenStarbound/source.

You may write ONLY: <exact report or parts path>.
Forbidden: editing main.blood, coord registries, wiki, other agents' reports; git; installing software.

Read first: <original file:lines>, <wiki>, <previous report>.
Task: <concrete contract>.
Acceptance criteria: <list>.
Independent vectors: <input -> expected>.
Do not invent undefined symbols: Deferred/Injected with a reason.

If VER: verdict ACCEPT/REJECT, file:line table, independent recomputation, minimal counterexample on REJECT. Do not edit code.
If IMP: patch proposal + tests; ORC moves code into main.blood.

Format: report per template; heartbeat/status every 10–30 minutes; on a blocker stop and report, do not guess.
```

## 12. Loop pseudocode

```text
for task in topological_order(deps):
    require deps_done and clean_tree
    claim(task)
    if contract_incomplete: recon(task) -> report
    draft = implement_in_sandbox(contract)          # parts by prefix for large waves
    targeted_tests(draft) or fix(draft)
    integrate(draft)                                # ORC only
    gate = check + targeted + full + lint0 + release + preview
    if gate red: record; fix; continue
    commit_code; push                               # pre-commit hook runs check-workflow
    write_wiki; update_coord; build_dashboard; validate_dashboard
    append decisions.tsv row for significant decisions
    verdict = verify_independently(task, rN)
    if verdict == ACCEPT:
        close_task; commit_coord; push
    else:
        record_reject; rN += 1; goto draft_with_counterexamples
```

## 13. Lessons from the log

Real incidents that shaped the rules above (see `coord/action-log.jsonl` and `coord/reports/`):

- **Codex CLI gateway 403** blocked delegated verification; after 5 attempts with backoff the task is marked `blocked`. Current practice: Capy subagents and other agents; never count a failed launch as verification.
- **Provider misconfiguration** (`numes.ai`: "Check the API key, endpoint and model") fails immediately; record `blocked`, do not retry blindly.
- **Verifier r1 found real blockers** in E220f (`stcv_get_def` swallowing explicit JSON `null`; `mo_f64_clamp` order): fixed in r9 with regression tests, then r2 `ACCEPT` from two independent verifiers. The author never self-accepts.
- **One writer for `main.blood`**: parallel subagents write parts; only ORC integrates. Other threads may touch `coord/dashboard/*` (for example the Capy-agents block) — stage only your files and keep theirs.
- **`blood lint` exit 1 is warnings, not failure**: count `: error lint` lines.
- **Numbers and line references drift**: "307/307" became 439/439; comments can cite a wrong original line. Record current values from a run and fix references in the same commit.
- **Paused/stopped subagents keep their snapshot**: on resume, tell them the new `HEAD`/SHA256; re-verify instead of reusing stale verdicts.
- **Scratch probes fail with several `.blood` files** in the workspace directory; keep exactly one.
- **Legacy action-log rows are heterogeneous**; the checker enforces canonical fields only for rows after the cutover.

## 14. Where things live

- `AGENTS.md` — the short always-loaded contract.
- `docs/WORKFLOW.md` — this file: process, gates, invariants, checker, lessons.
- `docs/GOALS.md` — measurable goals (G1–G9; main goals G1 mod compatibility, G2 multiplayer); `docs/PRINCIPLES.md` — decision principles (P1–P8).
- `docs/decisions.tsv` + `scripts/log.sh` — decision log (`show-me-your-work`).
- `.agents/skills/verify-bloodbound/` — verification skill, `doctor.sh`, `dash-check.mjs`, feature map `features/`.
- `.agents/skills/` — `create-verification-skill`, `maintain-verification-skill`, `project-goals`, `design-principles`, `show-me-your-work`, `blast-radius`, `benchmark-checklist`, `perf-evidence-report`, `recall`, `sharpen`.
- `scripts/check-workflow.mjs`, `scripts/test-check-workflow.mjs`, `.githooks/pre-commit`, `scripts/install-hooks.sh` — state invariants and their self-test.
