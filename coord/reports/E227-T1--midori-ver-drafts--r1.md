# E227-T1 — midori-ver-drafts — r1

**Verdict: ACCEPT (E227a slice).** The headless audio core + fake SDL sink reproduces its hashes, passes `check` and its 5 targeted tests here; the WAV parser text matches `StarAudio.cpp` character-for-character, the resample branches match the original arithmetic on review, and the two short-source resample vectors check out by hand.

Verified draft: `/tmp/midori/e227/parts/impl1.blood` (1,200 lines, SHA-256 `67403ee1…5591`) + `tests1.blood` (740 lines, SHA-256 `c19736a3…b6ca`); probe 118,477 lines (`388629f1…89b5`) = `main.blood` snapshot `85b66d6c…3c9e` (116,537 lines) + parts. Hashes/line counts confirmed.

## Read
- Original: `core/StarAudio.cpp:53-172` (WAV probe/parse), `:434-475,628-652` (PCM cursor), `:654-748` (`Audio::resample`); `application/StarMainApplication_sdl.cpp:496-501,607-624,646-651,785-790,1012-1028,1168-1174`.
- Blood (probe): `impl1.blood` `:95-161` (WAV errors), `:293-380` (`sta_cursor_resample`), `sta_mixer_read`, `sta_effect_apply`, `sta_mixer_update`, `sta_attenuation`, `StaSink`.
- Wiki/reports: `coord/reports/E227-T1--midori-imp-e227--r1.md`, `E227-T1--codex-rcn-19--r1.md`.

## Comparison
| Item | Original | Blood draft | Result |
|---|---|---|---|
| WAV error texts | `StarAudio.cpp:92,98,107,117,121,130,132,134,143,150` | `impl1.blood:95-161` | Match string-for-string (checked by grep against the original). |
| WAV header arithmetic | `:85-170`: `fileSize += 8`, `fmtSubchunkSize += 4`, `seek(fmtSubchunkSize-20)`, `dataSize + offset > size` | `sta_parse_wav` `:88-165` | Match on review (u32 masks, printable `?` mapping, fmt 18 skip, trailing bytes accepted). |
| PCM cursor / seek / readPartial | `StarAudio.cpp:434-475,628-652`; `StarBuffer.cpp:210-229,289-297` | `StaCursor` helpers | Match per worker vectors. |
| `resample` 3 branches | `StarAudio.cpp:654-748` | `sta_cursor_resample` `:293-376` | Match on review: same-ch/rate → plain `read`; same-rate → remap `min(c, C-1)`, drop partial frame; full → `Sreq=ceil(R'*D/Rout)` (u64 then u32 cast), super-sample index `((d*8+j)*Sreq/D)/8` with u32 wrap on the products, `sample /= cnt` integer trunc, stop on `cnt==0`, `sourceSampleRate = (unsigned)(rate*velocity)` when velocity != 1. |
| Mixer / effects / update / attenuation / fake SDL sink | `StarMixer.cpp:240-514`, `StarMainMixer.cpp:78-112`, `StarMainApplication_sdl.cpp:496-501,607-624,785-790` | `sta_mixer_read`, `sta_effect_apply`, `sta_mixer_update`, `sta_attenuation`, `StaSink` | Match per worker tests (ramps, lowpass/echo, attenuation pick, sink open/enable/disable/callback/shutdown). |

## Independent recomputations

Hand evaluation of `Audio::resample` (`StarAudio.cpp:700-746`) against the worker's assertions:

| Input | Expected (by hand from C++) | Blood actual | Method |
|---|---|---|---|
| rate 44100→22050, mono, D=1, source `[100,-200]` | `Sreq=2`, readSamples=2; d=0 uses 4×idx0 + 4×idx1 → `(-400)/8 = -50`; d=1 stops (`cnt=0`) → `[-50]`, pos 4 | asserted `[-50]`, pos 4 | pass |
| rate 44100→22050, mono, D=2, short source `[100,-200]` | `Sreq=4`, read fills 2 → readSamples=2; d=0 → 4×idx0+4×idx1 → `-50`; d=1 stops → `[-50]`, pos 4 | asserted `[-50]`, pos 4 | pass |
| 2→1 rate, `[-1,0]` | `Sreq=2`; super-sample idx1=0 for ss 0..3 → `(-1)/4` truncated toward zero → `0` | asserted `[0]` | pass |

## Commands

All via the lock wrapper; probe `/tmp/midori/ver-drafts/e227/probe` (exact copy of the worker probe, hash `388629f1…89b5`).

| Command | Result |
|---|---|
| `check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E227a'` | `listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0`, exit 0 |
| symbol scan vs current `main.blood` | 0 collisions |

## Deferred / risks
- Non-blocking: `sta_cursor_resample` returns an empty result when `destinationChannels==0`, `velocity<=0` clamps the derived source rate to 0, and the same-rate branch guards `source_channels==0`; these are port guards around C++ UB (the IMP documents the guard and the `velocity <= 0` cast).
- Worker-deferred items unchanged: Vorbis (`CompressedAudioImpl`, E227c), real SDL3 device/threads (E227d), E227b MainMixer/Voice, f64 vs float filter history divergence.

## Next step
ORC may append `parts/impl1.blood` + `parts/tests1.blood` (expect 5 E227a tests) to `main.blood`, run `check`, `-k 'bloodbound.E227a'` and the full suite; then E227b.
