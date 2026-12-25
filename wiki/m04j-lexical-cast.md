# E126 M04j: StarLexicalCast model

## Sources read (original)
- `OpenStarbound/source/core/StarLexicalCast.hpp:16-65` tryLexicalCast/maybeLexicalCast/lexicalCast templates over fast_float::from_chars: success iff the whole range is consumed and ec is success or result_out_of_range.
- `OpenStarbound/source/core/StarLexicalCast.cpp:5-11` throwLexicalCastError: invalid_argument gets the (invalid argument) suffix, other errors do not.
- `OpenStarbound/source/core/StarLexicalCast.cpp:13-34` bool specializations: strncmp(first, word, len(input)) -- a prefix of true reads true, a prefix of false reads false, empty input reads true (n=0), anything else fails/throws.

## Port
- `lx_strncmp_eq` mirrors the length-limited comparison including the embedded-NUL terminator behaviour.
- `lx_try_bool`/`lx_lexical_bool` mirror the bool specializations exactly (true-match -> Some(true), false-match -> Some(false), neither -> None standing for failure/throw).
- `lx_error_message` mirrors throwLexicalCastError text.
- Numeric casts reuse the existing Star JSON number grammar (`sj_scan_star_number` + `sj_parse_i64_manual`) and `std.num.parse_f64`: whole-token consumption required, no sign for unsigned, no fraction/exponent for integers. fast_float out-of-range clamping is NOT modelled (overflow fails instead; documented in code).

## Test
`test "E126 lexical cast model"` - bool prefix quirks (tru/fals/t/empty), failure cases, error text both forms, f64/i64/u64 whole-token rules, maybe/lexical wrappers.

Gate: 189/189 tests, blood check, release build, priv-fn audit 0 unreferenced.
