# BloodBound — agent contract

- `OpenStarbound/source` under `D:\Projects\BloodStarBound` is read-only and the only source of truth. Every claim about it cites the `file:line` you actually read; undefined symbols become `Deferred` or an explicit injected seam, never invented.
- One writer for `main.blood`: ORC. Never revert other agents' uncommitted changes; stage only your files.
- One logical part = one commit + one wiki page `wiki/m##-*.md`.
- Gates before commit (commands and expected output: `README.md`, "Build, test, run"): `blood check` ok; targeted and full `blood test` `failed=0`; `blood lint` 0 `: error lint` lines (warnings and exit 1 are fine); release build ok; preview exit 0 with `OK 102 sources`.
- Toolchain and cache live on `D:`; compiler `D:\Projects\BloodStarBound\.blood-0.0.30\bin\blood.exe`, cache `D:\Projects\BloodStarBound\.blood-0.0.30\cache`; install nothing on `C:`; never run two heavy `blood.exe` runs at once.
- A wave closes only after an independent verifier returns `ACCEPT`; a `REJECT` blocker gets a regression test and a new verification round.
- Name divergences honestly: `Deferred`, `Injected`, `Divergence`; reproduce original quirks instead of silently fixing them.
- New docs, skills, scripts, wiki pages and reports are in English; old Russian wiki pages and reports stay as evidence.
- Stop on a missing dependency, unknown original symbol, red gate, or a secret in output: record it in `coord/action-log.jsonl` and report; do not guess.

## Where to go next

- Process, gates, report template, state invariants: `docs/WORKFLOW.md`.
- Goals and principles: `docs/GOALS.md`, `docs/PRINCIPLES.md`.
- Decisions: `bash scripts/log.sh docs/decisions.tsv <phase> <decision> <why> <evidence> <result>`.
- Verification: `.agents/skills/verify-bloodbound/SKILL.md`.
- State checker: `bun scripts/check-workflow.mjs` (also the pre-commit hook; install with `bash scripts/install-hooks.sh`).
- Project skills: read `.agents/skills/<name>/SKILL.md` before the matching work.
