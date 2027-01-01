# BloodBound

BloodBound is a rewrite of OpenStarbound into the Blood language, focused on
mod support (Starbound and OpenStarbound mods keep working) and multiplayer.

The program is one Blood file, `main.blood`. The port is checked against the
original OpenStarbound C++ tree (read-only, not part of this repo).

Drop-in compatibility means the same public names, data format, operation order
and float semantics. Generic optimizations come only from algorithm invariants,
with no assumptions about a specific scene or input. Where the original has a
quirk, the port reproduces it and names the divergence (`Deferred`, `Injected`,
`Divergence`) instead of fixing it silently.

## Build, test, run

Run these commands from the repo root in Git Bash.

```bash
cd <this repo>
export BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-0.0.30\cache'
BLOOD='/d/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe'
```

Keep the toolchain and caches on the data drive, outside the repository.
Install nothing on the system drive. Export `BLOOD_CACHE_DIR` in every shell:
a direct `blood.exe` call or `powershell -NoProfile` skips the profile function.
Run one heavy `blood.exe` command (`check`, `test`, `lint`, `build`) at a time.

| Gate | Command | Expect |
|---|---|---|
| Check | `$BLOOD check main.blood` | `ok: check` |
| Native tests | `$BLOOD test --engine native main.blood` | all tests passed, `failed=0` |
| One module | `$BLOOD test --engine native main.blood -k '<prefix>'` | the tests that match `<prefix>` pass |
| Lint | `$BLOOD lint main.blood` | 0 lines with `: error lint`. Warnings are expected, and the command exits 1 when any exist |
| Release build | `$BLOOD build --release --opt 2 -o bloodbound.exe` | `ok: built bloodbound.main -> bloodbound.exe` |
| Preview | `./bloodbound.exe --workshop <workshop/content/211820>` | exit 0 and `OK 102 sources` |

`bloodbound.exe` is git-ignored. `./bloodbound.exe --help` lists the preview
options (`--check`, `--steam`, `--pak`, `--opensb`, `--mods`, `--steam-mods`,
`--workshop`, `--clean`, `--json`).

A scratch probe directory holds exactly one `.blood` file at its root
(`probe.blood`) plus `package.blood`, `workspace.blood` and `pkg/` copied from
the repository root. With more than one `.blood` file, the workspace picks up
all of them and fails.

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
| `.agents/skills/` | project skills; read `.agents/skills/<name>/SKILL.md` before the matching work |
| `.githooks/` | `pre-commit` runs `scripts/check-workflow.mjs` |
| `AGENTS.md` | the short agent contract; read it first |
| `PIPELINE.md` | pointer to `docs/WORKFLOW.md` for older links |
| `PLAN.md` | the original port plan; historical, `coord/tasks.json` is the live registry |

## How the workflow works

Roles, write rights, the wave loop, gates and the definition of done live in
`docs/WORKFLOW.md`. ORC is the only writer of `main.blood`, `wiki/`, `coord/`
and git; every other agent writes in a sandbox, in parts, or in its own report.
A wave closes only after an independent verifier returns `ACCEPT`.

## Instrumentation

```bash
bun scripts/check-workflow.mjs                       # state invariants; exit 0 clean, exit 1 with rule ids
bun scripts/test-check-workflow.mjs                  # self-test of the checker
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
- `coord/tasks.json` — the task registry; `coord/status-board.md` — the current
  state; `coord/reports/` — recon, implementation and verification reports;
  `coord/action-log.jsonl` — the append-only history of claims, verdicts and
  commits.
- `coord/dashboard/` — the progress dashboard (`serve.mjs`, `build.mjs`).
- `docs/decisions.tsv` — the decision log, appended through `scripts/log.sh`.
- `.agents/skills/verify-bloodbound/SKILL.md` — how to verify the repo;
  `scripts/doctor.sh` runs first.
