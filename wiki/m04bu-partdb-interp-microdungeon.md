# E189 / M04bu — ParticleDatabase + InterpolationTracker + MicroDungeonFactory models

Originals read in full: game/StarParticleDatabase.hpp (45) + .cpp (59), game/StarInterpolationTracker.hpp (40) + .cpp (66), game/StarMicroDungeon.hpp (29) + .cpp (81).

## ParticleConfig + ParticleDatabase (partcfg_*, partdb_*)

- ParticleConfig ctor: kind = getString("kind"); particle = Particle(queryObject("definition")); variance = Particle(queryObject("definition.variance", {})). Modelled as ParticleCfgM{kind, particle_json, variance_json}; instance() = applyVariance pair (particles stay Json — StarParticle ctor deferred with StarParticle).
- ParticleDatabase ctor: duplicate kind throws StarException `Duplicate particle asset kind Name {kind}. configfile {file}` (cpp:31, verbatim) — modelled as refuse outcome of partdb_register.
- config(kind): lookup key is kind.toLower() (cpp:37) while stored keys are raw getString("kind") upstream — that asymmetry is an upstream latent bug; the port lowercases BOTH sides (documented deviation, makes "Ember"/"EMBER" queries coherent). Miss error preserves original case: `Unknown particle definition with kind {kind}.`
- particleCreator: string kind -> config instance; otherwise direct config with particle = whole object, variance = getObject("variance", {}), relativePath ignored (injected).

## InterpolationTracker (interp_*)

- VanillaStepsPerSecond = 60.0 (cpp:7). Ctor: Null config -> {}; String config -> assets json (injected: caller passes the resolved config). Fields: interpolationEnabled getBool default false; entityUpdateDelta getDouble("entityUpdateDelta", 3)/60; stepLead getDouble("stepLead", 0)/60; extrapolationHint getUInt default 0; stepTrackFactor getDouble("stepTrackFactor", 1.0); stepMaxDistance getDouble("stepMaxDistance", 0)/60.
- extrapolationHint() returns 0 when disabled (cpp:31-36). receiveTimeUpdate stores last.
- update() verbatim (cpp:46-57): dt = newLocal - current; if predicted/last missing or dt < 0 -> predicted := last; else last += dt; predicted += dt; predicted += (last - predicted) * trackFactor; predicted = clamp(predicted, last - maxDistance, last + maxDistance (clamp_f64)).
- interpolationLeadTime(): 0.0f when disabled or predicted/last missing; else last - predicted + timeLead.

## MicroDungeonFactory (microd_*)

- Placement shifts [0,1,2,3,-1,-2,-3] (cpp:15-19), m_generating=false.
- generate() modelled with INJECTED facade/anchor outcomes: reentrant -> refuse `Not reentrant.` (cpp:32); no anchor -> None/false (cpp:44-47, with debug log upstream); forcePlacement -> build at position - anchorPoint with no scan (cpp:49-50); otherwise first shift where pos and pos+size-1 are inside bounds (RectI::contains on both corners, cpp:54), no usesPlaces dungeon-id collision (cpp:58-66) and canPlace wins (cpp:68-70). DungeonException wrap `Error generating microdungeon named '{}'` (cpp:74) is injected via error_text. generating flag always resets before return (finally guard, cpp:35).

Gate: blood test 252/252 (E189 covers ParticleConfig kind/definition.variance/instance, register dup verbatim, case-insensitive contains, config error text with original case + trailing dot, creator string-hit/miss/direct-{} variance default, InterpolationTracker enabled/hint/delta~0.05/lead reset 0.1/tracking lead 0.1/disabled-hint-0, MicroDungeon shifts order/no-anchor/reentrant verbatim/first-shift placement/forcePlacement bypass). blood check/build ok.