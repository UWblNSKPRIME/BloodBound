# PLAN — orc toolchain 0.0.30 — r1

**Migration** per `coord/reports/BLOD-TOOLCHAIN--midori-trial-029-030--r1.md`: compiler and cache moved to `.blood-0.0.30` (both installed under `D:\Projects\BloodStarBound`; a fresh `cache` directory). The `from_raw-libc-029.patch` blocks were applied by nearest-line text match; the 7 spots the patch could not reach (`p1b_img_load` changed by the fix wave, `p1b_frame_rect`, `p3l_host`, `p3l_run`, four `bloodbound.P3l` tests) got `std.os.Libc` from the 0.0.30 `service_wiring` diagnostics. Toolchain references updated to 0.0.30 across `AGENTS.md`, `docs/WORKFLOW.md`, `README.md`, `docs/playable-release-plan.md`, `scripts/playable.mjs`, `scripts/check-workflow.mjs` and the verify-bloodbound skill. `main.blood` 163 866 lines.

**Gates** (0.0.30, `SDL_VIDEODRIVER=dummy`, dummy audio, lock wrapper): check ok; full **735/735** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`; `playable.mjs title --skip-gates` 5/5; check-comments 0; `playable.mjs parts` ok.

**Wiki**: `wiki/m28a-toolchain-0030.md`.
