# PLAN P5b-2 — midori-imp — r1 (fixed G1 scenario set over the owner's real mods)

**Verdict: IMP patch proposal (sandbox parts + tests + harness patch + probe wiring; only this report was written into the repo).**
Wave P5b-2 of `coord/reports/PLAN--orc-p5--r1.md`: the fixed G1 scenario set runs the owner's real mods
(read-only copies in the harness run directory) — JSON patch, Lua patch, image change, item script, object
script, world config and the previously problematic `pkg/lua` opensb load script — standalone with their
dependencies and in one joint profile. Two fractions are printed: **mods 7/7, scenarios 13/13**.

## Read

- Plan: `coord/reports/PLAN--orc-p5--r1.md` (P5b-2 row, acceptable seams), `PLAN--midori-imp-p5b1--r1.md`
  (fixture matrix, `--mods-run DIR` session, probes `item-config` / `image` / `world` / `load`),
  `PLAN--midori-imp-p5a2--r1.md` (`p5a2_run` superset, `assets.*` ops).
- Original: `source/base/StarAssets.cpp:167-325` (load context, `sb.*` table callbacks), `source/core/StarUtilityLuaBindings.cpp:46-47,131`
  (`sb.parseJson`, `sb.printJson`), `source/game/scripting/StarLuaEntityContext.cpp` (item/object context methods),
  `source/core/StarJson.cpp:1001-1010` (query path: dots and `[n]`).
- Owner's real set (read-only): `D:/Steam/steamapps/workshop/content/211820/<id>/contents.pak` (102 sources),
  `D:/Steam/steamapps/common/Starbound/assets/packed.pak` (50 387 entries, real clean base),
  `OpenStarbound/assets/opensb` (opensb_base 0.1.16: `interface/windowconfig/title.config.patch.lua`,
  `scripts/opensb/assets/postload.lua` — the `pkg/lua` example that previously failed).
- Blood: `main.blood:171925-172395` (`p5b1_*` session/probes), `:172397-173363` (`p5a2_*` load driver),
  `:64040-64120` (`live_args`, `--mods-run`), `:162061-162940` (`p3l_*` world host, reused by the `world` probe).

## What shipped

Parts (append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`):

- `/tmp/midori/p5b2/parts/impl1.blood` — 475 lines, prefix `p5b2_` / `P5b2`, SHA256 `d8722d32bbdf…aef8e5636`.
- `/tmp/midori/p5b2/parts/tests1.blood` — 97 lines, 3 tests `bloodbound.P5b2 …`, SHA256 `9fae7495dbdf…67ab643e`.
- `/tmp/midori/p5b2/playable.mjs` — full `scripts/playable.mjs` with the `--matrix g1-real` mode (1 298 lines,
  SHA256 `25672e5b03d0…3fdfe9a4`) and `/tmp/midori/p5b2/playable.mjs.patch` (unified diff, CRLF-independent copy is
  the deliverable, as in P5b-1).
- `/tmp/midori/p5b2/probe/` — `package.blood`, `workspace.blood`, `pkg/`, `vendor/`; `probe.blood` (174 475 lines,
  SHA256 `5d811b3905cc…711b40a3`) = HEAD `a00ac86` `main.blood` + wiring + parts; `p5b2probe.exe` (2 748 416 B, release build).
- `/tmp/midori/p5b2/matrix-g1-real.out`, `report-g1-real.md`, `runs2/` — final matrix run and its run directory.

### Exe session `--mods-run DIR` (`p5b2_session`)

The P5b-1 session keeps its request file (`scenario`, `target`, `key`, `step`, `profile`, `item`) and its log
(`probe.log` / `reopen.log`, 65 536 B cap, `error …` rows, `errors=N`). `p5b2_session` switches the plan from
`p5a1_run` to a `p5b2_run` copy of the P5a-2 driver (`p5b2_load_call` / `p5b2_group` / `p5b2_run`) whose prelude
carries two extra `sb` entries, `sb.parseJson` and `sb.printJson` (`StarUtilityLuaBindings.cpp:46-47,131`).
Without them the real opensb load script stopped at line 63 (`attempt to call a nil value (field 'parseJson')`);
with them it completes and its effect is `added=21` memory files.

New probe scenarios in `p5b2_probe`:

| scenario | effect source | effect string | clean (no mod) |
|---|---|---|---|
| `json-key` | `e218c_live_json` (patched JSON) + `star_json_opt_query` (`dotted/[n]` path) | `key=<text>` or `key=missing` | base value / `missing` |
| `entity-script` | config `scripts[0]` resolved by `oj_asset_relative`, script bytes by `live_asset`, run in a Lua 5.3 state with a minimal item/object context (`self`, `config.getParameter`, `animator`, `activeItem`, `entity`, `object`, `player`, `mcontroller`, `storage`, `message`, `script`, `root`) that records every context call as an event | `script=<path> fn=<name> events=<e1;e2;…>` | `missing` |
| `load` (changed) | the plan's script row | `script=ok` (unchanged when nothing was added) or `script=ok added=N` | `script=missing` |

`item-config`, `image`, `world` keep the P5b-1 effect strings. A failing entity script yields `script=error`
and the Lua message in `probe.log`; a missing function yields `script=error` with `no-function` in the log.

### Fixed real set (`playable.mjs mods --matrix g1-real`)

The harness copies the selected real mod paks / opensb Lua patches into `<runDir>/harness/g1-real/mods`
(never the workshop or Steam profile), builds an empty `opensb.pak`, opens the real
`Steam/…/assets/packed.pak` as the clean base, builds a per-scenario catalog, and for every scenario runs
`bloodbound --clean --pak <real base> --opensb <empty pak | real opensb dir> --mods <catalog> --mods-run <dir>`
twice (probe + reopen; the saved effect is the probe recomputed after reopening the saved profile) and once
clean without `--mods`. It prints one `ok|FAIL` line per scenario, one JSON record per mod (id, version, hash,
dependencies, order, scenario, expected, actual, clean, original, errors, saved, savedSlot, passed), the two
fractions, and writes `manifest.json`, `results.json`, `report.md`, `logs/`. `original` is an independent
vector: JS merge of the real base JSON with the mod's `.patch` (JSON patch, world config), PNG dims/sha/bytes
read from the mod pak (image), declared for the Lua/script cases.

| scenario | real mod (source) | probe | expected | clean | order |
|---|---|---|---|---|---|
| `json-patch.object` | `CompactCrops` 1.40 (workshop 731044896, 25 `.object.patch`) | `json-key /objects/farmables/corn/cornseed.object orientations[0].spaces` | `key=[[0,0],[0,1],[0,2],[0,3],[0,4]]` | `key=[[1,0],[0,0],[1,1],[0,1],[1,2],[0,2],[1,3],[0,3],[1,4],[0,4]]` | 1 |
| `lua-patch.title` | `opensb.luapatch` 0.1.16 (`OpenStarbound/assets/opensb/interface/windowconfig/title.config.patch.lua`) | `json-key /interface/windowconfig/title.config skyBackdropDarken` | `key=[0,0,0,64]` | `key=[0,0,0,100]` | 1 |
| `image.replace` | `patbettermenu` cy33kkW (1591078543) | `image /interface/title/quit.png` | `dims=70x22 sha=110d11acf2be3a2c bytes=442` | `dims=94x22 sha=f55450b4485072ba bytes=297` | 2 |
| `item-script.activate` | `OmRaceTraits` 4.0.3 (2622273194) | `entity-script /items/active/om_rthelper/om_rthelper.activeitem activate` | `script=/items/active/om_rthelper/om_rthelper.lua fn=activate events=playSound:fire:0;interact:ScriptPane:/interface/scripted/om_rthelper/om_rthelpergui.config:1` | `missing` | 1 |
| `object-script.init` | `Enhanced Storage` 6.0.4 (731220462) | `entity-script /objects/crafting/capacitylevelindicators/capacitylevelindicator3.object init` | `script=/scripts/capacitylevelindicator.lua fn=init events=setAnimationState:indicatorState:metal_off` | `missing` | 1 |
| `world-config.retries` | `Starbound Optimizer` 2.41 (2777369762) | `json-key /worldserver.config spawnDungeonRetries` | `key=1` | `key=10` | 1 |
| `load-script.opensb` | `opensb_base` 0.1.16 (real opensb dir, `--opensb`) | `load /scripts/opensb/assets/postload.lua` | `script=ok added=21` | `script=missing` | 1 |

Real mod records (standalone, final run `20270102T165012Z-42-mods-real`):

| mod | version | hash | requires | order | scenario | errors | saved | passed |
|---|---|---|---|---|---|---|---|---|
| CompactCrops | 1.40 | `f492802cbb4c` | — | 1 | json-patch.object | 0 | `key=[[0,0],[0,1],[0,2],[0,3],[0,4]]` | yes |
| patbettermenu | cy33kkW | `46fd31144a59` | — | 2 | image.replace | 0 | `dims=70x22 sha=110d11acf2be3a2c bytes=442` | yes |
| OmRaceTraits | 4.0.3 | `3700f2e57d47` | — | 1 | item-script.activate | 0 | effect = expected | yes |
| Enhanced Storage | 6.0.4 | `4ad7941bfb7e` | — | 1 | object-script.init | 0 | effect = expected | yes |
| Starbound Optimizer | 2.41 | `f06d96653b2f` | — | 1 | world-config.retries | 0 | `key=1` | yes |
| opensb.luapatch | 0.1.16 | `9b13d874e874` | — | 1 | lua-patch.title | 0 | `key=[0,0,0,64]` | yes |
| opensb_base | 0.1.16 | `830621c74566` | base | 1 | load-script.opensb | 0 | `script=ok added=21` | yes |

`savedSlot` is `mainBag:0::1` for every real scenario (the saved effect equals the probe effect).

Joint profile: one catalog with all six mod files together (`catalog/joint`: `CompactCrops.pak`,
`patbettermenu.pak`, `OmRaceTraits.pak`, `EnhancedStorage.pak`, `StarboundOptimizer.pak`,
`opensb.luapatch/{_metadata,interface/…}`); the six non-opensb scenarios run again against it — all 6 pass with
the same effects (`joint.json-patch.object` order 2, `joint.lua-patch.title` 5, `joint.image.replace` 7,
`joint.item-script.activate` 4, `joint.object-script.init` 3, `joint.world-config.retries` 1).

## Verification

Probe `/tmp/midori/p5b2/probe/` (`probe.blood` = HEAD `a00ac86` — includes P5a-2 r3 `d7dd168` — + parts + one
wiring line), compiler 0.0.30, machine-wide lock wrapper, `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`.
Rebased after P5a-2 r3 and Perf-2; every gate below was rerun on the rebased probe.

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` |
| targeted `bloodbound.P5b1` + `bloodbound.P5b2` | `picked=6 executed=6 passed=6 failed=0` |
| full probe suite (single run) | `ok picked=806 executed=806 passed=806 failed=0 skipped=0 refused=0` (94.2 s) |
| release build of the probe | `ok: built bloodbound.main -> p5b2probe.exe` |
| `check-comments.mjs` on both parts | 0 findings (exit 0) |
| `playable.mjs parts` on both parts | `ok` / `ok` |
| fixture matrix `playable.mjs mods --matrix g1` (probe exe) | **mods 7/7, scenarios 8/8** (2.7 s), run `20270102T170455Z-42-mods` |
| real matrix `playable.mjs mods --matrix g1-real` (probe exe) | **mods 7/7, scenarios 13/13** (78.4 s), run `20270102T170457Z-42-mods-real` |

Commands:

```bash
cd /tmp/midori/p5b2/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe"
bash $B "$C" check probe.blood
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" test --engine native probe.blood -k 'bloodbound.P5b1' -k 'bloodbound.P5b2'
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" test --engine native probe.blood
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" build --release --opt 2 -o p5b2probe.exe probe.blood

cd /tmp/midori/p5b2
export BLOODBOUND_ROOT=D:/Projects/BloodStarBound/BloodBound \
       BLOODBOUND_EXE="C:/Users/freska/AppData/Local/Temp/midori/p5b2/probe/p5b2probe.exe" \
       BLOODBOUND_STEAM="D:/Steam/steamapps/common/Starbound" \
       BLOODBOUND_WORKSHOP="D:/Steam/steamapps/workshop/content/211820"
bun playable.mjs mods --matrix g1      --out /tmp/midori/p5b2/runs4
bun playable.mjs mods --matrix g1-real --out /tmp/midori/p5b2/runs5
```

Final real-matrix output (`/tmp/midori/p5b2/m-g1real.out`):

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
ok   joint.item-script.activate [joint] mod=OmRaceTraits order=4 actual=script=/items/active/om_rthelper/om_rthelper.lua fn=activate events=playSound:fire:0;interact:ScriptPane:/interface/scripted/om_rthelper/om_rthelpergui.config:1
ok   joint.object-script.init [joint] mod=EnhancedStorage order=3 actual=script=/scripts/capacitylevelindicator.lua fn=init events=setAnimationState:indicatorState:metal_off
ok   joint.world-config.retries [joint] mod=StarboundOptimizer order=1 actual=key=1
mods: 7/7 passed; scenarios: 13/13 passed
```

### Time of the run (Captain's measuring ask)

On the rebased probe (P5a-2 r3 `d7dd168` in main):

- Whole `--matrix g1-real`: **78.4 s** wall for 13 scenarios × (probe + reopen + clean) = 37 exe calls.
- Per scenario (not the opensb load): 0.75–1.14 s per scenario, i.e. ~0.25–0.4 s per exe call on the real base
  (50 387 entries) with one small script or JSON query; the clean calls are cached by probe.
- **`load-script.opensb`: 58.4 s** of the 78 s = 2 × ~29 s for the probe and reopen calls (the clean call is
  `script=missing`, instant). Breakdown of one ~29 s exe call, measured with cut copies of the same script on the
  same base:
  - the prefix of `/scripts/opensb/assets/postload.lua` lines 1–58 (`assets.image`, `assets.byExtension("object")`
    over the base's 2 879 `.object` entries, 2 879 `assets.patch` links, songs loop) runs in **1.2 s** after
    `d7dd168` (it was the per-call lookup of P5a-2 that made `--mods-plan` 6 m 30 s before the fix; a single run at
    16:05Z on the pre-fix exe took 4 m 10 s);
  - the rest (~28 s) is the script's own tail loop: for every `/humanoid/*.cosmetic.animation` found by
    `assets.scan` (4 files in opensb_base), 20 rounds of `assets.bytes` + `sb.parseJson` + `sb.jsonMerge` through
    the host bridge — i.e. the script's JSON work, not the P5a-2 index lookups (one file's 20 rounds ≈ 2 s).
- Fixture matrix `--matrix g1`: 2.7 s.

### Tests (`tests1.blood`)

| Test | Input | Expected | Blood actual |
|---|---|---|---|
| `bloodbound.P5b2 entity script probe runs the item and object scripts and records the calls` | fixture item `p5b2tool.activeitem` (`scripts:["p5b2tool.lua"]`, `interactAction`/`interactData`) running `activate`; fixture object `p5b2ind.object` (`style:"metal"`, `scripts:["/scripts/p5b2ind.lua"]`) running `init`; clean open; unknown function `absent` | clean `effect=missing`; item `script=/items/p5b2tool/p5b2tool.lua fn=activate events=playSound:fire:0;interact:ScriptPane:/interface/p5b2gui.config:1`; object `… fn=init events=setAnimationState:indicatorState:metal_off`; `absent` `effect=script=error` with `no-function` in `probe.log` | matches |
| `bloodbound.P5b2 loading scripts get sb json helpers and the load probe counts added files` | mod postLoad `/scripts/p5b2load.lua`: `sb.parseJson('{"a":1}')`, `sb.printJson({x=1}) == '{"x":1}'`, `assets.add('/gen/p5b2added.json','{}')` | `effect=script=ok added=1`, `errors=0` | matches |
| `bloodbound.P5b2 json key probe reads a patched value and reports a missing key` | base `/data/g1.json` + mod `data/g1.json.patch` `{"values":{"b":2}}`; keys `values.b`, `values.nope` | `effect=key=2`; `effect=key=missing` | matches |

## Changes for ORC

1. Append `/tmp/midori/p5b2/parts/impl1.blood` then `/tmp/midori/p5b2/parts/tests1.blood` at the end of `main.blood`.
2. Wire the session in `live_args` (one line, by code text): replace
   `let mr = p5b1_session(assets.clone(), seconds.clone(), mods_run.clone())` with
   `let mr = p5b2_session(assets.clone(), seconds.clone(), mods_run.clone())` (`/tmp/midori/p5b2/make_probe.py`
   holds the exact anchor; `--mods-run` and its help line stay unchanged).
3. Replace `scripts/playable.mjs` with `/tmp/midori/p5b2/playable.mjs` (LF; same as P5b-1, copy the file, the
   `playable.mjs.patch` diff is for review only). Rebuild `bloodbound.exe` (release) and run
   `bun scripts/playable.mjs mods --matrix g1` (7/7, 8/8) and `… --matrix g1-real` (7/7, 13/13).
4. No `main.blood` behaviour change outside `--mods-run`; `p5a2_run`/`p5a1_run` and the fixture tests are untouched.

## Deferred / Injected / Divergence

- **Injected** (accepted seams, `PLAN--orc-p5--r1.md`): `LiveAssets` is the asset view; the Lua 5.3 host bridge runs
  load scripts; the entity-script probe supplies a minimal item/object context (`self`, `config.getParameter`,
  `animator`, `activeItem`, `entity`, `object`, `player`, `mcontroller`, `storage`, `message`, `script`, `root`)
  and records its calls instead of running the full entity runtime; world scripts use `p3l_run`; the saved effect
  uses the accepted `p4u_store_*` player store; real mods and opensb patches live in the harness run directory
  (copies), the base pak and opensb dir are read in place.
- **Deferred**: the full item/object script runtime (E217 context wired to real entities, `require` of vanilla
  script libraries, `world.*` inside entity scripts) — the probe here runs the real mods' scripts with a
  recording context, not inside a live world; the owner's whole 102-source profile as one joint run (the joint
  profile here is the fixed set's six mods; `--mods-plan --clean` over all 102 sources is the P5a-2 perf issue,
  BLOO-76); reference runs of the original game (the `original` column is computed from the base pak + mod data
  or declared).
- **Divergence**: no mod in the owner's real set has a `.patch.lua`, a `.world` or a world script (`scriptContexts`)
  — the Lua-patch case uses the real OpenStarbound Lua patch (`title.config.patch.lua` copied as its own mod) and
  the world case is the real mod's world-server config patch (`/worldserver.config` `spawnDungeonRetries`), not a
  world script; the `pkg/lua` example is `opensb_base`'s `postload.lua` run through the P5a-2 load driver with
  `sb.parseJson`/`sb.printJson` added in the `p5b2` prelude — a **temporary shim** (`p5b2_sb_extra_lua`, marked in the
  code) until P5a-4 (BLOO-80) exposes parseJson/printJson as host ops; they were missing from the P5a-2 prelude
  (real opensb postLoad failed at line 63 before this part). The shim does not touch `lua53x_prelude`.
