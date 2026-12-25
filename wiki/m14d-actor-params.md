# M14d — Actor movement parameters + modifiers

Источник: game/StarActorMovementController.hpp:42-145, .cpp:83-421.

## Что портировано
- ActorParams: все Maybe-поля ActorMovementParameters (mass..pathExploreRate) как Option; air/liquid JumpProfile — рекурсивно (M14c). ap_from_json: optFloat/optBool/optInt по ключам оригинала; collisionPoly — синоним для standing/crouching при отсутствии явных (:103-118); physicsEffectCategories — массив строк (jsonToStringSet, StarJsonExtra.cpp:310-315) как Vec<str>.
- Полигоны: ap_json_to_poly/ap_poly_to_json в формате StarJsonExtra (:247-271) массивов [x,y] поверх нашего PolyD (f64).
- ap_to_json: jsonFromMaybe по всем ключам + профили (jp_to_json).
- ap_merge: rhs.orMaybe(self) по каждому полю; профили через jp_merge (:201-253).
- ActorMods: значения по умолчанию 1.0 / флаги false (.cpp:342-362); am_from_json через getFloat/getBool с дефолтами; am_combine — умножение float и OR флагов (:379-393); am_to_json.

## Границы (документировано)
- sensibleDefaults() читает /default_actor_movement.config из ассетов Root — здесь дефолты подаются вызывающим (ap_from_json(ap_defaults_json)); чтения ассетов нет.
- fixInsideOutPoly (StarJsonExtra) не портирован: полигоны как есть.
- DataStream-сериализация параметров/модификаторов (.cpp:255-339,395-421) не портирована: Maybe DS-формата в проекте для этих типов нет; JSON round-trip покрыт тестом.
- StringSet как unordered_set заменён Vec<str> (порядок вставки; оригинал итерирует множество в своём порядке — для физики это только членство).

## Тесты
M14d actor params mods: конфиг с collisionPoly-синонимом, jump-профилем, категориями, fallThroughSustainFrames; merge rhs-приоритет; toJson/fromJson round-trip; пустой конфиг -> все None; модификаторы: дефолты 1.0, combine умножает и OR-ит, toJson.

## Проверка
blood test 94/94, blood check ok, release build ok.
