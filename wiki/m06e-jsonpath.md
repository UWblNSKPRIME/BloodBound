# M06e — JsonPath (Pointer + QueryPath)

Source: StarJsonPath.hpp (pathGet/pathFind/pathApply/genericObjectArrayOp/pathSet/pathRemove/pathAdd templates) and StarJsonPath.cpp (parsePointer/parseQueryPath).

Blood port (`jp_*`): segments are `Vec<str>`; parse errors and traversal errors from the original (throwing) become `None`/`Option` — callers keep the original document, no silent partial mutation is invented.

- `jp_parse_pointer`: RFC6901 — leading `/` required (empty path = empty segment list), `~0`→`~`, `~1`→`/`, other escape or trailing `~` → None. Array-hint rule from original (numeric, or `-` at end) collapses here because traversal decides by document type, as in `pathFind`.
- `jp_parse_query`: JS-like — leading `.` → None; `[digits]` bracket segment (missing `]` → None) consumes one trailing `.`; otherwise bare name up to `.`/`[` plus one trailing `.`.
- `jp_find`: mirrors `pathFind` (never throws): `-` on array, non-numeric index, out-of-range, missing key, key on non-container → None.
- `jp_set`: mirrors pathSet via genericObjectArrayOp semantics: empty path → replaced document; object set-or-create on last segment; array last segment `-` or index==size appends, index<size sets, index>size → None; intermediate segments must exist.
- `jp_remove`: empty path → Null Json (original `Json{}`); object last key must exist else None; array `-`/size → None; intermediate must exist.
- `jp_add` (RFC6902 add): empty path: Null document → value, non-Null → None (`Cannot add a value to the entire document, it is not empty.`); object same as set; array inserts at index (append on `-`/index==size).

Rebuild helpers (`jp_obj_set/remove`, `jp_list_set/append/insert/erase`) construct fresh `buf`-backed List/Object values functionally; numeric parsing is `jp_parse_usize` (overflow → None, unlike C++ maybeLexicalCast saturation — documented divergence, only affects >2^64-1 indices).

Deferred: JsonPatch (M06f), FormattedJson.
