# E226-T1 · Контракт окна, ввода и GPU для BloodBound

codex-rcn-18 · r1 · 27.12.2026 · Статическая сверка. Пути от OpenStarbound/source, для main.blood — от BloodBound. Далее S обозначает application/StarMainApplication_sdl.cpp, C — client/StarClientApplication.cpp. Диапазоны включительные.

**Выбор для первой реализации** — SDL3 + OpenGL. Листинг не выявил отдельных StarWindow*, StarApplicationSDL* или самостоятельного Win32-цикла. Сборка включает общий S и StarRenderer_opengl.cpp (application/CMakeLists.txt:23-30, application/StarMainApplication_sdl.cpp:1-21). Windows меняет вход и отдельные операции. Собственный Win32/WGL — Deferred, его поведение пришлось бы определять отдельно.

## 1. Владение, порядок вызовов и ошибки

- Application хранит переданные контроллер и Renderer. Переопределения applicationInit/renderInit должны вызвать базовые методы. renderInit допускает повтор после пересоздания. Базовые update/render/windowChanged/processInput/shutdown пусты, framesSkipped возвращает 0. В цикле S этот метод не участвует (application/StarApplication.hpp:19-71, application/StarApplication.cpp:15-40, application/StarMainApplication_sdl.cpp:706-777).
- SdlPlatform владеет приложением, окном, GL, аудио, устройствами, курсорами, рендерером и сервисами. Вложенный Controller держит указатель на родителя. Исходно Normal, 800×600, Starbound, VSync и аппаратный видимый курсор включены, текст, звук и quit выключены, scale 1, update 60 Гц, окна измерения 1 с, maxFrameSkip 5, обе измеренные частоты 0 (application/StarMainApplication_sdl.cpp:800-802,1067-1072,1308-1359, application/StarApplicationController.hpp:15-52).

### От входа до выхода

1. Клиент использует STAR_MAIN_APPLICATION. argv[0] идёт сервисам как путь, все аргументы с префиксом +platform извлекаются отдельно. Метаданные → SDL_Init(0) → смена рабочего каталога при наличии basePath → обработчики interrupt/fatal → startup остатка argv (client/StarClientApplication.cpp:1429, application/StarMainApplication.hpp:7-35, application/StarMainApplication_sdl.cpp:441-479).
2. VIDEO → GAMEPAD → AUDIO → включить joystick events → создать PcPlatformServices → создать изменяемое OPENGL-окно, вне macOS также HIGH_PIXEL_DENSITY и запрос scale (application/StarMainApplication_sdl.cpp:481-520). После платформенной настройки иконки пробовать forward-compatible core последовательно 4.6, 4.5, 4.4, 4.3, 4.2, 4.1, 4.0, 3.3, 3.2, 3.1 до первого успеха. Show → Raise → GetWindowSize → первый Swap → VSync → StopTextInput (application/StarMainApplication_sdl.cpp:522-605).
3. Открыть playback, при успехе resume. Создать OpenGlRenderer и передать фактический размер. TTL курсоров 30000. Создать ImGui, ConfigNavCaptureKeyboard=false, тёмный стиль, масштаб основного дисплея, адаптеры SDL3/OpenGL3 (application/StarMainApplication_sdl.cpp:607-644). Только затем applicationInit(controller) → renderInit(renderer) → reset обоих тикеров. Синхронный windowChanged возможен **до renderInit** из applicationInit (application/StarMainApplication_sdl.cpp:706-717,877-883,931-944, client/StarClientApplication.cpp:197-222).
4. Кадр — отметить текущий курсор и очистить кэш → опустошить SDL-очередь → передать весь список processInput по порядку → services.update → показать курсор при visible или overlayActive, иначе скрыть → NewFrame обоих адаптеров ImGui (application/StarMainApplication_sdl.cpp:701-738,1074-1105,1161-1166).
5. N = min(max(round(ticksBehind), 1), maxFrameSkip + 1). Перед каждым update вызвать ImGui::NewFrame, со второго предварительно EndFrame. После каждого update обновить updateRate через tick. Затем ровно один startFrame → render → finishFrame → ImGui::Render и RenderDrawData → Swap → renderTicker.tick. Только теперь проверить quitRequested и interruptCaught. При выходе пропустить сон, иначе sleepPrecise(round(spareTime × 1000)) только для положительного результата (application/StarMainApplication_sdl.cpp:739-777).
6. Нормальный выход — shutdown, исключение std::exception из него логируется. Затем закрытие playback, очистка контроллеров, сброс курсора и кэша, освобождение приложения. Деструктор снова пытается закрыть playback при ненулевом stream, закрывает запись, сбрасывает renderer, завершает ImGui GL → SDL → context, уничтожает GL → окно → SDL_Quit. runMainApplication возвращает 0 (application/StarMainApplication_sdl.cpp:783-797,646-664,1362-1375).
7. **Расхождение**. Заголовок обещает shutdown даже при исключении (application/StarApplication.hpp:62-64). В run исключение приводит к fatalException, при ошибке конструктора — к внешнему catch. На Windows fatalException/fatalError логируют, показывают MessageBoxW с заголовком `Error` и вызывают abort. Поэтому shutdown после fatal и формальный return 1 не гарантированы (application/StarMainApplication_sdl.cpp:778-787,1362-1375, core/StarException_windows.cpp:243-266). В headless фиксировать терминальное событие Fatal.

### Дословные шаблоны в границах хоста

| Участок | Строки с исходными плейсхолдерами |
|---|---|
| application/StarMainApplication_sdl.cpp:464-478,485-498, исключения | `Couldn't initialize SDL: {}` · `Application threw exception during startup` · `Couldn't initialize SDL Video: {}` · `Couldn't initialize SDL Controller: {}` · `Couldn't initialize SDL Audio: {}` |
| application/StarMainApplication_sdl.cpp:509-516,581-592, исключения | `Application: Could not create SDL Window: {}` · `Application: Could not create OpenGL context: {}` |
| application/StarRenderer_opengl.cpp:106-109, application/StarPlatformServices_pc.cpp:166-174 | `Could not initialize GLEW: {}` · `Unrecognized PC platform services command line argument '{}'` |
| application/StarMainApplication_sdl.cpp:553,619-624,681-688, продолжение работы | `Could not create SDL surface for icon '{}': {}` · `Application: Could not open audio device, no sound available!` · `Failed to open audio input device: {}` |
| application/StarMainApplication_sdl.cpp:870-885,945-947, предупреждения и ошибки без throw | `Failed to set resolution {}, {}` · `Unable to set requested display resolution {}, {}` · `Couldn't get window display mode!` · `Couldn't get desktop display mode!` |
| application/StarMainApplication_sdl.cpp:778-788,1370-1374 | `Application: exception thrown!` · `Application: threw exception during shutdown: {}` · `Unknown Exception` |

## 2. Минимальный интерфейс хоста

Ниже группы операций для адаптера Blood. Сигнатуры контроллера в application/StarApplicationController.hpp:24-83. Операции GL создания и показа описаны в §1.

### Окно и время

- Запрашивать flags для isFocused (INPUT_FOCUS), хранить и устанавливать title. Менять target, track window, maxFrameSkip. Предоставлять updateRate, renderFps и displayScale, quit лишь ставит флаг. Для VSync при включении попытка интервала −1, при отказе 1, выключение 0. Повтор того же значения через Controller ничего не делает (application/StarMainApplication_sdl.cpp:836-852,958-967,1031-1041,1067-1069,1177-1190).
- Fullscreen при изменении режима или размера ищет ближайший режим текущего дисплея с частотой 0 и high density=true. После успешной установки режима снимает прежний fullscreen, возвращает рамку или восстанавливает maximized, затем включает fullscreen. Даже после предупреждения запрашивает фактический fullscreen mode. При наличии результата записывает размер, вызывает setScreenSize и windowChanged (application/StarMainApplication_sdl.cpp:854-887).
- Normal снимает предыдущий режим, возвращает рамку, меняет размер, центрирует, сохраняет режим и размер. Maximized после выхода из fullscreen/безрамочного вызывает Restore и Maximize. Оба ждут событий для уведомления. Borderless снимает fullscreen/maximized, убирает рамку и сразу меняет mode. Если desktop mode получен, ставит (0,0), размер рабочего стола, setScreenSize и windowChanged. При отказе mode уже изменён. Одинаковые запросы пропускаются (application/StarMainApplication_sdl.cpp:889-949).
- Монотонное время в секундах для tick, миллисекунды для сна. rate оценивается на копии. ticksBehind=(target−rate)×window, spareTime=−ticksBehind/target. reset подходчика при том же окне ничего не меняет. Изменённое окно заполняется tick(target×window) с unsigned count. Windows до остатка 10 мс спит остаток минус 10, затем половину целыми при остатке ≥2, иначе Sleep(0), каждый раз перечитывая часы. Unix использует usleep в микросекундах (core/StarTickRateMonitor.cpp:14-42,48-84, core/StarThread.hpp:27, core/StarThread_windows.cpp:376-392, core/StarThread_unix.cpp:245-258).

### Очередь и ввод

SDL_PollEvent → SDL_ConvertEventToRenderCoordinates(SDL_GetRenderer(window), event) → ImGui_ImplSDL3_ProcessEvent → фильтрация. Изменения окна происходят прямо при опросе. InputEvent накапливаются до конца опроса. Quit ставит флаг и не прерывает очередь (application/StarMainApplication_sdl.cpp:1074-1083,1156-1166,724-725).

| Вход | Результат | Источник |
|---|---|---|
| MAXIMIZED / RESTORED | Считать flags с приоритетом Maximized > Fullscreen > Borderless > Normal, сообщить текущий размер. RESIZED и PIXEL_SIZE_CHANGED оба берут data1/2, затем renderer.setScreenSize → windowChanged. DISPLAY_SCALE_CHANGED вне macOS обновляет только scale | application/StarMainApplication_sdl.cpp:1083-1105 |
| KeyDown / Up | Сначала keycode, затем fallback scancode, оба неизвестны — пропуск. Down без repeat и только если !(WantCaptureKeyboard && WantTextInput), mods прямым cast uint16. Up без фильтров, только key. TEXT_INPUT передаёт строку при !WantTextInput | application/StarMainApplication_sdl.cpp:112-113,157-158,256-261,385-390,1106-1121 |
| Мышь | move всегда, (dx,−dy), (x,H−y). Обе кнопочные фазы и колесо только при !WantCaptureMouse, та же инверсия позиции. Left/Middle/Right/X1 → первые четыре, остальное FifthButton. wheel.y<0 → Down, иначе Up, координаты mouse_x/y | application/StarMainApplication_sdl.cpp:392-400,1122-1134 |
| Геймпад | which → uint32, оси L/R X/Y и триггеры, значение /32768.0f. South/East/West/North → A/B/X/Y, paddle R1/L1/R2/L2 → 1/2/3/4. Неизвестные кнопки и оси передаются как 255. Added открывает и заменяет запись по id, Removed удаляет существующую, владелец закрывает handle. Событий InputEvent для подключения нет | application/StarMainApplication_sdl.cpp:402-439,1135-1155,1324-1325, core/StarInputEvent.hpp:193-229 |

- Курсор — Show/Hide, WarpMouseInWindow без инверсии. При выключенном hardware, нулевом scale, стороне >128 или площади >128² вернуть default при наличии, visible=false, результат false. Иначе ключ (scale,offset,id), FlipY, при масштабировании border → nearest → crop, обнулить RGB прозрачных, создать surface и color cursor с hotspot=offset×scale, установить, visible=true (application/StarMainApplication_sdl.cpp:969-983,1192-1254,1327-1340).
- Текст — Start/StopTextInput только при переходе. Для новой пары (RectI, позиция) передать (xmin,H−ymax,width,height) и позицию, сброс NULL,0. Повтор пары пропускается даже если изменилась высота (application/StarMainApplication_sdl.cpp:985-1010).
- Буфер — HasClipboardText, GetClipboardText с SDL_free, null и пустая строка → None, SetClipboardText UTF-8. Для произвольных MIME хранить карту до cleanup, по запросу отдавать указатель и длину, промах NULL,0. При отказе регистрации очистить сразу (application/StarMainApplication_sdl.cpp:804-834,1256-1275).

## 3. Платформенные различия

- Windows — WinMain, GetCommandLineW и CommandLineToArgvW, преобразование широких аргументов, консоль при отладчике, SetThreadStackGuarantee(131072). Остальные системы — main(argc,argv). Далее общий runMainApplication (application/StarMainApplication.hpp:11-37, application/StarMainApplication_sdl.cpp:1362-1375).
- Windows borderlessWorkaround у Controller исходно false, клиент читает конфиг с fallback true. Из SDL properties берётся HWND, SetWindowLongPtr задаёт GWL_STYLE=WS_OVERLAPPED и GWL_EXSTYLE=WS_EX_APPWINDOW, SetWindowPos с HWND_TOP и SWP_FRAMECHANGED | SWP_NOOWNERZORDER | SWP_SHOWWINDOW перед общей SDL-установкой (application/StarMainApplication_sdl.cpp:931-956, client/StarClientApplication.cpp:211-213).
- Windows для файла и изображения открывает clipboard с HWND, очищает, выполняет задачу, закрывает. Файл — CF_HDROP, DROPFILES с fWide и двумя завершающими нулями. Изображение — опциональный файл, зарегистрированный PNG, затем CF_DIBV5 с BITMAPV5HEADER, 32 бита и обменом R/B. GlobalAlloc(GMEM_MOVEABLE), GlobalLock, копирование, GlobalUnlock, SetClipboardData. Возврат обёртки отражает успешное открытие, результаты отдельных записей игнорируются. Вне Windows файл даёт false, картинка требует png и перемещает байты в image/png (application/StarMainApplication_sdl.cpp:25-110,1277-1306).
- Linux — Wayland scale hint, .icon/openstarbound.png с FlipY, возможное копирование в XDG icons, audio icon hint. macOS пропускает HIGH_PIXEL_DENSITY и запросы window display scale (application/StarMainApplication_sdl.cpp:481-483,510-520,522-579,1101-1105). Реальная проверка этих путей — Deferred.

## 4. Headless и уже перенесённое

По поиску в main.blood отдельного SdlPlatform, WindowMode или OpenGL-хоста не обнаружено. Существующие блоки оставить единым источником для следующих операций.

| Переиспользовать | Граница |
|---|---|
| main.blood:40077-40102,40142-40157 и core/StarInputEvent.hpp:232-292 | InputEv и inev_* уже кодируют 0/1 key, 2 text, 3 move, 4/5 mouse button, 6 wheel, 7 axis, 8/9 controller button. Добавить только преобразование сырого события и фильтры |
| main.blood:40811-40844,42619-42628 | TickmMon, TickmAp, tickm_ap_ticks_behind, tickm_ap_spare_time и thr_sleep_precise_plan. Для чтения rate не записывать копию обратно. Deferred для дробного target×window — Blood передаёт f64, C++ принимает unsigned (core/StarTickRateMonitor.cpp:48-52,67-68) |
| main.blood:4011-4016,31131-31139,31470-31481 | Уже есть Y-up layout и разбор виджетов. Слой окна заканчивается на уведомлении и InputEv |

**Предложение**. Передавать шагу кадра состояние из application/StarMainApplication_sdl.cpp:1310-1359, последовательность сырых событий с результатами опроса flags, scale, масками ImGui на момент события, показания часов и результаты вызовов драйвера. Возвращать новое состояние, список InputEv и единый упорядоченный журнал вызовов, включая синхронные windowChanged, swap и сон (application/StarMainApplication_sdl.cpp:719-777,1074-1166). Для дескрипторов достаточно идентификаторов и журнала открытия/закрытия. Проверяем выбор режима, GL-проб, VSync, маршрутизацию, счётчики, фатальные и мягкие ошибки. **Deferred** — фактическая доступность профиля, пиксели, DPI, реальные раскладки/IME, фокус, точность сна, владение буфером ОС, устройства и конкурентность callback. Для этих проверок нужны интеграционные запуски (application/StarMainApplication_sdl.cpp:581-624,985-1010,1074-1082,1256-1306).

## 5. Что инжектировать

- **Renderer**. Отдельный адаптер кадра setScreenSize/startFrame/finishFrame и передаваемый приложению Renderer. Первые три метода объявлены у OpenGlRenderer (application/StarRenderer_opengl.hpp:26,61-64). Реальный конструктор принимает GLEW_OK либо GLEW_ERROR_NO_GLX_DISPLAY, настраивает blending, белую текстуру и внутренний эффект. Размер меняет viewport, uniform и зависимые framebuffer. Начало кадра очищает буферы, конец сбрасывает immediate primitives и обслуживает атласы (application/StarRenderer_opengl.cpp:106-131,805-881). GL-ресурсы, эффекты и ImGui draw — Deferred.
- **Root/Assets**. Для теста передать параметры и callbacks приложения. ClientApplication создаёт Root через RootLoader в startup. Приоритет конфигурации Fullscreen > Borderless > Maximized > Normal. updateRate по умолчанию 1/GlobalTimestep. loadMods до загрузок assets. Из /client.config берутся windowTitle, maxFrameSkip, updateTrackWindow. Клиент отвечает за renderReload и сохранение параметров при windowChanged, включая windowedResolution только в Normal (client/StarClientApplication.cpp:163-171,197-242,266-268,277-295,314-333). Реальные моды, GUI и загрузки — Deferred.
- **Audio**. Передать результат открытия и callback. Playback S16, 44100, 2 канала, при выключенном звуке занулить len байт, иначе getAudioData получает len/4 кадров в другом потоке. enable/disable возобновляет/приостанавливает устройство. Запись закрывает прежний вход, использует заданные deviceId/freq/channels и callback в байтах, повторный close возвращает false (application/StarMainApplication_sdl.cpp:607-624,667-699,1012-1029,1168-1175, application/StarApplication.hpp:58-60). Mixer, Voice и реальные потоки — Deferred (client/StarClientApplication.cpp:240-247).
- **Network/PC**. Заглушка update/overlayActive и необязательные statistics/P2P/UGC/desktop. Фабрика создаёт объект сервисов, при доступном Steam или Discord включает P2P и разбирает +platform:connect:, иначе этот цикл пропущен. Steam callbacks в update. Disconnect клиента, остановка и join сервера принадлежат клиентскому shutdown (application/StarPlatformServices_pc.cpp:151-196,199-223, application/StarMainApplication_sdl.cpp:1043-1065, client/StarClientApplication.cpp:173-195). Сеть и SDK — Deferred.

## 6. Векторы для будущих тестов Blood

Ожидания выведены из исходников, тесты не запускались. Для очереди координаты заданы после SDL-конвертации.

| Стимул | Ожидание | Основание |
|---|---|---|
| argv=[exe,a,+platformX,b], P2P нет | startup([a,b]), сервисы получают exe и [+platformX] | application/StarMainApplication_sdl.cpp:446-457,474-476,505, application/StarPlatformServices_pc.cpp:156-177 |
| GL отказ 4.6, успех 4.5, adaptive отказ | две попытки, первый swap, интервалы [−1,1]. Повтор true без вызова, false добавляет 0 | application/StarMainApplication_sdl.cpp:581-605,958-963,1177-1190 |
| H=600, move(10,20,3,−4), resize(900,700), wheel(y=0,mouse_y=20), quit, keyUp A | Сначала setScreenSize и windowChanged. Затем kind [3,6,1], move=(3,4), pos=(10,580), Up при y=680. Ещё один кадр и swap, без сна | application/StarMainApplication_sdl.cpp:724-776,1096-1099,1114-1134,1156-1166 |
| Down keycode Return и scancode A, captureKeyboard=true, wantText=false | Return. Неизвестный keycode → A. Оба неизвестны или repeat → нет Down. При обоих флагах true нет Down и текста, Up A проходит | application/StarMainApplication_sdl.cpp:117,256-261,385-390,1106-1121 |
| captureMouse=true, motion, X1 down/up, wheel −1 | Только motion. Без capture X1 → FourthButton, неизвестная → FifthButton, wheel → Down | application/StarMainApplication_sdl.cpp:392-400,1122-1134 |
| id=7, axis −32768/0/32767, неизвестная кнопка, два удаления после успешного add | −1/0/0.999969482421875, button=255, одно закрытие, нет InputEv удаления | application/StarMainApplication_sdl.cpp:402-412,437,1135-1155, core/StarInputEvent.hpp:206-229 |
| behind=−2, 2.6, 60 при skip=5 | 1, 3, 6 update соответственно, один render каждый раз. При skip=0 всегда один. spareTime=0.0016 → сон 2 мс, 0.0004 → нет | application/StarMainApplication_sdl.cpp:739-776 |
| H=600, rect=(10,20)..(40,60), caret=2, повтор, сброс | (10,540,30,40),2 один раз, затем NULL,0. Warp(10,20) остаётся (10,20) | application/StarMainApplication_sdl.cpp:973-975,996-1009 |
| Borderless без desktop mode, повтор Borderless | mode уже Borderless, размер прежний, одна ошибка, нет windowChanged и повторного запроса | application/StarMainApplication_sdl.cpp:921-949 |
| Курсор 64×64 scale=2, затем 65×64 scale=2 | Первый проходит проверку размера, второй даёт false и visible=false | application/StarMainApplication_sdl.cpp:1192-1203,1252-1254 |
| HasClipboardText=true, Get вернул пустую строку. MIME registration=false | None с SDL_free. Карта очищается сразу | application/StarMainApplication_sdl.cpp:804-817,1256-1275 |
| Отказ SDL_INIT_AUDIO против отказа открытия playback | Первый Fatal до создания окна, второй логирует и продолжает до renderer. При выключенном звуке 8 байт нулей, при включённом callback на 2 кадра | application/StarMainApplication_sdl.cpp:496-498,607-627,1168-1175 |

## 7. Риски и волны

- **Deferred — DPI и координаты**. Используются GetWindowSize, затем два типа resize с общим полем размера. Результат ConvertEventToRenderCoordinates не проверяется, в последовательности создания виден GL context. Проверить на реальном SDL, что возвращает SDL_GetRenderer и какой размер применить при переносе окна между дисплеями (application/StarMainApplication_sdl.cpp:581-605,626-627,1079-1081,1096-1104).
- **Deferred — владение и ошибки**. Закрытие playback встречается дважды, в run без проверки открытия. У Windows setClipboardImage параметр png допускает null по интерфейсу, реализация разыменовывает его. При отсутствии сервисов и скрытом курсоре возможен вызов overlayActive через пустой указатель. Предложение — однократное освобождение, явная политика отсутствующих данных и заглушка сервисов (application/StarMainApplication_sdl.cpp:646-651,727-733,790-796,1012-1021,1277-1285, application/StarApplicationController.hpp:61-66).
- **Deferred — восстановление**. Для пересоздания рендерера заголовок предусматривает renderInit, но в изученном цикле нет такой ветки. Не обещать восстановление контекста до проверки отдельного сценария (application/StarApplication.hpp:37-40, application/StarMainApplication_sdl.cpp:706-777).

| Волна | Проверяемый результат |
|---|---|
| 1 | Состояние окна, переходы и очередь поверх InputEv. Пройти сценарии фильтрации и порядка уведомлений из §6 (application/StarMainApplication_sdl.cpp:854-949,1074-1166) |
| 2 | Цикл с подставными часами, renderer, сервисами и аудио. Сравнить журнал первого и последнего кадров, отказы и shutdown (application/StarMainApplication_sdl.cpp:607-664,706-797) |
| 3 | SDL3/OpenGL на Windows. Создать, показать, изменить размер, переключить VSync и режимы, проверить ввод, текстовый буфер и закрытие на реальном окне (application/StarMainApplication_sdl.cpp:509-520,581-605,804-823,958-1010) |
| 4 | Отдельно проверить HWND workaround, форматы буфера, устройства, DPI и интеграцию клиента. Решение о собственном Win32-пути оставить Deferred до результатов этих проверок (application/StarMainApplication_sdl.cpp:25-110,931-956,1277-1306, client/StarClientApplication.cpp:197-247) |
