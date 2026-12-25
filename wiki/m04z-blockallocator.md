# M04z — BlockAllocator model (E142)

Source: `OpenStarbound/source/core/StarBlockAllocator.hpp` (266 lines),
read in full before porting.

## Model

`BlockAllocator<T, BlockSize>` is a constant-size block pool: `allocate(1)`
takes chunks out of fixed-size blocks, `allocate(n!=1)` falls back to the
general allocator. The model uses an i64 payload store: a `BaPtr` is
(block_id, chunk), each block carries payloads plus the prev/next freelist
links, `first_unalloc` head and allocation count. Blocks are kept sorted by
id, standing in for the original pointer-sorted order (allocation order is
identical; only the identity numbering differs).

## Ported surface

- Block level (:84-96,:205-255): `ba_block_alloc` takes chunk at count when
  the freelist is empty, else pops the freelist head and fixes the new
  head prev; `ba_block_free` pushes onto the freelist head.
  `ba_block_full`/`ba_block_empty`.
- Family/Data sharing (:98-125,:257-263): one pool per family; `Data` per
  type tag inside the family — `ba_family_data` creates on demand,
  `ba_copy_alloc` rebinds a type tag, `ba_eq_family` is family identity
  (the original compares family shared_ptrs, :193-203).
- `ba_alloc` (:127-155): n!=1 -> multi fallback (modelled as block_id -2
  with a monotonic counter, pool untouched); n==1 reuses the unfilled
  block, else scans blocks for a non-full one, else creates a block
  inserted sorted; clears unfilled when the block fills.
- `ba_free` (:157-180): frees in the owning block; if no unfilled block,
  this block becomes it; else if this block is now empty and is not the
  unfilled block, it is erased from the pool (empty-block eviction).
- `ba_write`/`ba_read` payload access, `ba_block_count`/`ba_live_count` for
  observability.

## Tests

`bloodbound.E142 blockallocator model`: sequential chunk allocation across
a block boundary, write/read round-trip, freelist reuse (LIFO head),
empty-block eviction when a non-unfilled block empties, multi-alloc
fallback leaving the pool untouched, family Data creation per type tag,
and raw block alloc/free/full/empty.

Gate at commit: 205/205 tests, check ok, release build ok, 33 block fns
with no unreferenced priv helpers.
