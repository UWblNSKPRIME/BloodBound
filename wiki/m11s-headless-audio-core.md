# E227a / M11s — Headless audio core and fake output sink

Status: **implemented, awaiting independent verification** (ORC integration r1 2026-12-31). Draft by BLOO-16 (`E227-T1--midori-imp-e227--r1.md`), comment-cleaned by BLOO-20 (`E227-T1--midori-comments--r1.md`), draft-verified ACCEPT by BLOO-19 (`E227-T1--midori-ver-drafts--r1.md`). Report: `coord/reports/E227-T1--orc-impl--r1.md`.

Originals: `core/StarAudio.hpp` (1-107), `core/StarAudio.cpp` (1-758), `core/StarIODevice.cpp` (19-29), `core/StarIODevice.hpp` (1-100), `core/StarBuffer.cpp` (200-310), `base/StarMixer.cpp` (10-17, 19-24, 26-173, 175-238, 240-514), `base/StarMixer.hpp`, `application/StarMainApplication_sdl.cpp` (496-501, 607-624, 646-651, 785-790, 1012-1028, 1168-1174, 1317-1321, 1351), `application/StarApplication.cpp`, `frontend/StarMainMixer.cpp` (78-112).

Wave split (E227): E227a (this wave, `sta_*`/`Sta*`), E227b–d (see draft report; E227c Vorbis compressed audio, E227d real SDL3 device).

## Line map (`main.blood`, 134 585 lines)

| Part | Code | Tests |
|---|---|---|
| Headless audio core: `Audio`/`UncompressedAudioImpl` PCM clip + byte cursor, `parseWav`, perceptual helpers, read/seek/copy/resample, name; `Mixer` read/update; fake SDL output sink | `132645-133914` | 5 blocks `133916-134585` |

## Semantics covered

- WAV parse (errors), PCM read/seek/copy/resample, perceptual helpers (A:19-37), probe (A:61-76).
- Mixer read/update value core (M:10-17, 19-24, 26-173, 175-238, 240-514): voices, clocks, effects, extra update, attenuation (F:78-112).
- Fake SDL output sink with injected application PCM seam (S:496-501, 607-624, 646-651, 785-790, 1012-1028, 1168-1174, 1317-1321, 1351).

## Injected / deferred / divergences

- **Injected**: application PCM seam for the fake sink; OS device calls.
- **Deferred**: Vorbis `CompressedAudioImpl` (A:175-338, 532-598) → E227c; real SDL3 device → E227d.
- **Divergences (port guards)**: channels/sampleRate 0 at use, negative time/velocity, destinationChannels 0, loops<0 with zero progress, single device close.

## Tests

5 blocks `bloodbound.E227a ...`: wav parse errors; pcm read seek copy resample; mixer read voices clocks; mixer effects extra update; fake output sink.

## Gates (ORC, 2026-12-31, r1)

| Gate | Result |
|---|---|
| `blood check main.blood` | `ok: check` |
| Targeted `-k 'bloodbound.E227a'` | 5/5 passed |
| Full `blood test --engine native main.blood` | 581/581 passed |
| `blood lint main.blood` | 0 `: error lint`, 36 521 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 134 585 lines, SHA256 `0e7bdedbf79b8d4edaeffc9337c23c86e47bbe301e11a334dd9ef7c79d827ef7`.

## Verification

- Draft verification: `coord/reports/E227-T1--midori-ver-drafts--r1.md` (ACCEPT, 0 blockers).
- Independent wave verification: pending.
