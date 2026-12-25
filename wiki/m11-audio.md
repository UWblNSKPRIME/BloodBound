# M11 — audio pure subset

Source: StarAudio.cpp (REA ses_d531e4adcffelfzyur0JydIvSx).

Perceptual<->amplitude (:19-39, defaults range 40dB, boost 6dB): perc(0.5)=0.1, perc(2)=10^(6/20). WAV validation (:61-145): PCM16 only, byteRate*8==rate*ch*16, blockAlign*8==ch*16. Resample: same-rate channel clamp min(dst,src-1) (:666-690); full 8x supersample integer-average, srcSamples=ceil(effRate*dst/dstRate), effRate=srcRate*velocity=pitch (:654-664,:692-748). Mixer ramp rate 1/ramp cap 10000 (StarMixer.cpp:10-17). Vorbis/device deferred.
