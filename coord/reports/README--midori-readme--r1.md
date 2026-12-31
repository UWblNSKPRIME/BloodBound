# README — midori-readme — r1

**Verdict: README rewritten.** `BloodBound/README.md` is now a 156-line front door for the repository. Owner content (REA method note, drop-in compatibility statement) is preserved and expanded. No other file touched.

## What changed

- Rewrote `README.md` from 32 lines to 153 lines.
- Owner corrections applied: the REA method sentence and link are gone; the opening now says plainly that BloodBound is a rewrite of OpenStarbound into Blood, focused on mod support and multiplayer. No local disk paths are printed anywhere: the original is "the original OpenStarbound C++ tree (read-only, not part of this repo)", the command block uses `cd <this repo>`, `BLOOD=<path to blood 0.0.28>` and `export BLOOD_CACHE_DIR=<cache directory outside the repo>`, and the preview uses `--workshop <workshop/content/211820>`.
- Kept: the drop-in compatibility definition (same public names, data format, operation order, float semantics), the generic-optimization rule with the `blood-dropin-opt` skill, and the divergence policy (`Deferred`, `Injected`, `Divergence`).
- Added: what BloodBound is, current state with regenerate commands, build/test/run gates, repository layout, the workflow (roles and wave loop), instrumentation commands, and a details index.

## Structure of the new README

1. Title and description: what BloodBound is, what it is checked against, drop-in compatibility and divergence policy.
2. `## Current state`: task counts and open cards, line and test-block counts, wiki and report counts, toolchain, last recorded gates.
3. `## Build, test, run`: environment setup with placeholders, cache rules, the five gates in a table, preview flags, scratch-probe rule.
4. `## Repository layout`: a path table for every top-level entry.
5. `## How the workflow works`: the five roles, the wave loop, the cite-the-original rules, and the instrumentation commands.
6. `## Where to find the details`: a pointer list to AGENTS.md, docs/, wiki/00-plan-modules.md, coord/, skills, decision log.

## Facts verified (all re-read or run on 2026-12-31)

| Claim | Source | Result |
|---|---|---|
| `main.blood` size | `wc -l main.blood` | 138,157 lines (re-read 2026-12-31; working tree is being updated by other threads) |
| Test blocks | `grep -c '^test ' main.blood` | 597 |
| Wiki files | `ls wiki \| wc -l` | 291 |
| Reports | `ls coord/reports \| wc -l` | 156 |
| Tasks 35/39 done, open cards | `coord/tasks.json` via node | done 35, in_progress 4 (E216-T1, E218-T1, E220-T1, E223-T1) |
| Toolchain state | `AGENTS.md:9`, `docs/WORKFLOW.md:49-50`, `coord/status-board.md:13`, `git log` | switched to blood 0.0.28 on 2026-12-31 (commit `96234ae`); 0.0.23 binary still present for reference |
| 0.0.28 binary exists | `ls /d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe` | present |
| 0.0.23 binary exists | `ls "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe"` | present |
| 0.0.28 own cache dir | `ls /d/Projects/BloodStarBound/.blood-0.0.28/cache` | present |
| Last recorded gates | `coord/status-board.md:13` | check ok, 591/591, lint 0 errors, release ok, preview OK 102 sources |
| Gate commands and expectations | `docs/WORKFLOW.md` §4–5, `AGENTS.md:8` | quoted verbatim |
| Preview flags | `main.blood:64819-64824` (`--help` text) | `--check`, `--steam`, `--pak`, `--opensb`, `--mods`, `--steam-mods`, `--workshop`, `--clean`, `--json` |
| Dashboard port | `coord/dashboard/serve.mjs:5` | 7317, host 127.0.0.1 |
| Dashboard rebuild and check commands | `docs/WORKFLOW.md:120`, `coord/dashboard/README.md` | present |
| Checker behaviour | `bun scripts/check-workflow.mjs` run | exit 0, 0 errors, 3 pre-existing warnings |
| Checker self-test scope | `scripts/test-check-workflow.mjs` | 22 mutations in the array |
| Hook install | `scripts/install-hooks.sh` | sets `core.hooksPath .githooks`; `git config core.hooksPath` returns `.githooks` |
| Decision log command | `scripts/log.sh` usage line, `AGENTS.md:18` | 6 arguments after the script name |
| Skills list | `ls .agents/skills` | 13 directories, all named in README |
| `verify-bloodbound` doctor script | `ls .agents/skills/verify-bloodbound/scripts/doctor.sh` | present |
| Layout paths | existence loop over every path quoted in README | all exist |
| `lua` runtimes | `vendor/lua53/README.md`, `wiki/m19a-lua-runtime.md` | `vendor/lua53` primary Lua 5.3.6 via FFI; `pkg/lua` fallback and long-term pure-Blood VM |
| `PLAN.md` status | `coord/tasks.json` `"plan": "PLAN.md"`, 604 lines | described as historical plan, tasks.json is the live registry |

## Commands in the README and where each one is defined

| README command | Defined in |
|---|---|
| `$BLOOD check main.blood` | `docs/WORKFLOW.md:51,102` |
| `$BLOOD test --engine native main.blood` | `docs/WORKFLOW.md:51,104` |
| `$BLOOD test --engine native main.blood -k '<prefix>'` | `docs/WORKFLOW.md:51,103` |
| `$BLOOD lint main.blood` | `docs/WORKFLOW.md:51,105` |
| `$BLOOD build --release --opt 2 -o bloodbound.exe` | `docs/WORKFLOW.md:51,106` |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | `docs/WORKFLOW.md:51,107`, `AGENTS.md:8` |
| `./bloodbound.exe --help` | `main.blood:64817-64824` |
| `bun scripts/check-workflow.mjs` | `docs/WORKFLOW.md:185`, `AGENTS.md:20` |
| `bun scripts/test-check-workflow.mjs` | `docs/WORKFLOW.md:204` |
| `bash scripts/install-hooks.sh` | `docs/WORKFLOW.md:202`, `AGENTS.md:20` |
| `bash scripts/log.sh docs/decisions.tsv <phase> <decision> <why> <evidence> <result>` | `AGENTS.md:18`, `scripts/log.sh:4` |
| `bun coord/dashboard/serve.mjs` | `coord/dashboard/README.md` |
| `bun coord/dashboard/build.mjs` | `docs/WORKFLOW.md:120`, `coord/dashboard/README.md` |
| `bun .agents/skills/verify-bloodbound/scripts/dash-check.mjs coord/dashboard/index.html` | `docs/WORKFLOW.md:120` |

## Verification

- `bun scripts/check-workflow.mjs` from `BloodBound/` → `ok: workflow check (0 errors, 3 warnings)`, exit 0. The 3 warnings are the same pre-existing ones (2 done tasks without commit, 23 done tasks without verifier report in artifacts, 171 legacy action-log rows).
- Existence loop over every repo path named in the README → no missing path.
- Note for the Captain: the brief said the compiler is blood 0.0.23 with migration to 0.0.28 in progress. The repository files (AGENTS.md, WORKFLOW.md, status-board, commit 96234ae) record the switch to 0.0.28 as done on 2026-12-31, so the README describes 0.0.28 as the active toolchain and keeps 0.0.23 as the reference binary.

## Deferred / risks

- Counts in `## Current state` drift with each wave; the README names the regenerate command beside each number. ORC should refresh them when the next wave lands.
- `main.blood` had uncommitted changes during this run (not touched by me); the 138,224-line count is from the working tree on 2026-12-31.

## Next step

ORC commits `README.md` and this report.
