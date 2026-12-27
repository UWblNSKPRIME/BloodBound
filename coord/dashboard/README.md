# BloodBound progress dashboard

Localhost-панель прогресса порта (проекция `coord/` + `wiki/` + `git log`). Источник истины — `coord/tasks.json` и вики; панель ничего не решает и не заменяет реестры.

## Запуск

Из каталога `BloodBound/`:

```
bun coord/dashboard/serve.mjs
```

Открыть: **http://localhost:7317** (хост 127.0.0.1; порт меняется переменной `DASH_PORT`).

- `GET /` — страница со свежим снимком данных;
- `GET /api/data` — JSON для автообновления (страница опрашивает его каждые 15 с);
- `GET /raw?p=wiki/<file>.md` или `coord/reports/<file>.md` — просмотр исходного markdown (только `wiki/` и `coord/`, кроме `coord/dashboard/`).

Без сервера работает и статический снимок: `coord/dashboard/index.html` (самодостаточный файл со встроенными данными; ссылки на markdown в нём неактивны).

## Обновление

```
bun coord/dashboard/build.mjs
```

пересобирает `index.html` из `coord/tasks.json`, `coord/agents.json`, `coord/action-log.jsonl`, `coord/status-board.md`, `coord/reports/*.md`, `wiki/*.md` и `git log`. Тот же сбор данных выполняется на каждый запрос сервера, поэтому при запущенном `serve.mjs` страница свежая без пересборки.

**Правило (PLAN.md §6.1):** ORC пересобирает снимок и коммитит `coord/dashboard/` вместе с каждой новой/обновлённой wiki-страницей (шаг gate после `blood build` и dead-name audit). Агент `claude-rcn-01` (роль DASH) может перегенерировать снимок после своих отчётов и улучшать `coord/dashboard/*` (UI, сборщик данных); остальные файлы проекта ему недоступны для записи.

## Файлы

| Файл | Назначение |
|---|---|
| `collect.mjs` | сбор данных: задачи, этапы, агенты, журнал, отчёты, вики, коммиты, тесты из `status-board.md` |
| `page.mjs` | HTML/CSS/JS страницы (тёмная тема, адаптив, фильтры по статусу и этапу, поиск по вики, рендер `status-board.md`) |
| `build.mjs` | запись статического снимка `index.html` |
| `serve.mjs` | сервер `Bun.serve` на `127.0.0.1:7317` |
| `index.html` | сгенерированный снимок (не править вручную — генерируется `build.mjs`) |
