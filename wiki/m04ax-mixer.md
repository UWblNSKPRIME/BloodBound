# E166 / M04ax — Mixer + AudioInstance

Value model ported from original OpenStarbound base/StarMixer.hpp:1-173 + StarMixer.cpp:1-517 (read in full). The Audio decode/resample device and the per-sample read loop are device bodies; the ramping, group/effect bookkeeping, loop/clock accounting helpers and LowPass/Echo filter shapes are transcribed as pure value functions over f64/i64.

## mixr_* (Mixer)

- mixr_rate (cpp:10-17): rampTime below 1/10000 -> 10000, else 1/rampTime. MixrRamp{value,target,velocity}; mixr_ramp_end = approach(target, value, velocity*time) reusing E162 approach_f64. Mixer ctor (cpp:175-187): volume and all four group volumes start at {1,1,0} (Effects/Music/Cinematic/Instruments, MixerGroupNames cpp:19-24), speed 1.
- mixr_set_volume (cpp:222-226): target/velocity only (no stop check, no instant branch even at ramp 0). mixr_set_group_volume (cpp:478-488): ramp<=0 snaps value+target+velocity=0, else target+velocity. Note the asymmetry preserved: global setVolume never snaps, group set does.
- Effects: mixr_add_effect creates amount=0 with velocity=rate (cpp:199), replacing same-name entry in place; mixr_remove_effect on a present name flips velocity to -rate and keeps the entry (cpp:202-206), absent name is a no-op but currentEffects still lists it until update erases finished ones (cpp:508-513). mixr_effect_begin_end (cpp:388-393): velocity<0 approaches 0, else approaches 1. mixr_effect_apply (cpp:406-407): amount=end, finished = amount<=0. So a removing effect (amount still 0) finishes on first apply; a growing one reaches 1.0 after its ramp.
- Clock helpers from read(): mixr_ms_in_buffer = (bufferSize*1000)/(channels*sampleRate) integer division (cpp:274), mixr_clock_ms_pos (cpp:273-275), mixr_clock_stop_volume = 1-(sampleTime-stop)/fade when fade>0 else 0 (cpp:343-344), mixr_speaker_factor = 1-attenuation (cpp:499), mixr_clamp16 = clamp to [-32767,32767] then truncate (cpp:364). mixr_lowpass_apply is only the empty-input stub of the LowPass deque filter (cpp:421-443): the real averaging loop is a device-stateful closure body, documented deferred; Echo (cpp:445-476, echoLength=(unsigned)(time*sampleRate), early-out when 0) likewise deferred as a closure body.

## mixi_* (AudioInstance)

- Ctor (cpp:26-43): group Effects, volume {1,1,0}, pitch 1/1/0, loops 0, stopping/finished false, rangeMultiplier 1, clockStopFadeOut 0. Position Maybe: mixi_translate adds to existing position or sets it to the distance itself when unset (cpp:55-61); mixi_set_position clears to unset when has=false. cur_time/total_time are injected Audio device values (cpp:117-130).
- mixi_set_volume/set_pitch (cpp:73-105): no-op while stopping; ramp<=0 snaps value+target (pitch: current+target) and zeroes velocity, else sets target+velocity only. mixi_stop (cpp:153-169): ramp<=0 zeroes volume value/target/velocity and pitch target/velocity but NOT pitch current; else volume target=0 + velocity only (pitch untouched); stopping=true either way. After stop, setVolume/setPitch are inert (tested).
- Loops/clock setters transcribed (cpp:112-151); loops semantics in read(): loops<0 loops forever, loops>0 decrements per extra resample pass, 0 finishes (cpp:324-336) — the resample itself is the deferred device body.

## Test

bloodbound.E166 mixer model: rateOfChange threshold/halving, ramp ctor/end, group names, instance defaults, translate unset/set/add, position clear, volume snap/ramp, stop snap/ramp + post-stop inertness, pitch snap/ramp, loops/seek/range/group/clock setters, mixer defaults, setVolume-always-ramps asymmetry, speed, group volume snap/ramp/end, effect add/replace/has/list, remove-absent no-op, remove present then apply finishes at amount 0, grow effect begin/end + apply to 1.0 not finished, apply out-of-range idx no-op, msInBuffer/clock helpers, speaker factor, clamp16, lowpass empty stub.

