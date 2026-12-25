# M13b — Perlin 3D noise + f32 wrapper

Source: `OpenStarbound/source/core/StarPerlin.hpp` (`noise3`, `perlin(x,y,z)`, `billow`/`ridgedMulti` 3D, `PerlinF` typedef).

## Ported
- `perlin_noise3`: trilinear s-curve interpolation over the 8 corners, gradient = dot(g3[corner], residuals) (`at3`), lattice indices via the same Fisher-Yates permutation table `p` and `setup` (floor, &511) as M13 1D/2D. Tables are shared: `perlin_new` already fills g3 from the same RandomSource stream, so 3D values in this port use the exact same table as the original.
- Octave loops reuse M13 `perlin_combo` (perlin/billow/ridged transforms) with the generic 3D form: `p *= beta` per octave, `sum += val/scale`, `scale *= alpha`, then the mode's final form (`sum*amp+bias` / `((sum+0.5))*amp+bias`... exactly as 1D/2D).
- `perlin_get3_f32` / `perlin_noise3_f32`: f32 wrapper.

## Divergence (documented)
The original `Perlin<float>` rounds every intermediate to f32; this port computes in f64 and rounds the result to f32 — last-ulp differences possible vs a true all-f32 port. The integer/table stream is identical either way.

## Tests
Lattice anchors: perlin(0,0,0)=bias, billow(0,0,0)=-0.5 (octaves=1), noise3(0,0,0)=0; determinism (same seed/inputs => identical); f32 wrapper equality at a generic point.
