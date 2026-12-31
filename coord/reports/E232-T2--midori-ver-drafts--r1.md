# E232-T2 — midori-ver-drafts — r1

**Verdict: ACCEPT.** v0.1.0 is fixed on the annotated tag `v0.1.0` (commit `6e794c8`, tagged 2026-12-31 11:30:17 +0300, tag message carries the gate summary), the release report exists (`coord/reports/E232-T2--orc-impl--r1.md`), and I re-ran the snapshot's own gates from the tag blob: `check` ok, full suite 597/597, lint 0 `: error lint`. The release build and the preview run were not re-executed by me (details below).

## State verified

- `git rev-parse v0.1.0^{commit}` = `6e794c845cd6f98603a848f0c69a8c2ef5a83c74`, an annotated tag on the `main` history.
- `git show v0.1.0:main.blood | tr -d '\r'` = 138,224 lines, LF SHA-256 `a88a17c5687dc645d664760474bc2b934b31f0b3f5a30f4faa94946cb386e538`; the report's `1522661523c8…` is the same file with CRLF line endings. 597 `test "` blocks in the blob.
- `coord/tasks.json` E232-T2: `status: done`, `commit: 6e794c8`, note matches the report; `coord/reports/E232-T2--orc-impl--r1.md` exists.
- Skeleton (`package.blood`, `workspace.blood`, `vendor/`, `pkg/`) is byte-identical between `v0.1.0` and HEAD, so the probe built with the current skeleton compiles the release blob unchanged.

## Commands (probe `probe_v010` = `git show v0.1.0:main.blood`, lock wrapper)

| Gate | Reported by ORC | Re-run by me |
|---|---|---|
| `blood check` | ok | `ok: check`, exit 0 (21 s) |
| full suite | 597/597 | `ok listed=0 picked=597 executed=597 passed=597 failed=0 skipped=0 refused=0`, exit 0 (107 s) |
| `blood lint` | 0 `: error lint` (warnings only, exit 1) | exit 1, `grep -c ": error lint"` = 0 (warnings only) |
| release build | `blood build --release --opt 2`, `bloodbound.exe` 854,528 B, SHA-256 `17a9ced8…` | **not re-run.** A build attempt was left waiting on the machine lock for 40 min and cancelled per CREW.md ("do not hold the lock with a release build or lint unless ORC asked"). The `bloodbound.exe` currently in the working tree is a later rebuild (1,075,712 B, SHA-256 `277d1b77…`, 2026-12-31 23:53), so the release binary's size/hash cannot be corroborated from disk. |
| preview | `./bloodbound.exe --workshop …` exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` | **not re-run** on the release binary (it is no longer on disk). The same preview gate was independently observed green on other snapshots (e.g. `E232-T1--midori-verify-skill-maint--r1.md`, `OK 102 sources`). |

Acceptance line from the card: `blood check + blood lint + blood build --release --opt 2 -o bloodbound.exe` with D:, release commit/tag, final report — check, lint, the tag and the report are confirmed here; the release build is confirmed only by the ORC report and the tag message.

## Notes (non-blocking)

- This is a verification pass only; no product change is requested.
- The audit table rows for E232-T1/E232-T2 should flip from "unstated"/"no verifier report" once `bun scripts/g3-audit.mjs` is re-run after this pass (both reports state the verdict in the first lines).

## Next step

No change requested for E232-T2.
