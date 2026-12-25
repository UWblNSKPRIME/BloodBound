# M04ae - Listener / TrackerListener / ListenerGroup model (E147)

Sources: `OpenStarbound/source/core/StarListener.hpp` (65 lines) and `StarListener.cpp` (50 lines), both read in full; `filter()` semantics verified in `StarAlgorithm.hpp:143-152`.

## Model

`Listener` is the abstract `trigger()` interface (:12-16). `CallbackListener` stores a `function<void()>` and calls it on trigger if set (cpp:7-13). `TrackerListener` holds an `atomic<bool>`: trigger sets it, `pullTriggered()` exchanges it to false (:56-62). `ListenerGroup` is a mutex-guarded set of weak listener pointers (owner_less order) with add/remove/clearExpired/clearAll/trigger (cpp:17-47).

The model places listeners in the E138 RefPtr store with kind tags (0=Callback, 1=Tracker); the group is the ordered set of raw ptr ids (insertion order stands in for owner_less set order - trigger order in the original is set order). Tracker triggered flags live in a parallel vector inside the group value. Callback bodies are injected: a group trigger takes per-position fire flags instead of a std::function. The mutex is a no-op as in E116. Expired means the ptr is not alive in the store.

## Ported surface

- Group membership: add (set insert, duplicates ignored), remove, contains, size, clearAll (cpp:17-25,:32-35).
- clearExpiredListeners (cpp:27-30): eraseWhere over expired weak ptrs - modelled by lstn_clear_expired.
- trigger (cpp:37-47): locks and FILTERS the set via StarAlgorithm filter (:144-152): each weak_ptr is lock()ed; live listeners are triggered and kept, expired ones are erased. Tracker listeners set their flag; callback listeners count a firing when their injected flag is set.
- TrackerListener: trigger sets the flag; pullTriggered exchanges to false and returns the old value (:56-62).
- CallbackListener: trigger calls the callback if set (cpp:10-13) - injected fire flag in the model.

## Tests

`bloodbound.E147 listener group model`: group add dedup/size/contains, trigger fires the callback once and sets the tracker, pullTriggered consume-once semantics, callback pull stays false, dropping the last ref expires the callback (clearExpired and trigger both purge it), group remove, clearAll, manual tracker set, and the set-at helper.

Gate at commit: 210/210 tests, check ok, release build ok, 32 block fns with no unreferenced priv helpers.
