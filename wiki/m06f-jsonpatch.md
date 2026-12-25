# M06f — RFC6902 JsonPatch + jsonMerge/jsonPartialMatch

Source: StarJsonPatch.cpp (jsonPatch + test/remove/add/replace/move/copy/merge incl. `search` variants), StarJson.cpp:49-71 operator==, :1038-1049 jsonMerge, :1068-1096 jsonPartialMatch.

Blood: `star_json_patch(doc, patchList) -> Option<Value>`; any original throw (JsonPatchException/TestFail/Traversal) -> None for the WHOLE patch (atomic: caller keeps original doc). Ops applied sequentially.

Ops: test (value opt: missing value = presence-agnostic pass unless inverse; inverse=true inverts pass/fail incl. traversal-missing -> pass; value Null counts as present-value in Blood via get_key Some(Null) -> opt_present None... CAREFUL: original op.opt("value") returns Nothing for Null too, so test with explicit null value behaves as no-value — Blood mirrors via star_json_opt_present), remove, add, replace (remove+add), move (get from, remove from, add at path — order preserved), copy (get+add), merge (jsonMerge at path via remove+add). Unknown op/missing op/path/from/value -> None. Search variants: path/from locates ARRAY, first element partial-matching `search` is the target (findJsonMatch returns index+1, 0=none); not-found -> doc unchanged (base returned in original); non-array searchable -> None (original throw).

Note on search+move original order: add elem at path FIRST (against original base), then erase from from-array by add(reducedlist) — if paths overlap this differs from remove-then-add; Blood preserves original sequence. Search add/remove/replace/merge in original: pointer.add(pointer.remove(base), modifiedList) — Blood mirrors (remove whole array value, re-add modified list) which also handles root-array path "".

- `star_json_equal`: operator== port — Null/Null, numeric cross-type via star_json_number_eq (existing M06a: toDouble AND toInt), Bool/Str value, List elementwise, Object: same size + every key of a present in b with equal value (JsonObject is map; Blood Object parallel arrays — keys assumed unique post-dedup).
- `star_json_partial_match`: subset match — object: every compare key exists in base and recursively matches; array: every compare element matches SOME base element (order/dup irrelevant, note original calls jsonPartialMatch(c,b) with swapped args in array branch — Blood mirrors arg order); else equality.
- `star_json_merge`: both objects -> per-key recursive merge (merger wins leaf, Null merger leaf -> base kept); else merger (Null -> base). jsonMergeNulling (Null deletes) NOT ported — no patch op uses it in StarJsonPatch.cpp.

Deferred: JsonPatch external param (applyOperation third arg unused in original, ignored signature), FormattedJson.
