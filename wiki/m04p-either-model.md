# E132 M04p: Either model (i64/i64)

## Sources read (original)
- `OpenStarbound/source/core/StarEither.hpp:27-241` Either<Left,Right> over Variant<LeftType,RightType>: default ctor leaves default-constructed Left (:95-96); isLeft/isRight tag checks (:150-158); setLeft/setRight replace (:161-168); left()/right() throw EitherException on wrong side (:171-196); maybeLeft/maybeRight return Maybe (:199-210); leftPtr/rightPtr nullable (:213-238).

## Port
- `EitherIS` (tag bool + i64 payload) + `eth_*` mirror the tag/payload semantics: default = Left 0, new-left/new-right, is-tests, set/assign both sides, checked accessors left/right and maybe/ptr variants all returning Option (None where the original throws or returns null), and tag+payload equality.
- The Variant<LeftType,RightType> storage detail is not modelled (no Variant port yet); the Either-visible behaviour is preserved.

## Test
`test "E132 either model"` - default construction, left/right construction, checked access from wrong side (None), maybe/ptr variants, set/assign switching sides, equality by tag+payload.

Gate: 195/195 tests, blood check, release build, priv-fn audit 0 unreferenced.
