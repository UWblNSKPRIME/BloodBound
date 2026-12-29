---
name: verify-bloodbound
description: "Use when asked to prove BloodBound still works, to run or audit its gates, to verify a ported wave/module against the original, or to keep the verification feature map honest. Drives the real surfaces: blood.exe toolchain gates, the release bloodbound.exe preview on Starbound/Workshop assets, the coord dashboard, and the coord pipeline state."
---

# Verify BloodBound

BloodBound is a Blood port of OpenStarbound. Its user-facing surfaces are (1) the `blood.exe` toolchain over `main.blood`, (2) the release `bloodbound.exe` preview on Starbound/Workshop assets, (3) the coord dashboard, and (4) the coord state files that close waves. This skill is the scripted way to drive those surfaces and capture evidence.

The feature map lives in [`features/README.md`](features/README.md). Read the index, then use one feature file as the recipe. Keep implementation details out of verification: drive commands, capture output, compare with the expected observable result.

## Baseline preconditions

- Repository: `D:\Projects\BloodStarBound\BloodBound` (git branch `main`). Original C++ is read-only at `D:\Projects\BloodStarBound\OpenStarbound\source`; never edit it.
- Toolchain: `"/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe"` with `BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-cache'` (never install anything on `C:`).
- Assets: `D:/Steam/steamapps/workshop/content/211820` for the preview surface.
- Bun is available for `coord/dashboard/build.mjs`.
- Never create extra `.blood` files inside the repository working tree. For a probe, use a scratch folder with exactly one `.blood` file plus `package.blood`, `workspace.blood` and `pkg/`.

## Doctor

Run once per session before driving anything:

```bash
bash .agents/skills/verify-bloodbound/scripts/doctor.sh
```

It prints the repo, `HEAD`, working-tree change count, `main.blood` line count and SHA256, the toolchain path and cache, then `blood check main.blood` which must end with `ok: check`.

## Proof and skip reporting

- Capture the command, stdout, stderr and exit code for every CLI step.
- Store artifacts under `~/.capy/work/verify-bloodbound/<run-id>/` (never inside the repo, never deleted by cleanup).
- Record the feature ID and entry point used with every artifact.
- Report an unreachable path with the attempted command and the unmet precondition; do not report a skipped entry point as verified through a different path.
- A wave's gate verdict is only `ACCEPT` when the full test suite is green and the independent verifier report says ACCEPT; this skill proves the surfaces, not the C++ parity itself.

## Isolation and cleanup

- Verification runs read-only against the repository; do not commit, push or edit `main.blood`, `wiki/`, `coord/` during a verification pass.
- The dashboard server on `http://localhost:7317` may already be running; the static snapshot check does not need it and must not restart it.
- Blood heavy runs (`test`, `lint`, `build`) are serialized: never run two heavy `blood.exe` processes at once on this machine.
- Scratch probes go under `~/.capy/work/verify-bloodbound/<run-id>/` and can be removed after the evidence is saved.

## Feature map

- [Feature map index](features/README.md)
- [Gates and tests](features/gates-and-tests.md)
- [Preview on Workshop assets](features/preview-workshop.md)
- [Coord dashboard](features/dashboard.md)
- [Coord pipeline state](features/coord-pipeline.md)
- [Value modules in main.blood](features/value-modules.md)
- [World generation modules](features/world-generation.md)
- [Entity and AI modules](features/entities-ai.md)

## Keeping this skill honest

Run the maintenance pass from `.agents/skills/maintain-verification-skill/SKILL.md` after each closed wave: parallel read-only source readers per feature file, one live session driving the mapped features, and at most one commit of proven corrections to this skill directory only.
