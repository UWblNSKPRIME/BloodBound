# M04aa — SmallVector / StaticVector models (E143)

Sources: `OpenStarbound/source/core/StarSmallVector.hpp` (445 lines) and
`OpenStarbound/source/core/StarStaticVector.hpp` (402 lines), both read
in full before porting.

## Model

`SmallVector<Element, MaxStackSize>` keeps elements in stack storage up
to `MaxStackSize`, spilling to a heap buffer after growth
(`StarSmallVector.hpp:12-102`); the default constructor points
`m_begin/m_end/m_capacity` into the stack buffer.
`StaticVector<Element, MaxSize>` is a fixed-capacity stack buffer with
only `m_size`. Both are modelled on i64 elements. `SmallVecI` tracks
`items` plus `capacity` and `max_stack`; `StaticVecI` tracks `items`
plus `max_size`.

## Ported surface

- SmallVector: size/empty (:184-192), capacity growth in `reserve`
  (`newCapacity = max(oldCapacity*2, need)`, :204-235) reproduced
  exactly — capacity is an observable, so it is kept in the model;
  `is_heap` is `capacity > max_stack` (:439-442). `at()` throws
  `OutOfRangeException` in the original (:237-249) — modelled as
  `Option`. `push_back`/`pop_back` (throws on empty, :318-324),
  `resize`/`resize_fill` via reserve+pop/emplace (:194-202),
  `insert(pos,e)` and range insert via resize+shift (:326-349),
  `erase` shifts + pop (:381-399), copy/move constructors insert the
  elements (:111-165), copy/assign resize then assign (:167-182),
  lexicographic `operator<` (:421-437), `clear` pops all (:375-379).
- StaticVector: same shape, but `resize`/`emplace_back` throw
  `StaticVectorSizeException` past `MaxSize` (:188-197,:328-336) —
  modelled as an unchanged vector plus an `ok` flag. The resize
  exception message quirk (`m_size + size`, :191) is preserved in
  `stv_resize_rejected_msg_arg`. `at()`/`pop_back` throw semantics
  mirror SmallVector (:199-211,:280-286).
- Note: the existing tile-codec helpers were already named `stv_*`
  (`stv_eq(ServerTile, ServerTile)` at main.blood:26160), so the
  static-vector equality helpers use the `stvec_` prefix to avoid a
  duplicate-definition collision.

## Tests

`bloodbound.E143 small/static vector model`: stack→heap transition and
capacity doubling (2 → 4 on the third push), `at` miss/`get`,
`set`, `pop_back` (incl. empty throw), `resize`/`resize_fill` growth
and shrink, `insert_at`/`insert_range`, `erase_at`/`erase_range`,
copy-from (elements copied), assign-from + equality/`!=`,
lexicographic `<`, reversed iteration, `clear`; and the StaticVector
over-capacity rejections (push/resize/insert return unchanged with
ok=false), the `m_size+size` message argument, and the same
core operations inside capacity.

Gate at commit: 206/206 tests, check ok, release build ok, 70 block
fns with no unreferenced priv helpers.
