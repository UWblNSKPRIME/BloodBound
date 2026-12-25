# M14c — Actor jump profile and jump state

Источник: game/StarActorMovementController.hpp:15-37,118-142, .cpp:11-53 (ActorJumpProfile), 826-955 + 966-992 (jump в tickMaster). Закрывает пробел M14b («jump state lives outside tickMaster»).

## Что портировано
- JumpProfile: jumpSpeed/jumpControlForce/jumpInitialPercentage/jumpHoldTime/jumpTotalHoldTime/multiJump/reJumpDelay/autoJump/collisionCancelled как Option; jp_from_json через optFloat/optBool, jp_to_json (jsonFromMaybe), jp_merge (rhs выигрывает, .cpp:39-53).
- JumpParams: groundMovementMinimum/MaximumSustain, groundMovementCheckDistance, liquidPct, liquidImpedance, множители прыжка (air/liquid), jumpingSuppressed.
- JumpState: ctrl_jump/ctrl_anyway/last_ctrl_jump, jumping/can_jump, GameTimer ground_sustain/rejump и Maybe hold.
- jump_tick_ground_sustain: tick; onGround -> GameTimer(maxSustain); иначе при checkDistance>0 и пройденном минимуме sustain и отсутствии near-ground коллизии (инжекция near_ground_collides) -> GameTimer(0) (.cpp:869-880).
- jump_apply: standingJumpable = !sustain.ready; controlJump = ctrlJump && (!suppressed || anyway); startJump при rejump.ready && controlJump && (autoJump || !lastCtrl) && (standing || multi || anyway); holdJump при jumping && controlJump && hold не готов && (!collisionCancelled || corrY>=0). startJump: rejump=GameTimer(reJumpDelay), hold=GameTimer(jumpHoldTime) при >=0, vel.y += speed*initialPct*mult, sustain=0. holdJump: approachYVelocity(speed*mult, controlForce*mult) через move_approach_along_angle(pi/2). В остальных ветках rejump тикает, jumping=false (.cpp:889-920).
- jump_finish: canJump = rejump.ready && !sustain.ready (с учётом multi в жидком/воздушном профиле передаётся вызывающим через параметры — здесь воздушно-жидкий общий множитель); lastCtrl = ctrlJump, контролы сбрасываются (.cpp:983-992).

## Границы (документировано)
- Параметры движения актёра целиком (ActorMovementParameters merge/toJson/DS, sensibleDefaults) не портированы — только jump-профиль и нужные sustain-параметры.
- Ветви fly/pathfinding/anchor/crouch/ambulation контроллера актёра (.cpp:748-955) не портированы.
- Жидкий множитель и масштабирование jumpSpeed на (1-liquidImpedance) (.cpp:852-855) — ответственность вызывающего: порт получает уже масштабированный профиль и mult.
- jumpTotalHoldTime хранится в профиле, но в оригинальной логике прыжка не используется (только конфиг/сериализация) — сохранён.

## Тесты
M14c actor jump: профиль из JSON, merge приоритет rhs, toJson round-trip; startJump на земле даёт vel.y=5 (10*0.5); hold тикает скорость вверх; finish фиксирует lastCtrl; подавление блокирует старт без anyway; autoJump позволяет удержание; sustain на земле сбрасывается в max.

## Проверка
blood test 93/93, blood check ok, release build ok.
