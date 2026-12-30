---
name: verify-bloodbound
description: "Use when asked to prove BloodBound still works, to run or audit its gates, to verify a ported wave/module against the original, to fuzz/property-test/mutation-test or benchmark the port, or to keep the verification feature map honest. Drives the real surfaces: blood.exe toolchain gates, the release bloodbound.exe preview on Starbound/Workshop assets, the coord dashboard, and the coord pipeline state."
---

# Verify BloodBound

BloodBound is a Blood port of OpenStarbound. Its user-facing surfaces are (1) the `blood.exe` toolchain over `main.blood`, (2) the release `bloodbound.exe` preview on Starbound/Workshop assets, (3) the coord dashboard, and (4) the coord state files that close waves. This skill is the scripted way to drive those surfaces and capture evidence. The feature map lives in [`features/README.md`](features/README.md); the test-type coverage map lives in [`features/test-matrix.md`](features/test-matrix.md).

## Baseline preconditions

- Repository: `D:\Projects\BloodStarBound\BloodBound` (git branch `main`). Original C++ is read-only at `D:\Projects\BloodStarBound\OpenStarbound\source`; never edit it.
- Toolchain: `"/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe"` (0.0.23).
- Heavy runs: always wrap through the machine-wide lock:
  `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" <args...>`
  (3 parallel slots, one cache per slot; never bypass; never use the shared `.blood-cache` from worker threads).
- Assets: `D:/Steam/steamapps/workshop/content/211820` for the preview surface.
- Bun runs `coord/dashboard/build.mjs` and `scripts/check-workflow.mjs`; Node, Python 3 and g++ (MSYS2) are available for helper scripts.
- Never create extra `.blood` files inside the repository working tree. For a probe, use a scratch folder with exactly one `.blood` file plus `package.blood`, `workspace.blood`, `pkg/` and `vendor/` (vendor supplies the Lua 5.3 C sources the native link needs).

## Launch

The repository has no long-running app server; "launch" means one of these, each of which starts, proves itself and exits:

- **Preview binary (release surface).** From the repo root:
  `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820 > preview.log 2>&1; echo exit=$?`
  Ready means exit 0 plus `OK <N> sources` (102 on this Workshop), `resolved /interface/windowconfig/title.config` and `Loaded /interface/title/starbound.png`. It exits on its own; there is nothing to tear down. Build it first if missing: `blood build --release --opt 2 -o bloodbound.exe` (through the lock wrapper).
- **Toolchain over `main.blood`.** `blood check main.blood` compiles the single module; `blood test --engine native main.blood` runs the test blocks. Both go through the lock wrapper.
- **Probe copy for new tests.** Use `scripts/build-probe.sh <dir> [part-file ...]` (copies `main.blood`, `package.blood`, `workspace.blood`, `pkg/`, `vendor/` and appends parts as `probe.blood`), then `cd <dir>` and `run`/`test` `probe.blood`.
- **Dashboard (optional).** Static snapshot: `bun coord/dashboard/build.mjs`; live server: `bun coord/dashboard/serve.mjs` on `http://127.0.0.1:7317`. Check `tools.port.list` / `curl -s http://127.0.0.1:7317/` first; never restart a server another agent owns. Readiness: build prints `dashboard snapshot -> ...` and server answers HTTP 200.

## Doctor

Run once per session before driving anything:

```bash
bash .agents/skills/verify-bloodbound/scripts/doctor.sh
```

It prints the repo, `HEAD`, working-tree change count, `main.blood` line count and SHA256, the toolchain path/version, cache, helper tools (`bun`, `node`, `python`, `g++`), lock wrapper, original C++ and Workshop presence, preview binary, script list, then `blood check main.blood` which must end with `ok: check`. It runs the check through the lock wrapper when present (`VERIFY_DIRECT=1` bypasses the wrapper).

## Drive

Run every command from the repository root unless the recipe changes directory. Feature-by-feature commands are in [`features/`](features/README.md); the full list of test types and which of them BloodBound actually has is in [`features/test-matrix.md`](features/test-matrix.md).

Scripted drivers (each writes a log under its evidence dir and ends with `VERDICT: PASS|FAIL`):

| Script | What it proves | Invocation |
|---|---|---|
| `scripts/doctor.sh` | repo + toolchain + `blood check` is green | `bash .agents/skills/verify-bloodbound/scripts/doctor.sh` |
| `scripts/build-probe.sh` | builds a scratch probe (main.blood + parts) | `bash .agents/skills/verify-bloodbound/scripts/build-probe.sh /tmp/probe templates/prop-tests.txt` |
| `scripts/prop-tests.sh` | seeded property tests over JSON/PNG/zstd/DataStream/shell/format/pak | `bash .agents/skills/verify-bloodbound/scripts/prop-tests.sh 16` |
| `scripts/fuzz-parsers.sh` | VM tape fuzz of the same parsers | `bash .agents/skills/verify-bloodbound/scripts/fuzz-parsers.sh 50` |
| `scripts/mutation-test.sh` | tests catch known-bad edits of critical functions | `bash .agents/skills/verify-bloodbound/scripts/mutation-test.sh` |
| `scripts/contract-oracle.sh` | Blood math matches the original C++ header oracle | `bash .agents/skills/verify-bloodbound/scripts/contract-oracle.sh` |
| `scripts/smoke.sh` | preview surface + workflow state check | `bash .agents/skills/verify-bloodbound/scripts/smoke.sh [--check]` |
| `scripts/bench-parsers.sh` | parser benchmarks via `blood bench` | `bash .agents/skills/verify-bloodbound/scripts/bench-parsers.sh 10` |
| `scripts/dash-check.mjs` | dashboard snapshot counters + inline scripts parse | `bun .agents/skills/verify-bloodbound/scripts/dash-check.mjs coord/dashboard/index.html` |

Probe rules: exactly one `.blood` file at the probe root (plus `package.blood`, `workspace.blood`); a probe without `vendor/` fails the native link (`native link input is missing`); new tests for ORC are delivered as part files, never written into `main.blood` by a verifier.

## Evidence

- Every script creates `~/.capy/work/verify-bloodbound/<UTC-timestamp>-<name>/` (`$VERIFY_EVIDENCE_DIR` overrides) and prints the path. Copy nothing into the repo.
- Proof standards: capture the command, stdout, stderr and exit code; drive the real surface, not a stub; report a skipped entry point with the attempted command and unmet precondition, never as verified through another path. Preview proof = exit code + `OK <N> sources` + title config/image lines. Dashboard proof = build summary + snapshot counters + `inline client scripts parsed ok`. Test proof = the `ok listed=... failed=0` line and the exact `-k` filter used.
- Report shape: `docs/WORKFLOW.md` §7 template (`Read`, `Comparison`, `Independent recomputations`, `Commands`, `Deferred / risks`, `Next step`). A wave's gate verdict is `ACCEPT` only when the full suite is green and an independent verifier says `ACCEPT`; this skill proves surfaces, not C++ parity by itself.

## Cleanup

- Verification is read-only for the repository: do not edit `main.blood`, `wiki/`, `coord/` or the dashboard during a run.
- Scratch probes live inside the evidence dirs (or `/tmp/midori/<wave>/`); delete a probe dir only after its logs are copied out. Never delete the evidence logs.
- Kill only processes you started (by PID); never kill by process name. The lock wrapper releases its slot through an EXIT trap; if you cancel a run, remove only the stale lock dir of the process you started (`/tmp/blood-heavy.slotN`).
- Do not stop or restart the dashboard server or another agent's heavy run.

## Helpers

- `scripts/lib.sh` — shared env (`BLOODBOUND_REPO`, `BLOOD_EXE`, `BLOOD_RUN`, `ORIGINAL_CPP`, `BLOODBOUND_WORKSHOP`, `VERIFY_EVIDENCE_DIR`), `run_blood`, `evidence_dir`, `build_probe`.
- `templates/` — the part files the scripts append to probes: `prop-tests.txt`, `fuzz-tests.txt`, `bench-parsers.txt`, `mutants.tsv`, `oracle.cpp`.
- `scripts/dash-check.mjs` — parses the dashboard snapshot and inline scripts.

## Feature map

- [Feature map index](features/README.md)
- [Gates and tests](features/gates-and-tests.md)
- [Verification scripts](features/verification-scripts.md) — prop/fuzz/mutation/oracle/smoke/bench recipes
- [Test matrix](features/test-matrix.md) — every test type, status, how to run, gap
- [Threat model: Lua FFI and mod loading](features/threat-model-lua-ffi.md)
- [Preview on Workshop assets](features/preview-workshop.md)
- [Coord dashboard](features/dashboard.md)
- [Coord pipeline state](features/coord-pipeline.md)
- [Value modules in main.blood](features/value-modules.md)
- [World generation modules](features/world-generation.md)
- [Entity and AI modules](features/entities-ai.md)

## Keeping this skill honest

Run the maintenance pass from `.agents/skills/maintain-verification-skill/SKILL.md` after each closed wave: parallel read-only source readers per feature file, one live session driving the mapped features, and at most one commit of proven corrections to this skill directory only.
