# E188 / M04bt — LightSource + EntitySplash + RenderCallback + MaterialTypes models

Originals read in full: game/StarLightSource.hpp (37) + .cpp (39), game/StarEntitySplash.hpp (28) + .cpp (51), game/StarEntityRendering.hpp (39) + .cpp (50), game/StarMaterialTypes.hpp (98, header-only — no .cpp exists).

## LightSource (lightsrc_*, lighttype_*)

- LightType enum: Spread=0, Point=1, PointAsSpread=2 (hpp:9-13) with both-direction names (EnumMap LightTypeNames).
- Struct model: position px/py (Vec2F), color cr/cg/cb (Vec3F), kind, point_beam, beam_angle, beam_ambience. `translate` adds to position only (cpp:12-14).
- Binary codec (cpp:16-36): position (2 x f32be via ds_w_vec2f), color (3 x f32be), type (u8), pointBeam/beamAngle/beamAmbience (f32be each) — 33 bytes total. Read chain returns .None on any truncated element.

## EntitySplashConfig (splash_*)

- Json ctor model: splashSpeedMin/splashMinWaterLevel/splashYVelocityFactor floats via star_json_opt_double, splashBottomSensor/splashTopSensor via wtype_vec2_key (E186 jsonToVec2F reading), numSplashParticles via star_json_opt_int (C-style truncation). Particle templates stay as injected Json (Particle ctor deferred with StarParticle).
- splash_floor_cells: floor(pos + sensor) per component (std.f32.floor, cpp:26-27).
- splash_do (cpp:22-48): |vy| < splashSpeedMin -> empty; bottom.level - top.level < splashMinWaterLevel -> empty; liquid pick = bottom when bottom.level > 0 && (int)bottom.liquid != 0 else top (recorded as _chosen; the liquidDb colour lookup is injected as color_id); count copies with position overwritten, velocity.y = |vy| * splashYVelocityFactor, variance application injected (apply_variance flag recorded, not applied to the id model).

## RenderCallback (rcb_*)

- Sink model over StarEntityRendering.hpp:17-36/.cpp:9-49: drawables+layers (paired), lights (LightSourceM translated), particles/audios/previews (ids), bars ((x,y) translated by entityPosition += translate, cpp:44-45).
- Convenience loops translate-then-add per item; tile previews are NOT translated (cpp:37-40 has no translate overload). Drawable/Particle/Audio payloads are ids here (concrete types deferred).

## MaterialTypes (mat_*)

- Header-only sentinels (hpp:5-55): Empty=65535, Null=65534, Structure=65533, Biome5..Biome1=65532..65528, Biome=65527, Boundary=65526, ObjectSolid/ObjectPlatform=65500/65501, FirstEngineMeta=65500, FirstMeta=65000; mods NoMod=65535, BiomeMod=65534, UndergroundBiomeMod=65533, FirstMetaMod=65520.
- Predicates verbatim: isRealMaterial m < 65000; isConnectable !(Null||Empty||Boundary); isBiomeMaterial == Biome || Biome1..Biome5; isRealMod m < 65520; isBiomeMod == BiomeMod || UndergroundBiomeMod.
- hue: toDegrees = hue*360/255 (f32); fromDegrees = (u8) cast of fmod(deg,360)*255/360 — modelled as deg - 360*trunc(deg/360) then scaled and truncated toward zero (C cast), so 360->0, 180->127.

Gate: blood test 251/251 (E188 covers LightType names both directions, translate, ds write/read round-trip + 33-byte length, Splash Json parse/floor cells/slow-empty/fast-3-particles vy=2.0/dry-empty, RenderCb bars translated/drawables+layers/lights translated/particles+audios+previews counts, MaterialType predicates + sentinel values + hue conversions incl. 360->0 and 180->127). blood check/build ok.