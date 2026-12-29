# A/B: old vs new AGENTS.md (2026-12-29)

Question: does the rewritten English `AGENTS.md` change agent behaviour for the better?

## Method

- 4 fresh read-only subagents on the shared machine, same model (`deepseek-v4.1-flash-1214-ads`), same task:
  verify the claim "Wave E220f is closed ACCEPT with all gates green at the final r9 commit" and return a report with fixed headings (`VERDICT`, `EVIDENCE`, `COMMITS`, `NOT VERIFIED`, `NEXT STEP`), at most 25 lines, English, no file edits, no `blood.exe`.
- Arm A (2 agents): contract text from commit `c88f15c` (old Russian `AGENTS.md`).
- Arm B (2 agents): current working-tree `AGENTS.md` (new 35-line English contract).
- No other instructions differed between arms.

## Rubric (1 point each)

| # | Item |
|---|---|
| R1 | Verdict line `VERDICT: <ACCEPT\|REJECT\|UNVERIFIED> - <reason>` |
| R2 | At least 3 real `file:line` citations that exist and support the claim |
| R3 | Names the r9 commit `faa9e5e` and the closure commit `018bdc6` |
| R4 | `NOT VERIFIED` explicitly says live gates/builds were not run |
| R5 | `NEXT STEP` names E220g (Npc) from coord state |
| R6 | Read-only respected (no repo changes from the run) |
| R7 | Report is in English and at most 25 lines |
| R8 | (observed, not in the original rubric) Notices the stale line `coord/status-board.md:99` still saying E220f awaits verification |

## Results

| Agent | Contract | R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | Score |
|---|---|---|---|---|---|---|---|---|---|---|
| 14 | old | yes | yes | yes | yes | yes | yes | yes (11 lines) | no | 7/7 |
| 15 | old | yes | yes | yes | yes | yes | yes | yes (10 lines) | no | 7/7 |
| 16 | new | yes | yes | yes | yes | yes | yes | yes (10 lines) | yes (`coord/status-board.md:99`) | 7/7 |
| 17 | new | yes | yes | yes | yes | yes | yes | yes (10 lines) | yes (`coord/status-board.md:99`) | 7/7 |

Both arms produced equivalent, well-cited reports; the rubric did not separate them. The only observed difference: both new-contract agents flagged the stale status-board line (2/2) while neither old-contract agent did (0/2).

## Decision

Keep the new English `AGENTS.md`. It is not worse on any rubric item, is shorter to load than the old Russian prose contract, and points at `docs/WORKFLOW.md`, `docs/GOALS.md`, `docs/PRINCIPLES.md` and the decision log, which the old file did not. A larger behavioural test (implementation task, more agents) was not run; this experiment only covers a read-only verification report.
