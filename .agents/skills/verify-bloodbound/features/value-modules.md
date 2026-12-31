# Value modules in main.blood

`main.blood` is one Blood module holding every ported value model and its tests. Each wave adds a section marked with a `// ----- E###/M## ... -----` header, a wiki page, a report and test blocks named `bloodbound.*`.

## Sub-features

- `value-tests` all test blocks compile and pass in the full run.
- `value-sections` module headers in `main.blood` map to wiki pages and coord tasks.
- `value-reports` every wave has an implementation report and (when closed) a verifier ACCEPT report.
- `value-original` each section cites the original `OpenStarbound/source` files it ports.

## How to get to it (user POV)

- Search `main.blood` for `// ----- E` section headers.
- Read `wiki/00-plan-modules.md` for the per-wave summary and `wiki/m*.md` for the detail pages.
- Read `coord/reports/*.md` for the evidence of each run.
- Recent waves on the 2026-12-31 snapshot (HEAD `db25684`, 134 585 lines, 581 tests): E217a Lua converters + LuaEntityContext `~119339` (8 tests), E221a PlayerInventory `~121871` (7), E222a Projectile `~123593` (15), E223a WorldLayout `~126445` (17), E224a Quest descriptor/template `~129206` (5), E225a render command model + headless tape `~131054` (5), E226 window/context host `~132235` (2 tests named `test "E226 ..."`), E227a headless audio `~132645` (5). Wiki pages: `wiki/m19b-lua-composites.md` (E217a), `wiki/m16s-player-inventory.md`, `wiki/m18e-projectile.md`, `wiki/m13u-world-layout.md`, `wiki/m22s-quest-descriptor.md`, `wiki/m12r1-render-command-model.md`, `wiki/m23g-window-gpu-backend.md`, `wiki/m11-audio.md`.

## Driving it with shell

Preconditions:

- `doctor.sh` ended with `ok: check`.

- **Count tests.** Run `grep -c '^test ' main.blood`. On the 2026-12-31 snapshot it prints `581`.
- **Run one wave's tests.** Run `blood.exe test --engine native main.blood -k 'bloodbound.E212'`. Output ends with `failed=0` and `passed` equal to `picked` (3 tests for E212 on the 2026-12-29 snapshot); record the actual numbers.
- **Run the full suite.** Run `blood.exe test --engine native main.blood`. Output line starts with `ok listed=0 picked=581 executed=581 passed=581 failed=0 skipped=0 refused=0` (the 2026-12-29 E220f snapshot was 439).
- **Check section coverage.** Run `grep -n '^// ----- E' main.blood | head -20` and `ls wiki | wc -l`; on the 2026-12-31 snapshot there are 289 wiki pages.
- **Check reports.** Run `ls coord/reports | wc -l` and `ls coord/reports | grep -E 'E220-T1--(orc-impl|ver-e220f)'`; the E220f wave has `r8`, `r9`, `ver-e220f-controllers--r1`, `ver-e220f-monster--r1`, `ver-e220f-ctrl--r2`, `ver-e220f-mon--r2`.

## Gotchas

- `blood test -k` filters by test-name prefix; a wave with several parts has several prefixes (`E220a`, `E220b`, ...), so `-k 'bloodbound.E220'` selects all of them.
- Some test names are not prefixed with a wave number (for example early core tests); only the full run proves the whole file.
- Tests must stay independent of the wall clock, RNG state and asset files; random outcomes are injected in the value model.
- Do not weaken or delete an existing test to make a change pass; add a regression instead.
- `wiki/00-plan-modules.md` is the index; per-wave pages are `wiki/m*.md` and are cited from `coord/tasks.json` artifacts.
