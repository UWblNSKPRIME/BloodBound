# E185 / M04bq — PlatformerAStarTypes + CollisionBlock exact type models

Originals read in full: game/StarPlatformerAStarTypes.hpp (152) + .cpp (22), game/StarCollisionBlock.hpp (135) + .cpp (25).

## PlatformerAStar types (platnode_*, platact_*, platparams_*, platedge_*)

The M15c block (E47) already instantiates the search over StarNode/StarEdge/PFParams (main.blood:20706, gate-tested); this block adds the exact-tier surface those types were missing:
- PlatNode = Node (position V2 + Maybe velocity): withVelocity, equality (position && velocity exact), operator< = position lexicographic (x, then y), then velocity Optional<: None < Some(...), Some vs Some componentwise (x then y).
- Action enum Walk/Jump/Arc/Drop/Swim/Fly/Land (0-6) + ActionNames both directions.
- Parameters: platparams_default/eq/ne delegate to the M15c PFParams pf_params_default/pf_param_eq, which is field-for-field the upstream operator== (hpp:122-140) over all 17 fields.
- ostream formats: Node{position = ..., velocity = ...} (null when no velocity) and Edge{cost = %f, action = ..., jumpVelocity = ..., source = ..., target = ...} with the vector rendered as vec2f(x, y) in this port (upstream strf of Vec2F is the std Vec show path; format-shape assertions use contains()).

## CollisionBlock (ccol_*, cset_*, cblock_*)

- CollisionKind Null=0, None=1, Platform=2, Dynamic=3, Slippery=4, Block=5; TileCollisionOverride None=0, Empty=1, Platform=2, Block=3; both name maps both directions.
- collisionKindFromOverride: Empty->None, Platform->Platform, Block->Block, default (incl. None)->Null.
- CollisionSet bitmask byte: kindBit = 1 << (kind+1) (Null 2, None 4, Platform 8, Dynamic 16, Slippery 32, Block 64); insert/remove/contains transcribed (remove via & (255 - bit) since Blood u8 has no unary complement path used here).
- DefaultCollisionSet = {Null, Slippery, Dynamic, Block} (bits 114), BlockCollisionSet = {Block, Slippery} (bits 96).
- isColliding = set contains; isSolidColliding = against DefaultCollisionSet; maxCollision = enum max (Block > Slippery > Dynamic > Platform > None > Null matches declaration order).
- CollisionBlock::nullBlock(space): kind Null, unit-square poly (x,y),(x+1,y),(x+1,y+1),(x,y+1) stored as parallel x/y Vec<f64> here, polyBounds = RectF::withSize(space, (1,1)) via rect_with_size.

Gate: blood test 248/248 (E185 covers Node eq/lt incl. velocity None<Some and componentwise cases, format contains, Action names, Parameters eq/ne over mutated fields, Edge format action/source, kindBit values, set insert/remove/contains, default/block set membership + total bits, name maps, override mapping, isColliding/isSolidColliding, maxCollision, nullBlock kind/space/poly corners/bounds). blood check/build ok.