# E186 / M04br — WeatherTypes + EmoteProcessor + ItemRecipe + Codex models

Originals read in full: game/StarWeatherTypes.hpp (50) + .cpp (134), game/StarEmoteProcessor.hpp (25) + .cpp (62), game/StarItemRecipe.hpp (38) + .cpp (48), game/StarCodex.hpp (39) + .cpp (78); HumanoidEmote enum + names (StarHumanoid.hpp:23-40, .cpp:13-28).

## WeatherType (wtype_*)

- Json ctor model: name via getString; particles[] (particle Json body injected — Particle ctor itself deferred with StarParticle — plus density getFloat, autoRotate getBool default false); projectiles[] (projectile, parameters default {}, velocity jsonToVec2F stored x/y, ratePerX, spawnAboveRegion/spawnHorizontalPad getInt-modelled via uint key, windAffectAmount default 0); maximumWind default 0; duration jsonToVec2F; weatherNoises/statusEffects jsonToStringList via E184 gtype_json_str_list.
- parallax: optString; empty -> None; leading "/" -> verbatim; else "/parallax/weather/" + ref + ".parallax".
- toJson mirrors with keys name/particles/projectiles/maximumWind/duration/weatherNoises/statusEffects/parallax (parallax Null when None). String-config ctor (Root assets lookup) is injected: caller passes the resolved config (wtype_from_json_parts keeps the path parameter for parity).
- Binary codec (ds operators, cpp:81-131): name str-vlq, container counts vlq-u, particle Json + f32be density + u8 bool, projectile str + Json + f64be velocity pair + f32be rate + vlq-i spawn fields + f32be wind, f32be maximumWind, f64be duration pair, noises/statusEffects vlq str lists. Parallax intentionally NOT serialized (cpp:41 comment) — read-back yields None.

## EmoteProcessor (emoteproc_*, humemote_*)

- HumanoidEmote Idle=0, Blabbering=1, Shouting=2, Happy=3, Sad=4, NEUTRAL=5, Laugh=6, Annoyed=7, Oh=8, OOOH=9, Blink=10, Wink=11, Eat=12, Sleep=13 (EmoteSize=14) + names both directions.
- Ctor model takes the /emotes.config Json (assets injected): iterate emoteBindings object in key order, each text in array -> flat binding list.
- detectEmotes: isShouty counts cased ASCII letters (upper != lower marks cased): caps > noCaps -> Shouting else Blabbering for non-empty chatter; empty -> Idle. Binding scan: byte position p (find) scores r = p + textLen*0.01f32; strict > against bestMatch=-1 takes the first maximal binding (later equal scores do not replace).

## ItemRecipe (recipe_*)

- Fields currencyInputs StringMap<u64> (pair list), inputs/output as E35 SDesc descriptors, duration f32, groups StrSet (E184), collectables StringMap<str> (pair list), matchInputParameters bool; outputRarity/guiFilterString are header-only fields with no toJson/equality participation (documented unmodelled value state).
- isNull = currency empty && inputs empty && output.isNull(). operator==/hash use ONLY the tie (currencyInputs, inputs, output) — duration/groups/collectables ignored (cpp:29-35,43-45); hash here folds keys/values sequences + lengths over hash_combine standing in for hashOf over the same components.
- toJson keys: currencyInputs/input/output/duration/groups/collectables/matchInputParameters (SDesc via desc_to_json_spec). operator<< shape "CurrencyInputs: {...}Inputs: [...]\\nOutput: ...\\nDuration: ...\\nGroups: {...}".

## Codex (codex_*)

- Ctor: directory/filename via AssetPath (E170 apath_directory/apath_filename, bug-compatible filename), id/title/icon getString, species default "other", description default "", contentPages jsonToStringList, itemConfig default Json() (Null here). page(n) OOR -> "". toJson seven keys id/species/title/description/icon/contentPages/itemConfig.

Gate: blood test 249/249 (E186 covers WeatherType Json parse incl. parallax relative/absolute/empty, toJson parallax expansion, ds write/read round-trip with parallax dropped, HumanoidEmote names, shouty cases incl. AbC=2caps>1, detect empty->Idle/lower->Blabbering/upper->Shouting/binding wins + later-position winner + find_byte cases, Recipe null/eq-tie-ignores-duration+groups/hash stability/toJson+format contains, Codex defaults/page OOR/pages count/directory+filename/toJson key count/species override/itemConfig Null). blood check/build ok.