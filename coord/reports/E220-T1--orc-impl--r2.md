# E220-T1 / E220b — ORC implementation report (r2)

orchestrator-01 (freecode, model free) · 2026-12-28 · status: implemented by ORC, ORC gates green, native subagent + opencode oracle reviews done, independent Codex verification pending.

## What

Implemented E220b "EntityMap spatial index + updateAllEntities + queries + world-step Master death queue" in `main.blood` directly (Codex CLI gateway `https://api.keyruo.com/v1` still answers 403 to `codex exec`, so no Codex implementation/verification agents were launched for this slice; per user allowance one native subagent and one opencode delegate were used read-only for review/oracle). Sources: `OpenStarbound/source/game/StarEntityMap.cpp:8,11-16,51-90,92-143,159-175,186-195,209-257,274-300`, `StarEntityMap.hpp:22-59`, `core/StarSpatialHash2D.hpp:186-224,278-301`, `base/StarWorldGeometry.cpp:53-76`, `core/StarRect.hpp`, `game/StarWorldServer.cpp:985-1002,1069-1070,2625-2647`. Recon: `coord/reports/E220-T1--codex-rcn-15--r1.md`. E219d (`main.blood:71879-72669`) untouched.

## E220a-block patch (4 exact replacements, each count=1)

- 72678-72690: `EmEntity` gains `rects: Vec<RectD>, destroy: bool, mode: Option<i64>`; `EmMap` gains `geom: WorldGeom`.
- 72691-72695: `em_new` sets `geom: WorldGeom { w: 0.0, h: 0.0 }`; new `em_new_world(world_w, world_h, begin_id, end_id)`.
- 72697-72707: `em_entity_new` sets `rects: Vec.new<RectD>(), destroy: false, mode: Option<i64>.None`.
- 72785-72810: `em_add` after all checks sets `ne.rects = wgeo_split_rect_pos(out.geom, RectD{box_mn..box_mx widened}, V2{pos widened})` and pushes `ne` (C++ `addEntity` stores split rects at add time, `StarEntityMap.cpp:68`). Without it an entity added via `adds` would stay invisible to queries until the next pass.

## Integrated code (`main.blood:73114-73467`, helpers 73470-73556, tests 73558-74016; file 74 017 lines)

- 73114-73129: header comment — sources, value model (query order = insertion order), 16-unit sector hash modelled as its observable sector-range test with quirks, callbacks = plain `fn(EmEntity) -> EmEntity`, adds keyed by `from_id`.
- 73130-73133: `EM_RECT_NULL_HI = 3.4028234663852886e38` (RectF null sentinel widened), `EM_MODE_MASTER = 0i64`, `EM_SECTOR_SIZE = 16.0`, `EmAdd { from_id, entity }`.
- 73136-73152: `em_rect_null`, `em_rect_is_null`, `em_widen`, `em_pos`, `em_meta_box`, `em_split_rect` (null → `{r}`, else `wgeo_split_rect_f`).
- 73154-73197: `em_sector_range(r) = (floor(mn.x/16), floor(mn.y/16), ceil(mx.x/16), ceil(mx.y/16))`; `em_entry_hits(rects, queries)` — per non-null query rect with non-empty range, entry needs a non-null rect with non-empty overlapping sector range AND a non-null rect passing `rect_intersects(r, q, true)`.
- 73199-73214: `em_rects_equal(a, b)` (ordered compare of split rects).
- 73215-73266: `em_query_rect` (insertion order), `em_find_entity`, `em_entities_at` (zero-size box at pos, stable insertion sort by plain squared distance of positions, no wrap).
- 73268-73296: `em_bound_box_of` (fmin/fmax), `em_query_line` (`em_query_rect(m, boundBoxOf(begin,end))` then `wgeo_line_intersects_rect(geom, Line2{begin,end}, rect_translate(em_meta_box, em_pos))`), `em_find_entity_line`.
- 73298-73319: `em_closest_entity(center, radius)` — box `center ± radius`, `wg_point_diff(geom, center, pos)` (wrapped X), `v2_mag2`, strict `best > d2`, `best = radius*radius`, ties keep the first.
- 73320-73368: `em_unique_unbind`, `em_set_entity_info(m, idx)` — order: box error with "... in EntityMap::addEntity" suffix → `Null entity id in EntityMap::setEntityInfo` → split/compare/replace rects → unique: engaged & existing != 0 & existing != id → `"Duplicate entity unique id on entity ids (${existing}) and (${id})"` (existing first; rects already replaced; entry keeps callback-set `unique_id`); engaged & existing == 0 → unbind own + set; existing == id → no-op; None → unbind.
- 73369-73396: `em_sort_ids_by_type(ids0, types0)` — clones params into locals (params are read borrows), stable insertion sort ascending by type.
- 73397-73439: `em_update_all(m, cb, adds, sort_mode)` — snapshot ids/types from entries; `sort_mode == 1` sorts by type; per visited: `cur = em_index(out, eid)`, `changed = cb(before)`, `changed.id = before.id`, store, `visited.push(eid)`, apply each `adds` item with `from_id == before.id` via `em_add` (error → `(ar.0, visited, err)`), then `em_set_entity_info` (error → `(r.0, visited, err)`); returns `(out, visited, "")`.
- 73440-73467: `em_world_step(m, cb, adds)` — `em_update_all` sort 1; error → `(map, visited, [], err)`; else queue from `visited` where `ent.destroy && ent.mode is .Some(md) && md == EM_MODE_MASTER`, then `em_remove` each, `removed` in queue order.
- 73470-73556: test helpers `e220b_ent`, `e220b_world` (1024x256, ids 1..64), `e220b_rect`, `e220b_ids5`, `e220b_rect_is`, `e220b_adds_none`, `e220b_set_mode`, callbacks `e220b_cb_same/move3_seam/rekey3/rebind1_a/clear3/give1_a_move/bad_box1/wide_box1/die_master1/die_all/die_two/set_id99`.
- 73558-74016: 6 test blocks (see wiki for per-block detail): `spatial index on add and wrap seam`, `updateAllEntities sort moves key change`, `updateAllEntities add during traversal`, `queries at line closest find`, `world step master death queue`, `sector hash boundaries`.

## Independent reviews (not Codex)

- Native subagent `ses_d42e8c40effeEvJ4EGAYhImFpa` (read-only review of full `impl.blood` vs C++ sources): **no CRITICAL**. MINOR: (1) integration gap — `em_add` must fill `rects` (done in the integrated patch above); (2) `forAllEntities` not ported (deferred, documented); (3) sector-hash quirks observable (edge contact at query ceil boundary missed; zero-size rect/query on a multiple of 16 covers no sector) — implemented as sector-range test and covered by the `sector hash boundaries` test, no C++-parity expectations on such inputs; (4) stale unique binding after a failed duplicate update not representable in the value model (documented); (5) f64 sort keys refine only unspecified C++ tie order (documented). Verified OK: `em_set_entity_info` order/messages/rect replacement, `em_update_all` snapshot/sort/adds/id restore, `em_world_step` (Master = 0, deferred removal, error removes nothing), all queries (splitRect, null handling, inclusive edges, wrapped `diff` in `closestEntity`, strict `>`).
- opencode oracle `ext_f7e8ab87-29c5-4fac-843b-ac1a3e0c5a63` (`opencode/big-pickle`), questions A–J derived from C++ only: confirms splitRect results, duplicate message argument order (existing, current), rects replaced before conflict error, box → null-id error order and texts, `closestEntity` using `WorldGeometry::diff` (wrapped) + position + strict `>` + radius² init (e3 at 1021 wins with distance 3), line query on `boundBox` (0..20, 0..0) yields **no candidates** in C++ due to empty y sector range, world-step details, `Some("")` binds normally.

## Test-expectation corrections made during the probe

- Bad-box callback: entity fields keep the callback's values (pos 400/60, box_mn 1, box_mx 0) while `rects` stay old (100..102) — C++ raises before assigning the new rects.
- Line `(0,0)-(20,0)`: bound box y range `floor(0)..ceil(0)` is empty → `[]`/`None`; `(0,1)-(20,1)` → `[1]`; `(0,2)-(20,2)` → `[1,3]`; `(10,3)-(10,4)` → `[3]`; `(0,6)-(20,6)` → `[2,3]`; `(45,11)-(55,11)` → `[4]`; `(0,11)-(40,11)` → `[]`.
- Duplicate-unique error with `m1` base ("a" → 3, id 1 None): `"Duplicate entity unique id on entity ids (3) and (1)"`, entry 1 unique stays `Some("a")`, `em_unique_id(m4, "a") == 3`.
- `closestEntity`: `(0,5) r20 → Some(3)` (wrapped 3), `(4,5) r10 → Some(1)`, `(7.5,5) r5 → Some(1)` tie, `(15,5) r5 → None`, `r5.01 → Some(2)`, `(95,0) r3 → None`, `r6 → Some(4)`, `(60,60) r3 → None`; `(16,5) r0 → None`, `r0.1 → Some(3)`.
- World step: `cb_die_two` removes only `[4]` (only visited Master entities queued).

## Probe history (sandbox outside repo: %TEMP%\opencode\E220b)

- `impl.blood` + `tests.blood`; `full\probe.blood` = current `main.blood` (with the 4 E220a-block replacements) + LF + impl + tests; `full` has its own `workspace.blood`/`package.blood`/`pkg\lua` copied from `E220a\full`.
- Fixes before green: sector-range model replaced direct rect test (after native review + oracle); `em_sort_ids_by_type` mutated read-borrow params → clone into locals `ids`/`types` (`cannot_mutate_immutable_borrow`); test expectations above.
- Probe: `blood check` ok; targeted `-k 'bloodbound.E220b'` **6/6**; full **350/350**.

## ORC gates on integrated main.blood (logs in %TEMP%\opencode\E220b\real-*.log)

- `blood check main.blood` → `ok: check` (exit 1 in PowerShell only because of the stderr warning about the ignored service dir `.blood`; the check itself is ok).
- `blood test --engine native main.blood -k 'bloodbound.E220b'` → picked=6, executed=6, passed=6, failed=0, exit 0.
- `blood test --engine native main.blood` → **350/350** passed, failed=0, exit 0.
- `blood lint main.blood` → 0 lines `: error lint` (exit 1 due to pre-existing warnings/advice; log 40 321 lines).
- `blood build --release --opt 2 -o bloodbound.exe` → `ok: built bloodbound.main -> bloodbound.exe` (1,255,424 bytes; SHA256 `c007d439696266cb716ef43b4fe868d3f00d3fc1b86dd1720d061d4f24215816` — identical to E220a because `em_*` is private and unreferenced by main → DCE).
- `main.blood` SHA256 `777762811dcab1fb50032ebf28d6ccb568b5be401f87115aadc9546e3b0df8fe`.
- `.\bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` → `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`, exit 0.
- No new `.blood` files were created under `D:\Projects\BloodStarBound` outside project/service dirs.

## Divergences (documented in wiki)

- Query/visit order = entry insertion order (C++ pointer-sorted/unstable); ties in `entitiesAt` keep discovery order.
- Sector hash modelled as its observable sector-range test (quirks kept: boundary edge contact, zero-size rect/query on multiples of 16).
- f64 rect/distance arithmetic over f32-stored fields (C++ squared magnitudes are f32; only unspecified tie order can differ).
- Callbacks are plain `fn` values without captures; adds supplied via `adds` keyed by `from_id`; callback cannot change entity id (restored).
- Null-id branch of `em_set_entity_info` unreachable via `em_update_all` (direct call only).
- `EmEntity.mode = None` mimics uninitialized; world step checks `destroy`/`mode` from map state after the pass.
- Unique bindings derived by scanning entries' `unique_id` in insertion order (no `BiHashMap`); differs from C++ only after a duplicate-unique error (C++ keeps old binding; model treats it as free until a holder exists; after the conflict entry 1 keeps `Some("a")` and `em_unique_id(m4,"a")==3`).
- `em_remove`/`em_world_step` omit `WorldServer::removeEntity` side effects (tile entity updates, `destroy()`, destroy packets, `uninit()`) — deferred.
- `forAllEntities` (`StarEntityMap.cpp:209-236`) not ported (not needed by world step); query filters not modelled.

## Pending / deferred

- Independent Codex verification (verdict) for E220a/E220b: blocked by Codex CLI 403; retry when gateway recovers.
- `forAllEntities`, query filters, `WorldServer::removeEntity` side effects, TileEntity/InteractiveEntity-dependent EntityMap queries (`forEachEntityAtTile`, `entitiesAtTile`, `findEntityAtTile`, `tileIsOccupied`, `interactiveEntityNear`, `spaceIsOccupied`) → E220d/E220e.
- E220c–h: `EntityFactory`, TileEntity/Plant, Object/Wire, Monster, Npc, world master/slave wiring.
- Wiki: `wiki/m15b-entity-map-spatial.md`; plan line added to `wiki/00-plan-modules.md`.