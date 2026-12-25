# E107 M20e: NetworkedAnimator setupNetStates registration model

## Sources read (original)
- `OpenStarbound/source/game/StarNetworkedAnimator.cpp:1411-1505` setupNetStates: clearNetElements, then addNetElement in fixed order with per-element flags.
- `OpenStarbound/source/game/StarNetworkedAnimator.cpp:1507-1527` netElementsNeedLoad/NeedStore hooks (stateInfo startedEvent/initial, rotationGroups immediate event snap).
- `OpenStarbound/source/game/StarNetworkedAnimator.hpp:237-383` element field types (NetElementFloat/Bool/Data/Size/Event/UInt/Int/Signal/HashMap) and group structs.

## Port
- `NaDesc` descriptor (path, kind, interp, compat, fixed_base, ignore_load) and `na_net_descriptors` mirroring the exact cpp order: processingDirectives, zoom, flipped, flippedRelativeCenterLine, animationRate (lerp), globalTags, per-part partTags (sorted partNames), per-stateType reverse (compat v10) + stateIndex + startedEvent (StateInfo order per cpp:1427-1432, iterating aps.types), transformation groups x/yTranslation+x/yScale+x/yShear with lerp/angleLerp only when interpolated, rotationGroups targetAngle+netImmediateEvent, particleEmitters emissionRate+burstCount+randomSelectCount+offsetRegion+active+burstEvent (ignoreOccurrencesOnNetLoad), lights active+x/yPosition (fixed base 0.0125, lerp)+color+pointAngle (fixed base 0.01, angleLerp), sounds soundPool+x/yPosition (0.0125, lerp)+volumeTarget/RampTime+pitchTarget/RampTime+loops+signals, effects enabled.
- `na_rotation_apply` mirrors the cpp:1513-1516 load snap (pulled || initial -> target).
- Renderer-field setup beyond net registration (drawables, particle rendering, lights/sounds playback) remains deferred; descriptions above cover only the net-element registration layer.

## Test
`test "E107 networked animator net descriptors"` - 46 descriptors for a fixture with 2 parts / 1 state type / 2 transform groups / 1 each rotation/particle/light/sound/effect; checks order, kinds, interpolators, compat v10, fixed bases 0.0125/0.01, burstEvent ignore flag, and rotation snap.

Gate: 170/170 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
