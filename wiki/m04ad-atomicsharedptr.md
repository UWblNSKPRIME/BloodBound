# M04ad - AtomicSharedPtr model (E146)

Source: `OpenStarbound/source/core/StarAtomicSharedPtr.hpp` (119 lines), read in full before porting.

## Model

`AtomicSharedPtr<T>` is a `shared_ptr<T>` guarded by a mutable SpinLock, making thread-safe Read-Copy-Update access possible while other threads swap the pointee (:7-9,:35-37). The port is single-threaded value semantics over the E138 RefPtr handle store: the spinlock is a no-op in the model (as in the E116/M24b logger model), and every operation threads the store through explicitly.

## Ported surface

- Constructors (:40-53): default null; copy via load(); move steals m_ptr leaving the source null; from a SharedPtr.
- load() (:55-59) copies the shared_ptr under lock - modelled as an addRef copy. operator-> (:91-95) returns the same locked copy.
- weak() (:61-65) wraps the pointer in a weak_ptr under lock - modelled as the (expired, raw) pair plus asp_weak_expired.
- store() (:67-71) replaces under lock - release old, addRef new. reset() (:73-77) nulls under lock, releasing the hold.
- operator bool (:79-83) and unique() (:85-89) forward to the shared_ptr; unique is count == 1 in the model.
- Assignments (:97-116): copy-assign loads the other then stores (note the resulting double addRef is observable in the refcount and preserved); move-assign steals leaving the source null; SharedPtr-assign stores.

## Tests

`bloodbound.E146 atomicsharedptr model`: null bool/unique, from-ptr addRef, load and arrow copies raising the count, weak not expired, copy ctor, move ctor nulling the source, store(-1) releasing, assign from a fresh allocation, copy-assign double-addRef behaviour, move-assign nulling, and reset releasing one hold.

Gate at commit: 209/209 tests, check ok, release build ok, 15 block fns with no unreferenced priv helpers.
