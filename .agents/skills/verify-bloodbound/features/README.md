# BloodBound verification map

This directory is the maintained source for verifying the user-facing behavior of BloodBound. Read this index before driving anything, then use the matching feature file as the recipe.

## Baseline preconditions

- Repository `D:\Projects\BloodStarBound\BloodBound` on branch `main`; `main.blood` is the single code file.
- Toolchain: `"/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe"` with `BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-0.0.28\cache'`.
- Workshop assets for the preview: `D:/Steam/steamapps/workshop/content/211820`.
- Bun available for the dashboard build.
- Run `.agents/skills/verify-bloodbound/scripts/doctor.sh` first and require `ok: check`.
- Never edit the original `D:\Projects\BloodStarBound\OpenStarbound\source`; never install on `C:`.
- Keep exactly one `.blood` file in any scratch probe directory (plus `package.blood`, `workspace.blood`, `pkg/`).

## Driving conventions

- Start every recipe from the baseline state unless its preconditions say otherwise.
- Treat every command as literal; run shell commands from the repository root unless the recipe changes directory.
- Serialize heavy `blood.exe` runs (`test`, `lint`, `build`): one at a time on this machine.
- Verification is read-only for the repository: do not commit, push, or edit `main.blood`, `wiki/`, or `coord/` while verifying.
- Save evidence to `~/.capy/work/verify-bloodbound/<run-id>/`; never delete proof artifacts during cleanup.

## Proof and skip reporting

- CLI proof includes the command, stdout, stderr and exit code.
- Preview proof includes the exit code, the `OK <N> sources` line and the resolved title config/image lines.
- Dashboard proof includes the build summary line, the snapshot counters and the `inline client scripts parsed ok` line.
- Report an unreachable path with the attempted command and the unmet precondition; do not report a skipped entry point as verified through another path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order.

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with shell` starts with `Preconditions:` and uses labeled bullets that pair each user action with an exact command and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

## Features

- [Verification scripts](./verification-scripts.md) covers the prop/fuzz/mutation/oracle/smoke/bench scripts and their evidence locations.
- [Test matrix](./test-matrix.md) maps every test type to its status, command and gap.
- [Threat model: Lua FFI and mod loading](./threat-model-lua-ffi.md) records the Lua FFI and mod-loading boundary risks and controls.
- [Gates and tests](./gates-and-tests.md) covers the five gates over `main.blood`: check, targeted and full tests, lint, release build, preview.
- [Preview on Workshop assets](./preview-workshop.md) covers launching the release `bloodbound.exe` against the Starbound/Workshop content.
- [Coord dashboard](./dashboard.md) covers the static dashboard snapshot, its validation and the live server.
- [Coord pipeline state](./coord-pipeline.md) covers `coord/tasks.json`, `agents.json`, `status-board.md`, `action-log.jsonl` and their consistency with git.
- [Value modules in main.blood](./value-modules.md) covers the ported value-model modules (incl. 2026-12-31 waves E217a/E221a/E222a/E223a/E224a/E225a/E226/E227a) and their test blocks.
- [World generation modules](./world-generation.md) covers terrain selectors, spawner, ambient, parallax/biome, collision and E223a WorldLayout modules.
- [Entity and AI modules](./entities-ai.md) covers EntityMap, EntityFactory, Object, Plant, Monster, Npc and E220h world roles/net-delta waves.
