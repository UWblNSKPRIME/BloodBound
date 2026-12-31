# Coord pipeline state

The coord files are the project's durable record: `coord/tasks.json` (tasks, statuses, deferred notes, artifacts), `coord/agents.json` (agent heartbeats), `coord/status-board.md` (human summary), `coord/action-log.jsonl` (append-only action rows), `coord/reports/` (agent reports) and `coord/capy-agents.json` (Capy thread/subagent snapshot).

## Sub-features

- `coord-tasks` counts tasks by status and shows the active waves.
- `coord-agents` lists agent heartbeats and current tasks.
- `coord-status-board` is the human-readable summary kept in sync with tasks.
- `coord-action-log` is append-only valid JSON lines with `ts`, `agent_id`, `task_id`, `action`, `result`, `status`, `notes`.
- `coord-head` records the git HEAD the coord snapshot refers to.
- `coord-reports` holds one markdown report per agent run (implementation and verification).

## How to get to it (user POV)

- Open `coord/status-board.md` or `coord/dashboard/index.html` to read the current state.
- Read `coord/tasks.json` and `coord/action-log.jsonl` for machine-readable state.
- Read `coord/reports/*.md` for the evidence of each wave.

## Driving it with shell

Preconditions:

- Shell in `D:\Projects\BloodStarBound\BloodBound`; Python 3 available.

- **Tasks.** Run `PYTHONIOENCODING=utf-8 python -c "import json;d=json.load(open('coord/tasks.json',encoding='utf-8'));ts=d['tasks'];print(len(ts), sum(1 for t in ts if t.get('status')=='done'), sum(1 for t in ts if t.get('status')=='in_progress'))"`. On the 2026-12-31 07:44Z snapshot it printed `39 27 10`; the coord state moves during release days (same morning 07:54Z: `39 34 4`) — record the actual numbers.
- **E220-T1.** Run `PYTHONIOENCODING=utf-8 python -c "import json;d=json.load(open('coord/tasks.json',encoding='utf-8'));t=[x for x in d['tasks'] if x['id']=='E220-T1'][0];print(t['status'], t['module'][:120])"`. It prints `in_progress` and the current wave line (E220h integrated r13, awaiting verification on the 2026-12-31 snapshot).
- **Action log.** Run `tail -1 coord/action-log.jsonl | python -c "import sys,json;d=json.loads(sys.stdin.read());print(d['action'], d['task_id'], d['status'])"`. It prints the last action (for example `implement E227-T1 in_progress` on the 2026-12-31 snapshot).
- **Reports.** Run `ls coord/reports | wc -l` and `ls coord/reports | tail -5`. Record the count and the newest report names.
- **Head.** Run `git rev-parse --short HEAD` and `PYTHONIOENCODING=utf-8 python -c "import json;print(json.load(open('coord/tasks.json',encoding='utf-8')).get('head'))"`. They should match after a coord commit; a one-commit lag is possible between a code commit and the coord commit that records it (2026-12-31 snapshot: git HEAD `db25684`, coord `head` `d569305`).
- **Clean tree.** Run `git status --short`. At rest it is empty; uncommitted changes belong to a wave in progress and are recorded in evidence, not reverted.

## Gotchas

- `coord/action-log.jsonl` is append-only; never rewrite or truncate it.
- JSON cells in the log are single-line; keep notes on one line.
- `coord/tasks.json` uses `heartbeat`/`updated_at` timestamps and a `head` field; update them in the same coord commit as the status change.
- Reports in `coord/reports/` are evidence; do not edit another agent's report.
- Verification runs must not edit coord files; report drift instead.
