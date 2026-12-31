# E227-T1 (E227b) — midori-ver-drafts — r4

**Verdict: ACCEPT.** E227b (`c78596a`, lines `138377..138885`) is integrated code-identical to the draft, its 5 tests pass, and the mixer update matches `frontend/StarMainMixer.cpp:26-146` line by line.

## State verified

- Commit `c78596a`; LF blob 142,403 lines, SHA-256 `6e9d3652…0208`.
- E227b block `138377..138883` (507 lines); draft `/tmp/midori/e227b/parts/impl1.blood` (242 lines, `140296ea…c553`) + `tests1.blood` (264 lines, `bb5ab02d…522a`). Non-comment code lines 427 = 427 identical.

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| `updateGroupVolume` | `StarMainMixer.cpp:29-46`: mute/unmute on membership change (mute → `setGroupVolume(g, 0, 1.0f)`; unmute → `setGroupVolume(g, m_groupVolumes[g], 1.0f)` with `operator[]` default 0.0); else when not muted read config `get(settingName).toFloat()/100.0f`, `perceptualToAmplitude`, set with default ramp only when first time (`!contains`) or value changed | `stmm_update_group` `138481-138507` | Match, including the `operator[]` insertion on unmute and the short-circuit `!contains || value != stored`. |
| Group call order | `:48-51`: Effects(muteSfx, sfxVol), Music(muteMusic, musicVol), Cinematic(false, sfxVol), Instruments(muteSfx, instrumentVol) | `stmm_update` `138509-138513` | Match. |
| World branch | `:53-117`: play pulled audio; music with `setMixerGroup(Music)`; underwater adds `lowpass(32)` + `echo(0.2,0.6,0.4)` at 0.5 when absent; otherwise removes at 0.5; reads `/sfx.config:baseMaxDistance`, `stereoAdjustmentRange`, `attenuationGamma` in that order; `Voice::update(dt, attenuation)`; `mixer->update(dt, att)` | `138520-138558` | Match; effect presence checks and ramp values match. |
| No-world branch | `:119-129`: remove lowpass/echo at ramp 0; `Voice::update(dt)`; `mixer->update(dt)` | `138559-138575` | Match. |
| `setSpeed` / `setVolume` / `read` / client | `:136-146` `max(speed, 0.0f)`; `StarClientApplication.cpp:240-245` enableAudio + `setVolume(0.5)`; `:971-972` update then `setSpeed(GlobalTimescale)` | `stmm_set_speed`, `stmm_set_volume`, `stmm_read`, `stmm_client_init/update` | Match. |

## Commands

| Command | Result |
|---|---|
| `check probe.blood` (`probe_w2`) | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E217b' -k 'bloodbound.E227b' -k 'bloodbound.E221b' -k 'bloodbound.E222b'` | `picked=28 executed=28 passed=28 failed=0` (E227b 5/5) |
| block diff vs draft | code lines 427 = 427 identical |

## Deferred (unchanged)

Real `Voice` mix callback, SDL device, audio asset loading (`E227d`).

## Next step

No change requested for E227b.
