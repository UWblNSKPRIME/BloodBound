# Инструменты: fastsh и obscura MCP

Оба сервера уже установлены и прописаны в глобальном конфиге OpenCode (`C:\Users\freska\.config\opencode\opencode.json`):

- **fastsh** — `C:\Users\freska\AppData\Local\fastsh\fastsh.exe mcp` (быстрый shell/MCP, `run`/`batch`/`session`; также CLI-подкоманды `run`/`batch`/`doctor`/`stats`).
- **obscura** — `D:\opencode_tmp\obscura\app\obscura.exe mcp --stealth` (headless-браузер для веб-скрейпинга; CLI: `fetch`/`scrape`/`serve`).

Использование в проекте: fastsh — для быстрых поисков/подсчётов по дереву OpenStarbound; obscura — для проверки веб-страниц (документация, вики) без ручного браузера.

Примечание: MCP-инструменты появляются в сессии после перезапуска приложения (конфиг читается при старте).
