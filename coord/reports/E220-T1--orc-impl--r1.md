# E220-T1 / E220a — ORC implementation report (r1)

orchestrator-01 (freecode, model free) · 2026-12-28 · status: implemented by ORC, ORC gates green, independent verification pending.

## What

Implemented E220a "minimal EntityMap registry" (id allocation/bounds/exhaustion, uniqueId binding/conflicts/unbinding, add/remove/lookup on test entities) in `main.blood` directly, because Codex CLI remained unavailable (codex-cli 0.180.0 gateway `https://api.keyruo.com/v1` answered 403 to `codex exec`; gap-26 `codex-gap-26` was not written, so the contract was derived by ORC from `OpenStarbound/source/game/StarEntityMap.cpp:8-16,18-48,51-90,145-157`, `StarEntityMap.hpp:22-59`, `core/StarMathCommon.hpp:316-323`, `core/StarRect.hpp:350-356,433-435`, `game/interfaces/StarEntity.hpp:34-45`, `StarGameTypes.hpp:120-123`). Recon: `coord/reports/E220-T1--codex-rcn-15--r1.md` §2 and wave table (E220a–h). E219d (`main.blood:71879-72669`) is unchanged.

## Integrated code (`main.blood:72670-73100`, LF)

- 72670-72689: header, `EM_MAX_BOUND_BOX: f32 = 10000.0f32`, `EM_NO_SPACE_ERR`, `EmEntity { id, ent_type, pos: LV2, box_mn: LV2, box_mx: LV2, unique_id: Option<str> }`, `EmMap { entries, next_id, begin_id, end_id }`, `em_new`.
- 72691-72699: `em_entity_new` — f64 boundary; position and bound box narrowed to f32 once (C++ stores Vec2F/RectF).
- 72700-72740: `em_size`, `em_index` (-1 when absent), `em_contains`, `em_entity`, `em_ids` (insertion order), `em_unique_id` (0 = NullEntityId; exact `str` equality), `em_unique_entity`.
- 72741-72774: `em_full` — capacity `end - begin` (negative never full, 0 always full, inclusive end not counted); `em_reserve_id` — full error text, skips occupied ids with `cycle_increment_i64`, sets `next = cycle_increment(id)`, reserved id not stored; `em_maybe_reserve_id` — full check first (also for 0/occupied), None for 0/occupied, free id accepted even outside range, `next` untouched; `em_reserve_specific` — 0 → plain reserve, free → itself, occupied → `next = id` then reserve.
- 72776-72800: `em_add` — failure order: (1) duplicate id `Duplicate entity id '<id>' in EntityMap::addEntity`, (2) `isNegative` on either axis or f32 width/height > 10000 → `Entity id: <id> type: <type> bound box is negative or beyond the maximum entity bound box size in EntityMap::addEntity`, (3) id 0 → `Null entity id in EntityMap::addEntity`, (4) engaged unique id (including `Some("")`) already bound → `Duplicate entity unique id (<unique>) on entity id (<id>) in EntityMap::addEntity`; message text via Blood interpolation `"${...}"` (`+` on `str` is rejected). On success appends the entry (binds both keys).
- 72801-72815: `em_remove` — finds by id, returns `Some(entity)` and drops both keys (entry removal also unbinds unique); unknown id → `None`, map unchanged.
- 72816-72844: test helpers `e220a_ent`, `e220a_box`, `e220a_none`, `e220a_some`, `e220a_ids_are`, `e220a_sorted3`.
- 72845-73100: 3 test blocks (18 derived groups):
  - `bloodbound.E220a reserve ids` 72845-72933 — fresh reserve/next/no-store; skip occupied; inclusive end + wrap `cycle_increment(4,1,4)=1`; capacity quirk (cap = end-begin, id 2 free but full); exact error text; full check precedes `None` in maybeReserve; `next` untouched; out-of-range free id 99; `reserve(0)`; free request does not move `next`; occupied request sets `next = id` then skips; `begin == end` capacity 0 (always full) for all four entry points; `end < begin` never full.
  - `bloodbound.E220a add errors` 72934-73002 — duplicate id before box/null/unique; id 0 with bad box → box error (type printed); id 0 with ok box + taken unique → null id; negative box X/Y; width/height 10000.01; zero box and 10000x10000 accepted; f32 boundary 10000.0004 ok vs 10000.001 error; f32 width span -5000..5000 ok vs ..5000.001 error; unique conflict text; `Some("")` engaged conflicts `()`; several `None` uniques ok; failed add leaves map and unique binding unchanged and retry succeeds.
  - `bloodbound.E220a remove lookups rebind` 73003-73100 — three entries incl. `None` and `""` unique; f32 entity fields; lookup by id (0/-1/missing); unique lookup case-sensitive; remove frees both keys and returns entity; double remove/0/999 → None; removing a None-unique entry keeps `""` binding; re-add freed id+unique; duplicate id again rejected; replace = remove+add and old unique moved to another id; conflict then free owner then retry; freed id reused via reserve (skip occupied 1 → freed 2); capacity 4 reached → reserve reports exhaustion while id 5 is free.

## Divergences (documented in wiki)

- Entries in insertion order (C++ SpatialHash2D order is unspecified; tests rely on insertion order as model contract / sort where needed).
- No spatial map, no `BiHashMap`, no `geometry.splitRect`: unique lookup is linear; add/remove touch no index.
- Value model: mutations return a new `EmMap` (Vec copy); C++ mutates in place. Exceptions replaced by a `str` error in a tuple (`""` = ok).
- Position/metaBoundBox stored as f32 (`LV2`); `em_entity_new` narrows f64 inputs once.
- `end < begin`: never full; reserve from an occupied `next` would loop forever as in C++ (not exercised). `begin == end`: always full.
- On error `reserve(id)` leaves `next` unchanged (C++ full `maybeReserve` throws before `m_nextId = entityId`).

## Probe history (sandbox outside repo: %TEMP%\opencode\E220a)

- `impl.blood` (snippet) + `full\probe.blood` = current `main.blood` + LF + snippet; `full` copy has its own `workspace.blood`/`package.blood`/`pkg\lua` (copied from E219d probe layout) because running an absolute probe path from the real workspace yields `no matching definitions`.
- Fixes before green: `str` has no `+` → three error messages rebuilt with `"${...}"` interpolation and `num_i64_str`; pattern variables from `assert x is .Some(v)` are expression-scoped → rewritten as `if ... is .Some(v) { ... } else { assert false }`; test expectation for a free specific request: `next` stays 5 (not 1); capacity-4 fixture needed the 4th id before the exhaustion assert; removed unused helper `e220a_has`.
- Probe: `blood check` ok; targeted `-k 'bloodbound.E220a'` 3/3; full **344/344**.

## ORC gates on integrated main.blood (logs in %TEMP%\opencode\E220a\orc-gates)

- `blood check main.blood` → `ok: check` (exit 0).
- `blood test --engine native main.blood -k 'bloodbound.E220a'` → picked=3, executed=3, passed=3, failed=0.
- `blood test --engine native main.blood` → **344/344** passed, failed=0.
- `blood lint main.blood` → 0 lines `: error lint` (exit 1 due to pre-existing/style warnings; in the E220a range only `needless_clone` advice + 5 warnings + 1 `clone_in_loop` warning, same style as E219d).
- `blood build --release --opt 2 -o bloodbound.exe` → `ok: built bloodbound.main -> bloodbound.exe` (1,255,424 bytes; SHA256 `C007D439696266CB716EF43B4FE868D3F00D3FC1B86DD1720D061D4F24215816` — identical to E219d because `em_*` is private and unreferenced by main, so it is eliminated).
- `main.blood` SHA256 `DB07DD501D00B34B0A628C34CAF88325FC940836F7DAC5EF52651B410011FA24`.
- `.\bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` → `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`, exit 0.
- No `.blood` files were created under `D:\Projects\BloodStarBound` outside the project.

## Pending / deferred

- Independent gap (`codex-gap-26`) and implementation verdict (e.g. `codex-ver-16`): blocked by Codex CLI 403; implementer-side gates are green only.
- E220b: spatial hash + `splitRect`, `updateAllEntities` + sort order, queries/filters, duplicate-unique-on-ids error; E220c–h (factory, TileEntity/Plant, Object/Wire, Monster, Npc, world master/slave), live world wiring.
- Wiki: `wiki/m15a-entity-map.md`; plan line added to `wiki/00-plan-modules.md`.