# BloodBound

A rewrite of OpenStarbound into the Blood language using the REA method
(Reverse Engineer Anything, https://github.com/morluto/rea) adapted to source
code: inventory the original -> trace dependencies -> port with byte-for-byte
parity -> tests -> a separate commit + a wiki page.

The program is one Blood file, `main.blood`. The original C++ is the only source
of truth and is never edited:

- `D:\Projects\BloodStarBound\OpenStarbound\source` — the original, read-only
- `D:\Projects\BloodStarBound\starbound-no-packed-assets\source` — asset-free copy of the same tree

Drop-in compatibility means the same public names, data format, operation order
and float semantics. Generic optimizations come only from algorithm invariants,
with no assumptions about a specific scene or input (the `blood-dropin-opt`
skill). Where the original has a quirk, the port reproduces it and names the
divergence (`Deferred`, `Injected`, `Divergence`) instead of fixing it silently.

## Current state

Recorded on 2026-12-31. Regenerate each number with the command in parentheses.

- Task cards in `coord/tasks.json`: 34 of 39 are `done`. Open: `E216-T1` (Lua VM
  and StarLua core), `E218-T1` (runtime I/O and asset layer), `E220-T1`
  (entities and AI) and `E223-T1` (world generation and layout) are
  `in_progress`; `E232-T2` (final release build) is `todo`.
- `main.blood`: 138,224 lines and 597 `test` blocks (`wc -l main.blood`;
  `grep -c '^test ' main.blood`).
- `wiki/`: 290 files, one page per ported module plus the plan
  (`ls wiki | wc -l`).
- `coord/reports/`: 153 recon, implementation and verification reports
  (`ls coord/reports | wc -l`).
- Toolchain: blood 0.0.28 at `D:\Projects\BloodStarBound\.blood-0.0.28\bin\blood.exe`,
  switched on 2026-12-31 (commit `96234ae`). The earlier blood 0.0.23 binary
  stays at `/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe` for
  reference.
- Last recorded gates on 0.0.28: `ok: check`, 591/591 native tests, 0
  `: error lint` lines, release build ok, preview `OK 102 sources`. The current
  run is in `coord/status-board.md`.

## Build, test, run

Run these commands from `BloodBound/` in Git Bash.

```bash
cd /d/Projects/BloodStarBound/BloodBound
export BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-cache'
BLOOD="/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe"
```

The 0.0.28 toolchain keeps its own cache in
`D:\Projects\BloodStarBound\.blood-0.0.28\cache`. The shared `.blood-cache` on
`D:` belongs to the older 0.0.23 binary and the optional PowerShell `blood`
profile function. A direct `blood.exe` call or `powershell -NoProfile` skips the
profile function, so export `BLOOD_CACHE_DIR` yourself. Install nothing on `C:`:
the toolchain and the caches live on `D:`. Run one heavy `blood.exe` command
(`check`, `test`, `lint`, `build`) at a time.

| Gate | Command | Expect |
|---|---|---|
| Check | `$BLOOD check main.blood` | `ok: check` |
| Native tests | `$BLOOD test --engine native main.blood` | all tests passed, `failed=0` |
| One module | `$BLOOD test --engine native main.blood -k '<prefix>'` | the tests that match `<prefix>` pass |
| Lint | `$BLOOD lint main.blood` | 0 lines with `: error lint`. Warnings are expected, and the command exits 1 when any exist |
| Release build | `$BLOOD build --release --opt 2 -o bloodbound.exe` | `ok: built bloodbound.main -> bloodbound.exe` |
| Preview | `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0 and `OK 102 sources` |

`bloodbound.exe` is git-ignored. `./bloodbound.exe --help` lists the preview
options (`--check`, `--steam`, `--pak`, `--opensb`, `--mods`, `--steam-mods`,
`--workshop`, `--clean`, `--json`).

A scratch probe directory holds exactly one `.blood` file at its root
(`probe.blood`) plus `package.blood`, `workspace.blood` and `pkg/` copied from
`BloodBound`. With more than one `.blood` file, the workspace picks up all of
them and fails.

## Repository layout

| Path | Contents |
|---|---|
| `main.blood` | the whole port: code and native tests in one file |
| `package.blood` | package manifest (`bloodbound`, FFI link to `vendor/lua53`) |
| `workspace.blood` | workspace members: `.` and `pkg/lua` |
| `pkg/lua/` | Lua 5.3-compatible VM written in Blood; fallback runtime and long-term pure-Blood VM |
| `vendor/lua53/` | unmodified Lua 5.3.6 C sources plus `lua53_shim.c`, the C interface called through FFI. Primary `.patch.lua` runtime |
| `wiki/` | `00-plan-modules.md` (module plan and porting status) and one `m##-*.md` page per ported module |
| `coord/` | `tasks.json`, `agents.json`, `status-board.md`, `action-log.jsonl`, `reports/`, `dashboard/` |
| `docs/` | `GOALS.md`, `PRINCIPLES.md`, `WORKFLOW.md`, `decisions.tsv` |
| `scripts/` | `check-workflow.mjs`, `test-check-workflow.mjs`, `log.sh`, `install-hooks.sh` |
| `.agents/skills/` | project skills: `verify-bloodbound`, `formal-verify-movement-tick`, `statechart-e220h`, `blast-radius`, `benchmark-checklist`, `perf-evidence-report`, `project-goals`, `design-principles`, `show-me-your-work`, `create-verification-skill`, `maintain-verification-skill`, `recall`, `sharpen` |
| `.githooks/` | `pre-commit` runs `scripts/check-workflow.mjs` |
| `AGENTS.md` | the short agent contract; read it first |
| `PIPELINE.md` | pointer to `docs/WORKFLOW.md` for older links |
| `PLAN.md` | the original port plan; historical, `coord/tasks.json` is the live registry |

## How the workflow works

Five roles, each with one write right (details in `docs/WORKFLOW.md` §3):

- **ORC** (orchestrator) assigns tasks, integrates code, runs the gates, and owns
  `main.blood`, `wiki/`, `coord/` and git. It is the only writer of `main.blood`.
- **RCN** reads the original and records the contract, edge cases and
  independent vectors in its own report.
- **IMP** writes code and tests in a sandbox or a parts file, never in the main
  checkout, and hands a patch proposal to ORC.
- **VER** checks the port against the original, recomputes vectors on its own,
  and returns `ACCEPT` or `REJECT`. The implementation author is never the only
  verifier.
- **DASH** maintains `coord/dashboard/`.

A wave moves through one loop: ORC claims the task card and records one writer
for the code; RCN recon when the contract is incomplete; IMP drafts code and
tests in its sandbox against the exact original `file:line` ranges; ORC
integrates the parts into `main.blood` and runs all five gates; ORC commits the
code, writes the wiki page and updates `coord/` and the dashboard; an
independent verifier returns `ACCEPT` or `REJECT`. A `REJECT` adds a
counterexample, a fix commit and a regression test, then a new verification
round. A wave closes only after `ACCEPT`.

Every claim about the original cites the `file:line` that was read. An undefined
original symbol is never invented: it becomes `Deferred` or an explicit
`Injected` seam, and the port reproduces original quirks.

Instrumentation around the loop:

```bash
bun scripts/check-workflow.mjs                       # state invariants; exit 0 clean, exit 1 with rule ids
bun scripts/test-check-workflow.mjs                  # self-test of the checker (seeds 22 violations)
bash scripts/install-hooks.sh                        # run the checker from the git pre-commit hook
bash scripts/log.sh docs/decisions.tsv <phase> <decision> <why> <evidence> <result>
bun coord/dashboard/serve.mjs                        # dashboard at http://127.0.0.1:7317
bun coord/dashboard/build.mjs                        # rebuild the static snapshot coord/dashboard/index.html
bun .agents/skills/verify-bloodbound/scripts/dash-check.mjs coord/dashboard/index.html
```

## Where to find the details

- `AGENTS.md` — the short contract every agent loads first.
- `docs/WORKFLOW.md` — roles, task contract, the wave loop, gates, report
  template, definition of done, state invariants, constraints and lessons.
- `docs/GOALS.md` — measurable goals G1–G9. The two main goals are G1 mod
  compatibility and G2 multiplayer.
- `docs/PRINCIPLES.md` — decision principles P1–P8.
- `wiki/00-plan-modules.md` — modules M00–M25, porting order and current status.
- `wiki/m##-*.md` — per-module semantics with original references, line maps,
  deferred and injected items, tests and verdict history.
- `coord/tasks.json` — the task registry (`E###-T#`, status, deps, acceptance).
- `coord/status-board.md` — the human-readable projection of the current state.
- `coord/reports/` — every recon, implementation and verification report.
- `coord/dashboard/` — the progress dashboard (`serve.mjs`, `build.mjs`).
- `docs/decisions.tsv` — the decision log, appended through `scripts/log.sh`.
- `.agents/skills/verify-bloodbound/SKILL.md` — how to verify the repo;
  `scripts/doctor.sh` runs first.
- `coord/action-log.jsonl` — the append-only history of claims, verdicts and
  commits.
