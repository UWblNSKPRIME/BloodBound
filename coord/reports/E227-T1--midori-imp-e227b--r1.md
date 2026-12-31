# E227-T1 — midori-imp-e227b — r1

**Status: sandbox draft ready for ORC integration (E227b, MainMixer / settings / producers).** Implemented on top of the integrated E227a headless audio core (`main.blood` E227a block) in `/tmp/midori/e227b/parts/impl1.blood` + `tests1.blood`; `blood check` ok and targeted `bloodbound.E227b` 5/5. This is an IMP report (no verdict); independent verification is still required.

## Read
- Original (paths relative to `OpenStarbound/source`): `frontend/StarMainMixer.hpp:12-33`; `frontend/StarMainMixer.cpp:14-16` (ctor), `18-24` (setUniverseClient/setWorldPainter), `26-130` (update: updateGroupVolume lambda 29-46, group table 48-51, world branch 53-117, underwater effects 66-76, `/sfx.config` attenuation 78-112, Voice::update 114-115, mixer update 117; no-world branch 119-129), `132-146` (mixer/setSpeed/setVolume/read); `base/StarMixer.hpp:23-28` (MixerGroup order), `100-135` (Mixer API); `base/StarMixer.cpp:10-17` (`rateOfChangeFromRampTime`), `197-206` (add/removeEffect), `218-226` (setSpeed/setVolume), `478-488` (setGroupVolume), `490-514` (update); `core/StarJson.cpp:30-45` (typeName), `181-192` (toDouble/toFloat); `core/StarJsonExtra.cpp:30-35` (jsonToVec2F); `base/StarConfiguration.cpp:24-27` (get); `client/StarClientApplication.cpp:57-90` (default configuration: `sfxVol` 100, `instrumentVol` 100, `musicVol` 70), `240-245` (enableAudio, MainMixer(format), setVolume(0.5)), `499-505` (getAudioData with voice mix callback), `971-972` & `1286-1287` (update then setSpeed(GlobalTimescale)); `game/StarWorldClient.cpp:874-880` (pullPendingAudio/pullPendingMusic take()); `core/StarAudio.cpp:22-29` (perceptualToAmplitude defaults 1.0/40/6).
- Blood: `main.blood` at HEAD cb1b14f working copy, 137750 lines at probe build (checkout advanced by ORC during the session: 138157 -> 137750; parts appended to the newer snapshot); E227a block `main.blood:132578-133777` (`StaClip`, `StaCursor`, `StaMixer`, `StaEffect`, `StaVoice`, `StaAttenCfg`, `sta_mixer_*`, `sta_mixer_read`, `sta_mixer_update`, `sta_atten_cfg`, `sta_sink_*`, `audio_format_new`); E166 `main.blood:41864-41982` (`MixrRamp`, `mixr_rate`, `MixiInst`, `mixi_*`); M11 `main.blood:1933-2019` (`audio_perceptual_to_amplitude`); JSON `main.blood:7610-7615` (`star_json_type_name`), `7628-7634` (`star_json_opt_double`), `7855-7862` (`star_json_opt_key`), `6527` (`empty_json_obj`), `8475-8490` (`jp_obj_set`); `AudioFormatInfo` `main.blood:4745`.
- Wiki/reports: `coord/reports/E227-T1--midori-imp-e227--r1.md` (wave split, E227b row), `AGENTS.md`, `docs/WORKFLOW.md` §7.

## What changed

Parts (append `impl1.blood` then `tests1.blood` to `main.blood`; forward references allowed; no new imports):

- `parts/impl1.blood` 242 lines (`stmm_`/`Stmm*` prefix only; 31 defined names, 0 exact-word hits in `main.blood`):
  - `StmmPending`/`StmmWorld`/`StmmState`/`StmmUpd`/`StmmReadOut` (11-32): value model of MainMixer = `sta_mixer_new` state + muted booleans (Set<MixerGroup>) + `group_volumes: Vec<Option<f64>>` (Map absence = `operator[]` default 0.0) + Voice seam counters (`voice_calls`, `voice_dt`, `voice_atten`, `voice_mix_calls`). World = presence, underwater, player/camera positions, pending audio/music queues.
  - `stmm_json_float` (47) = Json::toDouble/toFloat (`Improper conversion to double from <type>`); `stmm_json_vec2` (52) = jsonToVec2F (`Json not an array of size 2 in jsonToVec2F`); `stmm_key_or_null` (64) = Configuration::get / Assets::json missing key -> Null.
  - `stmm_new` (35), `stmm_pending`/`stmm_world_*` (69-86), `stmm_pull_audio`/`stmm_pull_music` (89-101, WorldClient take()).
  - `stmm_update_group` (105-130): mute/unmute transitions (ramp 1.0, unmute stores/reads `m_groupVolumes[group]` with operator[] default 0.0) and config path (`toFloat()/100` -> `audio_perceptual_to_amplitude(_, 1.0, 40.0, 6.0)`, set with default ramp 0.0 when first time or value changed).
  - `stmm_update` (133-199): 4 group calls in original order (Effects/muteSfx/sfxVol, Music/muteMusic/musicVol, Cinematic/false/sfxVol, Instruments/muteSfx/instrumentVol); world branch plays pulled audio then music with `mixi_set_group(..., 1)`, underwater adds `lowpass(32)` + `echo(0.2, 0.6, 0.4)` at ramp 0.50 when absent, else removes at ramp 0.5; parses `/sfx.config` baseMaxDistance/stereoAdjustmentRange/attenuationGamma in that order; Voice::update seam; `sta_mixer_update(atten)`; no-world branch removes lowpass/echo at ramp 0, Voice seam, `sta_mixer_update(none)`.
  - `stmm_mixer` (202), `stmm_set_speed` (204, `max(speed, 0.0)`), `stmm_set_volume` (211), `stmm_read` (217).
  - Client producers: `stmm_client_init` (225, `sta_sink_enable` -> MainMixer(format) -> setVolume(0.5)), `stmm_client_get_audio_data` (232, read + voice mix seam counter), `stmm_client_update` (239, update then `setSpeed(GlobalTimescale)`).
- `parts/tests1.blood` 264 lines, 5 test blocks (`bloodbound.E227b` at tests1.blood:38, 73, 111, 158, 212).

## Comparison

| Item | Original | Blood (E227b draft) | Result |
|---|---|---|---|
| Ctor / accessors | MainMixer ctor creates Mixer(sampleRate, channels); `m_mutedGroups`/`m_groupVolumes` empty (F:14-16); mixer() returns mixer; setVolume passes (volume, rampTime) straight (F:140-142) | `stmm_new` = `sta_mixer_new` + 4×false + 4×None; `stmm_mixer`/`stmm_set_volume` delegate; setVolume(0.5, 0.0) -> target 0.5, velocity 10000 | match |
| setSpeed | `m_mixer->setSpeed(max(speed, 0.0f))` (F:136-138) | `max` via `if speed < 0 { 0 } else { speed }` (NaN passes through as in std::max) | match |
| Group config path | `configuration()->get(settingName).toFloat()/100.0f` -> `perceptualToAmplitude` (defaults 1/40/6) -> `setGroupVolume(group, v)` (ramp default 0) if missing or `!=` stored; compare is float (F:38-45, StarAudio.cpp:22-29) | `stmm_json_float` (Int/Float only, else `Improper conversion to double from <type>`), f64 perceptual helper `audio_perceptual_to_amplitude`, `sta_mixer_set_group_volume(m, group, v, 0.0)`; stored as `Option<f64>` | match (f64 vs float, see risks) |
| Group order and settings | Effects/muteSfx/sfxVol; Music/muteMusic/musicVol; Cinematic/false/sfxVol; Instruments/muteSfx/instrumentVol (F:48-51) | same 4 calls in order (`stmm_update_group` 0..3) | match |
| Mute transitions | `contains != muted` -> add + `setGroupVolume(group, 0, 1.0f)` or remove + `setGroupVolume(group, m_groupVolumes[group], 1.0f)`; else if not muted read config (F:29-45) | same; absent stored volume on unmute inserts Some(0.0) (operator[] default) and ramps toward 0.0; the unmute update does NOT read config | match (quirk covered by test) |
| Pending audio/music | `pullPendingAudio()` played in list order; `pullPendingMusic()` sets `MixerGroup::Music` then plays (F:57-64; W:874-880 take()) | `stmm_pull_audio`/`stmm_pull_music` clear queues; `sta_mixer_play_inst`; music `mixi_set_group(..., 1)`; returned world has empty queues (second update adds nothing) | match; HashMap voice order in original not contractual (E227a note) |
| Underwater effects | underwater: if `!hasEffect("lowpass")` add `lowpass(32)` at 0.50; if `!hasEffect("echo")` add `echo(0.2,0.6,0.4)` at 0.50; else remove each present at 0.5 (F:66-76) | same on `sta_mixer_add_lowpass(..., 32, 0.50)` / `sta_mixer_add_echo(..., 0.2, 0.6, 0.4, 0.50)` / `sta_mixer_remove_effect(..., 0.5)`; effect fields: kind 0/1, amount 0, velocity ±2.0, echo_len 8820 | match |
| Attenuation | reads `/sfx.config:baseMaxDistance`, `:stereoAdjustmentRange` (`jsonToVec2F`), `:attenuationGamma`; player position, camera center, worldGeometry.diff; Voice::update(dt, fn) then `m_mixer->update(dt, fn)` (F:78-117) | reads same three keys from injected sfx JSON in same order (`stmm_json_float`/`stmm_json_vec2`), builds `sta_atten_cfg`, `sta_mixer_update`; geometry diff = direct subtraction (E227a seam) | match on vectors; JSON errors tested |
| No current world | remove lowpass/echo at ramp 0; Voice::update(dt); `m_mixer->update(dt)` (F:119-129) | `sta_mixer_remove_effect(..., 0.0)` (velocity -10000), voice seam, `sta_mixer_update(sta_atten_none())` | match |
| Client producers | `enableAudio` -> `MainMixer(fmt.sampleRate, fmt.channels)` -> `setVolume(0.5)` (C:240-245); `getAudioData`: read with voice-mix callback (C:499-505); title/play-state: `update(dt[,muteSfx,muteMusic])` then `setSpeed(GlobalTimescale)` (C:971-972, 1286-1287) | `stmm_client_init` uses `sta_sink_enable` result (44100/2), setVolume(0.5, 0.0); `stmm_client_get_audio_data` counts voice mix seam and delegates `stmm_read`; `stmm_client_update` = update then setSpeed(timescale) | match |
| JSON error texts | `Improper conversion to double from <type>` (StarJson.cpp:187); `Json not an array of size 2 in jsonToVec2F` (StarJsonExtra.cpp:32) | same texts via `star_json_type_name` (`null`, `string`, ...) | match (tests assert) |

## Independent recomputations

Reference values recomputed in `/tmp/midori/e227b/ref.py` (pure Python; perceptual formula `10**(((p)*40-40)/20)`, `rateOfChangeFromRampTime`, `approach`), before running Blood. `Blood actual` is asserted by `tests1.blood` (5/5 pass; see Commands).

| Input | Expected | Blood actual | Method / original |
|---|---|---|---|
| MainMixer(44100, 2) ctor | speed 1.0; master 1/1/0; 4 groups 1/1/0; muted false×4; group volumes absent; no voices/effects | asserts all; pass | F:14-16, M:175-190, M:218-226 |
| setVolume(0.5, 0) / (0.25, 0.5); setSpeed(-1.5/2.0/0.0) | target 0.5 velocity 10000; target 0.25 velocity 2.0; speed 0.0/2.0/0.0 | pass | F:136-142, M:10-17,222-226 |
| client_init(sta_sink_new()) | sink enabled, log `resume:null`; mixer 44100×2; master target 0.5 velocity 10000 value 1.0 | pass | C:240-245, E227a sta_sink_enable |
| config `{sfxVol:100, musicVol:70, instrumentVol:100}` | groups [1.0, 0.251188643150958, 1.0, 1.0], velocity 0, stored Some each | pass (tol 1e-12) | ref.py perceptual(70/100); F:39-44 |
| same config again | no change (velocity 0) | pass | F:41 |
| config sfxVol 50 | group 0 and Cinematic (group 2) = 0.1 immediate (value=target, velocity 0); music unchanged | pass | ref.py perceptual(50/100); F:42,50 |
| float config `{0.0, 50.0, 100.0}` | group0/2 = 0.0; group1 = 0.1, velocity 0 | pass | F:39-44 |
| muteSfx=true (musicVol 70, sfxVol/instrumentVol 100) | muted[0,3]=true; groups 0,3: value 1.0 target 0.0 velocity 1.0; group1=0.251188643150958; group2=1.0; stored[0,3] absent | pass | F:30-37 |
| mute ramp 500 frames @1 kHz (2 ch) | groups 0,3 value 0.5; group1 unchanged; master 1.0 | pass | ref.py approach(0,1,1*0.5); M:478-488 |
| unmute (stored absent) | muted false; groups 0,3 target 0.0 velocity 1.0 value 1.0; stored[0,3]=Some(0.0) | pass | F:35-36 + Map::operator[] |
| next update after unmute | groups 0,3 value/target 1.0 velocity 0.0 (config 1.0 != stored 0.0) | pass | F:41-44 |
| muteMusic=true then false | Music target 0 vel 1.0 value 0.251…; unmute target 0.251… vel 1.0; next update unchanged (vel 1.0) | pass | F:30-44,49 |
| world underwater, queues 1 audio (pos (1,0)) + 1 music | after update queues empty; voices groups 0/1; pos vols [0.95, 0.975] and [1,1]; voice_calls 1, voice_dt 0.25, voice_atten true; effects [`lowpass` avg 32 amount 0 vel 2.0, `echo` len 8820 dry 0.6 wet 0.4 vel 2.0] | pass | ref.py gains 1-1/20, 1-1/40; F:57-117 |
| second update same world | voices still 2, effects still 2; voice_calls 2 | pass | W:874-880 take() |
| surface world (not underwater) | effects velocity -2.0 each; voice pos vols [0.95, 0.975] (attenuation still active), music voice [1,1]; voice_calls 3, voice_atten true | pass | F:71-76, 78-117 |
| no world | effects velocity -10000.0 each; voice_calls 4, voice_dt 0.25, voice_atten false | pass | F:119-129, M:10-17 |
| absent world, fresh state | no effects, voice_calls 0 | pass | F:119-129 |
| client init read 44100 frames @44100 | master value 0.5; samples 88200 | pass | ref.py approach(0.5,1,10000*1.0) |
| play mono [1000,1000] through 0.5 master, read 2 frames (client path) | samples [500,500,500,500]; voice_mix_calls 1 | pass | ref.py 1000*0.5; C:499-505, F:144-146 |
| read 1 more frame (voice absent), 1 frame again | voice_mix_calls stays 1; samples [0,0] | pass | C:499-505 |
| client update timescale -2.0 / 1.5 | speed 0.0 / 1.5 | pass | C:971-972,1286-1287, F:136-138 |
| config missing musicVol | muteMusic=true ok; muteMusic=false -> `Improper conversion to double from null` | pass | StarJson.cpp:187; F:39,49 |
| config missing sfxVol with both mutes true | error (Cinematic always unmuted) `Improper conversion to double from null` | pass | F:50 |
| config sfxVol string `"hi"` | `Improper conversion to double from string` | pass | StarJson.cpp:187 |
| `/sfx.config` empty, world present | `Improper conversion to double from null` (baseMaxDistance first) | pass | F:78-80 |
| stereoAdjustmentRange `[1,2,3]` | `Json not an array of size 2 in jsonToVec2F` | pass | StarJsonExtra.cpp:32 |
| stereoAdjustmentRange `["x",2.0]` | `Improper conversion to double from string` | pass | StarJsonExtra.cpp:34,187 |
| gamma missing | `Improper conversion to double from null` | pass | F:80 |

## Commands

Probe: `/tmp/midori/e227b/probe` (`package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from BloodBound; one root `.blood` file `probe.blood` = `main.blood` (137750 lines) + `impl1.blood` (242) + `tests1.blood` (264) = 138256 lines). All heavy runs through the Captain lock wrapper with blood 0.0.28.

| Command | Result |
|---|---|
| `cat /d/Projects/BloodStarBound/BloodBound/main.blood parts/impl1.blood parts/tests1.blood > probe/probe.blood` (cwd `/tmp/midori/e227b`) | probe 138256 lines |
| `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" check probe.blood` (cwd `probe/`) | `ok: check`, exit 0 (14.8 s cold; re-run after test edits 30.5 s -> `ok: check`) |
| Native targeted with env `BLOOD_CC='D:\Apps\LLVM\bin\clang.exe'`, `PATH=/d/Apps/LLVM/bin:$PATH`, `LIB='D:\Apps\VCTools\msvc\lib\x64;D:\Windows Kits\10\Lib\10.0.26100.0\ucrt\x64;D:\Windows Kits\10\Lib\10.0.26100.0\um\x64'`, `INCLUDE='D:\Apps\VCTools\msvc\include;D:\Windows Kits\10\Include\10.0.26100.0\ucrt;D:\Windows Kits\10\Include\10.0.26100.0\um;D:\Windows Kits\10\Include\10.0.26100.0\shared'`: `... blood.exe test --engine native probe.blood -k 'bloodbound.E227b'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0`, exit 0 (17.4 s) |
| Python collision check (regex over `fn|struct|enum` names in parts vs `main.blood`) | 31 defined names, all `stmm_`/`Stmm*`, 0 exact-word hits in `main.blood`; `stmm_`/`Stmm` count in `main.blood` = 0 |
| `python3 /tmp/midori/e227b/ref.py` | independent reference values (perceptual, rates, ramp/t attenuation) match test literals |

Notes: full native suite not rerun (optional for a draft per CREW.md; ORC reruns on integration). The runner prints test names as `bloodbound.bloodbound.E227b ...` for the same reason as E227a. Parts sha256: `impl1.blood` `140296ea1922d1652aa71159259252f2cd714a17d233127609a26d18d2f3c553` (242 lines); `tests1.blood` `bb5ab02dd9741f288bc0ea271cb5f6d2a62c99e97a294d750cb22a6ae3f6522a` (264 lines). The working-copy `main.blood` changed during the session (138157 -> 137750 lines, ORC activity); the parts were built and verified against the 137750-line snapshot, no conflicts.

Reproduce (Git Bash, from `/tmp/midori/e227b/probe`):
```bash
cp /d/Projects/BloodStarBound/BloodBound/package.blood /d/Projects/BloodStarBound/BloodBound/workspace.blood .
cp -r /d/Projects/BloodStarBound/BloodBound/pkg /d/Projects/BloodStarBound/BloodBound/vendor .
cat /d/Projects/BloodStarBound/BloodBound/main.blood ../parts/impl1.blood ../parts/tests1.blood > probe.blood
export BLOOD_CC='D:\Apps\LLVM\bin\clang.exe'
export PATH="/d/Apps/LLVM/bin:$PATH"
export LIB='D:\Apps\VCTools\msvc\lib\x64;D:\Windows Kits\10\Lib\10.0.26100.0\ucrt\x64;D:\Windows Kits\10\Lib\10.0.26100.0\um\x64'
export INCLUDE='D:\Apps\VCTools\msvc\include;D:\Windows Kits\10\Include\10.0.26100.0\ucrt;D:\Windows Kits\10\Include\10.0.26100.0\um;D:\Windows Kits\10\Include\10.0.26100.0\shared'
W=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
B="/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe"
bash $W "$B" check probe.blood
bash $W "$B" test --engine native probe.blood -k 'bloodbound.E227b'
```
Integration: append `impl1.blood` then `tests1.blood` to `main.blood` after the E227a block (forward references allowed; no new imports; reuses `StaClip`, `StaMixer`, `StaEffect`, `StaVoice`, `StaSink`, `StaExtra`, `StaAttenCfg`, `sta_mixer_*`, `sta_sink_enable`, `sta_atten_cfg`, `sta_extra_none`, `MixiInst`, `mixi_new`, `mixi_set_group`, `mixi_set_position`, `audio_perceptual_to_amplitude`, `star_json_opt_key`, `star_json_opt_double`, `star_json_type_name`, `empty_json_obj`, `jp_obj_set`).

## Deferred / risks

- **Deferred (E227d)**: `Voice::update(dt[, attenuationFunction])` and `m_voice->mix(buffer, frames, channels)` (`frontend/StarVoice.cpp:370-460`) are represented by injected counters/flags in `StmmState` (`voice_calls`, `voice_dt`, `voice_atten`, `voice_mix_calls`), not by real voice mixing; the client read path uses `sta_extra_none()`.
- **Deferred (E227c)**: assets layer `/sfx.config` loading and `Root::singleton().configuration()` file load/merge; both are injected as parsed JSON value documents (`std.json.Value`) in `stmm_update`. Missing asset/key maps to Null and yields the `toFloat` conversion error; a missing `/sfx.config` file itself and `Assets::json` path parsing are not modeled.
- **Injected seams (explicit)**: `std.json.Value` configuration and `/sfx.config` documents; `StmmWorld` (`present`, `underwater`, player/camera positions, queues) replaces `UniverseClient`/`WorldClient`/`WorldPainter`; `worldGeometry.diff` = direct subtraction (E227a `sta_atten_cfg`); `voice_present` bool replaces `Voice::singletonPtr() != nullptr`; `StmmPending{clip, inst}` replaces `AudioInstancePtr` (cursor starts at 0 as a new instance).
- **f32/f64**: original MainMixer and Mixer use float; this draft uses f64 (consistent with E166/E227a). Perceptual group volumes (e.g. `musicVol=70` -> 0.251188643150958), ramp velocities and attenuation are f64; tests use 1e-12 tolerances. Boundary differences for arbitrary inputs remain possible.
- **Port guards / unmodeled**: `m_worldPainter` null dereference when world present (original assumes non-null) — camera position is always injected; `mainPlayer()` null when world present — player position always injected; `std::max(NaN, 0.0f)` preserved as pass-through (`speed < 0.0` false). `Set<MixerGroup>`/`Map<MixerGroup, float>` iteration order is never observed (indexed by group id).
- **Concurrency**: the working copy of `main.blood` advanced while this draft was verified (138157 -> 137750 lines); ORC should append to the current head and rerun the gates.

## Next step for ORC

1. Append `parts/impl1.blood` then `parts/tests1.blood` to `main.blood` after the E227a block; run `blood check`, targeted `-k 'bloodbound.E227b'` (expect 5/5), full native suite, lint, release build and preview gate.
2. Independent VER: recompute the perceptual group volumes (`70 -> 0.251188643150958`, `50 -> 0.1`, `0 -> 0.0`), the mute/unmute ramp vector (1 s ramp, absent-stored 0.0 default), underwater effect add/remove velocities (±2.0 / -10000), echo length 8820, attenuation gains 0.95/0.975, client master 0.5 output `[500,500,500,500]`, and the JSON error texts/order; mutation probe suggestion: drop the `stored is .None` default-0.0 on unmute or change `mixi_set_group(..., 1)` for music and confirm tests fail; swap `baseMaxDistance`/`stereoAdjustmentRange` parse order and confirm the error-order test fails.
3. Then claim E227c (Vorbis + Assets audio) and E227d (real SDL3 output + Voice + consumers).
