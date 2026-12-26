# E187 / M04bs — StagehandDatabase + CodexDatabase + PlayerBlueprints + Rebuilder + WorldRenderData models

Originals read in full: game/StarStagehandDatabase.hpp (24) + .cpp (36), game/StarWorldRenderData.hpp (63, header-only, no .cpp), game/StarCodexDatabase.hpp (24) + .cpp (42), game/StarPlayerBlueprints.hpp (29) + .cpp (38), game/StarRebuilder.hpp (24) + .cpp (46).

## StagehandDatabase (stagehanddb_*)

- Registry model: entries as (type, config Json) pairs in registration order. Register: duplicate type name -> refuse with verbatim text `Repeat stagehand type name '<type>'` (cpp:19-20).
- createStagehand = `star_json_merge(base ?? Null, extra)` (M06f star_json_merge, main.blood:9394): missing stored type merges over a Null base, exactly like jsonMerge(base, extra) with absent base. Returned Value is the merged config (Stagehand object ctor deferred downstream).
- Load path is INJECTED: `stagehanddb_load(db, files, load_ok, err_text)` — on first injected failure returns `(db, false, "Error loading stagehand type '<file>': <err>")` (cpp:26-28 wrap); empty file list never errors. Per-file `type` extraction + registration is done by the register entry point the caller drives with real configs.

## CodexDatabase (codexdb_*)

- Registry over E186 `CodexM`/`codex_new`. `codexdb_rewrite_icon(cfg, file, default_icon)`: icon field (or injected `defaultIcon` from codex.config when absent) rewritten via `apath_relative_to(file, iconOrDefault)` — E170 apath_relative_to (main.blood:42861): absolute given returned verbatim, else directory(file)+given.
- Register: load failure (injected) -> `"Error reading codex config {file}: {err}"` (cpp wrap, verbatim); duplicate id -> verbatim `"Duplicate codex named '<id>', config file '<file>'"` (cpp:22). `codexdb_find` miss -> `.None` (upstream returns empty CodexPtr).

## PlayerBlueprints (pblue_*)

- known/new descriptor sets over E35 `SDesc`; every op goes through `desc_singular` (main.blood:5065) so count is always reset to 1, identity via `desc_key` (main.blood:5064, `name|params`).
- `pblue_add` inserts into `fresh` ONLY when the `known` insertion was newly added (cpp:22-27): re-adding a known blueprint never re-marks it new. `pblue_mark_read` removes from `fresh` only.
- Json ctor/toJson: keys `knownBlueprints`/`newBlueprints` arrays of `desc_from_json_spec`/`desc_to_json_spec` (main.blood:6565/6592); load dedups via the same add path.

## Rebuilder (rebuilder_*)

- Lua error-handler chain modelled with INJECTED handler outcomes (no live lua_State): handlers are script ids; per handler the caller supplies `handler_outcomes[i]`, `handler_nulls[i]`, `attempt_errors[tried-1]`.
- Verbatim chain semantics (cpp:30-44): injected null -> break, return false; outcome EQUAL to current store (`star_json_equal`, main.blood:9312) -> break false; else store = outcome, tried++, attempt error read; empty attempt error -> return true; non-empty -> last_error = error, continue. RecursiveMutexLocker unmodelled.

## WorldRenderData (wrender_*)

- Header-only render-state model; payloads (Drawable/Particle/ParallaxLayer) are ids-as-i64 lists, `has_particles` models the `List<Particle> const*` pointer. `wrender_clear` = tiles size {0,0} + all lists cleared + particles=nullptr, with is_fullbright/dim_level PRESERVED (clear at hpp:50-60 touches nothing else; geometry/tileMin/lightMap/sky/dimColor unmodelled, documented).

Gate: blood test 250/250 (E187 covers Stagehand register/repeat/merge hp 10->99/load error wrap/empty-load ok; CodexDB register/find/icon rewrite incl. absolute default icon/dup/load error; Blueprints add known+new/re-add no dup/markRead keeps known drops new/Json round-trip; Rebuilder no-handlers false/0/one-handler success true/tried=1/error unchanged/second-handler-equal-store break false tried=1/null first -> false/0; Render clear preserves fullbright/dim). blood check/build ok.