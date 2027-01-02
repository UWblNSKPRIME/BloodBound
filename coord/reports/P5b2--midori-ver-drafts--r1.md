# P5b-2 — midori-ver-drafts — r1 (fixed G1 set over the owner's real mods, `mods --matrix g1-real`)

**Verdict: ACCEPT.** Verified on the integrated commit `494f43b` (parent `a00ac86`): the committed `main.blood` (174,473 lines) passes `check`, the targeted tests pass 20/20, the full suite is **806/806** solo, and on main the harness gives `mods --matrix g1` **7/7, 8/8** and `mods --matrix g1-real` **7/7 mods, 13/13 scenarios** with the repo exe and the repo `scripts/playable.mjs`. The P5b-2 block is the draft verified on the P5a-2 r3 tree; only the header comment line differs.

## State verified

- Commit `494f43b` (`feat: P5b-2 fixed mod set scenarios (mods --matrix g1-real)`), parent `a00ac86` (Perf-2). `main.blood` 174,473 lines, LF SHA-256 `5ab67b3753c23c3baec759b05c7d704600738ee439c9854307cd733f9bbd9d5e`; `git diff a00ac86 494f43b --numstat` = main.blood 573 added / 1 removed (`p5b1_session` → `p5b2_session` in `live_args`), `scripts/playable.mjs` 423 added / 4 removed.
- `main.blood:173902-174473` equals the draft parts `impl1.blood` (475) + `tests1.blood` (97) except the first comment line: the repo keeps `// Originals: base/StarAssets.cpp:167-325 (load context), core/StarUtilityLuaBindings.cpp:46-47,131 (sb.parseJson/printJson).`, the draft parts carry `// Originals: core/StarUtilityLuaBindings.cpp:46-47,131; temporary shim until P5a-4 exposes parseJson/printJson as host ops.` — comment only, code identical.
- Probe `/tmp/midori/ver-drafts/r4/probe_p5b2m/probe.blood` = the committed blob, one `.blood` at the root.
- Draft check (before integration, on `c685fc9` = P5a-2 r3, parts + the one wiring line, 173,997 lines): `check` ok, `P5b1`+`P5b2` 6/6, full suite 802/802 (106.0 s), probe exe built (`--release --opt 2`), g1 matrix 7/7 and 8/8, g1-real matrix 7/7 and 13/13 (85 s).

## Commands (`SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, compiler 0.0.30)

| Command | Result |
|---|---|
| `blood check probe.blood` (committed blob) | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P5b' -k 'bloodbound.Perf' -k 'bloodbound.P1bc'` | `ok listed=0 picked=20 executed=20 passed=20 failed=0 skipped=0 refused=0` (P5b 6, Perf 9, P1bc 5) |
| full suite `test --engine native probe.blood` (solo) | `ok listed=0 picked=806 executed=806 passed=806 failed=0 skipped=0 refused=0`, 89.5 s |
| `bun scripts/playable.mjs mods --matrix g1` (repo exe, `PLAYABLE_RUNS` in temp) | exit 0, 8 `ok` rows, `mods: 7/7 passed; scenarios: 8/8 passed` |
| `bun scripts/playable.mjs mods --matrix g1-real` (repo exe) | exit 0, 13 `ok` rows in 82 s wall, `mods: 7/7 passed; scenarios: 13/13 passed` |

## g1-real output on main (repo exe and repo harness)

```text
ok   json-patch.object [standalone] mod=CompactCrops order=1 actual=key=[[0,0],[0,1],[0,2],[0,3],[0,4]]
ok   lua-patch.title [standalone] mod=opensb.luapatch order=1 actual=key=[0,0,0,64]
ok   image.replace [standalone] mod=patbettermenu order=2 actual=dims=70x22 sha=110d11acf2be3a2c bytes=442
ok   item-script.activate [standalone] mod=OmRaceTraits order=1 actual=script=/items/active/om_rthelper/om_rthelper.lua fn=activate events=playSound:fire:0;interact:ScriptPane:/interface/scripted/om_rthelper/om_rthelpergui.config:1
ok   object-script.init [standalone] mod=EnhancedStorage order=1 actual=script=/scripts/capacitylevelindicator.lua fn=init events=setAnimationState:indicatorState:metal_off
ok   world-config.retries [standalone] mod=StarboundOptimizer order=1 actual=key=1
ok   load-script.opensb [standalone] mod=opensb_base order=1 actual=script=ok added=21
ok   joint.json-patch.object [joint] mod=CompactCrops order=2 actual=key=[[0,0],[0,1],[0,2],[0,3],[0,4]]
ok   joint.lua-patch.title [joint] mod=opensb.luapatch order=5 actual=key=[0,0,0,64]
ok   joint.image.replace [joint] mod=patbettermenu order=7 actual=dims=70x22 sha=110d11acf2be3a2c bytes=442
ok   joint.item-script.activate [joint] mod=OmRaceTraits order=4 actual=script=/items/active/om_rthelper/om_rthelper.lua fn=activate events=…
ok   joint.object-script.init [joint] mod=EnhancedStorage order=3 actual=script=/scripts/capacitylevelindicator.lua fn=init events=…
ok   joint.world-config.retries [joint] mod=StarboundOptimizer order=1 actual=key=1
mods: 7/7 passed; scenarios: 13/13 passed
```

Same rows, orders and effects as the author's table (standalone orders 1/1/2/1/1/1/1 and joint orders 2/5/7/4/3/1). The real base opens cleanly, the opensb postload script now completes with `added=21` (previously it stopped at line 63 on the missing `sb.parseJson`).

## Read: parts vs the report

| Item | Where | Result |
|---|---|---|
| `sb.parseJson` / `sb.printJson` | `p5b2_sb_extra_lua` `impl:2-7` appended to the prelude in `p5b2_load_call` `impl:17-21` | Present only in the `p5b2` prelude (shim, the repo comment says it goes away when P5a-4 exposes the host ops). `_bb.decode`/`_bb.encode` are the same codec the P5b-1 session uses. |
| `p5b2_run` | `impl:77-180` — a copy of the `p5a2_run` driver calling `p5b2_group` → `p5b2_load_call` → `p5a2_chunk_ok` | Uses the P5a-2 r3 `p5a2_chunk_ok` (assets passed by value inside; no per-op clone reintroduced; only one `assets.clone()` per script in the load call and per group). |
| `json-key` probe | `p5b2_probe_json_key` `impl:183-192`: `e218c_live_json` + `star_json_opt_query` | Matches `Json::query` dotted/`[n]` form; missing key → `key=missing`; test 3 pins `values.b` → 2, `values.nope` → missing. |
| `entity-script` probe | `impl:219-402`: `scripts[0]` resolved with `oj_asset_relative`, script bytes from `live_asset`, run in a Lua 5.3 state with the recording context (`impl:234-297`: `self`, `config.getParameter`, `animator.*`, `activeItem.interact`, `entity`, `object`, `player`, `mcontroller`, `storage`, `message`, `script`, `root`), each call pushed as `probe.event`; `_cfg_get` walks `/`-separated parameter paths | Test 1 pins the item `activate` effect and `events=playSound:fire:0;interact:ScriptPane:/interface/p5b2gui.config:1`, the object `init` effect `events=setAnimationState:indicatorState:metal_off`, the clean `effect=missing`, and the unknown function case `effect=script=error` with `no-function` in `probe.log`. |
| `load` effect | `p5b2_probe_load` `impl:194-217` reports `script=ok` or `script=ok added=<n>` (the count of files the group added) | The OpenStarbound postLoad shows `script=ok added=21`. |
| `p5b2_session` | `impl:414-475`: same request/log/summary shape as P5b-1 with `p5b2_run` and `p5b2_probe`; log capped 65 536 B, `error …` rows, `saved=written`/`saved slot=…` | The harness's `savedSlot` for real scenarios is `mainBag:0::1` as reported. |
| Harness `g1-real` | `scripts/playable.mjs` 1,298 lines on main: mods copied into `<runDir>/harness/g1-real/mods`, empty `opensb.pak` fixture, real `packed.pak` and `…/assets/opensb` read in place, per-scenario catalog + joint catalog, probe/reopen/clean runs | Ran on main: 13 scenarios, 41 s of exe calls plus the `load-script.opensb` scenario (~28 s per exe call as reported). Nothing written to the workshop or Steam profile (the harness copies into the run dir). |

## Notes (non-blocking)

- The `sb.parseJson`/`sb.printJson` shim lives in the `p5b2` prelude only; `--mods-plan` (`p5a2_mods_session`) still uses the plain prelude, so the `parseJson` failure in `--mods-plan --clean` remains until P5a-4 wires the host ops.
- `entity-script` runs the real mod scripts against a recording context, not a live entity runtime (declared Deferred: full E217 context, `require` of vanilla libraries, `world.*` inside entity scripts).
- The `original` column for the Lua/script cases is declared, not computed.
- Not re-run by me on main: lint, release build, preview, `check-comments`, `playable.mjs title` and other non-`mods` scenarios.
- Perf-2 (`a00ac86`): only its tests were exercised here (`bloodbound.Perf` 9/9, `bloodbound.P1bc` 5/5); its own review is a separate task.
