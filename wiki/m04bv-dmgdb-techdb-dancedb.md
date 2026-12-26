# E190 / M04bv — DamageDatabase + TechDatabase + DanceDatabase models

Originals read in full: game/StarDamageDatabase.hpp (44) + .cpp (68), game/StarTechDatabase.hpp (50) + .cpp (63), game/StarDanceDatabase.hpp (45) + .cpp (70).

## DamageDatabase (dmgdb_*, hit_type_from_name)

- HitType reverse map added: Hit=0, StrongHit=1, WeakHit=2, ShieldHit=3, Kill=4 (forward hit_type_name already existed at main.blood:3451).
- Elemental types from `/damage/elementaltypes.config`: resistanceStat + damageNumberParticles keyed by HitTypeNames.getLeft (unknown hit names map to -1 here). Stored in StringMap — lookup is CASE-SENSITIVE (test asserts "Default" misses).
- Kinds from .damage files: kind = getString("kind"); duplicate -> `Duplicate damage kind Name {name}. configfile {file}`; effects material -> hit -> {sounds (default []), particles (default [])} flattened to pair list; elementalType getString default "default"; undefined elemental type -> `Undefined elemental type {et} in damage kind {name}`.
- Lookup maps: kinds are CaseInsensitiveStringMap upstream — modelled case-insensitively on both sides (like E189, deviation documented); damageKind("") falls back to "default"; misses -> `Unknown damage definition with kind '{kind}'.` / `Unknown elemental type with name '{name}'.` verbatim.

## TechDatabase (techdb_*, techtype_*)

- TechType Head=0, Body=1, Legs=2 (hpp:13-17) + names.
- parseTech: name, path, parameters = whole config, type via TechTypeNames (unknown -> -1 model), scripts transformed by AssetPath::relativeTo(path, s), animationConfig = optString("animator") mapped relativeTo, description/shortDescription, rarity via RarityNames (rarity_from_name main.blood:27702, unknown -> Common=0 documented), icon relativeTo.
- Duplicate -> `Duplicate tech named '{name}', config file '{file}'`; tech() miss -> `No such tech '{name}'` (verbatim, cpp:22/34 forms). Parse-error wrap `Error reading tech config {path}` is caller-injected (no failure injection passed here).

## DanceDatabase (dancedb_*)

- readDance: name, states (toString each), cycle getFloat, cyclic getBool, duration getFloat, steps.
- Object steps: optString bodyFrame/frontArmFrame/backArmFrame, opt offsets jsonToVec2F default (0,0), optFloat rotations default 0. **BUG preserved**: `backArmRotation` reads `"frontArmRotation"` again (cpp:46) — test sets frontArmRotation=0.25/backArmRotation=9.0 and asserts back_rot==0.25.
- Array steps: indices 0/1/2 optStrings, 3/4/5 opt vec2, rotations 0.0f (cpp:56-62).
- Ctor: per-file read errors are logged (`Error loading dance file {file}: {err}`) and the dance skipped — modelled via injected load_ok. getDance miss -> log + the "assetmissing" dance (get_with_fallback returns .None when even that is absent).

Gate: blood test 253/253 (E190 covers HitType names both directions, elemental case-sensitivity, kind register/dup verbatim/undefined-elemental verbatim, case-insensitive kind lookup incl. ""->default miss, effect sounds/particles pair fetch with [] defaults, TechType names, parseTech relativeTo scripts/icon/animator + rarity, tech register/dup verbatim/error text, Dance object+array steps incl. backArmRotation bug, register load-error wrap, assetmissing fallback). blood check/build ok.