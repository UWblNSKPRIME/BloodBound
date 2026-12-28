# DASH-FIX-01 — восстановление локального дашборда BloodBound

На 127.0.0.1:7317 отсутствовал listener, процесс Bun с serve.mjs не работал. ORC получил connection refused. Статический снимок был исправен. Причина завершения прежнего процесса не установлена. Прямой запуск из README работает на переднем плане, может завершиться вместе с консолью и сам не восстанавливается. Падение из-за данных или запроса не воспроизведено. В UTF-8 и в HTTP-ответе ссылка «← к панели» корректна. serve.mjs и README.md не менял.

## Изменения

- coord/dashboard/start-dashboard.ps1, строки 1–43. Скрытый запуск Bun, mutex и проверка занятого порта, PID и журналы в Temp. При ненулевом коде выхода повтор через 2 с. При коде 0 watchdog завершает работу.
- coord/dashboard/collect.mjs, строки 54–55 и 133–139. Поддержаны оба заголовка «Следующие шаги» и «Следующий шаг». В задачи этапов добавлены поля для деталей, включая зависимости, критерии приёмки, артефакты, lease и heartbeat.
- coord/dashboard/page.mjs, строки 245–248 и 374–387. Фильтр проверяет фактический этап, поэтому E198-T0 из OPS больше не попадает в E198. Артефакты вне доступных каталогов, включая main.blood, отображаются текстом.
- coord/dashboard/index.html, строка 227 и клиентский код с 239 и 368. Пересобран командой bun coord/dashboard/build.mjs из текущих данных. До работы файл уже отличался от HEAD. Снимок до добавления этого отчёта содержит 22/39 задач, 19/36 этапов, 264 wiki и 46 отчётов.

## Запуск и восстановление после перезагрузки

В PowerShell выполнить ту же команду. Автозагрузка Windows не настроена.

~~~powershell
Set-Location D:\Projects\BloodStarBound\BloodBound
Start-Process -FilePath powershell.exe -ArgumentList '-NoProfile -ExecutionPolicy Bypass -File coord/dashboard/start-dashboard.ps1' -WorkingDirectory $PWD.Path -WindowStyle Hidden -PassThru | Select-Object Id
~~~

Watchdog PID 12532. Из корня BloodBound через Start-Process -WindowStyle Hidden запущен (Get-Command bun).Source с аргументом coord/dashboard/serve.mjs, PID 27904. Каталог C:\Users\freska\AppData\Local\Temp\opencode\bloodbound-dashboard\ содержит watchdog.pid, server.pid, watchdog.log, server.log и server.err.log. Последние два файла перезаписываются при старте Bun, последние 20 строк stderr после сбоя сохраняются в watchdog.log.

## Проверки

- После закрытия стартовой оболочки и через 4 с после тестового сбоя процесс работал. Остановлен только свой Bun PID 28084, сверены PID, родитель и команда. В 12:17:23 +03:00 зафиксирован exit=-1, в 12:17:25 запущен PID 27904. Повторный старт watchdog во время паузы завершился без дубликата. Один listener на 127.0.0.1:7317.
- Invoke-WebRequest к http://localhost:7317 дал 200 для / и /index.html, в HTML есть BloodBound и E198-T0. /api/data вернул 200 и JSON с counters.total=39, 39 задачами в stages[].tasks, leaseTtlMin=30, reports.length=46 до записи отчёта и 47 после записи, nextSteps.length=5.
- /raw?p=wiki/m13j-biomeplacement.md вернул 200, E211 и «← к панели». /raw?p=../... и /raw?p=main.blood вернули 404.
- dash-check.mjs разобрал JSON и клиентский скрипт в файле. В Bun с имитацией DOM для файла и HTTP отрисовались 39 задач, 5 шагов, раскрылись 39 карточек. E198 показывает 3 задачи без OPS. Таймер 15000 мс и ссылки активны только по HTTP. Автоматическая проверка среды заблокировала команду запуска Edge без окна с сообщением «blocked by policy», визуальная проверка в браузере не проведена.

## Повторная проверка ORC

~~~powershell
Get-NetTCPConnection -LocalPort 7317 -State Listen
$base = 'http://localhost:7317'
(Invoke-WebRequest -UseBasicParsing "$base/").StatusCode
$data = Invoke-RestMethod "$base/api/data"
$data.counters.total, $data.leaseTtlMin, $data.reports.Count
(Invoke-WebRequest -UseBasicParsing "$base/raw?p=wiki/m13j-biomeplacement.md").Content.Contains('E211')
Get-Content "$env:TEMP\opencode\bloodbound-dashboard\watchdog.log" -Tail 5
~~~
