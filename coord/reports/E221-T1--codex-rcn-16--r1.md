# E221-T1 · Player, Humanoid, Inventory, items · codex-rcn-16 · r1

Статическая реконструкция OpenStarbound. Ссылки вида `файл:строки` отсчитываются от `OpenStarbound/source/game/`, `../core/` — соседний каталог. Предлагаемые границы и тесты ниже не являются результатами запуска. Deferred обозначает непроверенное поведение или отложенную интеграцию.

## 1. Владельцы состояния и реальные типы

- `Player` совмещает ToolUserEntity, PhysicsEntity, LoungingEntity, интерфейсы чата, осмотра, портрета, эмоций и отображения здоровья. Создаёт NetHumanoid, контроллеры движения, статуса и технологий, инвентарь с обратной ссылкой, журнал и коллекции. `StarPlayer.hpp:52-61`, `StarPlayer.cpp:94-112`.
- `HumanoidIdentity` задаёт внешность, `Humanoid` выбирает кадры, позу и выдаёт Drawable. `PlayerInventory` хранит предметы, валюты и ссылки панели. `ItemBag` — индексированный контейнер ItemPtr. `StarHumanoid.cpp:79-110,307-320,905-908,931-946`, `StarPlayerInventory.cpp:42-95,899-913`, `StarItemBag.cpp:76-98,108-133`.
- `ItemDescriptor` — значение для идентификации и передачи. `Item` — экземпляр с изменяемым количеством, конфигурацией, параметрами, описанием и графикой. `ItemDatabase` связывает имя с типом, конфигом, фабрикой и Lua builder. `StarItemDescriptor.cpp:8-42,89-102`, `StarItem.cpp:11-35,77-90,149-162,290-315`, `StarItemDatabase.cpp:184-215,458-509`.
- Реестр содержит Generic, LiquidItem, MaterialItem, ObjectItem, CurrencyItem, MiningTool, Flashlight, WireTool, BeamMiningTool, HarvestingTool, TillingTool, PaintingBeamTool, Head/Chest/Legs/BackArmor, Consumable, Blueprint, Codex, InspectionTool, InstrumentItem, ThrownItem, UnlockItem, ActiveItem, AugmentItem. Например, `.beamaxe` → BeamMiningTool, `.head` → HeadArmor. Для «ItemArmor» базовый тип ArmorItem, для «ItemConsumable» — ConsumableItem. Отдельных ItemSword, ItemTool и ItemBag в этой таблице нет. **Deferred** — каким именно активом и скриптом реализован конкретный меч. `StarItemDatabase.cpp:34-58,458-509,648-670`, `items/StarArmors.cpp:61-69`, `items/StarConsumableItem.cpp:49-59`.

## 2. Инвентарь

### Адреса, размеры и порядок

| Адрес | Контракт | Источник |
|---|---|---|
| EquipmentSlot, u8 | 0–3 head/chest/legs/back, 4–7 те же с суффиксом Cosmetic, 8–19 cosmetic1…cosmetic12. Первые восемь требуют соответствующий подкласс брони, остальные принимают ArmorItem. Пустое значение разрешено. Константа EquipmentSize=8 не отражает все 20 позиций refreshArmor. | `StarInventoryTypes.hpp:9-31,66-67`, `StarInventoryTypes.cpp:7-28`, `StarPlayerInventory.cpp:25-40`, `StarPlayer.cpp:1399-1413` |
| BagSlot | (String, u8), индексы с 0. Размер каждой сумки из `/player.config:inventory.itemBags.<имя>.size`, форма панели из customBarGroups × customBarIndexes. slotValid проверяет наличие сумки и границу индекса. **Deferred** — числа базового набора активов. В найденном `../../assets/opensb/player.config.patch:15` указан inventoryFilters. | `StarInventoryTypes.hpp:33-40`, `StarPlayerInventory.cpp:42-62,190-199,905-910` |
| SwapSlot, TrashSlot | По одной позиции. JSON адреса — объект с type=swap/trash без location. Для equipment location — строковое имя. Любой иной type — имя сумки, location — индекс. | `StarInventoryTypes.cpp:30-60`, `StarPlayerInventory.cpp:1056-1077` |
| EssentialItem и руки | Отдельно 0 beamaxe, 1 wiretool, 2 painttool, 3 inspectiontool. Выбор панели в JSON — null, строка essential либо числовой индекс u8. Main/off соответствуют primary/secondary, вычисляются по ссылкам. | `StarInventoryTypes.hpp:47-67`, `StarInventoryTypes.cpp:78-100`, `StarPlayerInventory.cpp:735-764` |

Создание сортирует имена по возрастанию priority (0 по умолчанию), затем вставляет в Map. Обход m_bags идёт по ключу std::less<String>, а не по порядку вставки. forEveryItem пропускает null, идёт по equipment, сумкам по ключу и индексу, swap, trash. Essential и валюты не обходятся. `StarPlayerInventory.cpp:42-53,899-913`, `StarPlayerInventory.hpp:218-219`, `../core/StarMap.hpp:97-98`.

Primary выбирает swap, затем выбранный essential либо первую ссылку выбранной пары. Secondary недоступен при swap, двуручном primary, essential или отсутствии выбора. Установка пустой ссылки на предмет сбрасывает её, назначение уже занятой другой рукой позиции может поменять ссылки местами. Secondary запрещает двуручный предмет и может снять двуручный primary. cleanup убирает опустевшие стеки и недействительные ссылки. `StarPlayerInventory.cpp:663-699,735-764,937-969`.

### Операции и остатки

- `Item.setCount(n, overfill=false)` ограничивает maxStack и возвращает избыток. При overfill сохраняет всё. Базовое stackableWith требует совпадения имени и параметров. Перенос равен минимуму свободного места и количества источника, stackWith возвращает true при положительном переносе, включая частичный. consume при недостатке ничего не снимает. take клонирует до min(count,max), при неудаче клонирования пишет предупреждение. `StarItem.hpp:37-42`, `StarItem.cpp:81-149`.
- `ItemBag.setItem` заменяет. putItems кладёт в пустую позицию или достраивает стек и возвращает остаток. takeItems извлекает часть и чистит пустую позицию. swapItems с пустым входом забирает содержимое, иначе по умолчанию пробует объединение, при неудаче обменивает. После полного объединения возвращаемый указатель может указывать на стек с count=0. addItems ищет сначала совместимые стеки, затем первую пустую позицию. stackItems пропускает пустые. `StarItemBag.hpp:66`, `StarItemBag.cpp:108-178,264-304,347-376`.
- `PlayerInventory.stackWith` в пустую подходящую экипировку берёт одну штуку, в прочие позиции переносит стек без вызова фильтра сумки. takeSlot вынимает всё и для swap сбрасывает адрес возврата. exchangeItems проверяет обе стороны, ограничивает вход в экипировку одной штукой и меняет ссылки панели. setItem проверяет тип экипировки без того же ограничения количества, фильтрует сумку, валюту сразу прибавляет. consumeSlot(0) успешен и для пустой позиции. `StarPlayerInventory.cpp:102-188`.
- `addItems` сначала конвертирует валюту, затем автоматически надевает одну подходящую вещь в свободный основной слот. MaterialItem пробует primary. Далее для каждой разрешённой сумки сначала stackItems, затем первая свободная позиция с autoAddToCustomBar, наружу возвращается остаток. itemsCanFit ограничен входным count, для валюты возвращает весь count. CurrencyItem.totalValue = value × count. addCurrency насыщает при переполнении u64 и ограничивает playerMax из /currencies.config, прямое setItem использует +=. `StarPlayerInventory.cpp:149-152,201-283,638-653`, `items/StarCurrency.cpp:38-39`.
- Фильтр берётся из inventoryFilters предмета по имени сумки, затем default, при отсутствии объекта из /player.config:inventoryFilters по той же схеме. Проверки type, tag, category применяются последовательно. Для tagWhitelist достаточно пересечения, tagBlacklist отклоняет любое пересечение. `StarPlayerInventory.cpp:17-23,995-1054`.
- shiftSwap для экипировки меняет одиночный предмет или отделяет один в пустой слот, для trash меняет напрямую, для сумки использует фильтр и swapItems. Сохраняет адрес возврата, пока остаётся предмет. clearSwap пытается вернуть туда, затем head/chest/legs/back, затем по позициям сумок. Успех означает пустой swap. `StarPlayerInventory.cpp:549-605`.

### Подсчёт и дубликаты

`ItemBag.available(d)` возвращает целое число полных комплектов Σcount / d.count. consumeItems по дескриптору сначала планирует по индексам и при нехватке не меняет сумку. hasCountOfItem использует singular, суммирует swap, trash, equipment и сумки. hasItem сравнивает с запрошенным count. Списание идёт в другом порядке — сумки, equipment, swap, trash. takePartial разрешает вернуть положительный минимум, иначе при нехватке возвращается пустой дескриптор. `StarItemBag.cpp:180-216`, `StarPlayerInventory.cpp:285-412`.

itemSummary суммирует по имени. availableItems вызывает normalizeBag, где каждый стек попадает в общий ключ (name,1,{}) и дополнительно при непустых параметрах в точный ключ (name,1,parameters). Два стека x по 2 и 3 с одинаковыми непустыми параметрами дают 5 в каждом ключе. Складывать эти два итога нельзя. `StarPlayerInventory.cpp:414-416,921-935`, `StarItemDatabase.cpp:75-88`.

## 3. ItemDescriptor, экземпляр и каталог

### Значение и кодеки

- Поля String name, uint64_t count, Json parameters и mutable Maybe<size_t> parametersHash. Пустой конструктор даёт пустое имя, 0, {}. Именованный принимает count явно, null параметров заменяет на {}, другой не-объект отвергает. isNull проверяет только пустоту имени, bool инвертирует isNull, isEmpty также проверяет count==0. `StarItemDescriptor.hpp:18-24,64-71`, `StarItemDescriptor.cpp:8-16,77-87`.
- JSON принимает строку имени (1, {}), массив [name,count=1,parameters={}], объект с name либо item, count=1 и parameters либо data либо {}, null означает пустой. В объекте name имеет приоритет над item, parameters над data. Читается getInt, явной проверки отрицательного значения здесь нет. toJson отдаёт null при isNull, иначе объект с name/count/parameters. ostream печатает `[{}, {}, {}]`. `StarItemDescriptor.cpp:18-42,114-122,151-154`.
- Равенство сравнивает тройку, matches игнорирует количество и по умолчанию параметры, exactMatch добавляет параметры. singular меняет count на 1, withCount заменяет, multiply умножает, applyParameters применяет setAll. Первые три переносят поле кэша. parametersHash() лениво считает hash<Json>, но hash<ItemDescriptor> буквально передаёт `v.m_parametersHash` в hashOf без вызова метода. Не считать вычисление хэша параметров гарантированным. `StarItemDescriptor.hpp:47-48`, `StarItemDescriptor.cpp:61-75,89-103,124-131,156-158`.
- DataStream последовательно пишет String, unsigned VLQ count, бинарный Json. При чтении сбрасывает кэш, повторная проверка типа parameters отсутствует. Строка в зависимости от режима имеет VLQ длину или завершающий ноль. VLQ старшими семибитными группами вперёд, бит 128 означает продолжение (128 → 81 00 hex). Json начинает с u8(type+1), объект содержит VLQ размера и пары String/Json. `StarItemDescriptor.cpp:133-149`, `../core/StarDataStream.cpp:193-194,210-214,325-333`, `../core/StarVlqEncoding.hpp:13-24,36-42`, `../core/StarJson.cpp:888-914,917-943`.
- diskStore самого дескриптора заворачивает тройку в текущую версию «Item», loadStore загружает через VersioningDatabase. На уровне БД пустой ItemPtr сохраняется как null. loadItem сбрасывает указатель при null имени, пересоздаёт при несовпадении имени/параметров, иначе обновляет только count на месте. Возвращает флаг изменения. Шаблонный diskLoad с выходным указателем ловит StarException и возвращает false. `StarItemDescriptor.cpp:44-47,105-112`, `StarItemDatabase.cpp:154-171`, `StarItemDatabase.hpp:194-219`.

### Имя, значок и кэш

Идентификатор берётся из config.itemName. Каталог индексирует shortdescription, itemTags, путь и скрипты старения. friendlyName экземпляра возвращает shortdescription (по умолчанию пустая строка), прочитанное через instanceValue → jsonMergeQueryDef(name,def,config,parameters). maxStack и missingIcon зависят от /items/defaultParameters.config. inventoryIcon принимает путь относительно каталога или массив Drawable с разрешением image. secondaryIcon опционален. Основной набор центрируется по общему bounding box и уменьшается до 16 по большей стороне, увеличения нет. `StarItemDatabase.cpp:188-194,576-599`, `StarItem.cpp:11-46,161-178,235-248,290-302`.

itemConfig объединяет asset и customConfig. При builder вызывает Lua build(directory,config,parameters,level,seed) с root и sb, получает config и parameters. itemShared проверяет ключ (полный descriptor,level,seed) под mutex, создаёт вне блокировки, перед вставкой заменяет seed на parameters.seed результата. item идёт напрямую в tryCreateItem. Оба пропускают null descriptor. `StarItemDatabase.cpp:196-215,226-250`.

tryCreateItem раскрывает perfectlygenericitem.genericItemStorage и применяет внешний count. При ошибке и ignoreInvalid=false пробует rebuilder, затем подставляет perfectlygenericitem с исходным JSON без count в genericItemStorage и именем в shortdescription. Для уже generic отдельная ветка. При ignoreInvalid=true исключение пробрасывается. `StarItemDatabase.cpp:514-554`.

### Дословные сообщения явных исключений

| Тип | Строка | Источник |
|---|---|---|
| StarException | `Item parameters not map in ItemDescriptor constructor` | `StarItemDescriptor.cpp:12-15` |
| StarException | `Item name missing.` | `StarItemDescriptor.cpp:24-29` |
| ItemException | `ItemDescriptor spec variant not list, map, string, or null` | `StarItemDescriptor.cpp:36-41` |
| DataStreamException | `Error reading VLQ encoded integer!` | `../core/StarDataStream.cpp:210-214` |
| ItemException | `Unknown item type {}` · `No such item '{}'` | `StarItemDatabase.cpp:509,560` |
| ItemException | `Could not load item asset {}` · `Duplicate item name '{}' found` · `Object drop '{}' shares name with existing item` | `StarItemDatabase.cpp:593-597,634` |
| ItemException | `Invalid inventory slot {}` | `StarPlayerInventory.cpp:1067-1077` |

**Deferred** — тексты вложенных ошибок getString/getObject, индексации и миграции. Сообщение уровня itemData не гарантирует такой же результат внешнего item с восстановлением.

## 4. Использование и урон

- Ввод Player передаёт begin/end primary/alt, затем tick(dt,shifting,moves). ToolUser учитывает подавление, двуручный primary получает оба режима с приоритетом основного, ActivatableItem требует usable. FireableItem проверяет ready и фронт нажатия, устанавливает windup+cooldown, допускает fireOnRelease. `StarPlayer.cpp:1087,1616-1631`, `StarToolUser.cpp:404-429,444-462`, `interfaces/StarFireableItem.cpp:87-116,193-210,254-255`.
- ActiveItem принимает setDamageSources и setItemDamageSources из Lua. Для локальных полигонов и линий применяет поворот руки, отражение при взгляде влево, перенос в handPosition. ToolUser собирает обе руки, при подавлении выдаёт пустой список. Player назначает sourceEntityId и team. Входящий applyDamage вне мира, для мёртвого или администратора даёт пустой список, иначе делегирует StatusController.applyDamageRequest. **Deferred** — формула расчёта урона. `items/StarActiveItem.cpp:167-185,445-450`, `StarToolUser.cpp:503-513`, `StarPlayer.cpp:582-587,611-613,1120-1124`.
- ArmorItem.fire пуст. Броня собирает statusEffects, модификаторы и augment. ArmorWearer при !cosmeticOnly учитывает обычные эффекты первых четырёх и разрешённых statusEffectsInCosmeticSlots, отдельно добавляет cosmeticStatusEffects видимых вещей. `items/StarArmors.cpp:61-69,91,148-166`, `StarArmorWearer.cpp:199-211`.
- ConsumableItem блокируется при count=0, m_consuming или активном запрещающем эффекте. На trigger выбирает случайный набор временных эффектов, добавляет food, при доле 1 выдаёт wellfed, запрашивает эмоцию. Списание одной единицы и recordEvent/useItem происходят через maybeConsume на master при ready либо при uninit. `items/StarConsumableItem.cpp:38-108`.
- MiningTool проверяет Build перед damageTiles, иначе результат Protected. BeamMiningTool передаёт Beamish, tileDamage и harvestLevel. ThrownItem проверяет линию до точки запуска, списывает ammoUsage, создаёт Projectile, задаёт позицию, направление, источник и powerMultiplier, добавляет через World с originConnection. `items/StarTools.cpp:52,91,116,407,441`, `items/StarThrownItem.cpp:32-50`, `StarPlayer.cpp:514`.

## 5. Player и Humanoid

1. При создании базовые параметры движения объединяются с playerMovementParameters гуманоида или конфигом игрока. Категория физики по умолчанию player. init привязывает сущность к World, инструменты к владельцу, движение к миру с игнорированием собственного id, status к игроку и движению, tech к обоим контроллерам. `StarPlayer.cpp:94-106,347-356`.
2. StatusController хранит ресурсы health, energy, energyRegenBlock, food, breath, предоставляет максимумы, доли, блокировку энергии, статы protection, nude, powerMultiplier. Смерть определяется отсутствием положительного health. `StarPlayer.cpp:514-518,1673-1736`.
3. На показанном пути master сохраняет относительную цель через geometry.diff, tickMaster движения, восстанавливает цель, обновляет tech и скрипты, взаимодействие, группы armor/tools и статус живого игрока, затем hunger. Slave интерполирует сеть и вызывает tickSlave движения, tech и статуса. Поворот передаётся Humanoid. `StarPlayer.cpp:979-1018,1064-1073`.
4. refreshItems и refreshArmor пропускают slave. Ссылки рук переходят в ToolUser, 20 предметов с видимостью — в ArmorWearer. Изменение при setupHumanoid может потребовать resetBaseParameters движения. `StarPlayer.cpp:1392-1421`.
5. Identity по умолчанию Humanoid/human/male, hair/male1, emoteDirectives наследуют bodyDirectives. Есть волосы лица, маска, idle и смещения головы/рук, RGBA [51,117,237,255], imagePath. setIdentity пересобирает обычные и отражённые кадры. `StarHumanoid.cpp:79-110,307-320`.
6. Player передаёт позы Idle, Walk, Run, Jump, Fall, Swim, SwimIdle, Duck, Sit, Lay. Таймеры позы, эмоции и танца сбрасываются отдельно при изменении, animate прибавляет dt. Клиент передаёт dynamic target. **Deferred** — точный порядок слоёв, портреты и графический вывод. `StarPlayer.cpp:1927-1980`, `StarHumanoid.cpp:776-805,905-908,931-946`.

## 6. Границы интеграции для Blood

- **Assets и Lua.** Инжектировать каталог конфигов, разрешение путей, метаданные изображений, фабрику видов, builder и RNG. Первыми тестировать на фиксированных данных. **Deferred** — сканирование модов, Lua VM, callbacks владельца, анимационные скрипты и восстановление предметов модов. `StarItemDatabase.cpp:196-215,524-549,576-599`, `items/StarActiveItem.cpp:72,445-450`, `StarPlayer.cpp:356,388-395`.
- **World и роли.** Передавать отдельно EntityMode, isClient, entityId, originConnection, геометрию мира, движение, статус, права строительства, события и фабрику снарядов. Master и isClient проверяются раздельно. **Deferred** — серверная маршрутизация, физика попаданий, клиентские эффекты и рендер. `StarPlayer.cpp:347-364,388-398,1064-1071`, `items/StarTools.cpp:91`, `items/StarThrownItem.cpp:35-47`.
- **Диск.** Инжектировать VersioningDatabase и ItemDatabase. Игрок сохраняет uuid, modeType, identity, team, inventory, movementController, techController, statusController и другие разделы. PlayerStorage сравнивает с кэшем по UUID и пишет изменённое через EntityFactory/VersionedJson в .player. **Deferred** — файловая система и полные миграции Player. `StarPlayer.cpp:249-256,2612-2636`, `StarPlayerStorage.cpp:42-46,159-178`.
- **Снимок инвентаря.** itemBags, swapSlot, trashSlot, currencies, customBarGroup, customBar как группы пар nullable-адресов, selectedActionBar, beamAxe, wireTool, paintTool, inspectionTool, ключи <имя>Slot, equipmentVisibilityMask (по умолчанию 0xFFFFFFFF). Пустые дополнительные cosmetic можно пропустить. При загрузке сохраняется объект сумки, уменьшение повторно размещает снятые с конца предметы, остаток и содержимое неизвестных сумок идут в overflow. Неверные ссылки на сумки очищаются. `StarPlayerInventory.cpp:797-856,858-897`, `StarItemBag.cpp:44-55`.
- **Сеть.** Отдельные кодеки. ItemBag пишет VLQ ёмкости, VLQ длины префикса до последнего занятого включительно, затем дескрипторы с промежуточными пустотами. PlayerInventory регистрирует net elements в порядке equipment (дополнительные с версии 9), bag slots, swap, trash, currencies, группа, панель, выбор, essential. Перед записью cleanup и itemSafeDescriptor, при pullUpdated — loadItem. Для привязанного !isMaster и !rules.isAdmin() полная запись и дельта делегируются blankInventory. Инжектировать правила совместимости, версию и роль. **Deferred** — байтовые дельты, старый канал брони <9 и транспорт. `StarItemBag.cpp:319-345`, `StarPlayerInventory.cpp:64-92,980-993,1103-1127,1143-1166`, `StarPlayer.cpp:185-192,1403-1411`.

## 7. Предлагаемые волны и критерии приёмки

| Волна | Результат и проверка | Опора |
|---|---|---|
| E221a | Descriptor и адреса. Четыре JSON формы, legacy-поля, null против именованного нуля, точные ошибки, VLQ 127/128, round-trip слотов. | `StarItemDescriptor.cpp:8-42,77-102,133-149`, `StarInventoryTypes.cpp:30-60` |
| E221b | Item и минимальный каталог с подставным builder. Разные параметры, лимит, остаток, смена seed, сохранение экземпляра при смене count. | `StarItem.cpp:81-149`, `StarItemDatabase.cpp:226-250`, `StarItemDatabase.hpp:194-209` |
| E221c | ItemBag, normalizeBag и кодек. Проверить частичный swap, нехватку без изменений, дубликаты, пропуски и хвост. | `StarItemBag.cpp:147-216,319-345`, `StarItemDatabase.cpp:75-88` |
| E221d | PlayerInventory, фильтры, экипировка, валюты, панель. Проверить обратный priority, swap поверх двух рук, насыщение и порядок списания. | `StarPlayerInventory.cpp:201-255,309-400,638-699,735-764` |
| E221e | Снимки и загрузка. Проверить исчезнувшую сумку, уменьшение, overflow, битовую маску и устаревшие ссылки. | `StarPlayerInventory.cpp:797-897` |
| E221f | Identity, позы, Player с контроллерами и ArmorWearer. Проверить порядок master/slave, независимость таймеров, косметику и пересчёт движения. | `StarHumanoid.cpp:776-805`, `StarPlayer.cpp:979-1008,1064-1071,1392-1421` |
| E221g | ToolUser, Fireable, расходники, инструмент, бросок и DamageSource. Проверить единичное списание при uninit, запрет Build, препятствие перед снарядом. | `items/StarConsumableItem.cpp:38-108`, `items/StarTools.cpp:91`, `items/StarThrownItem.cpp:32-50` |
| E221h | Подключить реальные Assets/Lua, World, версии сети и PlayerStorage по готовности. Сравнить снимки, master/slave и видимость для admin при версиях до и после 9. | `StarItemDatabase.cpp:196-215`, `StarPlayerInventory.cpp:64-92,980-993`, `StarPlayerStorage.cpp:159-178` |

## 8. Риски и открытые вопросы

До решения о совместимости выделить следующие случаи в отдельные сравнительные тесты. Это наблюдения по коду, фактическое поведение конкретной сборки **Deferred**.

1. При exactMatch=true предварительная оценка сумок вызывает available(one) с default=false, фактическое списание передаёт exactMatch. Проверить две сумки с одноимёнными предметами разных параметров. При отказе есть starAssert(res), затем вычитается запланированная величина. `StarPlayerInventory.cpp:315-318,342-349`, `StarItemBag.hpp:78`, `StarItemBag.cpp:180-205`.
2. Если одинаковые вещи надеты в двух местах, в цикле берётся min(count, quantity), хотя уменьшается leftoverQuantity. Запрос одной вещи может затронуть обе. В exchangeItems перед проверкой допустимости пустого места вызывается count() у встречного указателя. Решение о воспроизведении дефекта или безопасном отклонении — **Deferred**. `StarPlayerInventory.cpp:25-29,130-145,352-367`.
3. available делит на descriptor.count() без проверки нуля. BagSlot ограничен u8 при size_t размере сумки. Для overfill выражение maxStack-count в stackTransfer может переполниться. **Deferred** — граничные входы и контракт ошибок Blood. `StarItemBag.cpp:208-215,347-355`, `StarInventoryTypes.hpp:33`, `StarPlayerInventory.cpp:49-52`, `StarItem.cpp:81-86`.
4. Указатели на стеки разделяются, itemShared возвращает тот же экземпляр. Проверить отсутствие непреднамеренного общего владения между независимыми слотами и корректность ссылок после перестановки. Для hash проверить равные дескрипторы после чтения и преобразований. `StarItemDatabase.cpp:226-250`, `StarItemBag.cpp:108-132`, `StarPlayerInventory.cpp:143-145`, `StarItemDescriptor.cpp:124-139,156-158`.
