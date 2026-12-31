# BloodBound — agent contract

- The original `OpenStarbound/source` under `D:\Projects\BloodStarBound` is the only source of truth and is read-only.
- Every claim about the original cites the `file:line` you actually read; undefined symbols become `Deferred` or an explicit injected seam, never invented.
- One logical part = one commit + one wiki page `wiki/m##-*.md`; one writer for `main.blood` — ORC only.
- Never revert other agents' uncommitted changes in this shared checkout; stage only your files.
- After every edit: `blood test`; at the end of a part: `blood check` + `blood lint` + release build.
- Gates (all must be green before commit): `blood check main.blood` -> `ok: check`; targeted and full `blood test --engine native main.blood` -> `failed=0`; `blood lint` -> 0 `: error lint` lines (warnings and exit 1 are fine); release build ok; `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` -> exit 0, `OK 102 sources`.
- Toolchain and cache live on `D:` (`BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-cache'`; compiler is blood 0.0.28 at `D:\Projects\BloodStarBound\.blood-0.0.28\bin\blood.exe` with its own cache `D:\Projects\BloodStarBound\.blood-0.0.28\cache`, switched 2026-12-31); install nothing on `C:`; never run two heavy `blood.exe` runs at once.
- A wave closes only after an independent verifier (not the author) returns `ACCEPT`; fix `REJECT` blockers with regression tests, then re-verify.
- Document divergences honestly: `Deferred`, `Injected`, `Divergence`; reproduce original quirks instead of silently fixing them.
- New docs, skills, scripts, wiki pages and reports are in English; old Russian wiki/reports stay as evidence.

## Where to go next

- Deep process, gates, invariants and lessons: `docs/WORKFLOW.md`.
- Goals: `docs/GOALS.md` (main goals: G1 mod compatibility, G2 multiplayer); principles: `docs/PRINCIPLES.md` (both `accepted`).
- Significant decision -> append a row: `bash scripts/log.sh docs/decisions.tsv <phase> <decision> <why> <evidence> <result>`.
- Verify the repo: `.agents/skills/verify-bloodbound/SKILL.md`; run `.agents/skills/verify-bloodbound/scripts/doctor.sh` first.
- State checker: `bun scripts/check-workflow.mjs` (also runs from the `.githooks/pre-commit` hook; install with `bash scripts/install-hooks.sh`; `--no-verify` only in an emergency with an action-log note).

## When to use which skill (`.agents/skills/`)

- `verify-bloodbound` — prove gates, preview, dashboard, coord state and the feature map still work.
- `maintain-verification-skill` / `create-verification-skill` — keep the feature map honest after each closed wave.
- `blast-radius` — before editing shared types, registries or helpers in `main.blood`; prove the safety fact by running code.
- `benchmark-checklist` + `perf-evidence-report` — any performance measurement or speedup claim.
- `recall` — rebuild context when resuming a long thread or wave.
- `sharpen` — when a task is stated broadly: deepen it to experiment-settled decisions and rewrite the prompt.
- `project-goals`, `design-principles`, `show-me-your-work` — goals, principles and the decision log above.

## Stop rules

- Missing dependency, unknown original symbol, red gate, or a secret in output: stop, record in coord/action-log, report; do not guess.
- Paused work: leave `coord` consistent and the tree staged-free; resume from `docs/WORKFLOW.md` §6.
