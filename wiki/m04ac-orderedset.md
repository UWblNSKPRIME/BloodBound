# M04ac - OrderedSet / OrderedHashSet model (E145)

Source: `OpenStarbound/source/core/StarOrderedSet.hpp` (431 lines), read in full before porting.

## Model

`OrderedSetWrapper` keeps a map from value to order-list iterator plus a linked-list order; `OrderedSet` is the `std::map` instantiation (:118-119), `OrderedHashSet` the FlatHashMap one (:121-122). The model stores i64 values in an explicit order vector with linear find standing in for the map (observable order and membership are identical; only lookup cost differs).

## Ported surface

- Construction: from()/range ctor/initializer list add in iteration order (:28-37,:124-152); copy ctor and operator= add each element in order (:133-163). Modelled by oset_from_vec / oset_copy_from / oset_assign_from.
- values/contains (:165-176), size/empty (:342-350), at(i) (:381-393), indexOf as distance from begin (:372-379).
- insert/add (:178-192): appends at the back when absent, keeps position and returns false when present.
- replace (:194-199): removes then adds, so the value lands at the back and the result reports whether an old value existed.
- addBack (:201-212): moves an existing value to the back or appends; returns whether inserted.
- addFront (:214-225): moves an existing value to the front. NOTE BUG-COMPATIBLE: the absent branch inserts at END (:221), not the front as the comment claims - preserved.
- toFront/toBack (:234-244) splice by position; addAll/removeAll (:227-232,:258-263); remove (:246-256); clear (:265-269).
- first/last/removeFirst/removeLast/takeFirst/takeLast throw SetException on empty (:271-329) - modelled as Option / ok flag.
- sort()/sort(comp) sort the order list only (:331-340); model provides ascending oset_sort and oset_sort_desc.
- begin/end/rbegin/rend (:352-370) modelled by values()/oset_reversed.
- intersection (:395-403) iterates the ARGUMENT set and keeps contained elements in argument order; difference (:405-413) iterates this set and keeps elements absent from the argument.
- operator<< (:415-425) prints a parenthesised comma-space list; reproduced in oset_print.

## Tests

`bloodbound.E145 orderedset model`: empty-set throws as flags, add/insert position keeping, contains/indexOf/at, first/last, replace (existing moves to back, new appends with false), addBack/addFront moves including the bug-compatible addFront append, toFront/toBack, remove, from_vec dedup order, copy/assign equality, addAll/removeAll, takeFirst/takeLast values, removeLast, ascending and descending sort, intersection argument order, difference, reversed, print, values, clear.

Gate at commit: 208/208 tests, check ok, release build ok, 49 block fns with no unreferenced priv helpers.
