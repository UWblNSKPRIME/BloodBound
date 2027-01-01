# PLAN — orc btools wave — r1 (JSON limits, bounded log writers)

**Applied** per `coord/reports/PLAN--midori-imp-btools--r1.md`: appended `impl1.blood` + `tests1.blood` (main.blood 163 275–163 866) and the six replacements in existing blocks (`e218c_live_json`, `e218c_live_ref_ok`, `pord_apply_json` × 3 sites, `p1b_save_log`); applied `playable-bounded-writer.patch` by hand because the `runCheck` context changed with the title scenario revision — all seven writes now go through `writeBounded` (cap 1 MiB plus a drop marker). The new `blood-run.sh` from the Captain is already installed outside the repo.

**Gates** (blood 0.0.28, `SDL_VIDEODRIVER=dummy`, lock wrapper): check ok; `bloodbound.Bt` 5/5; full **735/735** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`; `playable.mjs title --skip-gates` 5/5 (run `20270101T132523Z-42`).

**Wiki**: `wiki/m27a-untrusted-limits-and-bounded-logs.md`.
