# E227-T1 — midori-ver-drafts — r3

**Verdict: ACCEPT (E227a integrated).** ORC's integration of E227a into the working `main.blood` is byte-identical to the draft I verified in r1 (modulo line endings), the integrated block passes `check` and all 5 of its own tests plus the 4 other wave-blocks that landed since round 2, and an independent vector test I derived by hand from `StarAudio.cpp` passes (6/6) against the draft probe.

## State verified

- Repo HEAD: `db25684` "E226 r1: integrate window/context host value model (2 tests)…". `main.blood` is uncommitted at this HEAD, 134,585 lines, SHA-256 `0e7bdedbf79b8d4edaeffc9337c23c86e47bbe301e11a334dd9ef7c79d827ef7` (same before and after the test runs).
- E227a block: lines `132645..134585` (1,941 lines) of working `main.blood`, header `// ----- E227a / M11r: headless audio core (begin) -----` at `132645`, tests header at `133846`.
- Draft: `/tmp/midori/e227/parts/impl1.blood` (1,200 lines, SHA-256 `67403ee1d30f0262ce033033bfc8f415ccd78d2980e369ab1970a8c81da95591`) + `tests1.blood` (740 lines, SHA-256 `c19736a33c58355dcd5909509d79701556b16788beb919e39f49422a85cba6ca`). Also present in `/tmp/midori/comments/e227/parts/` with the same hashes.

## Integrated vs draft identity

| Check | Evidence |
|---|---|
| E227a integrated block vs draft (`impl1` + `tests1`) | Extracted `sed -n '132645,134585p' main.blood` → 1,941 lines; `diff` against draft concatenation is empty after `tr -d '\r'` (draft parts carry CRLF, `main.blood` LF); both normalised files hash `4f7f901ffd06a616ea2d4ffc8839a38680c064586dee13b17cf8467fdd2da204`. No added/removed code or comments. |
| E223a integrated (`126445..129205`, 2,761 lines) vs `/tmp/midori/e223a/parts/{impl1,tests1}` | Code lines identical (2,573 = 2,573); difference is only ORC stripping full-line comments/blank lines. |
| E224a integrated (`129206..131053`, 1,848 lines) vs `/tmp/midori/e224a/parts/{impl1,tests1}` (hashes `bb957bdb…ebc8` / `415ff4e3…ea7`) | Code lines identical (1,739 = 1,739); only comment/blank lines stripped. |
| E225a integrated (`131054..132234`, 1,181 lines) vs `/tmp/midori/e225a/parts/{impl1,tests1}` | Code lines identical (999 = 999); only comment/blank lines stripped. |
| E226 integrated (`132235..132644`, 410 lines) vs `/tmp/midori/e226/parts/{impl1,tests1}` | Code lines identical (319 = 319); only comment/blank lines stripped. |

Normalisation used for the four earlier waves: drop blank lines and lines whose first non-space characters are `//`, then compare; any real code/comment-inside-line difference would have shown as a diff line.

## Commands and results

All through the lock wrapper (`/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh`).

1. Current-main probe: `/tmp/midori/ver-drafts/e227/probe_main/` = copy of working `main.blood` (SHA-256 `0e7bdedb…ef7`) + `package.blood`/`workspace.blood`/`pkg/`/`vendor/`.
   - `blood check probe.blood` → `ok: check`, exit 0.
   - `blood test --engine native probe.blood -k 'bloodbound.E227a' -k 'bloodbound.E223a' -k 'bloodbound.E224a' -k 'bloodbound.E225a' -k 'bloodbound.E226'` → `ok listed=0 picked=34 executed=34 passed=34 failed=0 skipped=0 refused=0`, exit 0.
   - The 34 selected are exactly the integrated tests of those waves: E227a 5, E223a 17, E224a 5, E225a 5, E226 2 (the two E226 tests are named `test "E226 …"`, not `bloodbound.E226…`, and were still selected under the filter).
2. Independent-vector probe: `/tmp/midori/ver-drafts/e227/probe_i/` = worker probe copy (118,477 lines, SHA-256 `388629f1…89b5`) + my own test appended (118,502 lines).
   - `blood check probe.blood` → `ok: check`, exit 0.
   - `blood test --engine native probe.blood -k 'bloodbound.E227a'` → `ok picked=6 executed=6 passed=6 failed=0`, exit 0 (5 worker tests + my `bloodbound.E227a independent vectors`).

Reproduce:
```
cd /tmp/midori/ver-drafts/e227/probe_i
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" test --engine native probe.blood -k 'bloodbound.E227a'
```

## Independent vectors (my test, appended to probe_i)

Expected values computed by hand from `core/StarAudio.cpp` (`parseWav` :78-172, `totalSamples` :438-444, `totalTime` :434-436, `readPartial`/`read` :471-475,628-652, `resample` :654-748):

| Vector | Derivation | Expected | Result |
|---|---|---|---|
| WAV mono 8 kHz, samples `[10,-20,300,-400]`, `sta_parse_wav` | fmt chunk channels=1, rate=8000; `totalSamples = dataSize/2/channels = 8/2/1 = 4`; `totalTime = 4/8000 = 0.0005` | channels 1, rate 8000, 4 samples, 0.0005 s | pass |
| `sta_cursor_read` cap 3 on that clip | reads 3 int16 LE from data start | `[10,-20,300]` | pass |
| `sta_cursor_resample` mono 48000→24000, D=2, frame at 48000, source `[10,20,30,40]` | `Sreq = ceil(48000*2/24000) = 4`; 8 super-samples per dest sample, `ss = ((d*8+j)*4/2)/8`: d=0 → `ss∈{0,0,0,0,1,1,1,1}` → `(4*10+4*20)/8 = 15`; d=1 → `ss∈{2,2,2,2,3,3,3,3}` → `(4*30+4*40)/8 = 35`; cursor consumed 4 samples → pos 8 | `[15,35]`, pos 8 | pass |
| `sta_cursor_resample` stereo→mono same rate, `[1,2,3,4,5,6]` | same-rate branch: `read` 3 frames, output channel 0 of each | `[1,3,5]` | pass |
| `sta_cursor_resample` mono→stereo same rate, `[10,20]`, cap 4 | `destinationSamples = 4/2 = 2`, remap `min(c,0)` duplicates | `[10,10,20,20]` | pass |

## Deferred / seams

Unchanged from r1: Vorbis `CompressedAudioImpl` (E227c), real SDL3 device/threads (E227d), E227b MainMixer/Voice, f64-vs-float filter history, port guards around C++ UB (`destinationChannels==0`, `velocity<=0`, `source_channels==0`, single device close).

## Next step

ORC can commit the working tree as is; no change requested for E227a or for the four earlier wave blocks.
