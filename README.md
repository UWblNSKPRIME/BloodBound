# BloodBound

A rewrite of OpenStarbound into the Blood language using the REA method
(Reverse Engineer Anything, https://github.com/morluto/rea) adapted to source
code: inventory the original -> trace dependencies -> port with byte-for-byte
parity -> tests -> a separate commit + a wiki page.

- Module plan and porting order: `wiki/00-plan-modules.md`
- Each ported part = one commit + one wiki page `wiki/mNN-*.md`
- Original (read-only): `D:\Projects\BloodStarBound\OpenStarbound\source`
  and the asset-free copy `D:\Projects\BloodStarBound\starbound-no-packed-assets\source`

Generic optimizations come only from algorithm invariants, with no assumptions
about a specific scene or input (the `blood-dropin-opt` skill). Drop-in
compatibility means the same public names, data format, operation order and
float semantics.

## Environment and cache

- Blood compiler cache for this project: `D:\Projects\BloodStarBound\.blood-cache` (on `D:`, outside git).
- The optional PowerShell profile function `blood` sets it only when run from `D:\Projects\BloodStarBound`; other projects keep the shared cache.
- A direct `blood.exe` call or `powershell -NoProfile` bypasses the profile; export `BLOOD_CACHE_DIR` manually in bash.
- Details: `docs/WORKFLOW.md` §4.

## Where things live

- `AGENTS.md` — short agent contract.
- `docs/WORKFLOW.md` — roles, wave loop, gates, state invariants, checker, lessons.
- `docs/GOALS.md`, `docs/PRINCIPLES.md` — goals and decision principles.
- `docs/decisions.tsv` — decision log (`scripts/log.sh` appends rows).
- `.agents/skills/` — project skills, including `verify-bloodbound` with its feature map.
- `scripts/check-workflow.mjs` — state checker, run by `.githooks/pre-commit`.
