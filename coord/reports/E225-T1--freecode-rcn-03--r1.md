# E225-T1 · Headless render/UI pipeline: rendering/, painter-цикл, шрифтовые метрики, layout

freecode-rcn-03 · r1 · 27.12.2026 · recon-only: `OpenStarbound/source` только читался, изменён только этот файл

**Сокращения.** `src/` = `OpenStarbound/source/`; `assets/` = `OpenStarbound/assets/`; `blood/` = `BloodBound/main.blood`. Все ссылки `файл:строки` даны относительно `src/`, если не указано иное; ссылки на `blood/` — относительно `D:\Projects\BloodStarBound\BloodBound\`. Пути ассетов `/interface.config:*`, `/rendering.config:*` — виртуальные ключи `Assets`, а не файлы репозитория.

**Границы.** E225 — headless-контракт: структуры команд рендера, painter-цикл, текстовые метрики и вёрстка, glyph/asset-кэши, `Drawable → RenderPrimitive`, модель `Widget/Pane/GuiContext` (render/event/layout/focus) без GPU. GPU/window/OpenGL (реализация `Renderer`, шейдеры, `opengl.config`, SDL) — E226 (`E226-T1--codex-rcn-18--r1.md`). Звук — E227. Конкретные экраны (`frontend/StarMainInterface.cpp` и пр.) — E228. Всё, что не читалось или не подтверждено строками, помечено **Deferred**.

---

## 0. Резюме

- Painter-цикл GUI — это список `RenderPrimitive` (`Variant<RenderTriangle, RenderQuad, RenderPoly>`), который наполняется через `Renderer::immediatePrimitives()` из `GuiContext`/`TextPainter`/`DrawablePainter`; scissor — отдельное глобальное состояние `Renderer::setScissorRect`; `flush()`/`render()` завершают кадр (`application/StarRenderer.hpp:90,125-169`).
- Текст: `TextPainter` (упаковка строк, выравнивание, shadow, директивы) → `FontTextureGroup` (кэш глифов по `{char, size, directives.hash(), Font*}`) → `Font` (FreeType: метрики, растеризация в BGRA32) (`rendering/StarTextPainter.cpp`, `rendering/StarFontTextureGroup.cpp:17-24,50-107`, `core/StarFont.cpp:10-168`).
- `RenderCallback` (`game/StarEntityRendering.hpp:13-38`) — это мировой контракт сущностей (drawable/light/particle/audio/tilePreview/overheadBar), **не** GUI-пайплайн; `RenderCbSink` в `blood:48458` — его серверный аналог. Не путать.
- `TextShaper` как отдельный тип в прочитанном коде отсутствует: shaping посимвольный (`Font::render(c, …)` через `FontTextureGroup::glyphTexture`), rich-text — через `TextStyle` + `Directives`. **Deferred** (отдельного шейпера нет в прочитанных файлах).
- В `blood/main.blood` уже есть кирпичи, на которые должна опираться реализация: `FontM` (`blood:39724`), `TextStyleM/text_process` (`blood:44763-44820`), `wp_*` JSON-модели (`blood:31484-31644`), `list_size/list_pos/widget_screen_pos/widget_relative_bound/pane_position` (`blood:4063-4082`), `layout_flow_i/layout_flow_aligned` (`blood:12134,12166`), `StarImage` (`blood:583`).

---

## 1. Ключевые типы и интерфейсы рендера

### 1.1 `Renderer` и примитивы (`application/StarRenderer.hpp:40-180`, `StarRenderer.cpp`)

| Тип / член | Строки | Содержимое / смысл |
|---|---|---|
| Комментарий о координатах | `application/StarRenderer.hpp:43-44` | screen и texture координаты — в пикселях, от bottom-left к top-right |
| `RenderVertex` | `application/StarRenderer.hpp:45-50` | `Vec2F screenCoordinate; Vec2F textureCoordinate; Vec4B color; float param1` |
| `RenderTriangle` | `application/StarRenderer.hpp:52-60` | `TexturePtr texture; RenderVertex a,b,c`; ctor flat (55) и ctor с UV (56) |
| `RenderQuad` | `application/StarRenderer.hpp:62-74` | `TexturePtr texture; RenderVertex a,b,c,d`; ctors: 4 pos (65), `tex+minScreen+textureScale` (66), `tex+RectF` (67); реализации — `application/StarRenderer.cpp:15,22,30,38,45,48` |
| `RenderPoly` | `application/StarRenderer.hpp:76-83` | вершины + color + param1; ctor — `application/StarRenderer.cpp:55` |
| `RenderPrimitive` | `application/StarRenderer.hpp:90` | `Variant<RenderTriangle, RenderQuad, RenderPoly>` |
| Фабрики | `application/StarRenderer.hpp:85-88`; `StarRenderer.cpp:73,77,81` | `renderTexturedRect` (2 перегрузки), `renderFlatRect`, `renderFlatPoly` |
| `Texture` | `application/StarRenderer.hpp:92-99` | абстракция GPU-текстуры (размер/данные — Deferred, E226) |
| `TextureGroup` | `application/StarRenderer.hpp:106-112` | фабрика `Texture` из `Image`/`ImageConstPtr`; используется `FontTextureGroup`, `AssetTextureGroup` |
| `RenderBuffer` | `application/StarRenderer.hpp:114-121` | `set(...)` — буфер вершин/примитивов; полный API **Deferred** |
| `RenderEffectParameter` | `application/StarRenderer.hpp:123` | `Variant<float,int,Vec4F,Vec3F,Vec2F,bool>` |
| `Renderer` | `application/StarRenderer.hpp:125-169` | `rendererId()` 129, `screenSize()` 130, `loadConfig(Json)` 132, `loadEffectConfig(...)` 139, effect params 143-148, `setScissorRect` 152, `createTexture` 154-156, `createTextureGroup` 161, `immediatePrimitives()` 164, `render()` 165, `renderBuffer()` 166, `flush()` 168 |
| `param1` | `rendering/StarDrawablePainter.cpp:19,25,34,47,54` | для drawable: `fullbright ? 0.0f : 1.0f` (line/image), у poly — `0.0f` (`:34`); в шейдере интерпретация — E226 |
| Точки вызова | `frontend/StarMainInterface.cpp:1471`; `frontend/StarTitleScreen.cpp:79-98`; `application/StarMainApplication_sdl.cpp:750-752` | `m_guiContext->renderer()->immediatePrimitives()`, `flush()` на экранах, `startFrame()/finishFrame()` в SDL-цикле |

**Headless-вывод:** `Renderer` — единственная точка, которую надо подменить «записывающим» рендерером: `immediatePrimitives()` возвращает `List<RenderPrimitive>&`, `setScissorRect` пишет `RectI`, `createTexture*` возвращает заглушки с размером. Проводка `startFrame/finishFrame/render/flush` в приложении — **Deferred (E226)**.

### 1.2 `RenderCallback` (`game/StarEntityRendering.hpp:13-38`)

| Член | Строки |
|---|---|
| Комментарий: сущности добавляют light/particles/drawables/sounds; всё уже в world space | `game/StarEntityRendering.hpp:14-16` |
| Чистые виртуальные: `addDrawable(Drawable, EntityRenderLayer)`, `addLightSource`, `addParticle`, `addAudio`, `addTilePreview`, `addOverheadBar` | `game/StarEntityRendering.hpp:19-27` |
| Non-virtual хелперы: `addDrawables/...` | `game/StarEntityRendering.hpp:30-36` |

Это часть мирового рендера (E228/мир), для GUI-пайплайна E225 не обязателен; в тестовых векторах E225 не используется.

### 1.3 `Image` (`core/StarImage.hpp`) и `Drawable` (`game/StarDrawable.hpp/.cpp`)

- `Image`: `PixelFormat {RGB24, RGBA32, BGR24, BGRA32, RGB_F, RGBA_F}`, origin — lower-left, `bitsPerPixel` (3/4/12/16 байт), `data`/`fdata` — см. `core/StarImage.hpp` (прочитан целиком; отдельные строки форматов в выжимку не выносились — при необходимости перепроверить); существующая модель `StarImage` — `blood:583`.
- `Drawable`: части `LinePart/PolyPart/ImagePart`, `position`, `color` (default White), `fullbright` (default false) — `game/StarDrawable.hpp` (прочитан). Конструкторы: `makeLine` `StarDrawable.cpp:71`, `makePoly` `:80`, `makeImage` `:89-106` (центрирование `translate(-size/2)`, `scale(pixelSize)`), JSON-ctor `:111-140` (`line/poly/image`, `transformation` или `centered` default true, `rotation`, `mirrored` default false, `scale`, `position`, `color` White, `fullbright` false), `toJson` `:142-159`.
- Преобразования: `translate :161`, `rotate :165`, `scale :180`, `transform :191`, `rebase :205`, `addDirectives :12-30` (сдвиг центра `(imageSize-newImageSize)/2`).
- `boundBox` `:216-252` — bbox по частям; для image с `cropImages` использует `nonEmptyRegion` из `ImageMetadataDatabase`.
- `DrawablePainter::drawDrawable` `rendering/StarDrawablePainter.cpp:10-56`: line → `RenderQuad` с нормалью `vnorm(diff).rot90() * width/2` (`:17-27`), `endColor` → цвета вершин `c/d`; poly → `RenderPoly(vertexes, color, 0.0f)` (`:34`); image → `loadTexture` + квад с UV `0..size` (`:47-54`); `cleanup` `:58`.
- `ImageMetadataDatabase` (`game/StarImageMetadataDatabase.cpp`): TTL `60000/2000` (`:16-24`), `imageSize` `:26-38`, `nonEmptyRegion` `:107-139` (по alpha>0), `filterProcessing` `:141-159` (игнорирует `HueShift/SaturationShift/BrightnessMultiply/FadeToColor/ScanLines/SetColor`), `calculateImageSize` `:161-248` (PNG metadata; `Border` увеличивает размер на `pixels*2`; `Scale`; `Crop` при ошибке — fallback).

### 1.4 Шрифты и метрики (`core/StarFont.hpp/.cpp`, `rendering/StarFontTextureGroup.hpp/.cpp`)

| Что | Строки | Детали |
|---|---|---|
| Флаги загрузки | `core/StarFont.cpp:10` | `FT_LOAD_NO_SVG \| FT_LOAD_COLOR` |
| `Font::loadFont` | `core/StarFont.cpp:35` | — |
| Ошибки | `core/StarFont.cpp:18,66,92,96,99` | `Could not initialize FreeType library.`; `Cannot set font pixel size to: {}` (66 и 99); `Font buffer is null or empty`; `Could not load font from buffer` |
| Нормализация размера | `core/StarFont.cpp:58-60` | `setPixelSize(0)` → 1 |
| Ширина глифа | `core/StarFont.cpp:83` | `(linearHoriAdvance + 32768) / 65536` (округление); кэш ширин |
| `render(c, size?)` | `core/StarFont.cpp:105-155,159-162` | изображение `(width+2) x (height+2)` BGRA32, пиксель `(x+1, height-y)`, порог alpha; возврат `(Image, Vec2I(bitmap_left-1, (bitmap_top-height)+(pixelSize/4)-1), colored)` |
| `exists` | `core/StarFont.cpp:165-168` | — |
| `GlyphDescriptor` | `rendering/StarFontTextureGroup.hpp:17` | `tuple<String::Char, unsigned, size_t, Font*>` = `{char, size, directives.hash(), font}` |
| `GlyphTexture` | `rendering/StarFontTextureGroup.hpp:19-24` | `texture, colored, time, offset` |
| `FontTextureGroup::glyphTexture` | `rendering/StarFontTextureGroup.cpp:50-107` | вставка в `m_glyphs` (`:55`), директивы (`:70,77,85`), сломанные директивы → шахматка `255,0,255/0,0,0` (`:91-95`), `colored` (`:91,100`), `offset = (preSize - Vec2F(image.size()))/2 + renderOffset` (`:97,101`), `time = Time::monotonicMilliseconds()` (`:105`) |
| `glyphWidth` | `rendering/StarFontTextureGroup.cpp:117-121` | — |
| `getFontForCharacter` | `rendering/StarFontTextureGroup.cpp:123-131` | emoji: `emoji_ucd_is_presentation/modifier_base` и `m_emojiFont->exists(c)`, иначе active/fallback |
| `glyphTexturePtr` | `rendering/StarFontTextureGroup.cpp:109,113` | — |
| Очистка кэша | `rendering/StarFontTextureGroup.cpp:13` | `eraseWhere(m_glyphs, currentTime - p.second.time > timeout)` |

### 1.5 Текст (`core/StarText.hpp/.cpp`, `rendering/StarTextPainter.hpp/.cpp`)

- `StarText.hpp`: `DefaultFontSize = 8`, `DefaultLineSpacing = 1.3f` (`:11-12`); `TextStyle` defaults (`:14-21`); escape-коды: `StartEsc = '\x1b'` (`:29`), `EndEsc = ';'` (`:30`), `CmdEsc = '^'` (`:31`), `SpecialCharLimit = ' '` (`:32`).
- `StarText.cpp`: `TextStyle::loadJson` (`:13-28`: `lineSpacing, color, shadow, fontSize, font, directives, backDirectives`); `stripEscapeRegex` (`:37-43`, RE2 `\^[^;^]*;`); `processText` (`:46-78`); `stripEscapeCodes` использует его.
- `StarTextPainter.hpp`: `FontMode` (`:12`), `fontModeToColor` (`:17`), `TextPositioning` (`:23`).
- `StarTextPainter.cpp`:

| Функция | Строки | Ключевое поведение |
|---|---|---|
| `TextPositioning` ctor / `toJson` / из `Json` | `:6-23`, `:24-31`, `:16-22` | defaults: `position = vec2F()`, `horizontalAnchor = "left"`, `verticalAnchor = "top"`, `wrapWidth`/`charLimit` опциональны |
| `renderText/renderLine/renderGlyph` | `:48,60,72` | — |
| `determineTextSize/LineSize/GlyphSize` | `:78,82,86` | — |
| `glyphWidth` / `stringWidth` | `:90`, `:94-127` | `stringWidth` учитывает команды `reset`, `set`, `font=` (смена шрифта/размера), цвет/shadow на ширину не влияют |
| `processWrapText` | `:129-228` | split по `' '` и `'\t'`; перенос, если `linePixelWidth + charWidth > wrapWidth`; `\n`/`\v` — принудительный перенос |
| `wrapTextViews` / `wrapText` | `:230`, `:249` | — |
| Сеттеры стиля | `:275-308` | `setFontSize 275`, `setLineSpacing 279`, `setMode 283`, `setFontColor 287`, `setProcessingDirectives 291`, `setFont 296`, `setTextStyle 300`, `clearTextStyle 308` |
| `reloadFonts` | `:317-336` | `/interface.config:font.defaultFont`, `fallbackFont`, `emojiFont`; ttf/woff2 |
| `applyCommands` | `:341-372` | `reset`, `set`, `shadow`, `shadow=`, `noshadow`, `font=`, `directives=`, `backdirectives=`, иначе — `Color` |
| `doRenderText` | `:384-411` | `height = (lines-1)*lineSpacing*fontSize + fontSize`; сдвиги `vAnchor` (`:394,396`), шаг вниз (`:401`) |
| `doRenderLine` | `:413-455` | right/mid — через `stringWidth` (`:420-427`), `charLimit` (`:433-438`), advance на ширину глифа (`:441`) |
| `doRenderGlyph` | `:457-503` | `hOffset/vOffset` (`:465-473`), shadow alpha (`:479-491`), shadow на `(0,-2)` (`:493`), `backDirectives` (`:496`), `RectF(pos, {width, fontSize})` (`:502`) |
| `renderPrimitives` / `renderGlyph` | `:505-513`, `:515-525` | `Vec2F::round(screenPos + glyphTexture.offset*scale)` (`:515-525`) |
| `loadFont` | `:527-539` | `/interface.config:font.<name>.alphaThreshold`, default 0 |

### 1.6 Painter-цикл (сводка)

1. Кадр GUI: `Pane::render(region)` → `setupDrawRegion` (scissor) → `Widget::renderImpl`/`drawChildren` (`windowing/StarWidget.cpp:32-48,58-72`).
2. Отрисовка: `GuiContext::drawQuad/drawDrawable/drawLine/drawInterface*/drawImageStretchSet/renderInterfaceText` (`windowing/StarGuiContext.cpp:147-186,200-337`) → `DrawablePainter::drawDrawable` или `TextPainter::render*` → `renderer->immediatePrimitives().emplace_back(RenderQuad/RenderPoly)`.
3. Кэши: `AssetTextureGroup::cleanup/loadTexture` (`rendering/StarAssetTextureGroup.cpp:28-60,62-88`), `FontTextureGroup::cleanup` (`rendering/StarFontTextureGroup.cpp:13`), `GuiContext::cleanup` читает `/rendering.config:textureTimeout` (`windowing/StarGuiContext.cpp:474-480`).
4. Завершение кадра: `renderer->render()/flush()` (см. `application/StarRenderer.hpp:165,168`; вызовы — `frontend/StarTitleScreen.cpp:79-98`, `application/StarMainApplication_sdl.cpp:750-752`). Точный порядок записи команд в OpenGL — **Deferred (E226)**.

---

## 2. Headless-модель: что моделируется без GPU

| Слой | Headless-представление | Источник |
|---|---|---|
| Команды рисования | `List<RenderPrimitive>`: `RenderQuad/Poly/Triangle` с `RenderVertex{screenCoordinate, textureCoordinate, color, param1}` | `application/StarRenderer.hpp:45-90` |
| Scissor | `Maybe<RectI>` — глобальное состояние, пишется `GuiContext::setInterfaceScissorRect` (масштабирует `RectI`) | `windowing/StarGuiContext.cpp:135-137`; `StarWidget.cpp:58-72` |
| Текстуры | заглушка `Texture` с размером; ключ кэша asset-текстур — `ImageConstPtr` (дедуп), размер/таймстамп | `rendering/StarAssetTextureGroup.cpp:62-88,28-60` |
| Глифы | запись `GlyphTexture{image/bitmap, colored(bit), offset(Vec2F), time}` по ключу `{char, size, directives.hash(), font}` | `rendering/StarFontTextureGroup.hpp:17-24`; `.cpp:50-107` |
| Метрики текста | `stringWidth`, `determineTextSize`, `wrapText`, `processWrapText`, `TextPositioning` — чистые вычисления | `rendering/StarTextPainter.cpp:94-228,6-31` |
| Метрики шрифта | `Font`-модель: `pixelSize` (0→1), `width(c) = (linearHoriAdvance+32768)/65536`, `renderOffset`, `exists`; в Blood уже `FontM` | `core/StarFont.cpp:58-60,83,159-168`; `blood:39724` |
| `Drawable` | JSON-модель → геометрия/трансформации → `boundBox` (без растружки; `nonEmptyRegion` для crop) | `game/StarDrawable.cpp:111-252`; `game/StarImageMetadataDatabase.cpp:107-139` |
| `Image` | `StarImage{w,h,pf,data,fdata}` (уже есть в Blood) | `blood:583`; `core/StarImage.hpp` |
| Layout | `RectI`/`Vec2I`-проходы `VerticalLayout`/`FlowLayout`, `contentBoundRect`, `relativeBoundRect`, `InterfaceScale`-преобразования | `windowing/StarVerticalLayout.cpp:12-55,85-99`; `StarFlowLayout.cpp:5-26`; `StarGuiContext.cpp:93-96` |
| События | `InputEvent` → `Pane::sendEvent` → `Widget::sendEvent` → focus/capture | `windowing/StarPane.cpp:73-168`; `StarWidget.cpp:190-199`; `core/StarInputEvent.hpp` |
| Время | `Time::monotonicMilliseconds()` для TTL глифов; таймеры кэшей — инжектируемые | `rendering/StarFontTextureGroup.cpp:13,105`; `rendering/StarAssetTextureGroup.cpp:28-60` |
| Не моделируется | GL-вызовы, шейдеры, буферы, окно/SDL, звук, Lua-рантайм | Deferred / E226 / E227 / E228 |

**Какие данные нужны headless-прогону:** JSON виджетов/панелей (`GuiReader`), JSON-конфиг с ключами `/interface.config:*` и `/rendering.config:*` (значения по умолчанию — **Deferred**, базовые файлы отсутствуют в репо, см. §4), таблица шрифтовых метрик/глифов (инъекция `Font`-провайдера), карта ассетов (`Root`/`Assets`: файлы изображений и их `Image`/размеры), список `InputEvent`, управляемое время.

---

## 3. UI / Widgets: иерархия, события, layout, фокус; E225 vs E228

### 3.1 Иерархия и роли

| Компонент | Файл:строки | Роль в E225 |
|---|---|---|
| `Widget` (база) | `windowing/StarWidget.hpp/.cpp` | дерево, `RectI`-область, render/scissor, hit-test, проброс событий, фокус |
| `Pane` | `windowing/StarPane.cpp:26-41,73-208,256-278,331,359+` | корень экрана: конфиг `paneTextStyle...`, mouse/focus, drag, якоря |
| `GuiContext` | `windowing/StarGuiContext.cpp:23-50,93-137,147-350,408-425,474-480` | singleton, `interfaceScale`, mouse mapping, draw-обёртки, `renderInit` |
| `GuiReader` | `windowing/StarGuiReader.cpp:41-82` | панели/команды `title`, `panefeature`, `background`, вложенные контролы |
| `WidgetParser` | `windowing/StarWidgetParsing.cpp:34-116,131-183,257-259,311,394-448,450-475,492-553,620,658,678-710,793-818,833` | JSON → виджет + колбэки + дефолты + ошибки |
| Layouts | `StarLayout`, `StarVerticalLayout.cpp:12-55,85-99`, `StarFlowLayout.cpp:5-26` | проходы раскладки |
| Контролы | `Label`, `Button`, `TextBox`, `Canvas`, `Image`, `ImageStretch`, `Progress`, `Stack` (прочитаны); `Slider/ItemSlot/ItemGrid/Spinner/TabSet/RadioGroup/List/ScrollArea` — частично/Deferred | `renderImpl`/события |
| Экраны (`MainInterface`, title, char creation) | `frontend/StarMainInterface.cpp:884,1295,1436,1440,1564` и др. | **E228**, не E225 |

### 3.2 `Widget` — ядро (`windowing/StarWidget.cpp`)

| Механика | Строки | Детали |
|---|---|---|
| Дефолты ctor | `:9-21` | `visible=true`, `focus=false`, `doScissor=true`, `container=false`, `mouseTransparent=false` |
| `update/render/drawChildren` | `:23-30`, `:32-41`, `:45-48` | `render` вызывает `renderImpl`, затем `drawChildren` |
| `position/relativePosition` | `:50`, `:54` | `position = m_position + m_drawingOffset` |
| `setupDrawRegion` | `:58-72` | пересечение с регионом; пусто → `false`; `setInterfaceScissorRect` |
| `determineSizeFromChildren` / `markAsContainer` | `:117-126`, `:128` | — |
| `keyboardCapturer` | `:132` | — |
| `screenPosition` | `:161-167` | — |
| `inMember(pos)` | `:169-188` | отсекает invisible, mouseTransparent, drawingArea, container, screenBoundRect |
| `sendEvent` | `:190-199` | детям в обратном порядке (z-order сверху вниз) |
| `focus/blur` | `:259-269` | — |
| `addChild/addChildAt` | `:295-313` | ошибка `:304` |
| `fetchChild/findChild/getChildAt` | `:367-378`, `:380-390`, `:400-414` | точечная навигация (`textbox` Tab/Shift+Tab использует `parent()->fetchChild`) |

### 3.3 `Pane` — экран (`windowing/StarPane.cpp`)

- Ctor `:26-41`: `dismissed=true`, `anchor None`, `visible=false`, читает `/interface.config:paneTextStyle|paneIconOffset|paneTitleOffset|paneSubTitleOffset|paneTitleColor|paneSubTitleColor` (`:36-41`).
- `sendEvent` `:73-168`: mouse events, mouseOver/clickDown/focus widget, drag area, затем `focusWidget->sendEvent`.
- `setFocus` `:170-179`: ошибка `Cannot set focus on a widget which is not a child of this pane` (`:178`).
- `update` `:198-208`; `setBG` `:256-278` (размеры по `textureSize` header/body/footer); `anchor` `:331`; pane callbacks `:359+` (`getScreenPosition/setScreenPosition` — switch по 10 якорям, default `"None"`).
- Якорная логика уже смоделирована: `pane_position(win, pane, off, anchor)` — `blood:4081` (`StarPane.cpp:359+` — сверка при реализации).

### 3.4 `GuiContext` (`windowing/StarGuiContext.cpp`)

| Функция | Строки | Детали |
|---|---|---|
| ctor / singleton | `:23-37` | `interfaceScale = 1`, `shiftHeld = false`, `refreshKeybindings` |
| `renderInit` | `:43-50` | `createTextureGroup` → `AssetTextureGroup`, `DrawablePainter`, `TextPainter` |
| `interfaceScale` | `:93-96` | `m_interfaceScale * max(1, round(getDisplayScale()))` |
| `mousePosition` | `:102-121` | делит на `pixelRatio`/`interfaceScale` |
| `setInterfaceScissorRect` | `:135-137` | масштабирует `RectI` |
| `drawQuad/drawDrawable/drawLine` | `:147-166`, `:168-176`, `:178-186` | `drawDrawable`: `line.width *= pixelRatio`, `scale`, `translate`, `color *= color`; `drawLine` — квад с `rot90` |
| `drawInterface*` | `:200-233` | — |
| `drawImageStretchSet` | `:235-313` | `Stretch`/`Repeat`, ассерты `texSize > 0` |
| `renderInterfaceText` | `:328-337` | `pos` и `wrapWidth` × `interfaceScale`, результат ÷ `interfaceScale` |
| `determineInterfaceTextSize` | `:343-350` | — |
| `stringInterfaceWidth` / `wrapInterfaceText` | `:408-415`, `:421-425` | — |
| `cleanup` | `:474-480` | `/rendering.config:textureTimeout` |
| Ошибки | `:18,61,67,73` | см. §4.3 |

### 3.5 События, фокус, клавиатура

- `TextBoxWidget` (`windowing/StarTextBoxWidget.cpp`): ctor `:8-32` (`m_regex = "[\\s\\S]*"`, `m_overfillMode = true`, `/interface.config:textBoxDefaultWidth`, `textBoxTextStyle`, `setSize({m_maxWidth+6, fontSize+2})`, `textboxCursorHorizontal/Vertical`); `getCursorDrawOffset` `:94-110`; repeat `50 ms` после задержки `300 ms` (`:112-140`); `setText` `:146-162`; `blur` `:258-263`; `keyboardCaptureMode` `:265-269` (`TextInput`, если active && hasFocus); `keyboardCaptureArea` `:271-276`; `sendEvent` `:278-294`; `innerSendEvent` `:296-426`: Escape (`:300-306`), Return/Shift+Return → вставка `\n` (`:307-318`), Tab/Shift+Tab → focus prev/next через `parent()->fetchChild` (`:319-336`), Ctrl+C/X/V (`:337-354`), Ctrl/Alt+Left/Right — по границам слова (`:356-367`), Backspace/Delete/Left/Right/Home/End (`:369-416`), TextInput (`:419-423`); `newTextValid` `:445-452`: regex + если `!overfillMode`, `stringInterfaceWidth <= maxWidth`.
- `CanvasWidget` (`windowing/StarCanvasWidget.cpp`): `RenderOp` = `RectOp, ImageOp, ImageRectOp, DrawableOp, TiledImageOp, LineOp, PolyOp, TrianglesOp, TextOp`; `draw*` `:29-83`; `pullClickEvents/pullKeyEvents` `:89-95`; `sendEvent` `:97-135` (`MaximumEventBuffer = 16`, координаты относительно `screenPosition`, `m_captureMouse/Keyboard`); `renderImpl` `:138-160`; `render*` `:163-281` (учёт `m_ignoreInterfaceScale`).
- `ButtonWidget` (`windowing/StarButtonWidget.cpp`): `renderImpl` `:53-99` (сдвиг `pressedOffset`, выбор изображения `disabled > pressed > hover > base`, текст с HMid/Right/Left и VMid, `/interface.config:buttonTextStyle`, `buttonPressedOffset`, звуки `buttonClickSound/buttonReleaseSound/buttonHoverSound/buttonHoverOffSound`, `disabledButton`); `sendEvent` `:101-128` (MouseButtonDown Left в `inMember` → `setPressed(true)` + focus при наличии callback; Up → `setPressed(false)`); `setPressed` `:184-197` (callback на отпускании); `check` `:214-226`.
- `LabelWidget` (`windowing/StarLabelWidget.cpp`): ctor `:7-21` (`/interface.config:labelTextStyle`, override color); `updateTextRegion` `:100-104` (`determineInterfaceTextSize` → `RectI m_textRegion`, `setSize`); `renderImpl` `:95-98`; `getScissorRect` `:91`.
- `ImageWidget` (`windowing/StarImageWidget.cpp`): ctor `:5-17` (`maxSize 4096×4096`, `minSize 0`, `centered false`, `trim false`); `renderImpl` `:18-22`; `transformDrawables` `:90-127` (rotation, centered → `translate(-bbox.center)`, clamp scale по max/minSize, `setSize(ceil(size*scale))`).
- `ProgressWidget` (`windowing/StarProgressWidget.cpp`): `progress = maxLevel > 0 ? level/maxLevel : 1`; `renderImpl` — background, обрезанный `imageStretchSet`, overlay.
- Событийный конверт: `core/StarInputEvent.hpp` (прочитан; отдельные строки типов в выжимку не выносились — при кодировании сверить поля `InputEvent`/`MouseButton`/`Key`/`TextInput`).

### 3.6 Layout-проходы

| Layout | Строки | Алгоритм |
|---|---|---|
| `VerticalLayout` | `windowing/StarVerticalLayout.cpp:12-55,61,85-99` | размер = `max(ширины) × (сумма высот + spacing)`; обход children в reverse; `target.x`: left→`xMin`, right→`xMax - w`, mid→`-w/2`; `y`: `fillDown` от `yMax` вниз, иначе от `yMin` вниз; `setPosition(0,0)` затем `target - relativeBoundRect().min()`; `contentBoundRect` `:85-99` (top→`-h`, mid→`-h/2`; right→`-w`, mid→`-w/2`); сеттеры вызывают `update(0)` |
| `FlowLayout` | `windowing/StarFlowLayout.cpp:5,7-26` | `m_wrap = true`; `offset = {0, size.y}`; перенос, если `wrap && consumed + w > size.x && consumed != 0`; `child.pos = {offset.x, offset.y - child.h}`; spacing |
| JSON-спецификация | `windowing/StarWidgetParsing.cpp:678-710` | `layoutType` обязателен (`basic/flow/vertical`); flow: `spacing` обязателен (`jsonToVec2I`); vertical: `hAnchor "left"`, `vAnchor "top"`, `spacing 0`, `fillDown false`; после common — `update(0)` |
| Blood-модели | `blood:4063-4082`, `blood:12134`, `blood:12166` | `list_size/list_pos/widget_screen_pos/widget_relative_bound/pane_position`, `layout_flow_i`, `layout_flow_aligned` — переиспользовать; сверить с C++-проходом |

### 3.7 Граница E225 / E228

- **E225:** `Widget/Pane/GuiContext/GuiReader/WidgetParser`, layout-проходы, painter-цикл, текст/шрифты/кэши, `Drawable`/`ImageMetadataDatabase`, `CanvasWidget` (как контейнер команд), событийный проход и focus.
- **E228:** `frontend/*` (MainInterface `frontend/StarMainInterface.cpp:884,1295,1436,1440,1564`, TitleScreen, CharCreation, Cinematic), конкретные `.gui`/`.config`-экраны, Lua-геймплейные колбэки, мир (`WorldPainter/TilePainter`).
- **E226:** `OpenGlRenderer`, `effects/*.config/*.vert/*.frag`, `opengl.config`, SDL-окно/ввод, `StarMainApplication_sdl.cpp`.

---

## 4. JSON / конфиги, значения по умолчанию, дословные тексты ошибок

### 4.1 Ключи конфигов, читаемые кодом

| Ключ | Где читается | Значение по умолчанию |
|---|---|---|
| `/interface.config:font.<name>.alphaThreshold` | `rendering/StarTextPainter.cpp:527-539` | `0` |
| `/interface.config:font.defaultFont`, `fallbackFont`, `emojiFont` | `rendering/StarTextPainter.cpp:317-336` | **Deferred** (базового `interface.config` в репо нет) |
| `/interface.config:paneTextStyle`, `paneIconOffset`, `paneTitleOffset`, `paneSubTitleOffset`, `paneTitleColor`, `paneSubTitleColor` | `windowing/StarPane.cpp:36-41` | **Deferred** |
| `/interface.config:labelTextStyle` | `windowing/StarLabelWidget.cpp:7-21` | **Deferred** |
| `/interface.config:textBoxDefaultWidth`, `textBoxTextStyle`, `textboxCursorHorizontal`, `textboxCursorVertical` | `windowing/StarTextBoxWidget.cpp:8-32` | **Deferred** |
| `/interface.config:buttonTextStyle`, `buttonPressedOffset`, `buttonClickSound`, `buttonReleaseSound`, `buttonHoverSound`, `buttonHoverOffSound`, `disabledButton` | `windowing/StarButtonWidget.cpp:53-99` | **Deferred** |
| `/rendering.config:textureTimeout` | `windowing/StarGuiContext.cpp:474-480`; `rendering/StarAssetTextureGroup.cpp:28-60` | **Deferred**; интервал очистки в `AssetTextureGroup` = `clamp(textureTimeout/10, 0, 1000)` мс |
| `/rendering.config:chunkCacheTimeout`, `backgroundLayerColor`, `foregroundLayerColor`, `liquidDrawLevels`, `entityBar*` | `rendering/StarTilePainter.cpp:20-26`, `game/StarTileDrawer.cpp:47-49`, `rendering/StarWorldPainter.cpp:21-24` | мир — вне E225 (**Deferred**) |

**Состояние конфигов в репозитории:** в `OpenStarbound/assets` есть только `assets/opensb/interface.config.patch` (2287 Б; по ранее прочитанному — переопределяет шрифты `hobo/unifont/twemoji`, звуки кнопок, эффекты; точные строки перепроверить), `assets/opensb/rendering/opengl.config` (205 Б), `assets/opensb/rendering/effects/interface.config` (190 Б) и `world.config` (907 Б). Базовых `interface.config`/`rendering.config` в репозитории **нет** — они лежат в ресурсах Starbound; все значения по умолчанию из них — **Deferred** (для headless-тестов инжектировать поддельную карту конфигов). `effects/*.config`, `*.vert/*.frag`, `opengl.config` — зона E226.

### 4.2 JSON виджетов: дефолты (`windowing/StarWidgetParsing.cpp`)

| Виджет | Строки | Дефолты / обязательные поля |
|---|---|---|
| Зарегистрированные типы по умолчанию | `:34-50` | `widget, canvas, image, imageStretch, label, portrait, fuelGauge, progress, largeCharPlate, container, layout` (интерактивные добавляет `GuiReader`: `background, button, itemslot, itemgrid, list, panefeature, radioGroup, spinner, slider, textbox, title, stack, tabSet, scrollArea`) |
| `constructImpl` / `makeSingle` / `constructor` | `:57-74`, `:76-83`, `:85-116` | сортировка по `zlevel`, затем по `position`; фокус через `m_pane->setFocus`; `include` |
| `common` | `:793-818` | `rect` или `size`/`position`; `visible`; `focus` default `false`; `data`; `scissoring` default `true`; `mouseTransparent` default `false`; `children` |
| `textboxHandler` | `:394-448` | `callback` default = `name`; `value`/`hint` default `""`; `blur`, `enterKey`, `escapeKey`, `nextFocus`, `prevFocus`; `textAlign` default `"left"` (`right/center/left`); `fontSize`, `color`, `directives`, `font`, `border`, `maxWidth`, `regex`, `hidden`; `zlevel` default `0` |
| `labelHandler` | `:450-475` | `value ""`, `color White`, `hAnchor "left"`, `vAnchor "bottom"`, `fontSize`, `wrapWidth`, `charLimit`, `lineSpacing`, `directives`, `font` |
| `layoutHandler` | `:678-710` | `layoutType` обязателен; flow: `spacing` обязателен; vertical: `hAnchor "left"`, `vAnchor "top"`, `spacing 0`, `fillDown false` |
| `button` (частично) | `:131-183` | `textAlign` default `"center"`; остальные поля — см. `WpButton` (`blood:31586-31605`) |
| Существующие Blood-модели | `blood:31484-31644` | `WpCommon/wp_common_apply 31524-31526`, `wp_zlevel 31525`, `WpButton/wp_button_apply 31586-31587`, `WpLabel/wp_label_apply 31606-31607`, `WpTextbox 31616`, `WpImage 31644` — сверить и дополнить, не дублировать |

### 4.3 Дословные тексты ошибок / логов

| Шаблон (дословно) | Где |
|---|---|
| `Unknown type in gui json. {}` | `windowing/StarWidgetParsing.cpp:78,97` |
| `Malformed gui json: member configuration is either not a map, or does not specify a widget name and type` | `windowing/StarWidgetParsing.cpp:90-91` |
| `Malformed gui json, expected a Map or a List. Instead got {}` | `windowing/StarWidgetParsing.cpp:113` |
| `Failed to find callback named: {}` | `windowing/StarWidgetParsing.cpp:147,311,620` |
| `Failed to find spinner callback named: '{}.up'` / `'{}.down'` | `windowing/StarWidgetParsing.cpp:257` / `:259` |
| `Malformed gui json, expected textAlign to be one of "left", "right", or "center", got {}` | `windowing/StarWidgetParsing.cpp:182-183` (button), `:424-425` (textbox) |
| `Failed to find textbox callback named: '{}'` | `windowing/StarWidgetParsing.cpp:398` |
| `Failed to find ItemSlot callback named: '{}'` / `Failed to find ItemSlot rightClickCallback named: '{}'` | `windowing/StarWidgetParsing.cpp:492` / `:497` |
| `Malformed gui json, missing a required value in the map. {}` | `windowing/StarWidgetParsing.cpp:527` и др. (напр. `:131,306,368,568,611`) |
| `Failed to find ItemGrid callback named: '{}'` / `Failed to find ItemGrid rightClickCallback named: '{}'` | `windowing/StarWidgetParsing.cpp:548` / `:553` |
| `Malformed gui json. {}` | `windowing/StarWidgetParsing.cpp:658` |
| `Failed to find layout type.  Options are: "basic", "flow", "vertical".` (два пробела после точки) | `windowing/StarWidgetParsing.cpp:683` |
| `Parameter "spacing" in FlowLayout specification is invalid: {}.` | `windowing/StarWidgetParsing.cpp:692` |
| `Invalid layout type "{}".  Options are "basic", "flow", "vertical".` (два пробела) | `windowing/StarWidgetParsing.cpp:704` |
| `Could not parse Image Stretch Set, unknown type: {}` (в `strf` без аргумента) | `windowing/StarWidgetParsing.cpp:833` |
| `Title specified incompatible icon type: {}` | `windowing/StarGuiReader.cpp:41` |
| `Malformed icon configuration data in title. {}` | `windowing/StarGuiReader.cpp:44` |
| `Only Pane controls support the 'title' command` | `windowing/StarGuiReader.cpp:48` |
| `Only Pane controls support the 'panefeature' command` | `windowing/StarGuiReader.cpp:62` |
| `Only Pane controls support the 'background' command` | `windowing/StarGuiReader.cpp:82` |
| `Attempted to insert item after the end of the list.` | `windowing/StarWidget.cpp:304` |
| `Cannot set focus on a widget which is not a child of this pane` | `windowing/StarPane.cpp:178` |
| `GuiContext::singleton() called with no GuiContext instance available` | `windowing/StarGuiContext.cpp:18` |
| `GuiContext::renderer() called before renderInit` | `windowing/StarGuiContext.cpp:61` |
| `GuiContext::assetTextureGroup() called before renderInit` | `windowing/StarGuiContext.cpp:67` |
| `GuiContext::textPainter() called before renderInit` | `windowing/StarGuiContext.cpp:73` |
| `Could not initialize FreeType library.` | `core/StarFont.cpp:18` |
| `Cannot set font pixel size to: {}` | `core/StarFont.cpp:66,99` |
| `Font buffer is null or empty` | `core/StarFont.cpp:92` |
| `Could not load font from buffer` | `core/StarFont.cpp:96` |
| `Error in parsed font directives: {}` | `rendering/StarFontTextureGroup.cpp:70` |
| `Exception in parsed font directives: {}` | `rendering/StarFontTextureGroup.cpp:77` |
| `Exception processing font directives for {}px '{}': {}` | `rendering/StarFontTextureGroup.cpp:85` |
| `ImageOperation parse error: {}` | `core/StarDirectives.cpp:421` |
| `Invalid image operation: {}` | `core/StarDirectives.cpp:426` |

Примечание: в `StarWidgetParsing.cpp:76-78` (внутри `makeSingle`) и `:95-97` (в `constructor`) первым бросается один и тот же шаблон `Unknown type in gui json. {}`. Сообщение о повторном создании singleton в `StarGuiContext` в grep по `GuiContextException` не попало — **Deferred** (сверить при переносе).

---

## 5. Внешние зависимости: инжектировать vs Deferred

| Зависимость | Что нужно E225 | Решение |
|---|---|---|
| `Assets` (JSON-конфиги) | ключи `/interface.config:*`, `/rendering.config:textureTimeout` | инжектировать карту `key → Json`; **Deferred**: реальные базовые значения из pak Starbound |
| `Root` (файлы, reload) | `AssetTextureGroup` ctor регистрирует reload-listener (`rendering/StarAssetTextureGroup.cpp:10-14`), reload → `clear` (`:28-60`) | инжектировать абстракцию «путь → Image/байты» + событие reload; API `Root` — **Deferred** |
| Шрифты (FreeType/ttf/woff2) | `Font::loadFont`, `Font::render`, `width`, `exists` (`core/StarFont.cpp`); `reloadFonts` читает ttf/woff2 (`rendering/StarTextPainter.cpp:317-336`) | инжектировать `Font`-провайдер (таблица метрик + растровые глифы) для детерминированных тестов; полноценный порт FreeType/woff2 (brotli) — **Deferred**, решить отдельно |
| Кэш-время | `Time::monotonicMilliseconds()` (`rendering/StarFontTextureGroup.cpp:13,105`) | инжектировать часы |
| `InputEvent` | `core/StarInputEvent.hpp`; доставка `Pane::sendEvent`/`Widget::sendEvent` | инжектировать список событий; привязка SDL/окна — E226 |
| Window/GPU | `Renderer`-интерфейс (`application/StarRenderer.hpp:125-169`) | headless: записывающий `Renderer`; GL/SDL/окно — **Deferred (E226)** |
| Lua | `m_callbacks` в `WidgetParser` (`windowing/StarWidgetParsing.cpp:34-50,394-448`), `GuiReader` | инжектировать `Map<String, WidgetCallbackFunc>`; реальные Lua-биндинги (`doc/lua/*`) не читались — **Deferred (E228)** |
| `ImageMetadataDatabase` | размеры/`nonEmptyRegion`/`filterProcessing` (`game/StarImageMetadataDatabase.cpp`) | модель с инжектируемыми PNG-метаданными; TTL 60000/2000 |
| Звук | звуки кнопок (`StarButtonWidget.cpp:53-99`) | E227 / заглушка |

---

## 6. Тест-векторы для будущего теста Blood (вход → ожидаемый выход)

| ID | Сценарий | Вход | Ожидаемый выход (источник) |
|---|---|---|---|
| V1 | Pixel size 0 | `font.setPixelSize(0)` | внутренне `1` (`core/StarFont.cpp:58-60`) |
| V2 | Округление ширины | `linearHoriAdvance = 65536*k + r` | `width = (linearHoriAdvance + 32768) / 65536` (`core/StarFont.cpp:83`); ошибка `Cannot set font pixel size to: {}` при невалидном размере (`:66,99`) |
| V3 | Рендер-смещение глифа | `bitmap_left, bitmap_top, bitmap_height, pixelSize` | offset `(bitmap_left-1, (bitmap_top-height)+(pixelSize/4)-1)`, изображение `(w+2)×(h+2)` BGRA32, пиксель `(x+1, height-y)`, `colored` флаг (`core/StarFont.cpp:105-162`) |
| V4 | Ключ кэша глифа | один символ, `size`, директива `d` | `GlyphDescriptor{c, size, d.hash(), font}`; при смене директив/шрифта — отдельная запись (`rendering/StarFontTextureGroup.hpp:17`; `.cpp:50-55`) |
| V5 | Offset глифа в кэше | `preSize`, `image.size()`, `renderOffset` | `(preSize - image.size())/2 + renderOffset`; `colored |= …`; `time = now` (`rendering/StarFontTextureGroup.cpp:97-105`) |
| V6 | Сломанные директивы | директива с ошибкой | лог `Error in parsed font directives: {}` / `Exception processing font directives for {}px '{}': {}`; текстура-шахматка 2×2 `255,0,255`/`0,0,0` (`rendering/StarFontTextureGroup.cpp:70-95`) |
| V7 | Выбор emoji-шрифта | символ presentation/modifier-base и `m_emojiFont->exists(c)` | emoji-шрифт, иначе active/fallback (`rendering/StarFontTextureGroup.cpp:123-131`) |
| V8 | `stringWidth` с директивами | `"a^font=big;b"`-подобная строка | сумма ширин с учётом `reset/set/font=`; цвет/shadow не меняют ширину (`rendering/StarTextPainter.cpp:94-127`) |
| V9 | Перенос строк | слова через `' '`, `'\t'`, `'\n'`, `'\v'`, `wrapWidth` | перенос при `linePixelWidth + charWidth > wrapWidth`; `\n`/`\v` — всегда новая строка (`rendering/StarTextPainter.cpp:129-228`) |
| V10 | Высота блока текста | `lines`, `lineSpacing` (default 1.3), `fontSize` (default 8) | `height = (lines-1)*lineSpacing*fontSize + fontSize`; сдвиг по `vAnchor` (`rendering/StarTextPainter.cpp:384-411`; `core/StarText.hpp:11-12`) |
| V11 | Выравнивание строки | `horizontalAnchor = right/mid`, `charLimit` | сдвиг через `stringWidth`; обрезка по `charLimit`; advance на ширину глифа (`rendering/StarTextPainter.cpp:413-455`) |
| V12 | Shadow и backDirectives | текст + команда `shadow`/`shadow=`/`noshadow`/`backdirectives=` | shadow-проход с alpha и смещением `(0,-2)`; backDirectives для фона; возврат `RectF(pos, {width, fontSize})` (`rendering/StarTextPainter.cpp:457-503,341-372`) |
| V13 | Escape-коды текста | `"^x;abc"`, `"\x1b...;..."` | `stripEscapeCodes` удаляет `^...;`; `processText` обрабатывает `\x1b`..`;` (`core/StarText.cpp:37-78`; `core/StarText.hpp:29-32`) |
| V14 | `Drawable` JSON/трансформации | `{"image":…,"centered":true,"scale":s}` | `makeImage`: `translate(-size/2)`, `scale(s)`; `boundBox` по частям; `toJson` round-trip (`game/StarDrawable.cpp:89-159,161-252`) |
| V15 | `DrawablePainter` | line с `width`, `endColor`, `fullbright` | `RenderQuad` с нормалью `rot90(diff)*width/2`, `param1 = fullbright ? 0 : 1`, цвета `c/d`; poly → `RenderPoly(…, 0.0f)`; image → квад с UV `0..size`, `param1 = fullbright ? 0 : 1` (`rendering/StarDrawablePainter.cpp:10-56`) |
| V16 | `ImageWidget` scale clamp | размер изображения и `maxSize/minSize` | scale ограничен; `setSize(ceil(size*scale))` (`windowing/StarImageWidget.cpp:90-127`) |
| V17 | Crop-регион | PNG с прозрачными полями, `cropImages` | `nonEmptyRegion` по alpha>0; `filterProcessing` игнорирует `HueShift/SaturationShift/BrightnessMultiply/FadeToColor/ScanLines/SetColor`; `Border` → `+pixels*2` (`game/StarImageMetadataDatabase.cpp:107-159,161-248`) |
| V18 | Scissor/visible | виджет вне региона / пустой регион | `setupDrawRegion` → `false`, scissor не выставляется; scissor = пересечение (`windowing/StarWidget.cpp:58-72`) |
| V19 | Hit-test | invisible / mouseTransparent / container / вне `screenBoundRect` | `inMember` → `false` (`windowing/StarWidget.cpp:169-188`) |
| V20 | Порядок событий | 3 перекрывающихся ребёнка | обход в обратном порядке (верхний первым) (`windowing/StarWidget.cpp:190-199`) |
| V21 | `addChildAt` за концом | индекс > size | исключение `Attempted to insert item after the end of the list.` (`windowing/StarWidget.cpp:304`) |
| V22 | `Pane::setFocus` | виджет не ребёнок pane | исключение `Cannot set focus on a widget which is not a child of this pane` (`windowing/StarPane.cpp:178`) |
| V23 | `VerticalLayout` | 2–3 ребёнка, spacing, hAnchor/vAnchor | size = `maxW × (sumH + spacing)`; порядок снизу вверх/reverse; позиция = `target - relativeBoundRect().min()`; `contentBoundRect` сдвиги (`windowing/StarVerticalLayout.cpp:12-55,85-99`) |
| V24 | `FlowLayout` | ширина контейнера, wrap=true/false | перенос при `consumed + w > size.x && consumed != 0`; `child.y = offset.y - child.h` (`windowing/StarFlowLayout.cpp:5-26`) |
| V25 | JSON-ошибки виджетов | `{"type":"nope"}`, неверный `textAlign`, отсутствующий `layoutType`, неверный `spacing`, неизвестный `callback` | дословные шаблоны из §4.3 (`windowing/StarWidgetParsing.cpp:78,97,113,147,182-183,398,424-425,683,692,704`) |
| V26 | `TextBox` клавиши | Return, Shift+Return, Escape, Tab/Shift+Tab, Ctrl+C/X/V, Left/Right/Ctrl+Left, Backspace/Delete/Home/End, TextInput | вставка `\n`; callback Escape; смена фокуса через `fetchChild`; буфер обмена; прыжки по словам; правка текста (`windowing/StarTextBoxWidget.cpp:296-426`) |
| V27 | `TextBox` валидация | regex mismatch / `!overfillMode && width > maxWidth` | `newTextValid == false` → ввод отклонён; начальный размер `{maxWidth+6, fontSize+2}` (`windowing/StarTextBoxWidget.cpp:445-452,8-32`) |
| V28 | `Button` мышь | Down Left в `inMember`, затем Up | pressed true + focus (если callback есть); на Up — `setPressed(false)` и вызов callback; выбор картинки `disabled>pressed>hover>base`; сдвиг `pressedOffset` (`windowing/StarButtonWidget.cpp:53-128,184-197`) |
| V29 | `CanvasWidget` + клавиатурный capture | >16 клик/кей-событий, координаты, `TextBox` в фокусе | буфер ограничен `MaximumEventBuffer = 16`; координаты относительно `screenPosition` (`windowing/StarCanvasWidget.cpp:89-135`); `keyboardCaptureMode` = `TextInput` при active && hasFocus и `keyboardCaptureArea` (`windowing/StarTextBoxWidget.cpp:265-276`) |
| V30 | `ProgressWidget` | `level`, `maxLevel` | `progress = maxLevel > 0 ? level/maxLevel : 1`; обрезка `imageStretchSet` (`windowing/StarProgressWidget.cpp`) |
| V31 | `interfaceScale` / mouse | `m_interfaceScale`, `displayScale`, `pixelRatio`, mouse pos | `interfaceScale = m_interfaceScale * max(1, round(displayScale))`; mouse делится на `pixelRatio`/`interfaceScale`; текст `×interfaceScale`, результат `÷interfaceScale` (`windowing/StarGuiContext.cpp:93-96,102-121,328-337`) |
| V32 | Очистка asset-кэша | `textureTimeout`, время `t`, reload | интервал = `clamp(textureTimeout/10, 0, 1000)` мс; удаление записей `t - ts < textureTimeout`; reload → `clear` (`rendering/StarAssetTextureGroup.cpp:28-60`) |
| V33 | Очистка glyph-кэша | `timeout`, `time` | удаление при `currentTime - glyph.time > timeout` (`rendering/StarFontTextureGroup.cpp:13`) |
| V34 | `GuiContext` до init | вызов `renderer()/assetTextureGroup()/textPainter()` | дословные исключения `…called before renderInit` (`windowing/StarGuiContext.cpp:61,67,73`) |
| V35 | Headless-кадр (интеграционный golden-tape) | панель с `label` + `textbox` + `button` + `canvas`, фиксированные часы/шрифты/конфиг, 3–5 `InputEvent` | детерминированный список `RenderPrimitive` + scissor-изменения + фокус-переходы; сравнение с эталоном |

---

## 7. Риски, открытые вопросы, нарезка на волны

### 7.1 Риски и открытые вопросы

1. **FreeType/шрифты.** Точное воспроизведение растровых глифов требует FreeType (флаги `FT_LOAD_NO_SVG | FT_LOAD_COLOR`, `core/StarFont.cpp:10`), плюс woff2 (`reloadFonts`, `rendering/StarTextPainter.cpp:317-336`). Для тестов достаточно инъекции метрик/битмапов; вопрос порта/линковки FreeType в Blood — открыт (**Deferred**).
2. **Базовые конфиги.** `interface.config`/`rendering.config` отсутствуют в репо (только patch/opengl/effects); без них нельзя проверить дефолты `FontTextureGroup`/`TextBoxWidget`/`ButtonWidget`/`Pane`. Нужно либо вытащить из pak Starbound (вне репо), либо зафиксировать тестовый конфиг (**Deferred**).
3. **Хэш директив как ключ кэша глифов.** `Directives::hash()` входит в `GlyphDescriptor` (`rendering/StarFontTextureGroup.hpp:17`); требуется совместимая реализация `hash` (см. `core/StarDirectives.hpp/.cpp:145-160,418-426`).
4. **Квадрат `poly` vs `fullbright`.** В `DrawablePainter` line/image передают `param1 = fullbright ? 0 : 1`, а poly — жёстко `0.0f` (`rendering/StarDrawablePainter.cpp:19,34,47`). Это тонкость, которую легко «исправить» и сломать совместимость — тест V15 фиксирует.
5. **Порядок записи и scissor.** `setScissorRect` — глобальное состояние; `Widget::setupDrawRegion` вычисляет регион от `drawingArea`/`region`; нужно проверить вложенные панели и `interfaceScale` (риск расхождения на 1 px из-за `round`/`ceil`).
6. **`Drawable` crop/`trim`.** `ImageMetadataDatabase::nonEmptyRegion` и `filterProcessing` игнорируют часть операций; `crop` при ошибке — fallback (`game/StarImageMetadataDatabase.cpp:141-248`). Нужны PNG-метаданные или их инъекция.
7. **Событийная модель.** `core/StarInputEvent.hpp` прочитан, но конкретные поля/типы в выжимку не вынесены — перед реализацией сверить. Привязка SDL → `InputEvent` — E226.
8. **Непрочитанные/частично прочитанные части UI:** `Slider/ItemSlot/ItemGrid/Spinner/TabSet/RadioGroup/List/ScrollArea`, `ScrollArea`/`PaneManager`, `GuiReader`-конструкторы целиком, `doc/lua/*` — **Deferred**; их поведение не выдумывать, при реализации перечитать.
9. **Колбэки.** `WidgetParser` требует наличия `callback` в `m_callbacks` (`windowing/StarWidgetParsing.cpp:147,398,492,548`); в headless-тестах карта колбэков должна быть заполнена заглушками, иначе парсинг упадёт — это ожидаемо.
10. **`RenderCallback` vs GUI.** Не смешивать мировой `RenderCallback` (`game/StarEntityRendering.hpp:17-36`) с painter-циклом; `RenderCbSink` (`blood:48458`) — серверный рендер-колбэк.
11. **Layout-квирки.** `list_size` добавляет `spacing.y` при `!fillDown` (`blood:4063-4071`); `VerticalLayout` делает `setPosition(0,0)` и затем вычитает `relativeBoundRect().min()` (`windowing/StarVerticalLayout.cpp:12-55`) — сохранять побайтово.

### 7.2 Нарезка на волны (предложение)

| Волна | Содержание | Векторы | Критерий готовности |
|---|---|---|---|
| W1 | Командная модель: `RenderVertex/Quad/Poly/Triangle`, `RenderPrimitive`, `Renderer`-интерфейс, записывающий headless-`Renderer`, `RenderBuffer`-минимум | V14–V15, V18 | команды и scissor воспроизводятся без GPU |
| W2 | Текст: `TextStyle`, escape/processText, `Font`-метрики (на базе `FontM`, `blood:39724`), `TextPainter` width/wrap/render/applyCommands/shadow | V1–V3, V8–V13 | golden-строки/метрики совпадают |
| W3 | Кэши и Drawable: `FontTextureGroup` (ключ, offset, colored, TTL, ошибки), `AssetTextureGroup` (TTL/cleanup/reload), `Drawable` JSON/трансформации/`boundBox`, `DrawablePainter`, `ImageMetadataDatabase` | V4–V7, V14–V17, V32–V33 | детерминированные кэш-тесты |
| W4 | `GuiContext`-обёртки: `interfaceScale`, mouse mapping, scissor, `drawQuad/drawDrawable/drawLine`, `drawInterface*`, `drawImageStretchSet`, `renderInterfaceText`, `cleanup` | V31, V34 | текст/фигуры через контекст дают те же команды |
| W5 | Ядро Widget/Pane + JSON: `Widget`, `Pane`, `WidgetParser` (common, textbox, label, layout, button, image), `GuiReader` (title/panefeature/background), дословные исключения | V20–V22, V25, V28 | парсинг и ошибки 1:1 |
| W6 | Layout и контролы: `VerticalLayout`, `FlowLayout`, `Label/Button/TextBox/Canvas/Image/ImageStretch/Progress`, focus/события | V18–V19, V23–V24, V26–V27, V29–V30 | сценарии ввода/раскладки проходят |
| W7 | Интеграционный golden-tape: панель из JSON + fake assets/fonts/clocks + события → эталонная лента команд и состояний | V35 | тест в Blood, воспроизводимый запуск |

**Deferred (вне E225):** OpenGL-бэкенд, шейдеры/`effects/*`, `opengl.config`, окно/SDL/ввод — E226; звук — E227; `MainInterface`/экраны/`Cinematic`/Lua-биндинги — E228; мир (`StarTilePainter`, `StarWorldPainter`, `StarTileDrawer`) — вне E225; базовые `interface.config`/`rendering.config` из pak; `TextShaper` (как отдельный тип не найден); `PaneManager/ScrollArea/List/Slider/ItemSlot/ItemGrid/Spinner/TabSet/RadioGroup` (частично прочитаны); `doc/lua/*`.

---

## Приложение. Перепроверить перед реализацией (не вынесено в выжимку построчно)

- `core/StarInputEvent.hpp` — точные поля `InputEvent`, коды клавиш/кнопок.
- `core/StarImage.hpp`, `core/StarAssetPath.hpp` — полные сигнатуры.
- `windowing/StarGuiReader.cpp` — конструкторы `background/button/itemslot/...` и `:76` (текст исключения не зафиксирован).
- `windowing/StarTextBoxWidget.cpp:265-276` — `keyboardCaptureMode/Area`; при реализации сверить точные строки.
- `windowing/StarProgressWidget.cpp`, `StarImageWidget.cpp`, `StarButtonWidget.cpp` — полные тексты без построчной выжимки (строки из §3.5 собраны ранее, перепроверить границы).
- `assets/opensb/interface.config.patch`, `assets/opensb/rendering/opengl.config`, `assets/opensb/rendering/effects/interface.config`, `world.config` — содержимое читалось ранее, но дословные значения в отчёт не переносились (E226/Deferred).
- `frontend/*`, `application/StarRenderer_opengl.cpp`, `game/Star*Painter.cpp` — вне E225 (E226/E228).