# E227-T1 · Live audio · codex-rcn-19 · r1

Срез исходников. Пути C++ отсчитываются от OpenStarbound/source, main.blood и wiki/ от BloodBound. Диапазоны включительные. Для краткости A = core/StarAudio.cpp, M = base/StarMixer.cpp, S = application/StarMainApplication_sdl.cpp, F = frontend/StarMainMixer.cpp. Сценарии ниже рассчитаны по коду, без запуска Blood и устройства.

## 1. Границы и единицы

Листинг core по audio/sound/mixer/vorbis/wav дал только core/StarAudio.hpp и core/StarAudio.cpp. Поиск целых имён AudioInterface, AudioDevice, AudioStream, SoundSettings по source не дал объявлений. Фактические швы следующие.

| Роль | Контракт | Источник |
|---|---|---|
| Источник | Audio(IODevicePtr, name=""), копирование, move, channels/sampleRate, total/current/seek по времени и номеру кадра, compressed/uncompress, readPartial/read/resample, name/setName. IODevice читает файл, физического аудиовыхода здесь нет. | core/StarAudio.hpp:23-104, A:513-635,750-756 |
| Голос | AudioInstance содержит копию Audio. Effects, volume=pitch=range=1, loops=0, stopping=finished=false, fade=0. Позиция опциональна, translate задаёт её при отсутствии. | M:26-71,117-151 |
| Микшер | Mixer(rate,channels), master, Effects/Music/Cinematic/Instruments и speed стартуют с 1. ExtraMixFunction и EffectFunction получают изменяемые i16, число кадров, число каналов. Attenuation принимает канал, позицию, дальность. | M:19-24,175-187, base/StarMixer.hpp:100-102,124-139 |
| Выход | ApplicationController.enableAudio → AudioFormat{sampleRate,channels}, disableAudio. Application.getAudioData(i16*,frameCount) вызывается с другого потока. SDL_AudioStream в S, AudioCallback байтовый для отдельного входа. | application/StarApplicationController.hpp:15-19,54-57, application/StarApplication.hpp:58-60, S:607-623,666-678,1012-1028 |
| Настройки | MainMixer.update читает configuration и /sfx.config, принимает muteSfx/muteMusic. Клиент после enable создаёт MainMixer и задаёт master 0.5 с rampTime=0. | F:26-51,78-83, frontend/StarMainMixer.hpp:24, client/StarClientApplication.cpp:240-245 |

Кадр = C чередующихся значений signed i16 = 2C байт. readPartial/read/resample принимают ёмкость и возвращают количество **значений**. PCM totalSamples/currentSample считают **кадры** через целочисленное деление байтов на 2 и C. Секунды = кадры/R. seekTime(t) → uint64(t·R) → seek в байт 2C·кадр. ExternalBuffer::seek сохраняет offset без clamp, чтение за концом даёт 0. Источники core/StarAudio.hpp:74-92, A:434-475, core/StarBuffer.cpp:210-219,225-229,289-297.

## 2. Порядок исполнения и ошибки

### 2.1. Синхронный Audio

В A:513-756 нет собственного потока, таймера, очереди команд или блокировки. Ниже ветка без STAR_STREAM_AUDIO (define закомментирован в core/StarAudio.hpp:3-4). Фактические внешние флаги сборки Deferred.

1. Открыть Read при необходимости. Probe с сохранением позиции проверяет RIFF в 0 и WAVE в 8, возвращает позицию после успешных чтений. Любой другой полный заголовок идёт в Vorbis. Короткий readFull может оборвать probe раньше. A:53-76,513-530, core/StarIODevice.cpp:19-29.
2. WAV строго LE. Сверить u32 размера + 8 с размером устройства, RIFF/WAVE, сразу «fmt » с пробелом, f = u32 длины + 4 ≥ 20, format=1, bits=16, byteRate·8=R·C·bits, blockAlign·8=C·bits. Пропустить f−20, требовать «data», offset+dataSize ≤ размеру. Лишние байты после data допустимы. Скопировать ровно dataSize, перевести полные пары в native endian. Нет обхода произвольных chunks и явной проверки C,R>0. A:78-171.
3. Vorbis хранит все байты, у копии свой ExternalBuffer и ov_open_callbacks, read/seek/tell, close=null, ov_info(-1), ov_clear при разрушении. total/seek/tell через ov_time_* и ov_pcm_*. ov_read получает 2·capacity байт, native endian, 2 байта, signed. Повторять OV_HOLE, отрицательный остаточный код → ошибка, иначе bytes/2. Изменение формата и несколько bitstream не поддержаны. A:210-240,248-325, core/StarAudio.hpp:23-27.
4. Копия разделяет данные, открывает новый reader и seekSample(original.currentSample()). При неполном кадре теряется смещение внутри кадра. Присваивание не очищает противоположную ветку, move переносит только два указателя, имя не переносится обоими операторами. uncompress при compressed читает **с текущего места** блоками по 1024 значения до 0, сбрасывает reader на начало полученного PCM и удаляет compressed. A:223-235,386-419,532-598,750-756.
5. Нулевая ёмкость → 0. read повторяет partial до заполнения или нулевого ответа. PCM partial запрашивает 2·capacity байт кроме NPos. Хвост назначения не зануляется. A:471-475,628-652.
6. resample: D=floor(capacity/Cout), D=0 → 0. R'=unsigned(R·velocity) при velocity≠1. При одинаковых R' и Rout и C вернётся read(capacity), включая возможный остаток. При совпадении только частот прочесть D·Cin и взять полные кадры. Канал c берётся из min(c,Cin−1), стерео→моно оставляет левый. A:654-695.
7. Иначе Sreq=ceil(R'·D/Rout) с 64-битным произведением, K=floor(read(Sreq·Cin)/Cin). При K=0 выход пуст. Для d,c усреднить по j=0..7 значения с индексом i=floor(floor((8d+j)·Sreq/D)/8), только i<K, канал как выше. Деление суммы целочисленное к нулю. Нет подходящих i → вернуть уже записанные кадры × Cout. Дробная фаза между вызовами не хранится. A:697-747.

Громкость в A:19-37, core/StarAudio.hpp:8-15. Для нулевого входа оба преобразования дают 0. По умолчанию N=1, L=40 dB, B=6 dB. При p>N берётся dB=(p−N)·B/N, иначе p·L/N−L. Амплитуда N·10^(dB/20). Обратно dB=20·log10(a/N), результат N·(1+dB/B) при dB>0, иначе N·(L+dB)/L. Ограничения сверху нет.

### 2.2. Очереди, синхронизация, один read

WorldClient::pullPendingAudio/Music забирают списки через take (game/StarWorldClient.cpp:874-880). F:53-64 сначала передаёт звуки в play, затем музыку с присвоением Music. Под queueMutex play добавляет указатель в HashMap с C коэффициентами 1. Очерёдность вставки не гарантирована контрактом. Отдельно StringMap эффектов и atomic speed (M:218-238, base/StarMixer.hpp:153-169).

1. Под m_mutex снять speed, R,C, master и группы. B=frames·C, resize scratch, dt=frames/R, end=approach(target,current,velocity·dt) для master и групп. T=millisecondsSinceEpoch(), E=T+floor(B·1000/(C·R)). Обнулить весь выход. M:240-278.
2. Под queueMutex на весь обход, затем mutex каждого голоса, пропустить finished и start>E. Вычислить концы volume и pitch при положительной скорости рампы. Pitch умножить на speed только для Effects/Instruments. stopping с конечным volume=0 ставит локальный finished, первый resample всё равно вызывается. При start>T сначала записать floor((start−T)·R/1000) тихих кадров в scratch и учесть в ramt. M:280-323.
3. Пока ramt≠B и ещё не finished, loops=0 завершает, иначе seekSample(0), resample в остаток и уменьшить только положительный loops. Точное заполнение без проверки EOF оставляет голос до следующего чтения. M:323-336.
4. Если stop<E, t=T+floor(s·1000/R), только при t>stop умножить scratch кадра на max(0,1−(t−stop)/fade) или занулить при fade≤0. При E>stop+fade завершить. Для s<floor(ramt/C) взять u=s/frames, v=lerp(u,master0·group0·inst0,master1·group1·inst1). После каждого голоса out=i16(clamp(out+scratch·v·positionGain[c]·inst0,−32767,32767)). **inst0 участвует повторно**. Ловится только AudioException, лог и finished=true. Записаны inst1 и finished, вычисленный pitch не записан обратно. M:337-375.
5. Освободить очередь, вызвать extraMix на всём выходе. Под effectsMutex каждый незавершённый эффект получает копию текущего выхода, amount движется к 0 при отрицательной velocity, иначе к 1. Смешать исходный и обработанный i16 с lerp(s/frames,amount0,amount1), сохранить amount1, finished при ≤0. В конце под m_mutex сохранить master и значения групп. M:377-419.
6. Отдельный update удаляет finished, пересчитывает positionGain=1−attenuation либо 1, затем чистит эффекты под другим lock. M:490-514. Lowpass хранит очередь каждого канала, сумма последних avgSize значений /32767 делится на **полный** avgSize даже при прогреве и масштабируется обратно. Echo с длиной unsigned(time·R)=0 ничего не делает, иначе начальные нули, выход=dry·вход+wet·старейший, в историю идёт выход. M:421-476.

Рампа rate=10000 при rampTime<0.0001, иначе 1/rampTime. Instance volume/pitch требуют target≥0, игнорируют изменения при stopping, при ramp≤0 меняются сразу. stop(≤0) обнуляет volume и pitch target/velocity, положительный stop ведёт volume к 0. Группа при ramp≤0 меняется сразу, master всегда задаёт target и rate. stopAll передаёт stop уже вычисленный rate как rampTime. Эффект по имени заменяется с amount=0, remove задаёт отрицательную скорость. M:10-17,73-105,153-169,197-206,222-238,478-488.

### 2.3. Выход SDL

S:496-501,607-624,1317-1321,1351. Ошибка SDL_InitSubSystem фатальна. Открывается default playback S16 stereo 44100. Ошибка открытия логируется, при успехе сразу resume. Флаг enabled изначально false. При len>0 callback меняет размер байтового вектора, вызывает getAudioData, отправляет ровно len через SDL_PutAudioStreamData. Четвёртый аргумент игнорируется. При выключении заполняет все байты нулями, иначе делегирует len/4 кадров (S:1168-1174). enable ставит true, resume и возвращает {44100,2}, disable ставит false и pause (S:1012-1021).

Клиент включает выход до создания микшера. При отсутствии m_mainMixer его callback ничего не пишет, иначе MainMixer.read → Mixer.read, extraMix вызывает Voice.mix при наличии (client/StarClientApplication.cpp:240-242,499-505, F:144-146). Базовая реализация нулит лишь sampleCount значений (application/StarApplication.cpp:35-38). В S:785-790 после shutdown есть close, в деструкторе ещё один условный close (S:646-651). Не переносить предположение о безопасном повторном закрытии без проверки.

### 2.4. Дословные шаблоны

Все явные throw и error из A. Строки 192,196,252 относятся к STAR_STREAM_AUDIO, 252 — лог. 289 и 296 — StarException, остальные throw — AudioException. В диагностике magic непечатаемые байты заменяются на '?' (A:96-111,140-145). A:150 передаёт фактический размер, затем offset+dataSize. Дополнены ошибки смежных границ.

~~~text
A:92  Wav file is wrong size, reports {} is actually {}
A:98  Wav file has wrong magic bytes, got `{:c}{:c}{:c}{:c}' and `{:c}{:c}{:c}{:c}' but expected `RIFF' and `WAVE'
A:107  Wav file fmt subchunk has wrong magic bytes, got `{:c}{:c}{:c}{:c}' but expected `fmt '
A:117  fmt subchunk is sized wrong, expected 20 got {}.  Is this wav file not PCM?
A:121  audioFormat data indicates that wav file is something other than PCM format.  Unsupported.
A:130  Only 16-bit PCM wavs are supported.
A:132  Sanity check failed, ByteRate is wrong
A:134  Sanity check failed, BlockAlign is wrong
A:143  Wav file data subchunk has wrong magic bytes, got `{:c}{:c}{:c}{:c}' but expected `data'
A:150  Wav file data size reported is inconsistent with file size, got {} but expected {}
A:192  Failed to open cloned audio device
A:196  Cloned audio device has no data
A:252  Failed to open ogg stream: error code {}
A:289  Cannot seek ogg stream Audio::seekTime
A:296  Cannot seek ogg stream in Audio::seekSample
A:321  Error in Audio::read ({})
A:528  File does not appear to be a valid ogg bitstream
A:544  Failed to open uncompressed audio stream during copy
A:548  Failed to open compressed audio stream during copy
core/StarIODevice.cpp:23  Failed to read full buffer in readFull, eof reached.
core/StarIODevice.cpp:25  Failed to read full buffer in readFull
M:368  Error reading audio '{}': {}
S:498  Couldn't initialize SDL Audio: {}
S:620  Application: Could not open audio device, no sound available!
base/StarAssets.cpp:1458  Could not load audio asset '{}', using placeholder default.
{}
base/StarAssets.cpp:1630  Embedded audio is of wrong type
~~~

## 3. Повторно используемые части Blood

- **M11**. main.blood:1933-1969,1970-2014,2015-2032 и wiki/m11-audio.md:3-5. Есть f64 perceptual, LE helpers, проверка части WAV, remap, 8× и ramp. audio_wav_info возвращает только Option пары, требует минимум 44 байта и положительные C,R, не проверяет RIFF size, fmt length, data и границы. Расширить для PCM/ошибок. **Расхождение EOF** в main.blood:1990-2006 индекс использует take вместо Sreq (A:700-738). На коротком чтении материал растягивается и пропадает сигнал для loop. Нужны также курсор, consumed и dispatch трёх веток. Повторно использовать AudioFormatInfo (main.blood:4745-4746,4792).
- **E166**. main.blood:41840-41891 содержит MixiInst, setters и остановку, seek меняет поле времени. В main.blood:41892-41960 есть MixrState, группы, эффекты, часы и clamp. Нет коллекции активных голосов с PCM, истории фильтров и выполнения read. mixr_lowpass_apply возвращает копию входа (main.blood:41961-41970). Тесты setters и рамп main.blood:41971-41999. Границы также в wiki/m04ax-mixer.md:7-10,14-16,20. Добавить состояние чтения рядом с MixiInst, синхронизировать время с курсором.
- **E186**. main.blood:47827,47850,47874-47883,48025-48035 и wiki/m04br-weather-emote-recipe-codex.md:12-16. Детектор chatter→эмоция, тесты регистра и привязок. Оснований автоматически проигрывать звук по номеру эмоции здесь нет.
- **E192**. RadioMsgM.chatter_sound из JSON, сохраняется при перестройке species (main.blood:49383,49415,49423,49438,49689, wiki/m04bx-radio-falling-playertypes.md:8-12). Управляет popup. При непустом пути и textSpeed>0 останавливает предыдущий, создаёт instance с loops=−1, отдельно вызывает GUI play и stop при Persist/dismissed (frontend/StarRadioMessagePopup.cpp:75-78,88-94,145-159). Не запускать при чтении базы.
- **E194**. main.blood:50240-50248,50267-50272,50529,50538, wiki/m04bz-effectemitter-universesettings-biome.md:9. fefx_render суммирует (индекс источника, количество). game/StarEffectEmitter.cpp:88-92 передаёт каждый результат sounds(position) в addAudio до postRender. Для живого пути нужны сами экземпляры. RenderCbSink.audios и rcb_add_audios уже копят ID без смещения (main.blood:48457-48459,48487-48494). Связать ID с голосами на стороне поставщика, сохранить счётчики для прежних тестов.

## 4. Инъекции и Deferred

- Передавать resolver пути → байты/имя или готовый clip. Assets::audio/queueAudios/tryAudio и postprocess принадлежат загрузке (base/StarAssets.cpp:645-676,1410-1411,1445-1459,1620-1635,1679-1690). Для embedded ByteArray имя «<embedded audio>», иначе basePath. compressed требует postprocess, при totalTime **строго меньше** audioDecompressLimit распаковывается копия. Placeholder при настроенном missingAudio. Deferred — реальная очередь Assets, libvorbisfile и альтернативный STAR_STREAM_AUDIO (A:154-160,177-208,342-384,477-495).
- Передавать snapshot Root configuration и mute. Effects и Cinematic читают sfxVol, Music — musicVol, Instruments — instrumentVol, проценты /100 → perceptual. Cinematic не заглушается флагами, Instruments следует muteSfx. Переход mute/unmute за 1 s к 0/кэшированному значению, обычное изменение при отсутствии mute без рампы. F:26-51. Клиент update затем setSpeed(GlobalTimescale), MainMixer ограничивает снизу 0 (client/StarClientApplication.cpp:971-972,1286-1287, F:136-138).
- Инжектировать attenuation или geometry.diff, player, camera и три поля /sfx.config. F:78-117 выбирает ближайший diff, при равенстве камеру. Нулевая дистанция → 0. x=diff.x/d, incidence=−x для c=0, иначе x. maxD=baseMaxDistance·range·lerp((incidence+1)/2,stereoAdjustmentRange[0],stereoAdjustmentRange[1]). attenuation=clamp(d/maxD,0,1)^(1/attenuationGamma). Под водой lowpass(32), echo(0.2,0.6,0.4) с ramp 0.5 s, на суше remove за 0.5, без мира remove с 0. Voice.update до Mixer.update (F:66-76,114-129).
- Инжектировать epoch-ms один раз на read (M:273-275), отдельно игровой dt, extraMix и выход open/resume/pause/put/close. Deferred — живой SDL, гарантии вызовов ОС, захват микрофона и Voice, граф объектов Root/GUI (S:607-623,667-695, F:26-28,114-129).

## 5. Headless-модель (предложение)

В тесте разделить неизменяемый clip и cursor на ID голоса. Вход шага — MixrState, ID→(MixiInst,cursor,gains), история эффектов, явный порядок обхода, T, frames, scripted partial/seek/error, extraMix. Выход — PCM, consumed, позиции, loops, finished, рампы, история, журнал вызовов/ошибок. Отдельный update проверяет удаление и attenuation. Не считать выбранный тестом порядок порядком HashMap. Основание A:386-419,628-747, M:240-419,490-514.

Fake sink запрашивает len байт, записывает число вызовов render, переданные frames и put, сравнивает байты и состояние enabled. Отдельно моделировать init failure, open failure и отсутствие mixer. Изоляция по S:496-498,609-623,1012-1021,1168-1174 и client/StarClientApplication.cpp:499-505. Для live-адаптера предложено занулять весь блок до делегирования и закрывать устройство ровно один раз. Это защитные решения порта.

## 6. Векторы для Blood

Если не указано иное, единичные коэффициенты, без эффектов, источник mono с частотой выхода. Ожидания выведены из указанных строк.

| Вход | Ожидание | Основание |
|---|---|---|
| WAV 48 байт, RIFF size 40, fmt 16, PCM1 mono 8 kHz, byteRate 16000, align 2, bits 16, data 4, байты 00 80 FF 7F | 2 кадра, 0.00025 s, read(3) → [−32768,32767], затем 0. seekTime(0.000125) возвращает к 32767 | A:85-170,434-475,638-652 |
| Изменять одно поле WAV за раз. RIFF size 39, fmt 15, bits 8, data 6 | Соответственно A:92 (47,48), A:117 (19), A:130, A:150 (48,50). Увеличить только физический и RIFF размеры на 2 при data 4 → хвост игнорируется | A:89-151,161-170 |
| partial даёт 1,2,0 при capacity 5. Копия PCM после одного полного кадра | read=3, оставшиеся два слота нетронуты. Копия начинает с того же кадра, её чтение не двигает оригинал | A:386-391,540-552,638-651 |
| 44100→22050, D=2, только [100,−200] | Sreq=4,K=2 → [−50], return 1. Текущий M11 даст [100,−200] | A:700-746, main.blood:1990-2007 |
| [1,2,3,4] stereo→3 при той же частоте | [1,2,2,3,4,4]. При capacity 2 и Cout=3 вернуть 0 без продвижения | A:654-657,675-695 |
| F=4 кадра, [1000]×4, inst=0.5, stereo gains [1,0.5] | [250,125]×4. Отдельно [30000]+[10000] → 32767, [−32768] → −32767 | M:359-365 |
| 4 кадра, master 1→0 за блок, [1000]×4 | [1000,750,500,250], master после блока 0 | M:265-271,359-365,411-418 |
| [7,8], loops=1, запрос 4, затем 1, затем update | [7,8,7,8], loops=0, finished=false. Далее [0], finished=true, затем удалён | M:277-290,323-336,490-505 |
| R=1000, T=100, 6 кадров, start=102, stop=103, fade=2, длинный источник 1000 | [0,0,1000,1000,500,0], consumed=4, finished=true. start=107 отдельно → тишина без чтения | M:273-294,315-323,337-357 |
| Пустая очередь, extraMix пишет [100,100], эффект обнуляет, amount 0→1 | [100,50]. Отдельно echo длины 1, dry=1, wet=0.5, блоки [100], [0,0] → [100], [50,25] | M:377-407,445-475 |
| Ошибка AudioException при первом read одного голоса, другой выдаёт 42 | Одна запись M:368, первый finished, второй слышен. Для ov_read OV_HOLE затем 4 байта → 2 значения | M:367-374, A:307-324 |
| len=0, затем 8 disabled, затем 8 enabled с mixer | Нет put, затем 8 нулевых байт без render, затем 2 кадра и put 8 | S:611-618,1168-1174 |

## 7. Риски и волны

1. **PCM и курсор**. Расширить M11, проверить короткое чтение и смену каналов. Deferred — политика для C/R=0, переполнений unsigned и присваивания между форматами (A:123-136,540-558,654-664,700-726). Не переносить неопределённое поведение как эталон.
2. **Блок Mixer поверх E166**. Проверить двойную громкость, pitch без записи, stopAll и clock. При loops<0 и нулевом прогрессе (пустой источник или R'=0) цикл может не завершиться. Предложение — прекратить после повторного пустого чтения с начала и диагностировать, отдельно от совместимых векторов (M:233-238,305-336,359-374, A:700-709).
3. **Эффекты и потребители**. Добавить историю между блоками, затем подключить ID, радио, настройки и мир. Deferred — точный порядок карт при насыщении и нескольких эффектах, различия f32/f64 у границ i16 (base/StarMixer.hpp:159-169, M:359-407, main.blood:41841-41845,41959-41970).
4. **Fake sink → SDL и Vorbis**. Сначала проверить длины и жизненный цикл. Deferred — гарантия len%4=0, неуспешный open с последующим enable, синхронизация запуска и shutdown. В исходнике enabled и finished обычные bool, finished() без lock, update читает позицию под queueMutex, setters используют mutex экземпляра. Для порта определить владельца, публикацию состояния и остановку callback до освобождения данных (S:619-623,646-651,785-790,1012-1021,1351, base/StarMixer.hpp:86-87, M:50-53,68-71,171-173,490-505). Реальная задержка, драйвер и поведение внешнего кодека без стенда не подтверждены.
