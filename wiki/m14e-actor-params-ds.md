# M14e — Actor params DS serialization

Источник: game/StarActorMovementController.cpp:55-81 (JumpProfile DS), :255-339 (ActorMovementParameters DS), :395-421 (Modifiers DS); Maybe DS form = bool + value (StarDataStreamExtra.hpp:280-311).

## Что портировано
- Maybe helpers: ds_write/read_maybe_f32/bool/i64 (префикс bool; EOF на чтении = None у всего ридера, а не «отсутствует» — исправлено по тесту).
- ds_write/read_jump_profile: порядок speed/controlForce/initialPct/holdTime/totalHold/multi/reJump/auto/collCancel.
- ds_write/read_actor_params: DS-порядок оригинала; важно: groundMovementMinimumSustain/MaximumSustain/CheckDistance в DS-операторах ОТСУТСТВУЮТ — читаются обратно как None (оригинальная дыра, сохранена и покрыта тестом).
- ds_write/read_mods: 5 float + 4 bool.
- Полигоны: bool + VLQ count + пары f32 (PolyD f64, каст в обе стороны). Категории: bool + VLQ count + VLQ-строки.

## Расхождения (документировано)
- Float пишутся через проектные ds_w_f32be (BE); оригинал DataStream.write(float) пишет нативные LE-байты на x86 — конвенция BE сохранена единообразная с остальным проектом.
- EOF в maybe-префиксе: оригинал бросает исключение; здесь None.

## Тесты
M14e actor params ds: round-trip параметров (mass/walkSpeed/jump speed/fallThroughSustainFrames, collisionPoly-полигон, категории), gravity None, groundMovement* читаются как None, обрезанный поток (10 байт) -> None, отдельный round-trip JumpProfile и Modifiers.

## Проверка
blood test 95/95, blood check ok, release build ok.
