# M28a — toolchain switched to blood 0.0.30

Migrated 2027-01-02: compiler `D:\Projects\BloodStarBound\.blood-0.0.30\bin\blood.exe`, cache `D:\Projects\BloodStarBound\.blood-0.0.30\cache`. Trial and numbers: `coord/reports/BLOD-TOOLCHAIN--midori-trial-029-030--r1.md`.

- 0.0.30 keeps `std.os.from_raw` but gives it `needs { std.os.Libc }`; the capability propagates through the graph, so 25 functions and `main` gained `std.os.Libc` in their `needs`, and 26 test `provide` blocks gained it too (76 lines, no logic change). Applied from `from_raw-libc-029.patch` by text match against the current `main.blood`; the blocks the patch could not reach (`p1b_img_load`, `p1b_frame_rect`, `p3l_host`, `p3l_run` and the four `bloodbound.P3l` tests) were fixed from the 0.0.30 `service_wiring` diagnostics.
- Number ownership rules of 0.0.30 report 0 findings on the tree.
- References updated to 0.0.30: `AGENTS.md`, `docs/WORKFLOW.md`, `README.md`, `docs/playable-release-plan.md`, `scripts/playable.mjs`, `scripts/check-workflow.mjs` and the verify-bloodbound skill (`SKILL.md`, `lib.sh`, `doctor.sh`, two feature pages). `blood-run.sh` takes the compiler path as its argument, so it needs no change.
- 0.0.28 stays installed for reference; the trial reports 0.0.29 as unnecessary (same patch works on both, 0.0.30 is faster: warm check 0.83 s vs 1.65 s, test 73 s vs 106 s).

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`, lock wrapper)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| full suite | 735/735, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
| `playable.mjs title --skip-gates` | 5/5 |
| check-comments / `playable.mjs parts` | 0 findings |
