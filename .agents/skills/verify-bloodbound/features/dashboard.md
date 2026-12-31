# Coord dashboard

The coord dashboard is a static HTML snapshot (`coord/dashboard/index.html`) rebuilt from `coord/*` and `wiki/*`, plus an optional live server on `http://localhost:7317`. It shows task counts, stage progress, reports, wiki pages, agents and the action log.

## Sub-features

- `dashboard-build` rebuilds the static snapshot from the coord files.
- `dashboard-snapshot` reports the embedded counters and report count.
- `dashboard-inline-js` verifies that the inline client scripts parse.
- `dashboard-live` (optional) serves the same data over HTTP when the dashboard server is running.

## How to get to it (user POV)

- Run `bun coord/dashboard/build.mjs` in the repository root.
- Open `coord/dashboard/index.html` in a browser, or the live server at `http://localhost:7317` when it is running.

## Driving it with shell

Preconditions:

- `coord/tasks.json`, `coord/agents.json`, `coord/status-board.md`, `coord/action-log.jsonl`, `coord/reports/` and `wiki/` exist.
- `bun` is on `PATH`.

- **Build.** Run `bun coord/dashboard/build.mjs`. The last line starts with `dashboard snapshot -> coord/dashboard/index.html · tasks 34/39 · stages 31/36 · wiki 289 · reports 150 · HEAD <short-sha>` (2026-12-31 07:54Z snapshot); record the exact counters.
- **Snapshot and inline scripts.** Run `bun .agents/skills/verify-bloodbound/scripts/dash-check.mjs coord/dashboard/index.html`. Output includes `snapshot: tasks 39 done 34 reports 150 nextSteps 4 leaseTtlMin 30 ready 1 waiting 0` and `inline client scripts parsed ok: 1 of 2` (the other inline script is the JSON data block).
- **Sync check.** Run `git status --short coord/dashboard/index.html`. On a tree where the snapshot was already committed for the current coord files, the file is unchanged; if the build changed it, record the diff and do not commit it during verification.
- **Live server (optional).** If `http://localhost:7317` answers (on 2026-12-31 it returned HTTP 200), fetch it with `curl -s http://localhost:7317/ | head -c 200` and record the HTTP status; never restart the server from a verification run.

## Gotchas

- The build rewrites `coord/dashboard/index.html`; verification must not commit that change.
- Counters reflect the coord files at build time, not the git HEAD commit; compare the printed `HEAD` with `git rev-parse --short HEAD` and note a lag if present.
- `dash-check.mjs` expects the built HTML path as its argument; it parses every inline `<script>` and prints the JSON snapshot counters.
- The live server on port 7317 may be owned by another agent or thread; do not kill or restart it.
