# E129 M04m: StarStaticRandom (u64 seed path) + WeightedPool

## Sources read (original)
- `OpenStarbound/source/core/StarStaticRandom.hpp:19-93` staticRandomHash64 seeds XXH64 with 1997293021376312589 and pushes values; staticRandomDouble masks to 63 bits and divides by 2^63; staticRandomFloat/U32 analogously with XXH32 seed 2938728349; range helpers.
- `OpenStarbound/source/core/StarXXHash.hpp:80-98, 110-124` xxHash64Push primitives push little-endian bytes; String push uses utf8 bytes.
- `OpenStarbound/source/core/StarWeightedPool.hpp:54-191` WeightedPool: add ignores weight<=0; selectIndex(target) walks cumulative weight/totalWeight with target<=accumulated stopping, falls through to last index; selectUniques hashes ++seed into a Set.

## Port
- `srand_hash64_u64`/`srand_u64`/`srand_d`/`srand_i32`/`srand_f64_range` model the single-u64 staticRandom path over the existing seeded one-shot `xxh64(data, seed)` (XXH64(data, seed) one-shot equals streaming reset+update+digest for a single push).
- `WeightedPoolS` + `wp_*` mirror WeightedPool over i64 items: add-skips-nonpositive, cumulative walk with <= comparison and last-index fallthrough, -1 for NPos on empty, seeded select via srand_d, selectUniques via ++seed.
- Divergence (documented): selectUniques emission order is selection order in this model; the original iterates a std::set of indices (ascending).
- The XXH32-seeded Float/U32 paths and multi-value variadic hash iteration are not modelled (no callers in the ported scope yet).

## Test
`test "E129 static random weighted pool"` - hash determinism, double in [0,1), range helper, add skipping zero/negative weights, cumulative boundaries (0.25/0.5 exact-edge), empty-pool -1, seeded select membership, uniques count/distinctness, clear.

Gotcha: cumulative-boundary semantics use accumulated += w/total then target<=acc; exact-edge targets (0.25) resolve to the earlier item, matching the original.

Gate: 192/192 tests, blood check, release build, priv-fn audit 0 unreferenced.
