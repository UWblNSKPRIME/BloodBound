# BloodBound playable release dashboard · implementation brief for DASH

Companion to `plan.md`, 31 December 2026. This is a proposal for a later dashboard change. No new registry, runner, route or repository edit is assumed. Use the Russian strings below in the current UI. The phase IDs in this document supersede the earlier proposal's P0–P9. Use a distinct plan ID so that an old P4 result can never satisfy the new P4.

## 1. First screen

Show the answer to “What can I play today?” above the engineering counters. Example for this assessment, pending import of a complete evidence manifest:

```text
BloodBound     Сборка 610a2adc…   Связь с исходником не подтверждена
Сегодня        Preview загружает 102 источника и PNG титула. Игровой сеанс не подтверждён.
Ближайшее демо P1 · Открыть выбор персонажа, вернуться и выйти
Следующий шаг  P0a · Связать исходник, сборку, гейты и запуск preview   [Что проверить]
Первая игра    P4 · Добыть → построить → перезапустить → увидеть постройку
Моды G1        Набор не зафиксирован       Сеть G2   Нет подтверждённого сеанса
Релиз          Нет кандидата               Приёмка   Ожидает сборку
Отдельно       Порт модулей 37/39 done     Независимый аудит G3 не завершён
```

Read this as a mockup. The first interaction in P1 opens character selection. Actually selecting a character and entering a world belongs to P3. With no candidate prefer “нет кандидата” over a numeric release score. Show preview as a dated observation linked to a report. Do not prefill passing results from this example. Evidence for the example is in `plan.md` under “Что реально работает сегодня”. The board records a different binary at `coord/status-board.md:12–14`.

1. **Сегодня / Следующий шаг.** Show build identity, latest observed capability, next runnable criterion, assignee, missing proof, reproduction command and blockers. If another branch can proceed, show it too. Display the stage of the last successful demo separately from current candidate readiness.
2. **Путь к игре.** Two branches after P0, joined at P3. Milestones for P1, P4 and P8. Each row expands to player outcome, prerequisites, estimated waves, risk, criterion, expected observation, actual value, independent verdict, date, evidence, related tasks and reason for any stale state. Use text and icons as well as colour. Preserve selection and expanded panels across refreshes and on narrow screens.
3. **Приёмка D1–D7.** Each row links to the exact criteria below. G1 shows distinct mods passed / frozen mods and scenarios passed / mandatory scenarios. G2 shows two-process connect, three-process shared state, reconnect and modded replay independently. A loading count is never a mod count. Unknown denominators stay unknown. Show outstanding owner decisions separately from technical failures.
4. **Что работает в сборке.** Split by capability, including preview, patch application, gameplay Lua, display, sound, movement, persistence, protocol and co-op. Use `observed` (scoped run), `model`, `recon`, `deferred` and `unknown`. Show scope and source lines together. E228–E231 can show “done в реестре · подтверждена разведка” while a packet codec has its own model row. An observed preview has no effect on D1.
5. **Порт по модулям.** Retain current task counts, filters, stages, operational queue, ORC notes, people, activity, reports, wiki and status board. Link to all related phases from a task without changing its status. Label tests parsed from the board “по status-board”, with source and date. Show G3 separately as the original 39 IDs with implementation and independent review evidence, preserving the historical denominator if new cards are added.

## 2. One owner for each fact

- ORC maintains a proposed `coord/plan.json` with stable IDs, ordered definitions, checks, decisions, blockers, capability observations, selected development snapshot and optional candidate. DASH only reads it. Keep the plan independent of `tasks.json`. Use many-to-many `taskIds` resolved against `tasks[]`. One `plan_phase` field cannot represent E218 across P1, P2, P4 and P5.
- The proposed runner emits per-run manifests. ORC publishes a checked, append-only evidence index under `coord/` with relative report references and digests. VER supplies immutable verdicts referencing exact runs. Keep bulk artifacts on D: with a report that records their digest and location. Serve only approved text references through the existing reader. Missing or unresolvable proof stays unverified.
- `coord/tasks.json` remains authoritative for task status, assignment and module dependencies. `coord/status-board.md` supplies commentary. The dashboard computes criterion, phase, milestone, D-row and release state. None are editable status fields. Separate development progress (independently accepted milestones at named snapshots) from candidate replay (all required checks on the selected package).

## 3. Exact seed for the roadmap

Use `planId = playable-2026-12-31`, `schemaVersion = 1`. One row per phase, 20 criteria in all. Commands below are **proposed** arguments to `bun scripts/playable.mjs`. Until implemented, show “сценарий ещё не создан” and disable command actions. The table uses abbreviated E numbers for `E###-T1` except where noted. Link only IDs that exist in the registry. Preserve the full expected observations and risks from the corresponding paragraphs of `plan.md`.

| Phase | Requires for completion | Checks in order | Runner arguments | Waves | Primary task links |
|---|---|---|---|---|---|
| P0 | — | P0a build + gates + preview, P0b reference traces and audit | `baseline` | 2–4 | E218, E223, E228–E232 |
| P1 | P0 | P1a window and input, P1b real title and navigation | `title` | 5–9 | E218, E225–E228, E231 |
| P2 | P0 | P2a local pair, P2b TCP and protocol | `session` | 6–11 | E217, E218, E221, E229–E231 |
| P3 | P1, P2 | P3a character and world, P3b movement and sector boundary | `enter --seed 42` | 10–18 | E217–E223, E225, E228, E230 |
| P4 | P3 | P4a gather, craft and build, P4b cold reload and write failure | `persist --seed 42` | 8–15 | E217–E222, E225, E228, E230 |
| P5 | P4 | P5a patch and script order, P5b G1 matrix | `mods --matrix g1` | 6–14 | E216–E218, E220–E222, E224 |
| P6 | P4, P5 | P6a server with A then B, P6b modded replay and reconnect | `coop --clients 2` | 7–14 | E218, E220–E224, E228–E231 |
| P7 | P4 | P7a travel, P7b campaign, P7c systems and usability | `campaign --profile clean` | 18–35+ | E217–E228, E230, E231 |
| P8 | P5, P6, P7 | P8a install, P8b full replay and stability, P8c audit and independent sign-off | `release --matrix all` | 5–10 | E231, E232-T1, E232-T2 |

Criterion dependencies default to the phase prerequisites plus the preceding criterion in that phase. Override P6a to require only P4. P6b still needs P6a and P5. P3 development can start with P1 and P2a, full acceptance waits for P2b. P8b aggregates a replay of P0–P7 on the candidate. For P0 replay verify the recorded build manifest and rerun preview without rebuilding the candidate. The release runner must skip its own P8 entry during replay. P8c audits the results through P8b and the process gates. It must not depend on D7 or an already published tag.

| Definition | Required IDs, all mandatory |
|---|---|
| D1 · запуск и управление | P1a, P1b, P7c, P8a |
| D2 · вход в мир | P2a, P2b, P3a, P3b, P4a, P7a |
| D3 · действия и сохранение | P4a, P4b |
| D4 · моды | P5a, P5b |
| D5 · совместная игра | P6a, P6b |
| D6 · прохождение | P7a, P7b, P7c |
| D7 · проверенная поставка | P8a, P8b, P8c |

## 4. Data contract

A parseable excerpt for the first phase follows. Expand `phases` and `definition` using both tables before enabling release calculations. This excerpt intentionally has no selected build, evidence or approved scope. A partial plan may render as a draft and can never become releasable.

```json
{
  "schemaVersion": 1,
  "planId": "playable-2026-12-31",
  "revision": 1,
  "scopeApproved": false,
  "developmentBuild": null,
  "candidate": null,
  "evidenceIndex": "coord/playable-evidence.jsonl",
  "phases": [{
    "id": "P0", "order": 0, "title": "Доказуемый старт и эталон",
    "outcome": "Все гейты и preview воспроизводятся на одном снимке",
    "requires": [], "estimateWaves": {"min": 2, "max": 4, "openEnded": false},
    "taskIds": ["E218-T1", "E223-T1", "E228-T1", "E229-T1", "E230-T1", "E231-T1", "E232-T1"],
    "risk": "Изменение подписок или сборки",
    "command": {"argv": ["bun", "scripts/playable.mjs", "baseline"], "available": false},
    "checks": [
      {"id": "P0a", "revision": 1, "kind": "command", "owner": "ORC",
       "expect": "Гейты одного снимка, 102 источника, title.config, Loaded PNG, exit 0 и отказ при пропавшем pak",
       "profiles": ["clean", "workshop", "missing-pak"], "proof": ["manifest", "gates", "log"]},
      {"id": "P0b", "revision": 1, "kind": "review", "owner": "RCN",
       "expect": "Эталоны патчей, подключения и записи сектора, аудит 39 карточек",
       "profiles": ["reference"], "proof": ["trace", "audit"]}
    ]
  }],
  "definition": [],
  "capabilities": [{"id": "window", "label": "Окно", "state": "model",
    "source": "main.blood:131826-131832", "checkIds": [], "note": "Запись операций SDL"}],
  "blockers": [], "decisions": []
}
```

- A definition is `{id, label, checkIds[]}`. Optional check-level `requires` replaces the default dependencies. Phase IDs expand to all their checks. `kind` is `command | manual | review`. Use `openEnded: true` for P7. An owner decision has `id, text, dueBefore, affectedChecks, owner, state, decisionRef`. A blocker has `id, checkIds, cause, owner, nextAction, openedAt, resolvedBy`. A decision awaiting input blocks only explicitly affected checks when due.
- A build record has `id, sourceCommit, sourceSha256, exeSha256, packageSha256, toolchain, builtAt, profileManifestSha256, platform`. Timestamp values use ISO 8601 UTC. Keep the commit of the tested source separate from the current dashboard HEAD. A documentation-only commit must not invalidate an identical package. A missing source binding prevents candidate acceptance. Profiles include ordered resource versions, settings, seed policy and expected reference revision. Changes to requirements increment the affected check revision.
- Each evidence row has `type, id, planId, sequence, at`. A `run` adds `buildId, checkId, checkRevision, profile, inputDigest, scenarioDigest, authorIds, command, expected, actual, exitCode, result, artifacts[]`. Each artifact has `kind, ref, sha256`. The negative missing-pak case expects the child to fail. The parent check succeeds only when it observes the expected diagnostic. A `verdict` adds `runIds, verifierId, verdict, reportRef, reportDigest, blockerIds`. ACCEPT must cover all required runs and come from a verifier outside their author lists. A `releaseDecision` binds the owner's decision to the package and final report. Maintain one monotonically increasing sequence, reject duplicate IDs and contradictory rows, and never infer acceptance from a filename.
- For G1, expand frozen profiles into required mod/scenario pairs. For G2, require all process roles and the action-by-action comparison. For G3, pin the 39 base IDs, their implementation scope, independent reports and resolution of every blocker. A missing or empty required list is incomplete.

## 5. Computation and failure behaviour

1. Validate schema, IDs, references, nonempty check lists, task links, acyclic dependencies, profiles and report links. A missing file yields `roadmap: null` with “План ещё не подключён”. A malformed file or conflicting entry yields a visible diagnostic, keeps existing engineering panels usable and disables release approval. Never hard-code a fallback pass.
2. Compute development and candidate views independently. Within each check/profile take the latest run by sequence for the selected build and required input and scenario digests. A newer failure supersedes a prior success. A later REJECT on that run reopens the check. An older successful run for a different package stays visible as historical evidence. The release view needs all runs on the same candidate. Track accepted historical milestones separately so subsequent development builds do not erase prior demos.
3. Derive check states in order of precedence. `failed` for a current mismatch or REJECT, `blocked` for an unresolved blocker, `waiting` for unmet dependencies, `stale` for obsolete proof only, `open` for missing runs or required artifacts, `review` for complete passing runs awaiting independent ACCEPT, `pass` only for complete, verified runs. Show all reasons even when one state wins. Absent implementation of a check is an open work item. No artifact, incomplete manual review, unknown input or missing profile can pass.
4. Phase completion requires all checks and dependencies to pass. Otherwise surface failures and blockers first, then review or in-progress work, then waiting or ready. Keep partially runnable branches visible. Display verified check counts within a phase. For each D-row require every listed check on the selected candidate. Release requires D1–D7, all nine phases including P0, scope approval, the G1–G9 audit, no open release blockers and an explicit owner decision on that package. Show “готово к решению” before owner approval and “опубликовано” only with separate publication evidence.
5. For the next action, filter out passed checks, unsatisfied dependencies and explicit blockers. Prefer a current regression, then review, stale proof and ready work, breaking ties by phase order and check order. Include the owner, next action and proof needed. On a fresh plan this yields P0a. If P1 is blocked after P0, offer P2a. If nothing can run, list the smallest outstanding prerequisites and their owners. A rejected check with a blocker remains visible in the blocker panel. Never propose a completed recon card as the player-facing next step.

## 6. Integration and test plan

- `coord/dashboard/collect.mjs:64–87,161–186,219–246` already reads coord, builds `derivedPlan` from registry views and parses test counts from the board. Add optional plan and evidence reads and a pure validator/projector. Return `roadmap` alongside existing fields with `development, candidate, definitions, capabilities, nextAction, alternatives, blockers, diagnostics, taskToPhases`. Keep the current queue and notes intact. Do not search historical prose for verdicts.
- `coord/dashboard/page.mjs:188–209,379–404,555–557,574–578` places the registry queue in `renderPlan` and ORC notes in `renderNext`. Add a separate `renderRoadmap` at the top of `renderAll` and relabel the existing queue “Работы по модулям”. Keep the task filter state when refreshing. Escape text and retain snapshot escaping (`page.mjs:2–4`). Render commands as copyable text, never execute them from the dashboard.
- Both `coord/dashboard/build.mjs:7–10` and `coord/dashboard/serve.mjs:26–35` use the collector. One projection serves the offline snapshot and live `/api/data` refresh. Keep `/raw` within the current text-only path rules (`serve.mjs:15–23`). Use report links and digests for screenshots and large traces. Offline, show relative references and capture time. If live refresh fails, mark the last view stale.
- Extend `.agents/skills/verify-bloodbound/scripts/dash-check.mjs:1–14` beyond parsing the snapshot and inline scripts. Add fixture tests for the projector, plus rendered checks for narrow screens, keyboard navigation, filter persistence, and parity between snapshot and API on fixed inputs. Existing scripts do not prove product readiness.

| Fixture | Expected result |
|---|---|
| Absent, malformed or cyclic plan | Engineering views still usable, specific warning, no release |
| Initial full plan, 37/39 cards done and preview observed | Nine phases, 20 checks, seven D-rows, P0a next, G1/G2 unverified |
| P0 accepted, P1 blocked | P2a next, P3 waiting |
| P4 accepted, P5 pending | P6a and P7a available, P6b waiting |
| Only server + one client or empty mod matrix | No P6a or P5b pass respectively |
| Author signs own run, missing proof, later failure or changed package | No inherited pass, precise reason displayed |
| Valid P0–P8, owner decision missing | Ready for decision, no publication claim |

For the later DASH change, run the following from the repository root. The first command is a proposed test file. The rest are existing entry points. Build writes the dashboard snapshot, so these are handoff commands only for this read-only assignment.

```bash
bun test coord/dashboard/roadmap.test.mjs
bun coord/dashboard/build.mjs
bun .agents/skills/verify-bloodbound/scripts/dash-check.mjs coord/dashboard/index.html
bun scripts/check-workflow.mjs
bun coord/dashboard/serve.mjs
```

Compare the rendered offline page with the live page at `http://localhost:7317`, including a refresh after 15 seconds. Confirm the counters still match coord, every criterion has a drill-down, all evidence links resolve as intended, and a failed replay removes candidate readiness. Record the report and obtain independent ACCEPT before closing the dashboard wave.

