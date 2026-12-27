# E219-T1 · Движение, физика, коллизии и поиск пути

codex-rcn-14 · r1 · Статический контракт по локальному OpenStarbound. Числа в тестах выведены из кода. Сборка и запуск оригинала не выполнялись.

Все пути относительно OpenStarbound/source, без префикса — относительно game/. В тексте M = StarMovementController.cpp, A = StarActorMovementController.cpp, P = StarPlatformerAStar.cpp, T = StarPlatformerAStarTypes.hpp, S = core/StarAStar.hpp, F = StarForceRegions.cpp. Номера после двоеточия включают обе границы. В приложении приведён полный указатель объявлений пяти заголовков, включая private, типы полей, перегрузки, аргументы по умолчанию и исходные строки. Внешние подсистемы описаны на границе вызовов.

## 1. Владение состоянием и конфигурация

- MovementController наследует NetElementGroup. Сетевые поля и порядок регистрации см. StarMovementController.hpp:256-296, M:170-213. Шаги fixed point для позиции и смещения на опоре 0.0125, скорости 0.00625, угла 0.01. Скорость и смещение используют lerp, угол angleLerp. Для X после init используется xLerpFunction мира, иначе lerpWithLimit, Y всегда с лимитом discontinuityThreshold. init повторно устанавливает позицию, uninit отвязывает мир. Локально хранятся параметры, World*, исключения сущностей, жидкость (сначала 0 и EmptyLiquidId), коррекция, наклон, скорость и позиция опоры, флаг зоны, сон, dt, буферы. Поле m_environmentVelocity объявлено, в расчёте локальная переменная (M:462-475,652-662,1058-1085).
- parameters возвращает текущий набор. applyParameters накладывает изменения на текущий, resetParameters на sensibleDefaults. updateParameters записывает массу и полигон в сетевые поля и обновляет интерполяцию. setCollisionPoly меняет только сетевой полигон. storeState/loadState используют обязательные position, velocity, rotation через сеттеры (M:215-251,1058-1071).
- ActorMovementController виртуально наследует базу. Сетевые флаги, направления и привязка регистрируются в A:423-452. Отдельно хранятся две группы настроек и модификаторов, команды, две очереди approach, контроллер пути и результат, предыдущие jump/down, таймеры, скорость цели и множитель 1 (StarActorMovementController.hpp:249-322). updateBaseParameters и resetBaseParameters сразу применяют параметры к базе, updateBaseModifiers комбинирует, resetBaseModifiers заменяет. Сохранение берёт базовые position и rotation, добавляет movingDirection и facingDirection через DirectionNames и crouching. Загрузка требует все шесть полей. Таймеры, путь и anchor не сохраняются этим API (A:454-496).

### Схема JSON и поток

Имена и типы всех ключей совпадают с полями соответствующих структур в приложении с оговорками ниже. Maybe означает частичное переопределение. Null-конфиг движения оставляет пустой набор. merge выбирает заданное справа, включая false и 0. JSON-вывод использует jsonFromMaybe (M:11-108, A:11-53,83-253).

| Структура | Источник и исключения |
|---|---|
| MovementParameters | /default_movement.config. Ввод и merge включают bounceFactor, toJson и оба оператора DataStream его пропускают. Остальные поля в порядке M:19-44,80-168. restDuration.value(0) в M:673. |
| ActorMovementParameters | /default_actor_movement.config. collisionPoly задаёт каждый из отсутствующих либо null standingPoly и crouchingPoly независимо. Выводит два отдельных полигона. Профили airJumpProfile и liquidJumpProfile объединяются по полям. Поток следует порядку JSON-вывода без groundMovementMinimumSustain, groundMovementMaximumSustain, groundMovementCheckDistance (A:83-118,136-198,232-253,255-339). |
| ActorJumpProfile | Девять ключей от jumpSpeed до collisionCancelled в порядке A:13-36,55-81. jumpTotalHoldTime сериализуется, в алгоритме прыжка A:850-920 не проверяется. |
| ActorMovementModifiers | Все пять коэффициентов по умолчанию 1, четыре запрета false. combine умножает числа и применяет OR к запретам, вопреки комментарию StarActorMovementController.hpp:118-129. Порядок потока заканчивается facingSuppressed, movementSuppressed (A:341-421). |

**Deferred.** Поиск rg --files -uuu в рабочем дереве не нашёл обоих default-файлов, на которые ссылаются M:11-13 и A:83-85. Численные mass, walkSpeed, runSpeed, jumpSpeed, форма тела и остальные значения из пакета ресурсов требуют реальных assets с патчами. Локальные fallback ниже относятся только к указанным вызовам.

## 2. Базовый контроллер

### Прямые операции

- Геттеры M:241-340 читают компоненты и флаги. collisionBody вращает локальный полигон, затем переносит. localBoundBox учитывает только вращение, collisionBoundBox оба преобразования. atWorldLimit без мира false, иначе проверяет низ ≤0 или верх ≥height, если не bottomOnly. Для null-полигона сравнивает Y центра.
- setPosition применяет limit (xwrap, yclamp), будит при изменении. translate прибавляет вектор. setVelocity ограничивает длину до speedLimit с сохранением направления, будит при длине изменения >0.0001. Сеттеры осей проходят через общий сеттер. addMomentum добавляет p/m. setRotation будит, rotate при ненулевой скорости даёт fmod(angle+rate·dt,2π). accelerate добавляет a·dt, force добавляет F·dt/m (M:342-410, base/StarWorldGeometry.hpp:183-185).
- approachVelocity добавляет единичное направление к цели, умноженное на clamp(|target−v|,0,Fmax·dt/m), при нулевой разности ничего. AlongAngle работает со скалярной разностью target−dot(v,axis), сохраняет знак, при positiveOnly отбрасывает отрицательную. X и Y используют 0 и π/2 (M:412-460). Берётся сохранённый timestep, изначально GlobalTimestep, исходно 1/60, изменяемый (M:173,473-478, StarGameTypes.cpp:6-7, client/StarClientApplication.cpp:227).

### tickMaster в порядке исполнения

1. Сохранить dt. zeroG = !gravityEnabled или gravityMultiplier == 0 или gravity(position) мира == 0. Найти прежнюю опору по entityId и индексу. При наличии сдвинуть тело на geometry.diff(new,old), заменить в скорости старую скорость опоры на diff/dt. Иначе очистить данные опоры. В покое декрементировать restTicks, выход при <0 (M:477-506).
2. originalMovement = (resting ? 0 : v)·dt до вычитания скорости опоры. Обнулить коррекцию и ID, наклон (1,0). Для относительной скорости u число шагов floor(|u|·dt/maxMovementPerStep)+1 при положительном лимите, иначе 1, в покое 0. Шаг h=dt/steps, движение d=u·h. Без коллизий или с null-полигоном перенести на d и сбросить контакт, stuck, null, прилипание, землю, скорость опоры (M:508-544).
3. При активных коллизиях запросить объединение AABB с запасом maximumCorrection и его копии со сдвигом d. Игнорировать платформы при ignorePlatformCollision или u.y>0. Применить результат перемещения до проверки Null. Null выставляет nullColliding и завершает цикл до остальных присваиваний. Иначе накопить коррекцию, остальные контактные флаги определяются последним обработанным шагом. colliding = c≠0 или stuck, onGround = !zeroG && result.onGround (M:545-580).
4. При c≠0, n=normalize(c), stickyCollision и типе кроме Slippery задать u=−n·stickyForce·h/m, угол именно −angle(n), выйти. Иначе при bounceFactor b≠0 добавить (1+b)·n·|u|·dot(n,−normalize(u)), выйти при stopOnFirstBounce. При b=0 для каждой оси с противоположными знаками u и c прибавить c/dt с ограничением до нуля без смены знака. Делитель — полный dt. Если контакта нет, сбросить прилипание (M:581-626).
5. Вернуть скорость опоры, обновить жидкость по AABB или floor(position) для пустой рамки. L=clamp(level,0,1), сохранить liquid ID. Обновить относительную позицию на опоре с wrap по X. В отсутствие zeroG и прилипания вычесть из vy величину g·dt, где g=world.gravity(newPosition)·gravityMultiplier·(1−liquidBuoyancy·L−airBuoyancy·(1−L)). На склоне s при onGround добавить −s·sx·sy·slopeSlidingFactor без dt (M:628-662,808-821,1119-1122).
6. Заснуть на restDuration, если ещё бодрствует, нет прилипания, |originalMovement.x|<0.0001, originalMovement.y·gravity()≤0 и |originalMovement.y+Σcy|<0.0001. Затем при frictionEnabled k=L·liquidFriction+(1−L)·airFriction. На земле k=max(k,groundFriction), эталон r=скорость опоры, иначе r=0. v←v+(r−v)·clamp(k·dt/m,0,1). setVelocity может сразу разбудить. Последними выполнить зоны сил (M:664-696,365-376).
7. tickSlave только сохраняет dt, восстанавливает позицию относительно доступной опоры и читает жидкость по AABB без точечного fallback (M:698-712).

### Геометрия и разрешение

- queryCollisions переиспользует буферы. forEachCollisionBlock получает integral(region.padded(1)), исключаются None и null-полигоны. Ближайшая копия строится относительно region.min по первой вершине, сортировочная точка — центр исходного тайла. Затем добавляются движущиеся полигоны с центром полигона. forEachMovingCollision пропускает ignorePhysicsEntities, проверяет категории и пересечение рамок, false от callback прерывает обход (M:714-739,1073-1117). Порядок типов Null, None, Platform, Dynamic, Slippery, Block. maxOrNullCollision даёт Null при любом Null, иначе максимум (StarCollisionBlock.hpp:9-18, M:849-854).
- collisionSeparate сортирует по квадрату расстояния до исходного центра. После каждого overlap сдвигает тело и обновляет рамку. Вверх используется directionalSatIntersection(+Y,false), при обычном проходе для платформ (+Y,true), иначе SAT. Для платформ допустимо только 0<overlap.y≤(maximumPlatformCorrection+maximumPlatformCorrectionVelocityFactor·|u|)·60h. Повторный тест без платформ отвергает остаток длиной >ε=0.001·60h (M:550-560,856-862,995-1056). SAT минимизирует max(other)−min(body) на ориентированных нормалях обоих полигонов. Касание с нулевым перекрытием не пересекается. Направленный вариант делит на dot(direction,axis), пропускает перпендикулярные оси при положительном overlap и выбирает разрешённый знак (core/StarPoly.hpp:546-697).
- collisionMove сначала пробует вверх при enableSurfaceSlopeCorrection && !zeroG. Допуск |d+c|<0.2 или угол к ближайшей горизонтали <π/3, |Σc|≤maximumCorrection. Иначе до трёх обычных проходов с перенесённого тела, сбрасывая surface ID. При неудаче и d≠0 ещё до трёх из исходного тела с c=−d без платформ. Накопленный тип сохраняется. Успех даёт d+Σc, ground при Σcy>ε. Наклон берётся с касающейся верхней стороны препятствия с наибольшим горизонтальным перекрытием, нормирован и направлен вправо. Отказ даёт движение 0, c=−d, stuck и ground true, s=(1,0) (M:856-993, StarMovementController.hpp:217-241).

## 3. ActorMovementController

- Геттеры A:498-577 возвращают состояния из приложения. position, rotation, facingDirection при привязке берутся из anchor. doSetAnchorState проверяет сущность и индекс, при выходе с exitBottomPosition вычитает середину нижней стороны локальной рамки. При установке переносит на anchor. Master переопрашивает anchor, сбрасывает недоступный. При валидном сбрасывает девять флагов движения, ставит v=(anchor.position−base.position)/dt, выполняет базовый тик, фиксирует позицию. Slave сначала выполняет базовый тик, затем заново получает anchor (A:698-725,995-1003,1064-1086).
- Rotation, acceleration и force суммируются. Approach накапливаются двумя списками, X/Y переходят в угловой. controlParameters сливает, controlModifiers комбинирует. Move, face, fly заменяют предыдущее значение, down и crouch устанавливают флаг, jump накапливает jumpEvenIfUnable через OR. clearControls очищает команды и временные настройки, сохраняет множитель, таймеры и результат пути (A:579-640,675-696). Отдельных команд teleport, controlRun, controlDrop и состояния ladder в StarActorMovementController.hpp:147-246 нет. Прямой перенос через setPosition не разрешает столкновения сам. run — аргумент move, проваливание — down, Drop — действие пути (M:342-363, A:616-640,803-812, T:22).
- Вне anchor собрать base.merge(control) и baseModifiers.combine(control). movementSuppressed очищает move/run/crouch/down/jump/fly/path, оставляет face, прямые силы и approach. move/crouch/down/jump/fly или непустой approach отменяют управление путём. Ветка пути описана ниже. Fly отменяет move. Фронт down или каждый fly загружает fallThroughSustainFrames, иначе положительный счётчик уменьшается. Игнорирование платформ действует при счётчике >0, fly или down (A:725-749,803-812,1052).
- applyMCParameters перед вычислением новых флагов выбирает полигон по прежнему crouching. При walking либо running, одинаковом copysign цели и vx−surfaceVx и |vx−surfaceVx|≤|цели| использует ambulatingGroundFriction, иначе normalGroundFriction. Обе ветки gravityMultiplier дают одно значение. Остальные переносимые ключи перечислены в A:1005-1062. Далее сброс горизонтальной цели, rotate, accelerate, force, векторные approach, угловые approach. Обе группы умножают цель на speedModifier. liquidMovement = прежний L≥minimumLiquidPercentage. I=liquidImpedance·L (A:812-830).
- Fly нормирует ненулевой ввод до flySpeed, умножает на speedModifier, в жидкости ещё на 1−I. Сила airForce либо liquidForce·liquidMovementModifier. Знак X обновляет направление, таймер земли обнуляется. Этот путь обходит обычную обработку прыжка (A:832-850).
- Иначе GameTimer.tick приближает timer к нулю на dt, ready при точном нуле. На земле таймер получает groundMovementMaximumSustain. Вне земли после строго более groundMovementMinimumSustain при положительной дистанции и активном таймере проверить тело, сдвинутое вниз на groundMovementCheckDistance. Если нет Block/Dynamic/Platform/Slippery, обнулить. standingJumpable = таймер ещё активен (StarGameTimers.cpp:7-20,29-31, A:864-883).
- Прыжок использует airJumpProfile и airJumpModifier либо liquidJumpProfile и liquidJumpModifier. В жидкости J=jumpSpeed·(1−I), иначе J=jumpSpeed. Команда разрешена при !jumpingSuppressed или anyway. При готовом reJumpTimer, разрешённой команде и (autoJump или предыдущая команда отсутствовала) старт требует standingJumpable, multiJump либо anyway. Старт выставляет jumping, задержку reJumpDelay и hold на jumpHoldTime (отрицательное означает без таймера), добавляет к vy величину J·jumpInitialPercentage·modifier и снимает таймер земли. Только в else внешней проверки возможен hold при jumping, разрешённой команде, неистёкшем либо отсутствующем hold и (!collisionCancelled или прежняя коррекция Y≥0). Тогда тикают оба таймера и approachYVelocity(J·modifier,jumpControlForce·modifier). Иначе снять jumping, тикнуть задержку (A:850-920).
- Цель X = знак направления · (run && !runningSuppressed ? runSpeed : walkSpeed) · speedModifier · moveSpeedMultiplier, в жидкости дополнительно ·(1−I). Если цель ненулевая и |цель+surfaceVx|>|vx| либо при ненулевой цели различаются знаковые тесты цели и vx на <0, вызвать approachXVelocity(цель+surfaceVx,F). Приоритет F — onGround даёт groundForce·groundMovementModifier, затем жидкость даёт liquidForce·liquidMovementModifier, иначе airForce (A:922-956).
- movingDirection меняется по вводу. Если !facingSuppressed, приоритет face, новое направление, направление пути. groundMovement означает активный таймер. Только внутри этого условия перезаписываются running/walking по move и crouching по crouch без move. flying отражает наличие fly. falling = vy<fallStatusSpeedMin && !groundMovement до базового тика. Затем базовый master, запоминание jump/down, canJump = готовность задержки && (таймер земли активен или multiJump выбранного профиля), без проверки suppression. Очистить команды (A:958-993).

## 4. Поиск и исполнение пути

### Данные и пределы

Node сравнивается по position, затем по Maybe velocity. withVelocity оставляет позицию. Edge хранит cost, action, jumpVelocity, source, target. Path — упорядоченный List<Edge>. Имена Walk, Jump, Arc, Drop, Swim, Fly, Land записаны в таблице вывода именно так. Сравнение Parameters учитывает все поля. Операторы вывода печатают узлы, действия и рёбра (T:13-35,92-151, StarPlatformerAStarTypes.cpp:6-18).

| Параметры | Значения при отсутствии |
|---|---|
| maxDistance, smallJumpMultiplier, jumpDropXMultiplier | 50, 0.75, 0.125 (P:13-18,89,255-256,420) |
| swimCost, jumpCost, liquidJumpCost, dropCost, maxLandingVelocity | 40, 3, 10, 3, −5 (P:20-25,165-168,246-257,274-278,368) |
| returnBest, mustEndOnGround, enableWalkSpeedJumps, enableVerticalJumpAirControl | Lua nil или отдельные отсутствующие флаги дают false. В T:35-50 нет инициализаторов для этих bool. Не переносить это предположение автоматически на произвольное создание C++ (scripting/StarLuaGameConverters.cpp:113-131). |
| boundBox, standingBoundBox, droppingBoundBox, maxFScore, maxNodesToSearch | В C++ Maybe, без лимитов при пустых max*. Lua читает эти пять через get конкретного типа, остальные числа через Maybe. Не-таблица кроме nil или LuaConversionException дают пустой результат. Deferred — поведение get для каждого отсутствующего ключа (T:60-89, scripting/StarLuaGameConverters.cpp:119-148, S:149-150,222-223). |

### Ядро AStar::Search

- start очищает метаданные, очередь, множества, early и результат. Score по умолчанию (highest,0,highest), старт (0,h,h). Очередь с обратным сравнением f, openSet и closedSet, Map<Node,NodeMeta> с cameFrom, аллокаторы блоками 1024. findPath вызывает start, explore без локального лимита и result. reconstructPath идёт назад через edge.source и разворачивает список (S:15-103,121-140,246-270).
- explore сначала проверяет finished, затем отказ при closed.size()>maxNodesToSearch (строго) либо пустой очереди без early. returnBest выбирает минимальный h из закрытых, проверяя validateEnd только при cameFrom. Даже с сохранённым путём этот вызов возвращает false, следующий вернёт result.isValid(). Исчерпанный локальный бюджет даёт Nothing после проверки отказа. Бюджет уменьшается до извлечения, включая дубликаты. Цель проверяется до закрытия (S:143-204).
- Для соседей пропускаются уже закрытые и любые известные nodeMeta. g'=g+cost, f'=g'+h. Ограничение f'>maxFScore проверяется после записи meta. Повторного улучшения такого узла не будет. При f'≤текущего f лучший кандидат идёт в early перед очередью, вытесненный попадает в очередь (S:205-244). Оптимальность не гарантируется также из-за завышения h (P:113-123).

### PlatformerAStar::PathFinder

- Конструктор и копирование запускают свежий поиск. explore и result делегируют ядру. Старт и цель округляются с шагом 1, X=round(x), Y=round(y+bottom)−bottom по исходному boundBox или standingPoly. h=2·(|dx|+|dy|) по geometry.diff, базовая цена — длина diff. Цель проверяется по расстоянию <1 до исходной точки назначения. mustEndOnGround требует onGround и отсутствия velocity. Для запасного конца проверяются земля у target и действие кроме Jump. maxDistance фильтрует source ребра относительно исходного старта, поэтому возможен выход на один переход (P:43-127,514-537).
- Для проверок рамка Drop/Stand при наличии имеет приоритет над boundBox, затем standingPoly. Масштаб 0.99, перенос в pos. validPosition исключает integral AABB с Null/Slippery/Block. Полоса под ногами высотой 1. Внутри Dynamic ищется пол с этими тремя типами или Platform, иначе также Dynamic либо solid на строку выше. onSolidGround использует Drop и solid. groundNodePosition=(floor(x),integral.yMin−1). inLiquid по уровню ≥minimumLiquidPercentage.value(0.5) (P:29-41,454-512).
- Порядок neighbors — заданная velocity ведёт в Arc, иначе жидкость, нулевая вертикальная акселерация, земля, свободное падение. На земле Walk вправо и влево. По наклонным граням блоков возле ног с допуском X<0.5 определяется подъём или спуск. Приоритет проверок — вверх на 1, прямо, вниз на 1 при свободном прямом ходе, затем сход с края с поправкой X на −(1−fmod(|back|,1))·direction и вариантами ±walkSpeed/±runSpeed по направлению. Drop допустим без solid под текущей и опущенной на 1 точками, цель y−1 с vy=ay·sqrt(2/|ay|) (P:129-235).
- Jump создаёт узел на месте с velocity. Даже в воде берётся airJumpProfile.jumpSpeed, полная и уменьшенная скорости. X=0, опционально ±walkSpeed при enableWalkSpeedJumps, затем ±runSpeed при наличии. Падение перебирает те же X при Y=0. Fly проверяет квадрат 3×3 вокруг округлённой точки, включая центр. Swim начинает с Fly, при ненулевой гравитации и уровне <1 добавляет Jump, оставляет только цели в жидкости, заменяет Fly на Swim и умножает все цены на swimCost. Опасные жидкости отдельно не проверяются (P:237-329).
- Для дуги ay=−world.gravity·gravityMultiplier.value(1)·(1−airBuoyancy.value(0)), при !gravityEnabled.value(true) или mass.value(0)==0 обнуляется. При ay=0 дуга не создаётся. Пока округлённая позиция прежняя, h=min(0.2, |v|≠0 ? 0.5/|v| : sqrt(0.5·2·|ay|)). Проверяется p+v·h, затем только X, иначе только Y с Stand. При ударе вниз выход, посадка лишь при vy<maxLandingVelocity. При ударе вверх и одновременной опоре Stand посадка без порога, иначе vy=0. Удар по X снимает vx и при подъёме также vy и jumping. Затем v+=a·h (P:331-415).
- На вершине при исходном vx≠0 или enableVerticalJumpAirControl доступны run и при соответствующем флаге walk и walk·jumpDropXMultiplier со знаком текущего vx. Прямое падение только при исходном vx=0. При выходе из ячейки на спуске с vy ниже порога опора Stand или жидкость создаёт посадку. Иначе продолжается Arc с фактическими p,v. При посадке добавляются Arc и Land с той же конечной позицией без velocity (P:237-244,297-306,415-451).

### PathController и приоритет управления

- reset очищает обе позиции, face, finder, путь, индекс и время, сохраняя настройки. pathfinding означает отсутствие готового пути, у актёра без контроллера false. curAction возвращает действие при валидном индексе. pathMove создаёт контроллер, при новой цели без прежней или изменении параметров сохраняет результат findPath, затем вызывает findPath ещё раз без использования ответа. Готовая пара (запрошенная позиция, bool) забирается через take после reset. Аргумент run используется в controlPathMove при постановке команды на незавершённый путь (A:572-577,642-673,1089-1127).
- findPath сбрасывает завершённый маршрут при смещении цели >0.001. Новый поиск при отсутствии цели, отсутствии и пути и finder либо смещении >2. При gravityEnabled вне земли и жидкости возвращается Nothing. При уже активном пути земля проверяется полосой тайлов. Поиск использует baseParameters и pathExploreRate.value(100.0) на один explore, вызовов в кадре может быть несколько (A:1129-1165,642-656,794-798). true означает завершение либо пустой путь, false — отказ поиска или невалидное первое ребро, Nothing — ожидание либо принят непустой путь (A:1154-1165,1228-1246).
- Слияние сначала ищет совпадающие действие и начало, сохраняя время. В A:1178 цель сравнивается сама с собой. Затем пробуется стык с началом нового пути через каждые два ребра старого. Если актёр сместился и стыка нет, мост к прежнему старту должен быть найден за один explore, иначе reset и Nothing. Проверяется path[0] (A:1166-1236).
- move продолжает фоновый поиск. Подавленный Jump сбрасывает маршрут. Arc берёт обе скорости из узлов, Drop только конечную. Fly вдоль единичного направления e использует min(flySpeed,dot(v,e)+airForce·dt/m), Swim — flySpeed·(1−liquidImpedance), Walk — выбранную runSpeed/walkSpeed · speedModifier. У Jump и Land скорости остаются по умолчанию. Длительность D=|diff|/|(v0+v1)/2| либо 0.2 при нулевой средней скорости. Только при t/D>1 вычесть D, перейти и проверить следующее ребро, при отказе reset и Nothing. Иначе v=v0+(v1−v0)·t/D, p=source+(v+v0)·t/2, face по X, затем t+=dt. На финише поставить последнюю цель, v=0, true при отсутствии нового поиска (A:1248-1323,1339-1356).
- validateEdge переносит локальный полигон без вращения к target. При polyCollision либо пересечении moving допускается только случай rectTileCollision по умолчанию без solid и успешно отправленный openDoor хотя бы одному master Object с hasCapability("closedDoor")==true. Земля проверяется полосой толщиной 1 под integral localBoundBox, solid = Null/Block/Slippery, ground добавляет Platform. Walk требует землю у source, Swim жидкость у target, Land там же землю или жидкость, Drop землю без solid у source. Порог жидкости здесь value(1.0) (A:1358-1452).
- При appliedForceRegion сбросить путь. На готовом пути базовый master пропускается. Walk выставляет walking/running, Fly/Swim — flying, Drop или нисходящий Arc — falling, неотрицательный Arc — jumping. onGround для Walk/Drop/Jump, у Jump дополнительно исключить жидкость. Land/Jump обновляют liquidMovement по прежнему L и groundMovement как его отрицание. Для остальных liquidMovement только Swim, groundMovement кроме Arc и Swim. Без действия сбрасываются только walking/running. Face берётся из команды, пути либо прежнего направления. Применяются параметры, жидкость, зоны сил, ручной onGround, очистка и выход. Если путь ещё ищется, обычная физика продолжается (A:749-803).

## 5. Интеграционные границы и ошибки

- Инжектировать мир с geometry (limit, diff, nearestTo, height, xLerpFunction, rectIntersectsRect, polyOverlapArea), gravity, двумя liquidLevel, forEachCollisionBlock, rectTileCollision, polyCollision, forceRegions, query/get PhysicsEntity и entity для anchor (interfaces/StarWorld.hpp:41-42,92,111,123,134,193, base/StarWorldGeometry.hpp:210-227, M:330-345,483-498,718-739,741-805,808-821,1065-1116, A:1064-1072). TileEntity занимает тайлы, может влиять на коллизии (interfaces/StarTileEntity.hpp:25-36). В контроллер передавать готовые CollisionBlock. Deferred — построение геометрии из соседей в StarCollisionGenerator.cpp:31-55,153-169, реализация хранилища тайлов, транспорта сети, БД жидкостей и VM.
- updateForceRegions обнуляет флаг, обходит сначала PhysicsEntity кроме исключённых ID, потом мир. Фильтр по категориям и пересечению рамок выставляет флаг ещё до вычисления силы. Whitelist требует пересечение, Blacklist его отсутствие, по умолчанию пустой Blacklist. JSON categoryWhitelist и categoryBlacklist взаимоисключающие. type сравнивается без учёта регистра (M:741-805, StarForceRegions.hpp:9-17, F:18-24,42-52,187-197).
- DirectionalForceRegion и GradientForceRegion берут polyRegion, иначе rectRegion. q=polyOverlapArea/body.convexArea. Directional вызывает X затем Y для заданных xTargetVelocity, yTargetVelocity с controlForce·q. RadialForceRegion использует опциональный center, при 0<d<outerRadius множитель min(1−(d−innerRadius)/(outerRadius−innerRadius),d/innerRadius), направление от центра при положительной targetRadialVelocity, к центру при отрицательной. Цель по модулю, сила controlForce с множителем. Gradient использует gradient, множитель q·(1−clamp(dot(diff(pos,gradient.min),gradient.direction)/gradient.length,−1,1)) для baseTargetVelocity и baseControlForce. Последние два используют positiveOnly. Аргумент dt самой updateForceRegions не читается, approach использует m_timeStep (F:54-64,98-106,142-152, M:429-451,741-794).
- StatusController — потребитель. Player передаёт указатель, устанавливает timestep до master, в показанных вызовах движение предшествует статусу. Статус читает уровень, ID, тело и регистрирует callbacks для скриптов (StarPlayer.cpp:354,889,982-1008, StarStatusController.cpp:417,493-502,798,819). Deferred — вычисление эффектов и порядок всех остальных владельцев.
- Lua базового контроллера выдаёт параметры и операции, boundBox и collisionArea используют локальный полигон (scripting/StarMovementControllerLuaBindings.cpp:10-24,26-84). mcontroller буферизует команды. controlMove по умолчанию run=true, controlPathMove false, кэш результата привязан к точной позиции. controlHoldJump пересылается только вне onGround (scripting/StarLuaActorMovementComponent.hpp:210-258,294-325). findPlatformerPath запускает explore({}) и возвращает result независимо от bool, platformerPathStart отдаёт finder с explore/result. Путь в Lua — таблица с индексами от 1, ключами полей Edge и вложенными position, velocity (scripting/StarWorldLuaBindings.cpp:270-271,1275-1290, scripting/StarLuaGameConverters.cpp:82-110).

Явные сообщения приведены до подстановки аргументов. Deferred — ошибки общих JSON-конвертеров и загрузчика assets.

| Место | Точный текст |
|---|---|
| M:843-846, MovementControllerException | `MovementController not initialized!` |
| A:1067-1069, ActorMovementControllerException | `No such anchorable entity id {} in ActorMovementController::setAnchorState` |
| A:1070-1072, ActorMovementControllerException | `Anchor position {} is disabled ActorMovementController::setAnchorState` |
| F:42-46, JsonException | `Cannot specify both a physics category whitelist and blacklist` |
| F:187-196, JsonException | `No such physics force region type '{}'` |

## 6. Векторы для Blood

Независимые примеры. Задать все читаемые параметры явно. Если не оговорено, тело вдали от границ, опор и зон, без ограничителя скорости, трения, сна и контактов, timestep заранее равен dt. Для float сравнивать с допуском.

| Вход | Ожидаемый результат | Основание |
|---|---|---|
| speedLimit=5, setVelocity(6,8) | (3,4) | M:365-376 |
| m=2, dt=0.25, v=0, approachVelocity((3,4),8) | (0.6,0.8). Затем AlongAngle(0,0,8,true) оставит скорость | M:412-451 |
| p=(10,10), v=(2,4), dt=0.5, g мира 10, multiplier=1, L=0.5, liquidBuoyancy=1, airBuoyancy=0 | p=(11,12), v=(2,1.5), zeroG=false | M:481,509-535,632-661 |
| v=(4,0), g=0, m=2, dt=0.5, L=0, airFriction=10, трение включено | Δx=2, затем v=0 | M:533-535,676-695 |
| Один шаг dt=1/60, прямоугольник на горизонтальном Block движется вниз со скоростью 6, запас коррекции 1, g=12, multiplier=1, плавучесть 0, bounce=0, sticky=false, restDuration=0 | c≈(0,0.1), onGround и colliding true, vy≈−0.2 после гравитации | M:571-618,652-661,943-951 |
| h=1/60, лимит платформы 0.2, коэффициент скорости 0, единственная Platform, SAT возвращает +0.21 по Y | Перекрытие отклонено. При +0.2 принято | M:552-553,861-862,1023-1035 |
| speedModifier 1.5 и 0.5, runningSuppressed false и true | 0.75 и true | A:379-392 |
| Вправо, run=true, runSpeed=8, speedModifier=1.5, moveSpeedMultiplier=0.5, L=0.5 выше порога, liquidImpedance=0.4 | Цель X=4.8 до прибавления скорости поверхности | A:826-830,922-954 |
| Новый разрешённый наземный прыжок, vy=−2, J=20, initial=0.5, modifier=1.2 | vy=10 до базовой физики, jumping=true, таймер земли 0 | A:882-908 |
| J=20, initial=1, modifier=1, L=0.5, порог 0.5, impedance=0.4, liquid multiJump=true, vy=0, новый разрешённый прыжок | vy=16 до базовой физики | A:826-827,852-859,889-908 |
| Начало равно цели на узле, mustEndOnGround=false, explore(0), затем explore(1) | Nothing, затем true с пустым Path | P:82-85,100-110, S:175-200,259-269 |
| Граф без соседей, старт не цель, returnBest=true, без лимита | Первый explore false, result содержит пустой путь, повторный explore true | S:143-173,203-207,259-269 |
| Walk (10,10)→(11,10), скорость 2, dt=0.25, t=0, один валидный шаг | Последовательные X равны 10, 10.5, 11, 11. Только четвёртый вызов завершит путь и обнулит v | A:1293-1322,1342-1355 |

## 7. Риски и открытые вопросы

- Deferred — политика для нулевой массы, dt=0, нулевой площади, вырожденного gradient и радиусов. Прямые деления видны в M:386-410,492,548,764-792. Обработка mass=0 в P:331-337 локальна для поиска.
- Deferred — начальное значение m_appliedForceRegion до первого обновления и bool в PathController::m_parameters, m_edgeIndex до присваивания. Явной инициализации в показанных конструкторах нет (StarMovementController.hpp:284, M:170-213, StarActorMovementController.hpp:346-357, A:1089-1108, T:35-50). Не превращать неопределённость в случайный тестовый эталон.
- Проверить на эталонном прогоне сход с движущейся опоры, ранний Null, смену crouch и остаточные walking/running в воздухе. Локальная surfaceCollision может сохраниться при отсутствии нового ID, а часть флагов обновляется условно (M:483-499,564-579,634-646, A:970-981,1023-1026).
- Deferred — намеренность самосравнения A:1178, поведения returnBest в A:1157-1164,1239-1242 и S:143-173, расхождений форматов M:80-168 и A:187-198,285-294. При проверке совместимости разделить контракт результата поиска и контракт его потребителя. Модель дуги с тайловой рамкой и ручное исполнение пути расходятся с SAT и обычными силами (P:340-361, A:785-793).


## Приложение. Сигнатуры и состояние

Слева исходная строка. Убраны комментарии, включения и тела inline-функций. Для S сохранены объявления до реализации Score. Вложенные классы принадлежат ближайшему внешнему классу.

### game/StarMovementController.hpp

```cpp
  9  namespace Star {
 11  STAR_EXCEPTION(MovementControllerException, StarException);
 13  STAR_CLASS(MovementController);
 18  struct MovementParameters {
 20    static MovementParameters sensibleDefaults();
 24    MovementParameters(Json const& config = Json());
 28    MovementParameters merge(MovementParameters const& rhs) const;
 30    Json toJson() const;
 32    Maybe<float> mass;
 33    Maybe<float> gravityMultiplier;
 34    Maybe<float> liquidBuoyancy;
 35    Maybe<float> airBuoyancy;
 36    Maybe<float> bounceFactor;
 39    Maybe<bool> stopOnFirstBounce;
 43    Maybe<bool> enableSurfaceSlopeCorrection;
 44    Maybe<float> slopeSlidingFactor;
 45    Maybe<float> maxMovementPerStep;
 46    Maybe<float> maximumCorrection;
 47    Maybe<float> speedLimit;
 48    Maybe<float> discontinuityThreshold;
 50    Maybe<PolyF> collisionPoly;
 52    Maybe<bool> stickyCollision;
 53    Maybe<float> stickyForce;
 55    Maybe<float> airFriction;
 56    Maybe<float> liquidFriction;
 57    Maybe<float> groundFriction;
 59    Maybe<bool> collisionEnabled;
 60    Maybe<bool> frictionEnabled;
 61    Maybe<bool> gravityEnabled;
 63    Maybe<bool> ignorePlatformCollision;
 64    Maybe<float> maximumPlatformCorrection;
 65    Maybe<float> maximumPlatformCorrectionVelocityFactor;
 67    Maybe<StringSet> physicsEffectCategories;
 69    Maybe<int> restDuration;
 70  };
 72  DataStream& operator>>(DataStream& ds, MovementParameters& movementParameters);
 73  DataStream& operator<<(DataStream& ds, MovementParameters const& movementParameters);
 75  class MovementController : public NetElementGroup {
 76  public:
 79    explicit MovementController(MovementParameters const& parameters = MovementParameters());
 81    MovementParameters const& parameters() const;
 84    void applyParameters(MovementParameters const& parameters);
 88    void resetParameters(MovementParameters const& parameters = MovementParameters());
 91    Json storeState() const;
 92    void loadState(Json const& state);
 95    float mass() const;
 98    PolyF const& collisionPoly() const;
 99    void setCollisionPoly(PolyF const& poly);
101    virtual Vec2F position() const;
102    float xPosition() const;
103    float yPosition() const;
105    Vec2F velocity() const;
106    float xVelocity() const;
107    float yVelocity() const;
109    virtual float rotation() const;
112    PolyF collisionBody() const;
116    RectF localBoundBox() const;
119    RectF collisionBoundBox() const;
122    bool isColliding() const;
124    bool isNullColliding() const;
127    bool isCollisionStuck() const;
130    Maybe<float> stickingDirection() const;
134    float liquidPercentage() const;
137    LiquidId liquidId() const;
139    bool onGround() const;
140    bool zeroG() const;
142    bool atWorldLimit(bool bottomOnly = false) const;
144    void setPosition(Vec2F position);
145    void setXPosition(float xPosition);
146    void setYPosition(float yPosition);
148    void translate(Vec2F const& direction);
150    void setVelocity(Vec2F velocity);
151    void setXVelocity(float xVelocity);
152    void setYVelocity(float yVelocity);
154    void addMomentum(Vec2F const& momentum);
156    void setRotation(float angle);
159    void rotate(float rotationRate);
162    void accelerate(Vec2F const& acceleration);
165    void force(Vec2F const& force);
168    void approachVelocity(Vec2F const& targetVelocity, float maxControlForce);
174    void approachVelocityAlongAngle(float angle, float targetVelocity, float maxControlForce, bool positiveOnly = false);
177    void approachXVelocity(float targetXVelocity, float maxControlForce);
178    void approachYVelocity(float targetYVelocity, float maxControlForce);
180    void init(World* world);
181    void uninit();
184    void setTimestep(float dt);
188    void tickMaster(float dt);
192    void tickSlave(float dt);
194    void setIgnorePhysicsEntities(Set<EntityId> ignorePhysicsEntities);
196    void forEachMovingCollision(RectF const& region, function<bool(MovingCollisionId, PhysicsMovingCollision, PolyF, RectF)> callback);
198  protected:
200    void updateForceRegions(float dt);
201    void updateLiquidPercentage();
202    void setOnGround(bool onGround);
205    bool appliedForceRegion() const;
207    Vec2F collisionCorrection() const;
210    Vec2F surfaceSlope() const;
212    Vec2F surfaceVelocity() const;
214    World* world();
216  private:
217    struct CollisionResult {
218      Vec2F movement;
219      Vec2F correction;
220      Maybe<MovingCollisionId> surfaceMovingCollisionId;
221      bool isStuck;
222      bool onGround;
223      Vec2F groundSlope;
224      CollisionKind collisionKind;
225    };
227    struct CollisionSeparation {
228      Vec2F correction;
229      bool solutionFound;
230      Maybe<MovingCollisionId> movingCollisionId;
231      CollisionKind collisionKind;
232    };
234    struct CollisionPoly {
235      PolyF poly;
236      RectF polyBounds;
237      Vec2F sortPosition;
238      Maybe<MovingCollisionId> movingCollisionId;
239      CollisionKind collisionKind;
240      float sortDistance;
241    };
243    static CollisionKind maxOrNullCollision(CollisionKind a, CollisionKind b);
244    static CollisionResult collisionMove(List<CollisionPoly>& collisionPolys, PolyF const& body, Vec2F const& movement,
245        bool ignorePlatforms, bool enableSurfaceSlopeCorrection, float maximumCorrection, float maximumPlatformCorrection, Vec2F sortCenter, float dt);
246    static CollisionSeparation collisionSeparate(List<CollisionPoly>& collisionPolys, PolyF const& poly,
247        bool ignorePlatforms, float maximumPlatformCorrection, Vec2F const& sortCenter, bool upward, float separationTolerance);
249    void updateParameters(MovementParameters parameters);
250    void updatePositionInterpolators();
252    void queryCollisions(RectF const& region);
254    float gravity();
256    MovementParameters m_parameters;
258    World* m_world;
260    Set<EntityId> m_ignorePhysicsEntities;
262    NetElementData<PolyF> m_collisionPoly;
263    NetElementFloat m_mass;
264    NetElementFloat m_xPosition;
265    NetElementFloat m_yPosition;
266    NetElementFloat m_xVelocity;
267    NetElementFloat m_yVelocity;
268    NetElementFloat m_rotation;
270    NetElementBool m_colliding;
271    NetElementBool m_collisionStuck;
272    NetElementBool m_nullColliding;
273    NetElementData<Maybe<float>> m_stickingDirection;
274    NetElementBool m_onGround;
275    NetElementBool m_zeroG;
277    float m_liquidPercentage;
278    LiquidId m_liquidId;
280    NetElementData<Maybe<MovingCollisionId>> m_surfaceMovingCollision;
281    NetElementFloat m_xRelativeSurfaceMovingCollisionPosition;
282    NetElementFloat m_yRelativeSurfaceMovingCollisionPosition;
284    bool m_appliedForceRegion;
285    Vec2F m_collisionCorrection;
286    Vec2F m_surfaceSlope;
287    Vec2F m_surfaceMovingCollisionPosition;
288    Vec2F m_surfaceVelocity;
289    Vec2F m_environmentVelocity;
291    bool m_resting;
292    int m_restTicks;
293    float m_timeStep;
295    List<CollisionPoly> m_workingCollisions;
296    List<PolyF> m_collisionBuffers;
297  };
299  }
```

### game/StarActorMovementController.hpp

```cpp
  8  namespace Star {
 10  STAR_EXCEPTION(ActorMovementControllerException, MovementControllerException);
 12  STAR_CLASS(ActorMovementController);
 13  STAR_CLASS(PathController);
 15  struct ActorJumpProfile {
 16    ActorJumpProfile();
 17    ActorJumpProfile(Json const& config);
 19    Json toJson() const;
 21    ActorJumpProfile merge(ActorJumpProfile const& rhs) const;
 23    Maybe<float> jumpSpeed;
 24    Maybe<float> jumpControlForce;
 25    Maybe<float> jumpInitialPercentage;
 28    Maybe<float> jumpHoldTime;
 31    Maybe<float> jumpTotalHoldTime;
 33    Maybe<bool> multiJump;
 34    Maybe<float> reJumpDelay;
 35    Maybe<bool> autoJump;
 36    Maybe<bool> collisionCancelled;
 37  };
 39  DataStream& operator>>(DataStream& ds, ActorJumpProfile& movementParameters);
 40  DataStream& operator<<(DataStream& ds, ActorJumpProfile const& movementParameters);
 45  struct ActorMovementParameters {
 47    static ActorMovementParameters sensibleDefaults();
 51    explicit ActorMovementParameters(Json const& config = Json());
 53    Json toJson() const;
 57    ActorMovementParameters merge(ActorMovementParameters const& rhs) const;
 59    Maybe<float> mass;
 60    Maybe<float> gravityMultiplier;
 61    Maybe<float> liquidBuoyancy;
 62    Maybe<float> airBuoyancy;
 63    Maybe<float> bounceFactor;
 64    Maybe<bool> stopOnFirstBounce;
 65    Maybe<bool> enableSurfaceSlopeCorrection;
 66    Maybe<float> slopeSlidingFactor;
 67    Maybe<float> maxMovementPerStep;
 68    Maybe<float> maximumCorrection;
 69    Maybe<float> speedLimit;
 71    Maybe<PolyF> standingPoly;
 72    Maybe<PolyF> crouchingPoly;
 74    Maybe<bool> stickyCollision;
 75    Maybe<float> stickyForce;
 77    Maybe<float> walkSpeed;
 78    Maybe<float> runSpeed;
 79    Maybe<float> flySpeed;
 81    Maybe<float> airFriction;
 82    Maybe<float> liquidFriction;
 84    Maybe<float> minimumLiquidPercentage;
 85    Maybe<float> liquidImpedance;
 87    Maybe<float> normalGroundFriction;
 88    Maybe<float> ambulatingGroundFriction;
 90    Maybe<float> groundForce;
 91    Maybe<float> airForce;
 92    Maybe<float> liquidForce;
 94    ActorJumpProfile airJumpProfile;
 95    ActorJumpProfile liquidJumpProfile;
 97    Maybe<float> fallStatusSpeedMin;
 98    Maybe<int> fallThroughSustainFrames;
 99    Maybe<float> maximumPlatformCorrection;
100    Maybe<float> maximumPlatformCorrectionVelocityFactor;
102    Maybe<StringSet> physicsEffectCategories;
104    Maybe<float> groundMovementMinimumSustain;
105    Maybe<float> groundMovementMaximumSustain;
106    Maybe<float> groundMovementCheckDistance;
108    Maybe<bool> collisionEnabled;
109    Maybe<bool> frictionEnabled;
110    Maybe<bool> gravityEnabled;
112    Maybe<float> pathExploreRate;
113  };
115  DataStream& operator>>(DataStream& ds, ActorMovementParameters& movementParameters);
116  DataStream& operator<<(DataStream& ds, ActorMovementParameters const& movementParameters);
123  struct ActorMovementModifiers {
124    explicit ActorMovementModifiers(Json const& config = Json());
126    Json toJson() const;
129    ActorMovementModifiers combine(ActorMovementModifiers const& rhs) const;
131    float groundMovementModifier;
132    float liquidMovementModifier;
133    float speedModifier;
134    float airJumpModifier;
135    float liquidJumpModifier;
137    bool runningSuppressed;
138    bool jumpingSuppressed;
140    bool movementSuppressed;
141    bool facingSuppressed;
142  };
144  DataStream& operator>>(DataStream& ds, ActorMovementModifiers& movementModifiers);
145  DataStream& operator<<(DataStream& ds, ActorMovementModifiers const& movementModifiers);
147  class ActorMovementController : public virtual MovementController {
148  public:
151    explicit ActorMovementController(ActorMovementParameters const& parameters = ActorMovementParameters());
154    ActorMovementParameters const& baseParameters() const;
157    void updateBaseParameters(ActorMovementParameters const& parameters);
161    void resetBaseParameters(ActorMovementParameters const& parameters = ActorMovementParameters());
164    ActorMovementModifiers const& baseModifiers() const;
167    void updateBaseModifiers(ActorMovementModifiers const& modifiers);
170    void resetBaseModifiers(ActorMovementModifiers const& modifiers = ActorMovementModifiers());
174    Json storeState() const;
175    void loadState(Json const& state);
182    void setAnchorState(EntityAnchorState anchorState);
183    void resetAnchorState();
184    Maybe<EntityAnchorState> anchorState() const;
185    EntityAnchorConstPtr entityAnchor() const;
189    Vec2F position() const override;
190    float rotation() const override;
192    bool walking() const;
193    bool running() const;
194    Direction movingDirection() const;
195    Direction facingDirection() const;
196    bool crouching() const;
197    bool flying() const;
198    bool falling() const;
199    bool canJump() const;
200    bool jumping() const;
203    bool groundMovement() const;
204    bool liquidMovement() const;
205    bool pathfinding() const;
209    void controlRotation(float rotationRate);
210    void controlAcceleration(Vec2F const& acceleration);
211    void controlForce(Vec2F const& force);
212    void controlApproachVelocity(Vec2F const& targetVelocity, float maxControlForce);
213    void controlApproachVelocityAlongAngle(float angle, float targetVelocity, float maxControlForce, bool positiveOnly = false);
214    void controlApproachXVelocity(float targetXVelocity, float maxControlForce);
215    void controlApproachYVelocity(float targetYVelocity, float maxControlForce);
220    void controlParameters(ActorMovementParameters const& parameters);
221    void controlModifiers(ActorMovementModifiers const& modifiers);
226    void controlMove(Direction direction, bool run = true);
227    void controlFace(Direction direction);
228    void controlDown();
229    void controlCrouch();
230    void controlJump(bool jumpEvenIfUnable = false);
231    void controlFly(Vec2F const& velocity);
233    Maybe<pair<Vec2F, bool>> pathMove(Vec2F const& pathPosition, bool run = false, Maybe<PlatformerAStar::Parameters> const& parameters = {});
234    Maybe<pair<Vec2F, bool>> controlPathMove(Vec2F const& pathPosition, bool run = false, Maybe<PlatformerAStar::Parameters> const& parameters = {});
237    void setMoveSpeedMultiplier(float multiplier = 1.0f);
240    void clearControls();
244    void tickMaster(float dt);
246    void tickSlave(float dt);
249  private:
250    struct ApproachVelocityCommand {
251      Vec2F targetVelocity;
252      float maxControlForce;
253    };
255    struct ApproachVelocityAlongAngleCommand {
256      float alongAngle;
257      float targetVelocity;
258      float maxControlForce;
259      bool positiveOnly;
260    };
262    void applyMCParameters(ActorMovementParameters const& parameters);
263    void doSetAnchorState(Maybe<EntityAnchorState> anchorState);
265    ActorMovementParameters m_baseParameters;
266    ActorMovementModifiers m_baseModifiers;
270    NetElementBool m_walking;
271    NetElementBool m_running;
272    NetElementEnum<Direction> m_movingDirection;
273    NetElementEnum<Direction> m_facingDirection;
274    NetElementBool m_crouching;
275    NetElementBool m_flying;
276    NetElementBool m_falling;
277    NetElementBool m_canJump;
278    NetElementBool m_jumping;
279    NetElementBool m_groundMovement;
280    NetElementBool m_liquidMovement;
281    NetElementData<Maybe<EntityAnchorState>> m_anchorState;
282    EntityAnchorConstPtr m_entityAnchor;
286    float m_controlRotationRate;
287    Vec2F m_controlAcceleration;
288    Vec2F m_controlForce;
289    List<ApproachVelocityCommand> m_controlApproachVelocities;
290    List<ApproachVelocityAlongAngleCommand> m_controlApproachVelocityAlongAngles;
292    Maybe<Direction> m_controlMove;
293    Maybe<Direction> m_controlFace;
294    bool m_controlRun;
295    bool m_controlCrouch;
296    bool m_controlDown;
297    bool m_controlJump;
298    bool m_controlJumpAnyway;
300    Maybe<Vec2F> m_controlFly;
302    Maybe<pair<Vec2F, bool>> m_controlPathMove;
303    Maybe<pair<Vec2F, bool>> m_pathMoveResult;
304    PathControllerPtr m_pathController;
306    ActorMovementParameters m_controlParameters;
307    ActorMovementModifiers m_controlModifiers;
311    int m_fallThroughSustain;
312    bool m_lastControlJump;
313    bool m_lastControlDown;
314    float m_moveSpeedMultiplier;
316    GameTimer m_reJumpTimer;
317    Maybe<GameTimer> m_jumpHoldTimer;
318    GameTimer m_groundMovementSustainTimer;
321    float m_targetHorizontalAmbulatingVelocity;
322  };
324  class PathController {
325  public:
326    PathController(World* world);
328    PlatformerAStar::Parameters const& parameters();
329    void setParameters(PlatformerAStar::Parameters const& parameters);
330    void reset();
331    bool pathfinding() const;
332    Maybe<Vec2F> targetPosition() const;
333    Maybe<Direction> facing() const;
334    Maybe<PlatformerAStar::Action> curAction() const;
337    Maybe<bool> findPath(ActorMovementController& movementController, Vec2F const& targetPosition);
338    Maybe<bool> move(ActorMovementController& movementController, ActorMovementParameters const& parameters, ActorMovementModifiers const& modifiers, bool run, float dt);
339  private:
340    bool validateEdge(ActorMovementController& movementController, PlatformerAStar::Edge const& edge);
341    bool movingCollision(ActorMovementController& movementController, PolyF const& collisionPoly);
343  private:
344    bool onGround(ActorMovementController const& movementController, Vec2F const& position, CollisionSet const& collisionSet) const;
346    World* m_world;
347    PlatformerAStar::Parameters m_parameters;
349    Maybe<Vec2F> m_startPosition;
350    Maybe<Vec2F> m_targetPosition;
351    PlatformerAStar::PathFinderPtr m_pathFinder;
353    Maybe<Direction> m_controlFace;
355    size_t m_edgeIndex;
356    float m_edgeTimer;
357    Maybe<PlatformerAStar::Path> m_path;
358  };
360  }
```

### game/StarPlatformerAStar.hpp

```cpp
  9  namespace Star {
 10  namespace PlatformerAStar {
 12    STAR_CLASS(PathFinder);
 14    class PathFinder {
 15    public:
 16      PathFinder(World* world,
 17          Vec2F searchFrom,
 18          Vec2F searchTo,
 19          ActorMovementParameters movementParameters,
 20          Parameters searchParameters = Parameters());
 23      PathFinder(PathFinder const& rhs);
 24      PathFinder& operator=(PathFinder const& rhs);
 26      Maybe<bool> explore(Maybe<unsigned> maxExploreNodes = {});
 27      Maybe<Path> const& result() const;
 29    private:
 30      enum class BoundBoxKind { Full, Drop, Stand };
 32      void initAStar();
 34      float heuristicCost(Vec2F const& fromPosition, Vec2F const& toPosition) const;
 35      Edge defaultCostEdge(Action action, Node const& source, Node const& target) const;
 36      void neighbors(Node const& node, List<Edge>& neighbors) const;
 38      void getDropNeighbors(Node const& node, List<Edge>& neighbors) const;
 39      void getWalkingNeighborsInDirection(Node const& node, List<Edge>& neighbors, float direction) const;
 40      void getWalkingNeighbors(Node const& node, List<Edge>& neighbors) const;
 41      void getFallingNeighbors(Node const& node, List<Edge>& neighbors) const;
 42      void getJumpingNeighbors(Node const& node, List<Edge>& neighbors) const;
 43      void getArcNeighbors(Node const& node, List<Edge>& neighbors) const;
 44      void getSwimmingNeighbors(Node const& node, List<Edge>& neighbors) const;
 45      void getFlyingNeighbors(Node const& node, List<Edge>& neighbors) const;
 47      void forEachArcVelocity(float yVelocity, function<void(Vec2F)> func) const;
 48      void forEachArcNeighbor(Node const& node, float yVelocity, function<void(Node, bool)> func) const;
 49      Vec2F acceleration(Vec2F pos) const;
 50      Vec2F simulateArcCollision(Vec2F position, Vec2F velocity, float dt, bool& collidedX, bool& collidedY) const;
 51      void simulateArc(Node const& node, function<void(Node, bool)> func) const;
 53      bool validPosition(Vec2F pos, BoundBoxKind boundKind = BoundBoxKind::Full) const;
 54      bool onGround(Vec2F pos, BoundBoxKind boundKind = BoundBoxKind::Full) const;
 55      bool onSolidGround(Vec2F pos) const;
 56      bool inLiquid(Vec2F pos) const;
 58      RectF boundBox(Vec2F pos, BoundBoxKind boundKind = BoundBoxKind::Full) const;
 61      RectI groundCollisionRect(Vec2F pos, BoundBoxKind boundKind) const;
 64      Vec2I groundNodePosition(Vec2F pos) const;
 66      Vec2F roundToNode(Vec2F pos) const;
 67      float distance(Vec2F a, Vec2F b) const;
 69      World* m_world;
 70      Vec2F m_searchFrom;
 71      Vec2F m_searchTo;
 72      ActorMovementParameters m_movementParams;
 73      Parameters m_searchParams;
 74      Maybe<AStar::Search<Edge, Node>> m_astar;
 75    };
 76  }
 77  }
```

### game/StarPlatformerAStarTypes.hpp

```cpp
  8  namespace Star {
  9  namespace PlatformerAStar {
 11  STAR_CLASS(PathFinder);
 13  struct Node {
 14    Node withVelocity(Vec2F velocity) const;
 16    bool operator<(Node const& other) const;
 18    Vec2F position;
 19    Maybe<Vec2F> velocity;
 20  };
 22  enum class Action { Walk, Jump, Arc, Drop, Swim, Fly, Land };
 23  extern EnumMap<Action> const ActionNames;
 25  struct Edge {
 26    float cost;
 27    Action action;
 28    Vec2F jumpVelocity;
 29    Node source;
 30    Node target;
 31  };
 33  typedef AStar::Path<Edge> Path;
 35  struct Parameters {
 38    Maybe<float> maxDistance;
 42    bool returnBest;
 44    bool mustEndOnGround;
 47    bool enableWalkSpeedJumps;
 50    bool enableVerticalJumpAirControl;
 53    Maybe<float> swimCost;
 55    Maybe<float> jumpCost;
 57    Maybe<float> liquidJumpCost;
 59    Maybe<float> dropCost;
 62    Maybe<RectF> boundBox;
 65    Maybe<RectF> standingBoundBox;
 68    Maybe<RectF> droppingBoundBox;
 72    Maybe<float> smallJumpMultiplier;
 78    Maybe<float> jumpDropXMultiplier;
 81    Maybe<double> maxFScore;
 82    Maybe<unsigned> maxNodesToSearch;
 89    Maybe<float> maxLandingVelocity;
 90  };
 92  bool operator==(Parameters const& lhs, Parameters const& rhs);
 93  bool operator!=(Parameters const& lhs, Parameters const& rhs);
 95  inline bool operator==(Node const& a, Node const& b);
 99  inline std::ostream& operator<<(std::ostream& os, Node const& node);
103  inline std::ostream& operator<<(std::ostream& os, Action action);
107  inline std::ostream& operator<<(std::ostream& os, Edge const& edge);
116  inline bool Node::operator<(Node const& other) const;
122  inline bool operator==(Parameters const& lhs, Parameters const& rhs);
142  inline bool operator!=(Parameters const& lhs, Parameters const& rhs);
146  }
147  }
149  template <> struct fmt::formatter<Star::PlatformerAStar::Node> : ostream_formatter {};
150  template <> struct fmt::formatter<Star::PlatformerAStar::Action> : ostream_formatter {};
151  template <> struct fmt::formatter<Star::PlatformerAStar::Edge> : ostream_formatter {};
```

### core/StarAStar.hpp

```cpp
 12  namespace Star {
 13  namespace AStar {
 15    struct Score {
 16      Score();
 18      double gScore;
 19      double hScore;
 20      double fScore;
 21    };
 29    template <class Edge>
 30    using Path = List<Edge>;
 32    template <class Edge, class Node>
 33    class Search {
 34    public:
 35      typedef function<double(Node, Node)> HeuristicFunction;
 36      typedef function<void(Node, List<Edge>& neighbors)> NeighborFunction;
 37      typedef function<bool(Node)> GoalFunction;
 38      typedef function<bool(Node, Node)> CompareFunction;
 39      typedef function<bool(Edge)> ValidateEndFunction;
 41      Search(HeuristicFunction heuristicCost,
 42          NeighborFunction getAdjacent,
 43          GoalFunction goalReached,
 44          bool returnBestIfFailed = false,
 47          Maybe<ValidateEndFunction> validateEnd = {},
 48          Maybe<double> maxFScore = {},
 49          Maybe<unsigned> maxNodesToSearch = {});
 52      void start(Node startNode, Node goalNode);
 59      Maybe<bool> explore(Maybe<unsigned> maxExploreNodes = {});
 61      Maybe<Path<Edge>> const& result() const;
 65      Maybe<Path<Edge>> const& findPath(Node startNode, Node goalNode);
 67    private:
 68      struct ScoredNode {
 69        bool operator<(ScoredNode const& other) const;
 73        Score score;
 74        Node node;
 75      };
 77      struct NodeMeta {
 78        Score score;
 79        Maybe<Edge> cameFrom;
 80      };
 82      Path<Edge> reconstructPath(Node currentNode);
 84      HeuristicFunction m_heuristicCost;
 85      NeighborFunction m_getAdjacent;
 86      GoalFunction m_goalReached;
 87      bool m_returnBestIfFailed;
 88      Maybe<ValidateEndFunction> m_validateEnd;
 89      Maybe<double> m_maxFScore;
 90      Maybe<unsigned> m_maxNodesToSearch;
 92      Node m_goal;
 93      Map<Node, NodeMeta, std::less<Node>, BlockAllocator<pair<Node const, NodeMeta>, 1024>> m_nodeMeta;
 94      std::priority_queue<ScoredNode> m_openQueue;
 95      Set<Node, std::less<Node>, BlockAllocator<Node, 1024>> m_openSet;
 96      Set<Node, std::less<Node>, BlockAllocator<Node, 1024>> m_closedSet;
 97      Maybe<ScoredNode> m_earlyExploration;
 99      bool m_finished;
100      Maybe<Path<Edge>> m_result;
101    };
```
