# E177 / M04bi — ListMixin exact + StarArray models

Originals read in full: core/StarList.hpp (1139 lines; ListMixin decl 16-96, impl 402-630; RandomAccessListMixin decl 107-165, impl 632-771; FrontModifyingListMixin decl 167-194, impl 773-814; operator<< 1097-1107; ListHasher 1109-1115; zip/enumerate 1117-1133), core/StarArray.hpp (252 lines).

## ListMixin (lst_*)

Element type i64 over Vec<i64>; function-template members (filter/exec/transform/any/all with a predicate) take injected flag streams.

- Ends: `lst_first`/`lst_last` throw-style triples with verbatim "first() called on empty list" / "last() called on empty list" (hpp:457-483); `lst_maybe_first/last` (486-497); `lst_remove_last` "removeLast() called on empty list" (500-504); `lst_take_last` delegating to last() so its empty message is the last() text (507-511); `lst_maybe_take_last` (514-520); `lst_limit_back` pops from the back while size > max (523-526) — port keeps the first max elements; `lst_count` (529-531).
- `lst_contains` linear equality scan (534-540); `lst_remove` erases EVERY occurrence and returns the count removed (543-555).
- `lst_insert_sorted` uses std::upper_bound: inserts AFTER all elements <= e (564-574); `lst_contains_sorted` via equal_range non-emptiness (578-587) — same boolean as contains on a sorted list.
- `lst_any`/`lst_all` with injected flags delegate to Star::any/all (612-625); plain `lst_any_plain` = non-empty, `lst_all_plain` implements the "all elements truthy" reading as empty-list-true (627-630 + StarPythonic semantics; an element is truthy when present).
- RandomAccess: `lst_sort` (Star::sort, ascending; port uses bubble sort producing the same final order), `lst_reverse` (644-646), `lst_index_of` (first index >= from or -1 for NPos, 649-654), `lst_last_index_of` (last index below min(size, til) or -1, 657-665), `lst_at` verbatim "out of range list::at({})" (668-679), `lst_get` default-returning (694-698), `lst_take_at` (701-705), `lst_wrap` modulo with empty-list failure (708-713; the throwing overload's OutOfRangeException default message is empty in this model), `lst_wrap_def` (724-729), `lst_erase_at` / `lst_erase_range` [begin,end) (732-741), `lst_insert_at` (744-747), `lst_insert_all_at` (751-754), `lst_set` grows with value-initialized elements (0 here) up to pos (757-761), `lst_swap` (764-766), `lst_move` = insert(to, takeAt(from)) — note the element lands AFTER the take-shift, moved indices are post-removal (769-771).
- Front: `lst_prepend` (774-776), `lst_prepend_all` iterates the source in reverse push_front (780-787) preserving order, `lst_remove_first` "removeFirst() called on empty list" (797-801), `lst_take_first` (804-808), `lst_limit_front` (811-814).
- `lst_to_string` mirrors operator<<: "(a, b, c)", empty "()".
- `lst_hash_of` mirrors ListHasher: h starts 0, each element hashCombine'd (1109-1115). Oracle: hash([1,2,3]) = 22422458850124.
- The five concrete containers (List/StaticList/SmallList/Deque/LinkedList, hpp:196-379) share this surface; slice/filtered/sorted/transformed delegate to StarPythonic slice and transformInto — already modelled in E160 (py_*) / M03b — and are not reimplemented here. zip/enumerate (1117-1133) delegate to zipIterator/enumerateIterator in StarPythonic — deferred with zip.

## StarArray (arr_*)

Value model over Vec<i64> with an explicit fixed size (hpp:11-70, impl 96-251).

- `arr_filled(n, e)` (97-101); `arr_copy_from(src, n, fixed)` copies min(n, fixed, src) elements into a default-initialized (zero in this model) fixed array (105-110); `arr_from_vec` identity for the converting-ctor shape (39-40, 128-134 of the header impl); `arr_to_size` (61-62) truncates/zero-pads.
- Ordering ==/!=/</<=/>/>= delegate to std::array lexicographic compare (54-59): `arr_cmp` plus arr_eq/ne/lt/le/gt/ge.
- `arr_hash_of` mirrors hash<Array> (73-76, impl at file end): same combine fold as the list hasher.

Gate: blood test 240/240 (E177 single test covers empty-list verbatim texts, ends/takes/limits, remove-all, upper-bound insertion, sort/reverse, index/at/get/wrap, erase range, insert/set-growth/swap/move semantics, prepend order, toString, both hash oracles, and the Array filled/copy/toSize/comparison surface). blood check/build ok.