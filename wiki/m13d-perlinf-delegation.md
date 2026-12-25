# M13d True-f32 PerlinF delegation for M13b wrappers (E60)

Sources: core/StarPerlin.hpp template Perlin<Float> (:23-102, typedef PerlinF :102), noise3 :410-, perlin :559-.

## Finding
M13c already ported a true all-f32 PerlinF (perlin_new_f32, perlinf_noise1/2/3, perlinf_get1/2/3 with f32 tables g1/g2/g3 and f32 intermediates), verified against the f64 tables (same p, g1 cast-equal). The M13b f32 wrappers (perlin_get3_f32/perlin_noise3_f32 over PerlinD) additionally routed through f64 with a documented last-ulp approximation - now redundant.

## Change
perlin_get3_f32/perlin_noise3_f32 (PerlinD input) now rebuild the equivalent PerlinF via perlin_new_f32(typ,octaves,freq/amp/bias/alpha/beta cast to f32, seed) - identical integer stream/tables by construction - and delegate to perlinf_get3/perlinf_noise3. The stale approximation comment in M13b header updated. Test M13b asserts relaxed to <1e-7 tolerance vs the f64 result (true-f32 intermediates can differ in last ulps, as in the original template instantiation).

## Test
M13b perlin 3d (lattice/billow anchors unchanged, f32 delegation tolerance), M13c perlinf unchanged.