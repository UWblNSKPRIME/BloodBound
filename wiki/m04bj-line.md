# E178 / M04bj — Line2D exact model

Originals read in full: core/StarLine.hpp (290 lines), core/StarVector.hpp:855-864 (operator<<), :278 (hash<Vector> inherits hash<Array>), core/StarArray.hpp:73-76,247 (hash fold).

## New model (ln2_*)

The M08 subset at main.blood:933 (line_*, Line2/LineIsect) is retained for its existing callers: its intersection model uses v2_between box containment for the coincidental case and an epsilon point (0,0) for the infinite-coincidental case, both of which diverge from the original. This block adds the exact transcription under the ln2_* prefix and Line2D/Ln2Hit structs so existing M08 code is untouched.

- Ctor/default: ln2_new stores (a,b) verbatim; ln2_empty is the default Line() of two default-constructed Vector2 (0,0)-(0,0).
- direction = diff().normalized() (v2_normalized), length = diff().magnitude(), angle = diff().angle() = atan2 (v2_angle), eval(t) = mn + diff*t, diff = mx-mn, center/midpoint = (mn+mx)/2, setCenter = translate(c - center()).
- makePositive: scans coordinates in order; first differing coordinate decides - swap + true if mn>mx there, break + false if mn<mx; no differing coordinate returns false unchanged.
- reverse swaps ends; translate/translated add offset; scale(Vector2,c) = vmult(v-c,s)+c per end, scalar scale uses filled(s).
- operator== / operator< tie(mn,mx) lexicographic via ln2_lex_*.
- intersection(l2, infinite): denom = ab^cd (v2_det), xNumer=(a^b)*cd.x-(c^d)*ab.x, yNumer likewise. nearZero uses mc_near_zero_f64_def / mc_near_equal_f64_def (M01b epsilons). Coincidental branch (nearZero denom+xNumer+yNumer): intersects = infinite || (a>=c && a<=d) || (c>=a && c<=b) with Vector lexicographic >=/<=; point = filled(-DBL_MAX) if infinite, else (a<c ? c : a); t from first differing x else y, else 0; coincides=true, glances=intersects.
- Parallel distinct: intersects=false, t=+DBL_MAX, point=(0,0), coincides/glances=false (even when infinite=true - infinite only affects the coincidental and non-parallel branches).
- Non-parallel: ta=((c-a)^cd)/denom, tb=((c-a)^ab)/denom, intersects = infinite || (0<=ta,tb<=1); point = eval(ta); glances = !infinite && intersects && (nearZero(ta) || nearEqual(ta,1) || nearZero(tb) || nearEqual(tb,1)); coincides=false.
- intersects() delegates to intersection().intersects.
- lineProjection = ((p-mn).d)/(d.d) unclamped; distanceTo clamps t to [0,1] unless infinite, then |p-eval(t)|.
- rotate(angle,center=0) via mat3_rotation + mat3_vec2; transform/transformed via mat3_vec2.
- flipHorizontal(pos): x := pos+(pos-x) per end; flipVertical(pos): y := pos+(pos-y) per end.
- operator<< renders [min, max] with Vector "(x, y)" via num_f64_str per component.
- hash<Line>: combine(0, vectorHash(min)) then combine(that, vectorHash(max)), where vectorHash = hash<Array> fold starting at 0 over component hashes; f64 component hash is the bit pattern (MSVC std::hash<double> identity), via .to_bits(). Oracles: hash((0,0),(0,0)) = 307997140379021875; hash((0,0),(2,2)) = 8378447672626950707; hash((1,2),(3,4)) = 1484281068052853299; vector hash of (0,0) = 175247769566.

Gate: blood test 241/241 (E178 single test covers ctor/length/direction/angle/eval/diff/center/setCenter/makePositive x/y/equal/reverse/translate/scale vec+scalar+center/eq/lt, crossing intersection, parallel distinct finite+infinite, coincidental overlapping finite+infinite, coincidental disjoint both orders, glancing endpoint finite+infinite, projection, clamped+infinite distance, rotate 90 degrees via mat3_rotation, transform identity/translation, flips, three hash oracles and vector-hash oracle, toString shape). blood check/build ok.