# E227-T1 — midori-imp-e227c — r1

**Status: sandbox draft ready for ORC integration (E227c, compressed audio + audio assets + MainMixer backend producers).** Implemented on top of the integrated E227a headless audio core and E227b MainMixer (`main.blood` HEAD `1766a66`, 144 030 lines) in `/tmp/midori/e227c/parts/impl1.blood` (783 lines) + `tests1.blood` (425 lines); `blood check` ok and targeted `bloodbound.E227c` 5/5 (E227a/b/c 15/15). This is an IMP report (no verdict); independent verification is still required.

Prefix: `sav_` / `Sav*` (reserved for this wave in `coord/reports/E227-T1--midori-imp-e227--r1.md`), 75 defined names, **0 collisions** with `main.blood` (`sav_`/`Sav` word hits in `main.blood` = 0). Test marker: `bloodbound.E227c`.

## Read
- Original (paths relative to `OpenStarbound/source`): `core/StarAudio.cpp:175-338` (CompressedAudioImpl: readFunc/seekFunc/tellFunc 210-221, copy ctor 223-227, device ctor 229-235, dtor 238-240, open 248-267, channels/sampleRate 269-275, totalTime/totalSamples 277-283, seekTime/seekSample 285-297, currentTime/currentSample 299-305, readPartial OV_HOLE retry 307-325), `393-412` (UncompressedAudioImpl(CompressedAudioImpl&), 1024-value blocks from the current position), `513-530` (Audio ctor), `532-559` (copy/move assignment), `561-626` (accessors), `593-598` (uncompress), `628-652` (readPartial/read), `654-748` (resample); `core/StarIODeviceCallbacks.cpp:1-40`; `core/StarAssetPath.cpp:27-61,105-107,163-175`; `base/StarAssets.cpp:31-130` (validateBasePath/validatePath), `645-679` (audio/queueAudios/tryAudio), `881-900` (queueAsset), `902-943` (tryAsset/getAsset), `1387-1404` (doLoad), `1406-1427` (doPost), `1429-1484` (loadAsset), `1620-1639` (loadAudio), `1679-1696` (postProcessAudio); `game/StarRoot.cpp:402-438` (configuration current doc); `game/StarRootLoader.cpp:18` (`audioDecompressLimit` default 4.0); `client/StarClientApplication.cpp:50-55` (`missingAudio` = `/assetmissing.wav`); `frontend/StarMainMixer.cpp:78-80` (`/sfx.config` reads); `base/StarConfiguration.cpp:24-27`.
- Blood: `main.blood` HEAD `1766a66` (144 030 lines). Reused: E227a `StaClip`/`StaCursor` + `sta_probe_uncompressed`, `sta_parse_wav`, `sta_cursor_read_partial`, `sta_cursor_read`, `sta_clip_copy`, `sta_clip_pcm`, `sta_clip_set_name`, `sta_cursor_new`, `sta_cursor_for_clip`, `sta_seek_sample_pos`, `sta_seek_time_pos`, `sta_data_*`, `sta_audio_err`/`sta_star_err`, `sta_mixer_*`, `sta_extra_none`; E227b `StmmState`, `StmmWorld`, `StmmUpd`, `stmm_new`, `stmm_update`, `stmm_world_new`, `stmm_world_absent`; E166 `MixiInst`; E170/E171 path + JSON helpers `bps_asset_split`, `bps_validate_base`, `bps_directives_norm`, `bps_asset_format`, `apath_is_embedded`, `bytes_of_str`, `star_json_parse_value`, `star_json_get_key`, `star_json_opt_key_double`, `star_json_equal`, `jp_obj_set`, `empty_json_obj`.
- Wiki/reports: `coord/reports/E227-T1--midori-imp-e227--r1.md` (wave split row E227c + reserved prefix `sav_`/`Sav*`), `coord/reports/E227-T1--midori-imp-e227b--r1.md` (`Deferred (E227c)` lines), `coord/reports/E227-T1--codex-rcn-19--r1.md` (§2.1, §2.4 error texts, §4 injections, §6 vectors), `wiki/m11s-headless-audio-core.md`, `wiki/m11-audio.md`.

## What changed

Parts (append `impl1.blood` then `tests1.blood` to `main.blood`; forward references allowed; no new imports):

- `parts/impl1.blood` 783 lines, 75 symbols, all `sav_`/`Sav*`:
  - **Compressed (Vorbis) audio** `sav_comp_*` (1-166): `SavOgg` (injected decoder seam: `open_ok`, `channels`, `rate`, `total_samples`, `total_time`, decoded `pcm`, `ev` ov_read script where `n>0` = n OV_HOLE retries and `n<0` = negative ov_read error code, `seek_time_fail`, `seek_sample_fail`, `copy_open_fail`), `SavComp` (`ogg`, `name`, `opened`, `pos_vals`, `ev_idx`), `sav_comp_new` (A:223-235), `sav_comp_open` (A:248-267), `channels`/`sample_rate`/`total_samples`/`total_time` (A:269-283), `sav_comp_seek_time`/`sav_comp_seek_sample` (A:285-297, StarException texts), `sav_comp_current_sample`/`sav_comp_current_time` (A:299-305), `sav_comp_read_partial` (A:307-325: OV_HOLE retry via `ev`, negative → `Error in Audio::read (<code>)`, returns values).
  - **Audio value with both branches** `SavAudio { name, un: Option<StaClip>, un_cur, co: Option<SavComp> }` (167-470): `sav_open_audio` (A:513-530: probe → parseWav else compressed + open, fail text `File does not appear to be a valid ogg bitstream`), accessors dispatching `un` before `co` (A:561-587, 589-591, 614-626), `sav_audio_seek_time`/`sav_audio_seek_sample` (A:600-612), `sav_audio_read_partial`/`sav_audio_read` (A:628-652), `sav_audio_copy` (A:532-553; destination's other branch survives; copy failure texts `Failed to open compressed audio stream during copy`, `Cannot seek ogg stream in Audio::seekSample`; name cleared as in E227a `sta_clip_copy`), `sav_audio_move` (A:536-538, 555-559), `sav_audio_uncompress` (A:593-598 + 393-412: 1024-value blocks from the current stream position, PCM buffer starts at sample 0), `sav_audio_resample` (A:654-748 over either branch through `sav_audio_read`).
  - **Assets audio layer** `sav_*` (471-733): `SavSrc` (injected bytes: kind 0 ByteArray, 1 String = embedded type mismatch, 3 loader error), `SavCache`, `SavAssets` (`decompress_limit`, `missing_audio`, `srcs`, `cache`, `queued`, `prio`, `log`); `sav_validate_path` = validatePath (StarAssets.cpp:70-91) over `bps_validate_base`/`bps_directives_norm`/`bps_asset_format`; `sav_load_audio` (1620-1639: embedded must be ByteArray else `Embedded audio is of wrong type`, name `<embedded audio>` / base path, needsPost = compressed); `sav_load_asset` (1429-1484 + doLoad 1387-1404 folding: `missingAudio` placeholder + log `Could not load audio asset '<path>', using placeholder default.\n<detail>`, failure logs `Exception caught loading asset: <path>, <detail>` and caches a null entry, queue Load → PostProcess; priority 1 Working, 2 PostProcess, 3 Load); `sav_audio_try` (671-679 + 902-921: uncached queues Load and returns None, null cache → `Error loading asset <path>`); `sav_audio_get` (645-650 + 923-943: inline doLoad then cache hit or `Error loading asset <path>`); `sav_audio_queue` (652-659 + 881-900: all paths validated before any is queued, cached ones only freshened); `sav_post_process_audio` (1679-1696: copy + uncompress only when `totalTime < audioDecompressLimit`, strict); `sav_do_post` (1406-1427: post-process, log `Exception caught post-processing asset: <path>, <msg>` keeps pre-call data with needsPost=false, queue removed, returns true); `sav_audio_to_clip` (PCM branch as `StaClip`).
  - **Producers for the E227b backend seam** (734-783): `sav_sfx_config_doc` (`/sfx.config` JSON asset document; missing/unparseable → Null matching E227b missing-key semantics), `sav_config_current` (`Root::configuration()` current doc: no runtime file → default; runtime text must parse to Object with equal `configurationVersion`; missing top-level default keys inserted; otherwise default doc), `sav_mixer_clip` (load audio asset through the audio layer, run the post-process step when `needs_post`, return the PCM `StaClip` for the E227b `StmmPending` / E227a mixer, or None + Deferred reason when the stream stays compressed).
- `parts/tests1.blood` 425 lines, 5 blocks: `bloodbound.E227c compressed open read seek` (48), `hole retry uncompress` (116), `copy move branches` (168), `assets audio layer` (231), `producers mixer backend` (364).

## Comparison

| Item | Original | Blood (E227c draft) | Result |
|---|---|---|---|
| Compressed open | `ov_open_callbacks` < 0 → `open()` false → Audio ctor `File does not appear to be a valid ogg bitstream` (A:248-267, 526-529) | `SavOgg.open_ok` false → same AudioException text via `sav_open_audio` | match |
| Compressed accessors | `ov_info(-1)` channels/rate, `ov_time_total`, `ov_pcm_total`, `ov_time_tell`, `ov_pcm_tell` in frames (A:269-305) | `SavOgg` fields + `pos_vals / channels` frames, `frames / rate` seconds | match (injected codec seam) |
| Compressed seek | `ov_time_seek`/`ov_pcm_seek` non-zero → StarException `Cannot seek ogg stream Audio::seekTime` / `... in Audio::seekSample` (A:285-297) | same texts; negative time is a port guard on the time-seek StarException | match |
| Compressed readPartial | `bufferSize*2`, retry while `OV_HOLE`, `read < 0` → `Error in Audio::read ({})`, returns bytes/2 (A:307-325) | `ev` script: `n>0` retries (unobservable count), `n<0` → `Error in Audio::read (<n>)`; returns sample values | match |
| Audio::readPartial/read | bufferSize 0 → 0 before dispatch; read loops partial until filled or 0 (A:628-652) | `sav_audio_read_partial` cap 0 returns first; `sav_audio_read` loops | match |
| Copy assignment | copies only the source's branch (destination's other branch kept); compressed copy opens fresh reader and `seekSample(source.currentSample())`; failure texts A:544/548; `m_name` not copied (A:532-553) | `sav_audio_copy`: `un` branch via E227a `sta_clip_copy` (new cursor at source current sample), compressed branch new opened reader seeked to source current sample; copy/open fails tested; `name` cleared | match including the both-branches quirk (tested) |
| Move | moves both branches, keeps position, `m_name` not carried (A:536-538, 555-559) | `sav_audio_move` keeps position/branches, name empty | match |
| Uncompress | reads `readPartial(1024)` from the current compressed position to 0, PCM buffer at sample 0, compressed impl reset (A:393-412, 593-598) | same; from non-zero seek keeps remaining frames; read errors propagate | match |
| Resample | branch-agnostic: `channels()`/`sampleRate()`/`read()` (A:654-748) | `sav_audio_resample` replicates the three branches on `sav_audio_read` | match on the tested vectors (E227a resample vectors) |
| validatePath | base errors formatted with base; sub-path/directives errors with AssetPath rendering; audio paths validated `(false,false)` (StarAssets.cpp:31-130, 645-679) | `sav_validate_path` reuses `bps_*`; six error texts tested | match |
| audio/queueAudios/tryAudio | `audio` = getAsset asset data audio; `queueAudios(StringList)` validates all then queues Load for uncached (cached freshened); `tryAudio` uncached queues Load → null, null cache → `Error loading asset` (645-679, 881-943) | same in `sav_audio_get`/`sav_audio_queue`/`sav_audio_try` | match |
| loadAudio / loadAsset / doPost | embedded ByteArray → name `<embedded audio>`, wrong type → `Embedded audio is of wrong type`; `missingAudio` placeholder + log; `needsPostProcessing = compressed`; doLoad logs exception and caches null; doPost post-processes audio and clears needsPost (1387-1484, 1620-1639) | same in `sav_load_audio`/`sav_load_asset`/`sav_do_post`; `_nomiss` case logs `Exception caught loading asset: /nope.ogg, No such file '/nope.ogg'` and caches null | match |
| postProcessAudio | `totalTime() < audioDecompressLimit` → copy (`Audio` copy ctor) + uncompress, else original (1679-1696) | `sav_post_process_audio`; strict `<` at 4.0 tested; copy loses `m_name` like the original copy ctor | match |
| Root::configuration | no runtime file → default; user JSON must be Object with equal `configurationVersion`; missing top-level default keys inserted; errors reset to default (StarRoot.cpp:402-438) | `sav_config_current` | match (load/rename/log of the runtime file Injected) |
| /sfx.config | `assets->json("/sfx.config:<key>")` (F:78-80) | `sav_sfx_config_doc` returns the JSON asset document; missing → Null (E227b seam) | match (missing asset mapped to Null, see seams) |

## Independent recomputations

Numbers recomputed in pure Python (`10**((p*40-40)/20)`, `int(0.0001*44100)`, `1000*0.5`, strict `<` checks, remaining values `4*2-2*2`) before reading the Blood results; `Blood actual` is asserted by `tests1.blood` (5/5 pass).

| Input | Expected | Blood actual | Method / original |
|---|---|---|---|
| 2ch 44100 stream, 4 frames (pcm 10..80), `readPartial(3)` | 3 values `[10,20,30]`, currentSample 1, currentTime `1/44100 = 2.26757e-05` | pass | A:307-325, 303-305 |
| then `read(8)` / `read(2)` | 5 values `[40..80]`, then 0; currentSample 4 | pass | A:638-652 |
| `seekSample(1)` + `read(2)`; `seekTime(0.0001)` | `[30,40]`; 4 frames (0.0001*44100 = 4.41 trunc), `4/44100` s, EOF | pass | A:285-297, ref.py |
| open failures (None decoder / `open_ok=false`) | `File does not appear to be a valid ogg bitstream` (Audio) | pass | A:526-529 |
| empty input to probe | Io `Failed to read full buffer in readFull, eof reached.` | pass | A:61-76, StarIODevice.cpp:19-29 |
| seek time/sample fail flags; negative seek time | Star `Cannot seek ogg stream Audio::seekTime` / `... in Audio::seekSample` | pass | A:285-297 |
| scripted ov_read `[1, 0, -132]`, mono 8 values | `[1,2]`, `[3,4]`, then `Error in Audio::read (-132)`; cap 0 consumes nothing | pass | A:307-325 |
| uncompress 2ch 22050 4 frames | PCM 8 values from sample 0, total 4 frames, `4/22050` s, compressed false | pass | A:393-412, 593-598 |
| uncompress after `seekSample(2)` | total 2 frames, values 5..8 (4 values) | pass | A:393-412 (current position) |
| scripted `[-1]` uncompress | `Error in Audio::read (-1)` propagates | pass | A:320-321 |
| copy compressed after 1 frame read | copy currentSample 1, reads `[30,40]`, source unaffected, name `""` | pass | A:532-553 |
| copy failures (`copy_open_fail`, `seek_sample_fail`) | Audio `Failed to open compressed audio stream during copy`; Star `Cannot seek ogg stream in Audio::seekSample` | pass | A:544-551 |
| compressed dst ← PCM src; PCM dst ← compressed src | branch kept: `compressed()` true in both; accessors/reads use the PCM branch (1ch 8000, `[100,-200]`) | pass | A:540-553 |
| PCM copy after 1 frame; move | copy currentSample 1 reads `[-200]`; move keeps position 1 and empty name | pass | A:386-391, 536-559 |
| six path validation inputs | `must be absolute`; `contains consecutive //, not allowed`; `'.' and '..' not allowed`; `cannot be a file`; `cannot contain sub-path`; `cannot contain directives` | pass | StarAssets.cpp:31-130 |
| tryAudio uncached → load → tryAudio | None + queued Load (3); Some compressed, needs_post true, queue PostProcess (2); Some cached | pass | 671-679, 902-943, 1429-1484 |
| doPost short 3.5 s (< 4.0) | decompressed PCM 8 values, needs_post false, queue removed | pass | 1679-1696 |
| long 7.0 s; exactly 4.0 s; limit 4.1 / 4.0 | compressed stays; strict `<` keeps 4.0 compressed; 4.1 decompresses | pass | 1682, ref.py |
| WAV asset; embedded; embedded String | PCM needs_post false; name `<embedded audio>` compressed; placeholder `/assetmissing.wav` 1ch 8000 + log `Could not load audio asset '/opensb_data;bad', using placeholder default.\nEmbedded audio is of wrong type` | pass | 1622-1631, 1457-1459, 1630 |
| missing source, no missingAudio | cache null, log `Exception caught loading asset: /nope.ogg, No such file '/nope.ogg'`, queue removed, try/get → `Error loading asset /nope.ogg` | pass | 1387-1404, 911, 934 |
| queueAudios `[/sfx/q1.ogg, bad]` / two good | error, nothing queued; both Load priority 3; cached assets not re-queued | pass | 652-659, 881-900 |
| config merge / version 7 / `[1]` / `{` | merge keeps runtime musicVol 50 + default sfxVol 100; other three reset to default | pass | StarRoot.cpp:402-438 |
| `/sfx.config` producer | baseMaxDistance 10; missing asset → Null → `stmm_update` fails `Improper conversion to double from null` | pass | F:78-80, E227b |
| producer clip (0.01 s < 4.0) → E227b/E227a mixer master 0.5 | clip PCM, read 2 frames @44100 → `[500,500,500,500]` (1000*0.5) | pass | A:1679-1696, E227b vector |
| producer clip 5.0 s (>= 4.0) | None + `Compressed stream playback through the PCM mixer is Deferred (E227d)` | pass | Deferred seam |
| config doc + sfx doc → `stmm_update` | Music group 0.251188643150958, Effects/Instruments 1.0 | pass | ref.py perceptual(0.70), E227b |

## Commands

Probe: `/tmp/midori/e227c/probe` (`package.blood`, `workspace.blood`, `pkg/`, `vendor/` copied from BloodBound; one root `.blood` file `probe.blood` = `main.blood` (144 030) + `impl1.blood` (783) + `tests1.blood` (425) = 145 238 lines). All heavy runs via the Captain lock wrapper with blood 0.0.28.

| Command | Result |
|---|---|
| `cat /d/Projects/BloodStarBound/BloodBound/main.blood parts/impl1.blood parts/tests1.blood > probe.blood` (cwd `/tmp/midori/e227c/probe`) | probe 145 238 lines |
| `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" check probe.blood` (cwd `probe/`) | `ok: check`, exit 0 (16.1 s) |
| Native targeted with env `BLOOD_CC='D:\Apps\LLVM\bin\clang.exe'`, `PATH=/d/Apps/LLVM/bin:$PATH`, `LIB='D:\Apps\VCTools\msvc\lib\x64;D:\Windows Kits\10\Lib\10.0.26100.0\ucrt\x64;D:\Windows Kits\10\Lib\10.0.26100.0\um\x64'`, `INCLUDE='D:\Apps\VCTools\msvc\include;D:\Windows Kits\10\Include\10.0.26100.0\ucrt;D:\Windows Kits\10\Include\10.0.26100.0\um;D:\Windows Kits\10\Include\10.0.26100.0\shared'`: `... blood.exe test --engine native probe.blood -k 'bloodbound.E227c'` | `listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0`, exit 0 (11.6 s) |
| same with `-k 'bloodbound.E227'` (E227a + E227b + E227c regression) | `picked=15 executed=15 passed=15 failed=0`, exit 0 (20.4 s) |
| Python collision scan (regex over `fn|struct|enum` names in parts vs `main.blood`) | 75 defined names, all `sav_`/`Sav*`, 0 exact-word hits; `sav_`/`Sav` word hits in `main.blood` = 0; `E227c` in `main.blood` = 7 (all comments/guard strings) |
| `python3` scalar recomputation (`perceptual(0.70)`, seek truncation, mixer output, limit boundaries) | values match test literals |

Notes: full native suite not rerun (optional for a draft per CREW.md; ORC reruns on integration). The runner prints test names as `bloodbound.bloodbound.E227c ...` for the same reason as E227a/b. Parts sha256: `impl1.blood` `51851b30a203c1b002fabb58ca1f1c1f34f4afecce8b61a6751deb16c4db6983` (783 lines); `tests1.blood` `75cd4f33be17d0ee91798c24ef7bfafbafb8abeba1a8a27c6621113fcaf8bd25` (425 lines).

Reproduce (Git Bash, from `/tmp/midori/e227c/probe`):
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
bash $W "$B" test --engine native probe.blood -k 'bloodbound.E227c'
```

Integration: append `impl1.blood` then `tests1.blood` to `main.blood` after the E227b block (forward references allowed; no new imports). No edits to E227a/E227b code: the E227a guards `sta_open_pcm` ("Compressed audio (ogg/vorbis) is Deferred (E227c)") and `sta_clip_uncompress` (`Compressed audio uncompress is Deferred (E227c)`) and their E227a test assertions stay valid; use `sav_open_audio`/`sav_audio_uncompress` for the full ctor/compressed path.

## Deferred / risks

- **Deferred (E227d) — real Vorbis codec**: `ov_open_callbacks`/`ov_read`/`ov_pcm_*`/`ov_time_*` and `IODeviceCallbacks` (`core/StarIODeviceCallbacks.cpp:1-40`, `STAR_STREAM_AUDIO` branch A:177-208, 342-384) are not bound; `SavOgg` is the injected decoder result for one stream (`open_ok`, `channels`, `rate`, totals, decoded `pcm`, ov_read event script, seek-failure flags, clone-open failure). No libvorbisfile FFI or `pkg/audio` adapter chosen in this wave.
- **Deferred (E227d) — compressed playback through the PCM mixer**: E227b `StmmPending.clip` is a PCM `StaClip`; a stream left compressed by `postProcessAudio` (`totalTime >= audioDecompressLimit`) is not mixable through the E227a value core. `sav_mixer_clip` returns None with the Deferred reason; real on-the-fly `ov_read` in `Audio::resample` (A:654-748) needs the codec.
- **Injected seams**: decoder (`SavOgg`); asset bytes and embedded payloads (`SavSrc`; the E171 `AssetsReg` registry and file/pak IO are not consumed); the asset worker thread/queue is driven synchronously (`sav_load_asset`, `sav_do_post`, `sav_audio_try`, `sav_audio_queue` return the updated `SavAssets` state; `queueAudios(CaseInsensitiveStringSet)` with `canContainDirectives=true` and case-insensitive dedup is not modeled — only the `StringList` overload with `(false,false)`); `Root::configuration()` runtime-file IO/rename (`File::rename(.old)`) and its log lines are not modeled — only the pure document selection/merge; missing `/sfx.config` asset maps to a Null document (E227b missing-key seam) instead of an `assets->json` AssetException.
- **Port guards / divergences**: negative `ov_time_seek` input fails with the same StarException (libvorbis returns OV_EINVAL); unopened compressed reader returns 0 for channels/rate/reads instead of dereferencing a null `vorbis_info`; `sav_comp_seek_time` truncates `time*rate` to frames like `sta_seek_time_pos`; decoder `pcm` is a flat value reservoir positioned by `pos_vals / channels` (a partial-frame value read like `readPartial(3)` on 2 channels advances `currentSample` by `3/2 = 1`, matching `ov_pcm_tell` integer frames); the OV_HOLE retry count is unobservable and not asserted; `m_name` after copy/post-process copy is empty as in E227a's `sta_clip_copy` convention.
- **f32/f64**: totals/times are f64 (consistent with E227a/E227b); `audioDecompressLimit` compared as f64.
- **Concurrency**: draft verified against `main.blood` 144 030 lines (HEAD `1766a66`); ORC should append to the current head and rerun the gates.

## Next step for ORC

1. Append `parts/impl1.blood` then `parts/tests1.blood` to `main.blood` after the E227b block; run `blood check`, targeted `-k 'bloodbound.E227c'` (expect 5/5), full native suite, lint, release build and preview gate.
2. Independent VER: recompute (a) the seek truncation (`0.0001*44100 -> 4` frames) and frame-based `currentSample`/`currentTime` after `readPartial(3)` on a 2ch stream; (b) the OV_HOLE/error script outcome (`[1,0,-132]` -> values then `Error in Audio::read (-132)`); (c) the strict `<` `audioDecompressLimit` boundary (3.5 decompress, 4.0/5.0 stay compressed; post-processed copy loses the name); (d) the both-branches copy quirk (compressed dst + PCM src, PCM dst + compressed src); (e) the placeholder log string and `Error loading asset` text/order of doLoad; (f) the config merge/version reset and `/sfx.config` Null → `Improper conversion to double from null` path; (g) producer -> mixer output `[500,500,500,500]`. Mutation probes: flip `totalTime < limit` to `<=` (strict-limit test fails), drop `o.co` retention in `sav_audio_copy` (branch-quirk test fails), swap placeholder log text, and remove the OV_HOLE script consumption.
3. Then claim E227d (real libvorbisfile/pkg codec binding, real SDL3 output, Voice and remaining consumers).
