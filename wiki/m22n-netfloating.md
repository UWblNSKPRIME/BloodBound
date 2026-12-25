# M22n NetElementFloating f64 (E67)

Sources: core/StarNetElementFloatFields.hpp (248 lines, fully read). Template NetElementFloating<T>: NetElementFloat = <float>, NetElementDouble = <double>.

## Ported (f64 instantiation as NegFloat; f32 instantiation differs only in wire f32be and float times - documented, not separately ported)
- negfloat_with_base/without_base: fixed point base (hpp:22,88-90). writeValue (hpp:198-204): base -> VlqI(round(t/base)); else raw f64be. readValue mirror (hpp:206-214).
- negfloat_set (hpp:71-85): equal value no-op; latest version bumped only when the transmitted (rounded, if base) value changes; interp points reset to {(0, value)} when enabled.
- negfloat_enable_interp/disable (hpp:104-118): seed (0, value) once; disable collapses value to last point.
- negfloat_tick (hpp:121-131): shift times by -dt, drop points[1] while size>2 and time<=0, recompute value via interpolate().
- negfloat_store/load (hpp:134-151): compat gate (empty/no-op), presented value = last interp point when enabled; load sets latest=net_version and resets points.
- negfloat_write_delta (hpp:154-165): None when incompatible or latest < fromVersion.
- negfloat_read_delta (hpp:168-181): no interp -> direct set; interp -> clear when interp_time < last point time, append (interp_time, t), value = interpolate().
- negfloat_blank_delta (hpp:184-196): moved last point appended, or replaces all when interp_time < lastTime.
- interpolate() (hpp:217-245): inverseLinearInterpolateUpper at 0 + getBound2(Extrapolate) segment - same scheme as M22g negi_interp_of. Without interpolator: step (offset<1 -> i0 else i1). With interpolator flag: original applies m_interpolator(clampedOffset, min, max) (hpp:228-237, stepDist=max(step,1), clamp [0, 1+extrap/stepDist]); modelled here as linear at the same clamped offset - documented divergence (no function values in this port).

## Test
M22n netfloating: store/load round trip, incompatible gates, fixed-point wire round trip (1.51 -> 15 -> 1.5), set version-bump conditions, delta gating, read delta plain, delayed interp seeding/append/step-value/clear-on-earlier/presented, tick shift, blank append, disable collapse, truncated read None.