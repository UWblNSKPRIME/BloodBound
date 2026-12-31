# E227-T1 (E227c) — midori-ver-drafts — r5

**Verdict: ACCEPT.** E227c (`5472d27`, lines `144993..146201`) is integrated code-identical to the reported draft, its 5 tests pass, and the compressed-audio / copy / uncompress / assets-layer code matches `core/StarAudio.cpp` and `base/StarAssets.cpp` on the spots checked.

## State verified

- Commit `5472d27`; LF blob 146,201 lines, SHA-256 `77064bc0…d99` (ORC's `6dba48f5…` is the CRLF form).
- E227c block `144993..146201` (1,209 lines: compressed impl `144993..145403`, assets layer `145404..145704`, producers `145705..145776`, tests `145777..146201`); draft `/tmp/midori/e227c/parts/impl1.blood` (783 lines, `51851b30…6983`) + `tests1.blood` (425 lines, `75cd4f33…bd25`). Non-comment code lines 1,034 = 1,034 identical.

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| Compressed open | `StarAudio.cpp:248-267,526-529`: `ov_open_callbacks` < 0 → Audio ctor throws `File does not appear to be a valid ogg bitstream` | `sav_comp_open` + `sav_open_audio` | Match. |
| Accessors / seek | `:269-305`: `ov_info(-1)` channels/rate, `ov_time_total`, `ov_pcm_total`, `ov_time_tell`, `ov_pcm_tell`; `seekTime`/`seekSample` non-zero → `Cannot seek ogg stream Audio::seekTime` / `... in Audio::seekSample` | `sav_comp_*` | Match, with the codec injected (`SavOgg`). |
| Compressed `readPartial` | `:307-325`: `bufferSize *= 2`, retry while `OV_HOLE`, `read < 0` → `Error in Audio::read ({})`, returns bytes/2 | `sav_comp_read_partial` | Match on the modelled seam: scripted `ev` entry < 0 raises the exact text, ≥ 0 reads up to the requested samples from the injected PCM at the current position; the retry count itself is not observable through this seam (documented). |
| `read` / `readPartial` dispatch | `:628-652` | `sav_audio_read` / `sav_audio_read_partial` | Match. |
| Copy assignment | `:532-553`: copies only the source's branch (destination's other member survives), compressed copy opens a fresh reader then `seekSample(source.currentSample())`, failure texts `Failed to open compressed audio stream during copy` / `Cannot seek ogg stream in Audio::seekSample`, `m_name` not copied | `sav_audio_copy` | Match, including the both-branches quirk. |
| Move | `:536-538,555-559`: moves both branches, keeps position, no name copy | `sav_audio_move` | Match. |
| Uncompress | `:393-412,593-598`: blocks of `readPartial(1024)` from the current stream position into a PCM buffer starting at sample 0; compressed impl reset | `sav_audio_uncompress` | Match. |
| Assets audio layer | `StarAssets.cpp:645-679,881-943,1387-1404,1406-1427,1429-1484,1620-1639,1679-1696`: `audio`/`tryAudio`/`queueAudios` queue semantics, embedded type check `Embedded audio is of wrong type`, `missingAudio` placeholder + log, `doLoad` caches null and logs `Exception caught loading asset: …`, `needsPostProcessing = compressed`, `postProcessAudio` strict `<` against `audioDecompressLimit` (default 4.0, `StarRootLoader.cpp:18`) | `sav_validate_path`, `sav_load_audio`, `sav_load_asset`, `sav_audio_try/get/queue`, `sav_post_process_audio`, `sav_do_post` | Match; the error strings and the strict comparison are asserted by the worker vectors. |
| Producers | `/sfx.config` reads (`StarMainMixer.cpp:78-80`), `Root::configuration()` current doc (`StarRoot.cpp:402-438`) | `sav_sfx_config_doc`, `sav_config_current`, `sav_mixer_clip` | Match for the modelled documents; runtime file load/rename is Injected. |

## Commands

| Command | Result |
|---|---|
| `check probe.blood` (`probe_w4`, committed `5472d27` blob) | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E221c' -k 'bloodbound.E227c' -k 'bloodbound.E221b'` | `picked=21 executed=21 passed=21 failed=0` (E227c 5/5) |
| block diff vs draft | code lines 1,034 = 1,034 identical |

## Deferred / seams (as reported)

- The Vorbis codec itself is injected (`SavOgg` decoder seam); `STAR_STREAM_AUDIO` device variant, ogg asset decoding from real files, and PCM playback of compressed streams through the mixer (`E227d`) remain Deferred.
- `/sfx.config` missing asset maps to Null (E227b semantics), runtime configuration file I/O is Injected.

## Next step

No change requested for E227c.
