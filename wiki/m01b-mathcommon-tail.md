# M01b — StarMathCommon deferred tail

Source: StarMathCommon.hpp:39-102 log2/countSetBits/nearEqual/nearZero, :121-131 intPow, :165-173 ceilPowerOf2, :195 sigmoid, :248-255 ppow.

- `mc_log2_f64/f32`: pinned formula ln(x)*log2e (1.44269504088896340736), f32 casts constant to f32 first as original `(float)Constants::log2e`. NOTE: original defines log2(x)=ln(x)*log2e, NOT libm log2 — bit-parity depends on Blood std ln vs C++ log, not claimed beyond formula fidelity.
- `mc_count_set_bits_u64`: Kernighan loop `v&=(v-1)`.
- `mc_near_equal_f64(x,y,ulp)`: |x-y| <= epsilon*max(|x|,|y|)*ulp, eps f64=2.220446049250313e-16. f32 variant eps=1.1920928955078125e-7 (numeric_limits<float>::epsilon). Mixed int overloads collapse to f64 (documented; Blood has no mixed templating here). Tests pin: scaling with magnitude, default ulp=1.
- `mc_near_zero_*`: |x| <= numeric_limits::min()*ulp (f64 min denormal-normal 2.2250738585072014e-308; f32 1.17549435e-38), default ulp=2. This is the epsilon version deferred since M08 (M08 line code keeps exact 0.0, documented there; this is the correct general form).
- `mc_int_pow`: recursive binary (p/2) exactly as original; p<0 returns 0 in Blood (original starAssert p>=0 — debug assert only, release UB; documented divergence, avoids trap).
- `mc_ceil_power_of2_u64`: v-- unless 0 (original 0 -> wraps to 2^64-1 then smears to ...111 -> ++ wraps 0; Blood returns 0 which coincides), smear >>1,2,4,8,16,32, ++.
- `mc_sigmoid_*`: 1/(1+exp(-x)) verbatim (overflow to inf for very negative x gives 0, matching IEEE).
- `mc_ppow_*`: copysign(pow(|val|,pw), val) — ppow(-2,2)==-4 preserved.
