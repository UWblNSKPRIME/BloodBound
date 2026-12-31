// Pure projection of the playable-release roadmap: plan (coord/plan.json or seed) + evidence index.
export const PLAN_ID = "playable-2026-12-31";

const x = (chk) => ({ kind: "command", ...chk });

export const PLAN_SEED = {
  schemaVersion: 1,
  planId: PLAN_ID,
  revision: 1,
  scopeApproved: false,
  developmentBuild: null,
  candidate: null,
  evidenceIndex: "coord/playable-evidence.jsonl",
  today: "Preview загружает 102 источника и PNG титула. Игровой сеанс не подтверждён.",
  todayRef: "docs/playable-release-plan.md:36–47",
  phases: [
    {
      id: "P0", order: 0, title: "Доказуемый старт и эталон",
      outcome: "Все гейты и preview воспроизводятся на одном снимке",
      requires: [], estimateWaves: { min: 2, max: 4, openEnded: false },
      taskIds: ["E218-T1", "E223-T1", "E228-T1", "E229-T1", "E230-T1", "E231-T1", "E232-T1"],
      risk: "Меняющиеся подписки и смешанные сборки",
      command: { argv: ["bun", "scripts/playable.mjs", "baseline"], available: false },
      checks: [
        x({ id: "P0a", revision: 1, owner: "ORC",
          expect: "Гейты одного снимка, 102 источника, title.config, Loaded PNG, exit 0 и отказ при пропавшем pak",
          profiles: ["clean", "workshop", "missing-pak"], proof: ["manifest", "gates", "log"] }),
        { id: "P0b", revision: 1, kind: "review", owner: "RCN",
          expect: "Эталоны патчей, подключения и записи сектора, аудит 39 карточек",
          profiles: ["reference"], proof: ["trace", "audit"] },
      ],
    },
    {
      id: "P1", order: 1, title: "Клиент открывается, показывает титул и реагирует",
      outcome: "Окно открывается, настоящий титул нарисован, ввод меняет кадр и экран",
      requires: ["P0"], estimateWaves: { min: 5, max: 9, openEnded: false },
      taskIds: ["E218-T1", "E225-T1", "E226-T1", "E227-T1", "E228-T1", "E231-T1"],
      risk: "Вызовы драйвера, шрифты и масштабирование",
      command: { argv: ["bun", "scripts/playable.mjs", "title"], available: false },
      checks: [
        x({ id: "P1a", revision: 1, owner: "ORC",
          expect: "Окно SDL3/OpenGL переживает resize и focus, два кадра до/после ввода различаются, закрытие — exit 0",
          profiles: ["clean"], proof: ["frames", "log"] }),
        x({ id: "P1b", revision: 1, owner: "ORC",
          expect: "Фон и читаемый текст из реальных ресурсов, курсор и активные кнопки; мышью и клавиатурой открыть выбор персонажа, вернуться и выйти",
          profiles: ["clean", "missing-asset"], proof: ["frames", "events"] }),
      ],
    },
    {
      id: "P2", order: 2, title: "Один путь сеанса для локальной игры и сети",
      outcome: "Локальная пара и реальный TCP-обмен подтверждают один сеанс",
      requires: ["P0"], estimateWaves: { min: 6, max: 11, openEnded: false },
      taskIds: ["E217-T1", "E218-T1", "E221-T1", "E229-T1", "E230-T1", "E231-T1"],
      risk: "Собственные клиент и сервер могут одинаково ошибаться",
      command: { argv: ["bun", "scripts/playable.mjs", "session"], available: false },
      checks: [
        x({ id: "P2a", revision: 1, owner: "ORC",
          expect: "Локальный сервер и клиент в одном процессе: подключение подтверждено, разъединение и повтор; временная подстановка мира Injected не даёт P3",
          profiles: ["clean"], proof: ["manifest", "log"] }),
        x({ id: "P2b", revision: 1, owner: "ORC",
          expect: "Тот же обмен по TCP loopback между процессами, контрольные байты сходятся, несовместимая версия отклонена, порт свободен",
          profiles: ["clean", "incompatible-version"], proof: ["trace", "log"] }),
      ],
    },
    {
      id: "P3", order: 3, title: "Управляемый персонаж в настоящем мире",
      outcome: "Персонаж создан, входит в мир, ходит, сталкивается и пересекает границу сектора",
      requires: ["P1", "P2"], estimateWaves: { min: 10, max: 18, openEnded: false },
      taskIds: ["E217-T1", "E218-T1", "E219-T1", "E220-T1", "E221-T1", "E222-T1", "E223-T1", "E225-T1", "E228-T1", "E230-T1"],
      risk: "Модель WorldLayout не производит сама весь мир",
      command: { argv: ["bun", "scripts/playable.mjs", "enter", "--seed", "42"], available: false },
      checks: [
        x({ id: "P3a", revision: 1, owner: "ORC",
          expect: "Создание и выбор персонажа, вход, WorldStart, тайлы и сущности совпадают с эталоном для seed 42",
          profiles: ["clean"], proof: ["state", "frames", "log"] }),
        x({ id: "P3b", revision: 1, owner: "ORC",
          expect: "Ввод: ходьба, прыжок, столкновение, посадка, граница сектора; камера следует, клиент и сервер сходятся",
          profiles: ["clean"], proof: ["frames", "trace"] }),
      ],
    },
    {
      id: "P4", order: 4, title: "Первая игра, к которой можно вернуться",
      outcome: "Добыть → построить → выйти → перезапустить → найти постройку",
      requires: ["P3"], estimateWaves: { min: 8, max: 15, openEnded: false },
      taskIds: ["E217-T1", "E218-T1", "E219-T1", "E220-T1", "E221-T1", "E222-T1", "E225-T1", "E228-T1", "E230-T1"],
      risk: "Потеря прогресса при раздельной записи",
      command: { argv: ["bun", "scripts/playable.mjs", "persist", "--seed", "42"], available: false },
      checks: [
        x({ id: "P4a", revision: 1, owner: "ORC",
          expect: "Добыча, инвентарь и панель, крафт по рецепту, постройка и использование объекта; счётчики и конкретный тайл меняются",
          profiles: ["clean"], proof: ["state", "frames", "log"] }),
        x({ id: "P4b", revision: 1, owner: "ORC",
          expect: "После выхода и перезапуска персонаж, мир, тайл, объект и слоты сохранены; ошибка записи не теряет последнее подтверждённое состояние",
          profiles: ["clean", "write-failure"], proof: ["state", "trace"] }),
      ],
    },
    {
      id: "P5", order: 5, title: "G1, неизменённые моды работают в игре",
      outcome: "Утверждённый набор модов даёт проверенный игровой эффект без неожиданных ошибок Lua",
      requires: ["P4"], estimateWaves: { min: 6, max: 14, openEnded: false },
      taskIds: ["E216-T1", "E217-T1", "E218-T1", "E220-T1", "E221-T1", "E222-T1", "E224-T1"],
      risk: "Загрузка скрывает невызванный скрипт",
      command: { argv: ["bun", "scripts/playable.mjs", "mods", "--matrix", "g1"], available: false },
      checks: [
        x({ id: "P5a", revision: 1, owner: "ORC",
          expect: "Порядок и результат JSON, .patchlist, .patch.lua и загрузочных скриптов совпадает с эталоном; сломанный контрольный мод даёт эталонную диагностику",
          profiles: ["clean", "conflict"], proof: ["trace", "log"] }),
        x({ id: "P5b", revision: 1, owner: "ORC",
          expect: "Для каждого утверждённого мода: ID, версия, хеш, порядок, сценарий и эффект после перезапуска; две дроби — моды и сценарии",
          profiles: ["g1"], proof: ["matrix", "state"] }),
      ],
    },
    {
      id: "P6", order: 6, title: "G2, совместная игра без расхождения мира",
      outcome: "Сервер, два клиента, общий мир, чат, переподключение и модифицированный повтор",
      requires: ["P4", "P5"], estimateWaves: { min: 7, max: 14, openEnded: false },
      taskIds: ["E218-T1", "E220-T1", "E221-T1", "E222-T1", "E223-T1", "E224-T1", "E228-T1", "E229-T1", "E230-T1", "E231-T1"],
      risk: "Сообщение joined не доказывает репликацию",
      command: { argv: ["bun", "scripts/playable.mjs", "coop", "--clients", "2"], available: false },
      checks: [
        x({ id: "P6a", revision: 1, owner: "ORC", requires: ["P4"],
          expect: "Сервер + два клиента (три процесса): A и B видят друг друга, двигаются, чат, команда, изменение тайла и сущности; состояния сходятся",
          profiles: ["clean"], proof: ["state", "trace"] }),
        x({ id: "P6b", revision: 1, owner: "ORC",
          expect: "С набором G1: эффект мода на обеих сторонах, поздний вход, обрыв и возврат B, перезапуск сервера — без двойников",
          profiles: ["g1"], proof: ["state", "trace"] }),
      ],
    },
    {
      id: "P7", order: 7, title: "Полная игра от старта до продолжения после финала",
      outcome: "Основная цепочка пройдена, бой, смерть и возрождение работают, прогресс продолжается после финала",
      requires: ["P4"], estimateWaves: { min: 18, max: 35, openEnded: true },
      taskIds: ["E217-T1", "E218-T1", "E219-T1", "E220-T1", "E221-T1", "E222-T1", "E223-T1", "E224-T1", "E225-T1", "E226-T1", "E227-T1", "E228-T1", "E230-T1", "E231-T1"],
      risk: "Один удачный маршрут может скрыть недоступную систему",
      command: { argv: ["bun", "scripts/playable.mjs", "campaign", "--profile", "clean"], available: false },
      checks: [
        x({ id: "P7a", revision: 1, owner: "ORC",
          expect: "Начало, путешествия и прогрессия: вступление, корабль, планета, биомы, подземелья, переходы систем; прогресс продолжается",
          profiles: ["clean"], proof: ["state", "trace"] }),
        x({ id: "P7b", revision: 1, owner: "ORC",
          expect: "Бой, урон, состояния, лечение, смерть и возрождение, задания NPC и босс; после финала прогресс продолжается",
          profiles: ["clean"], proof: ["state", "trace"] }),
        x({ id: "P7c", revision: 1, owner: "RCN",
          expect: "Матрица «система → сценарий → эталон → результат → пробел»: сложности, торговля, строительство, жидкости, настройки, звук",
          profiles: ["clean"], proof: ["matrix", "frames"] }),
      ],
    },
    {
      id: "P8", order: 8, title: "Проверка кандидата и поставка",
      outcome: "Кандидат проверен независимо, решение владельца зафиксировано, опубликован именно проверенный комплект",
      requires: ["P5", "P6", "P7"], estimateWaves: { min: 5, max: 10, openEnded: false },
      taskIds: ["E231-T1", "E232-T1", "E232-T2"],
      risk: "Выпуск другой сборки или проверка только на компьютере разработчика",
      command: { argv: ["bun", "scripts/playable.mjs", "release", "--matrix", "all"], available: false },
      checks: [
        x({ id: "P8a", revision: 1, owner: "ORC",
          expect: "Единый комплект клиента и сервера, хеши и инструкции; запуск и выход на чистой машине без дерева разработки",
          profiles: ["clean"], proof: ["manifest", "log"] }),
        x({ id: "P8b", revision: 1, owner: "ORC",
          expect: "Повтор P0–P7 на кандидате, длительный сеанс и циклы загрузки; пороги времени, памяти и задержки зафиксированы до замеров",
          profiles: ["clean", "g1"], proof: ["manifest", "state", "metrics"] }),
        x({ id: "P8c", revision: 1, kind: "review", owner: "VER",
          expect: "Независимый обзор D1–D7 по артефактам; 39/39 и ACCEPT по G3; решение владельца — только затем тег и публикация",
          profiles: ["clean"], proof: ["report", "audit"] }),
      ],
    },
  ],
  definition: [
    { id: "D1", label: "запуск и управление", checkIds: ["P1a", "P1b", "P7c", "P8a"] },
    { id: "D2", label: "вход в мир", checkIds: ["P2a", "P2b", "P3a", "P3b", "P4a", "P7a"] },
    { id: "D3", label: "действия и сохранение", checkIds: ["P4a", "P4b"] },
    { id: "D4", label: "моды", checkIds: ["P5a", "P5b"] },
    { id: "D5", label: "совместная игра", checkIds: ["P6a", "P6b"] },
    { id: "D6", label: "прохождение", checkIds: ["P7a", "P7b", "P7c"] },
    { id: "D7", label: "проверенная поставка", checkIds: ["P8a", "P8b", "P8c"] },
  ],
  capabilities: [
    { id: "entry", label: "Вход и ресурсы", state: "observed", source: "main.blood:6677,64359–64427",
      note: "CLI выбирает pak/opensb, добавляет каталоги и Workshop, проверяет base и opensb_base, читает title.config; --json разрешает один путь; --check/--json выходят до декодирования картинки." },
    { id: "preview", label: "Preview: видимый результат", state: "observed", source: "main.blood:64423–64442; docs/playable-release-plan.md:36–47",
      note: "Читает backdropImages[0][1], декодирует PNG, печатает OK и Loaded и возвращает exit 0. Кадра, ввода, мира и сервера в этом пути нет. 102 — число источников, а не модов." },
    { id: "patch-lua", label: "Патчи и Lua-рантайм", state: "model", source: "main.blood:64210,64429–64432,137506–137546; wiki/m19p-lua53-c-runtime.md:7–11",
      note: "Есть путь Lua 5.3.6 C FFI, обход .patch, .patch.lua, .patch0…9; при разрешении титула другие игровые ресурсы могут не запрашиваться. Открыты время жизни PakhIndex и подключение pord к live JSON." },
    { id: "gameplay", label: "Игровая логика", state: "model", source: "wiki/m13u-world-layout.md:22–25; wiki/m20b-world-storage.md:40–49; wiki/m19q-lua-bindings-entity.md:26–29; coord/reports/E222-T1--midori-ver-drafts--r3.md:3–8",
      note: "Раскладка мира, секторы в памяти, ответы хоста для Lua-сущности, обработчики снарядов — кандидаты на повторное использование; нужен вызов в сеансе и видимый эффект." },
    { id: "display", label: "Окно и отображение", state: "deferred", source: "main.blood:131826–131832; wiki/m23g-window-gpu-backend.md:9–11,24–27",
      note: "Записаны имена SDL-операций; выбор SDL3/OpenGL и адаптер отложены — реального кадра нет." },
    { id: "sound", label: "Звук", state: "deferred", source: "main.blood:144993–145003",
      note: "Есть декодер; реальный Vorbis и воспроизведение отложены." },
    { id: "movement", label: "Движение и столкновения", state: "model", source: "main.blood:71285–71323,71507–71553",
      note: "Тесты столкновений — основа отдельных проверок; в игровом сеансе не показано." },
    { id: "persistence", label: "Постоянное хранение", state: "recon", source: "wiki/m20b-world-storage.md:40–49; coord/reports/E218-T1--orc-impl--r2.md:23–26",
      note: "Модели мира и секторов в памяти; живая запись сектора, перезапуск и восстановление не подтверждены." },
    { id: "protocol", label: "Протокол и транспорт", state: "recon", source: "main.blood:14672–14683,14771–14779,15347–15352",
      note: "listen/connect есть, но выбранные тесты используют SimNet и SimPoll; реальное соединение процессов и согласование состояния мира не проверены." },
    { id: "coop", label: "Совместная игра", state: "unknown", source: "docs/playable-release-plan.md",
      note: "Нет подтверждённого сеанса: два клиента, общий мир, чат и переподключение не проверялись." },
    { id: "cards-e228-e231", label: "Карточки E228–E231", state: "recon", source: "coord/tasks.json; coord/reports/E228-T1--codex-rcn-20--r1.md … E231-T1--codex-rcn-23--r1.md",
      note: "done в реестре — подтверждена разведка; поиск MainInterface и UniverseServer в main.blood не дал совпадений." },
  ],
  blockers: [],
  decisions: [
    { id: "OWN-1", text: "Принять D1–D7 как дополнение к G1–G9; P4 — демонстрация; G1 и G2 обязательны для релиза", dueBefore: "P0", affectedChecks: ["P0a"], owner: "Владелец", state: "pending" },
    { id: "OWN-2", text: "Зафиксировать эталон: версия, обязательные моды и сочетания", dueBefore: "P5b", affectedChecks: ["P5b"], owner: "Владелец", state: "pending" },
    { id: "OWN-3", text: "Определить минимум G2 и внешнюю совместимость", dueBefore: "P6a", affectedChecks: ["P6a"], owner: "Владелец", state: "pending" },
    { id: "OWN-4", text: "Windows как первая цель, целевой ПК, бюджеты, длительность испытания и кто проводит независимое прохождение", dueBefore: "P8a", affectedChecks: ["P8a"], owner: "Владелец", state: "pending" },
  ],
  gates: { g1: null, g2: null, g3: null },
};

const STATE_LABEL = {
  pass: "пройден", failed: "провален", blocked: "блокер", waiting: "ждёт зависимостей",
  stale: "доказательство устарело", open: "не начат", review: "ждёт независимой проверки",
};

export function checkLabel(state) { return STATE_LABEL[state] || state; }

export function validatePlan(plan) {
  const errors = [];
  if (!plan || typeof plan !== "object") return ["план не является объектом"];
  if (typeof plan.planId !== "string" || !plan.planId) errors.push("нет planId");
  if (!Array.isArray(plan.phases) || !plan.phases.length) return errors.concat("нет фаз");
  const phaseIds = new Set();
  const checkToPhase = new Map();
  for (const p of plan.phases) {
    if (!p || !p.id) { errors.push("фаза без id"); continue; }
    if (phaseIds.has(p.id)) errors.push("дубликат фазы " + p.id);
    phaseIds.add(p.id);
    if (!Array.isArray(p.checks) || !p.checks.length) errors.push("фаза " + p.id + " без критериев");
    for (const c of p.checks || []) {
      if (!c || !c.id) { errors.push("критерий без id в " + p.id); continue; }
      if (checkToPhase.has(c.id)) errors.push("дубликат критерия " + c.id);
      checkToPhase.set(c.id, p.id);
    }
  }
  for (const p of plan.phases) {
    for (const r of p.requires || []) {
      if (!phaseIds.has(r)) errors.push("фаза " + p.id + " требует неизвестную фазу " + r);
    }
  }
  for (const c of plan.definition || []) {
    if (!c || !c.id) { errors.push("определение без id"); continue; }
    if (!Array.isArray(c.checkIds) || !c.checkIds.length) errors.push("определение " + c.id + " пустое");
    for (const id of c.checkIds || []) if (!checkToPhase.has(id)) errors.push("определение " + c.id + " требует неизвестный критерий " + id);
  }
  // acyclic phase graph (Kahn)
  const indeg = new Map([...phaseIds].map((id) => [id, 0]));
  const byId = new Map(plan.phases.map((p) => [p.id, p]));
  for (const p of plan.phases) for (const r of p.requires || []) if (byId.has(r)) indeg.set(p.id, indeg.get(p.id) + 1);
  const queue = [...indeg.keys()].filter((id) => indeg.get(id) === 0);
  let seen = 0;
  while (queue.length) {
    const id = queue.shift(); seen++;
    for (const p of plan.phases) if ((p.requires || []).includes(id)) {
      indeg.set(p.id, indeg.get(p.id) - 1);
      if (indeg.get(p.id) === 0) queue.push(p.id);
    }
  }
  if (seen !== phaseIds.size) errors.push("цикл в зависимостях фаз");
  // build check dependency graph; detect cycles
  const reqOf = (check, phase) => {
    const raw = Array.isArray(check.requires) ? check.requires : null;
    const base = raw ? raw.slice() : [];
    if (!raw) {
      const idx = (phase.checks || []).findIndex((c) => c.id === check.id);
      if (idx > 0) base.push(phase.checks[idx - 1].id);
      for (const r of phase.requires || []) for (const c of (byId.get(r)?.checks || [])) base.push(c.id);
    }
    const out = [];
    for (const r of base) {
      if (checkToPhase.has(r)) out.push(r);
      else if (byId.has(r)) for (const c of byId.get(r).checks || []) out.push(c.id);
      else errors.push("критерий " + check.id + " требует неизвестный критерий/фазу " + r);
    }
    return [...new Set(out)];
  };
  const deps = new Map();
  for (const p of plan.phases) for (const c of p.checks || []) deps.set(c.id, reqOf(c, p));
  const color = new Map();
  const visit = (id) => {
    if (color.get(id) === 1) { errors.push("цикл в зависимостях критериев у " + id); return true; }
    if (color.get(id) === 2) return false;
    color.set(id, 1);
    for (const d of deps.get(id) || []) if (visit(d)) return true;
    color.set(id, 2);
    return false;
  };
  for (const id of deps.keys()) visit(id);
  return [...new Set(errors)];
}

function parseEvidence(text) {
  const rows = [];
  const diagnostics = [];
  const seen = new Set();
  const lines = String(text || "").split(/\r?\n/);
  let n = 0;
  for (const line of lines) {
    if (!line.trim()) continue;
    n++;
    let row;
    try { row = JSON.parse(line); } catch { diagnostics.push("строка " + n + ": не JSON, пропущена"); continue; }
    if (!row || typeof row !== "object" || !row.type || !row.id || !row.planId) { diagnostics.push("строка " + n + ": нет type/id/planId, пропущена"); continue; }
    if (seen.has(row.id)) { diagnostics.push("дубликат id в доказательствах: " + row.id); continue; }
    seen.add(row.id);
    if (typeof row.sequence !== "number" || !isFinite(row.sequence)) { diagnostics.push("строка " + n + ": нет sequence, пропущена"); continue; }
    rows.push(row);
  }
  rows.sort((a, b) => a.sequence - b.sequence);
  return { rows, diagnostics };
}

function buildCheckGraph(plan) {
  const phases = new Map(plan.phases.map((p) => [p.id, p]));
  const checkToPhase = new Map();
  const checks = new Map();
  for (const p of plan.phases) for (const c of p.checks || []) { checkToPhase.set(c.id, p.id); checks.set(c.id, c); }
  const deps = new Map();
  for (const p of plan.phases) for (const c of p.checks || []) {
    const raw = Array.isArray(c.requires) ? c.requires : null;
    const base = raw ? raw.slice() : [];
    if (!raw) {
      const idx = (p.checks || []).findIndex((z) => z.id === c.id);
      if (idx > 0) base.push(p.checks[idx - 1].id);
      for (const r of p.requires || []) for (const cc of (phases.get(r)?.checks || [])) base.push(cc.id);
    }
    const out = [];
    for (const r of base) {
      if (checks.has(r)) out.push(r);
      else if (phases.has(r)) for (const cc of phases.get(r).checks || []) out.push(cc.id);
    }
    deps.set(c.id, [...new Set(out)]);
  }
  return { phases, checkToPhase, checks, deps };
}

function verdictFor(rowIds, verdicts, run) {
  let current = null;
  for (const v of verdicts) {
    if (!Array.isArray(v.runIds) || !v.runIds.some((id) => rowIds.includes(id))) continue;
    if (v.runIds.some((id) => !rowIds.includes(id))) continue;
    current = v;
  }
  return current;
}

function projectBuild(plan, graph, evidence, buildId) {
  const { phases, checks, deps } = graph;
  const verdicts = evidence.filter((r) => r.type === "verdict" && r.planId === plan.planId);
  const runs = buildId ? evidence.filter((r) => r.type === "run" && r.planId === plan.planId && r.buildId === buildId) : [];
  const blockers = (plan.blockers || []).filter((b) => b && !b.resolvedBy);
  const decisions = (plan.decisions || []).filter((d) => d && d.state === "pending");

  const rawState = new Map();
  for (const [id, c] of checks) {
    const reasons = [];
    const profiles = Array.isArray(c.profiles) && c.profiles.length ? c.profiles : ["default"];
    const proof = Array.isArray(c.proof) ? c.proof : [];
    const myRuns = runs.filter((r) => r.checkId === id);
    const profileRun = new Map();
    for (const pr of profiles) {
      const list = myRuns.filter((r) => r.profile === pr);
      if (list.length) profileRun.set(pr, list[list.length - 1]);
    }
    const currentRuns = [...profileRun.entries()].filter(([, r]) => (r.checkRevision ?? 1) === (c.revision ?? 1)).map(([, r]) => r);
    const staleRuns = [...profileRun.values()].filter((r) => (r.checkRevision ?? 1) !== (c.revision ?? 1));
    const latest = currentRuns.sort((a, b) => a.sequence - b.sequence);
    const missingProfiles = profiles.filter((pr) => !profileRun.has(pr));
    const missingArtifacts = [];
    for (const r of latest) {
      const kinds = new Set((Array.isArray(r.artifacts) ? r.artifacts : []).map((a) => a && a.kind).filter(Boolean));
      for (const k of proof) if (!kinds.has(k)) missingArtifacts.push(r.profile + ":" + k);
    }
    const failedRuns = latest.filter((r) => r.result !== "pass");
    if (failedRuns.length) reasons.push("прогон не прошёл: " + failedRuns.map((r) => r.profile).join(", "));
    let accepted = null;
    let selfAuthored = false;
    let partialAccept = false;
    for (const r of latest) {
      const v = verdictFor([r.id], verdicts, r);
      if (!v) continue;
      if (v.verdict === "REJECT") reasons.push("REJECT по прогону " + r.profile + (v.reportRef ? " (" + v.reportRef + ")" : ""));
      else if (v.verdict === "ACCEPT") {
        const authors = new Set(Array.isArray(r.authorIds) ? r.authorIds : []);
        if (authors.has(v.verifierId)) selfAuthored = true;
        else accepted = { ...v, runIds: latest.map((z) => z.id) };
      }
    }
    if (accepted) {
      const allRuns = latest.map((r) => r.id);
      const covered = Array.isArray(accepted.runIds) && allRuns.every((rid) => accepted.runIds.includes(rid));
      if (!covered) { partialAccept = true; accepted = null; }
    }
    if (selfAuthored) reasons.push("ACCEPT автора не считается независимой проверкой");
    if (partialAccept) reasons.push("ACCEPT покрывает не все обязательные прогоны");
    if (missingProfiles.length) reasons.push("нет прогонов профилей: " + missingProfiles.join(", "));
    if (missingArtifacts.length) reasons.push("нет артефактов: " + missingArtifacts.join(", "));
    if (staleRuns.length && !latest.length) reasons.push("есть только устаревшие прогоны (ревизия критерия изменена)");
    const openBlockers = blockers.filter((b) => (b.checkIds || []).includes(id));
    for (const b of openBlockers) reasons.push("блокер " + b.id + ": " + (b.cause || ""));

    let state;
    if (failedRuns.length || reasons.some((r) => r.startsWith("REJECT"))) state = "failed";
    else if (openBlockers.length) state = "blocked";
    else if (missingProfiles.length) {
      state = (latest.length || staleRuns.length) ? "open" : "open";
    } else if (!latest.length) {
      state = staleRuns.length ? "stale" : "open";
    } else if (missingArtifacts.length) state = "open";
    else if (accepted) state = "pass";
    else state = "review";
    rawState.set(id, { state, reasons: [...new Set(reasons)], latest, verdict: accepted, missingProfiles, missingArtifacts, profiles });
  }

  // dependency propagation (waiting)
  const finalState = new Map();
  const stateOf = (id, stack = new Set()) => {
    if (finalState.has(id)) return finalState.get(id);
    const s = rawState.get(id);
    let out = s.state;
    const unmet = (deps.get(id) || []).filter((d) => stateOf(d, stack) !== "pass");
    if (out === "open" && unmet.length) { out = "waiting"; }
    if (out === "review" && unmet.length) { out = "waiting"; }
    if (unmet.length && (s.state === "open" || s.state === "review")) s.reasons = [...new Set([...s.reasons, "ждёт критерии: " + unmet.join(", ")])];
    if (out === "stale" && unmet.length) out = "waiting";
    if (stack.has(id)) return "waiting";
    stack.add(id);
    finalState.set(id, out);
    return out;
  };
  for (const id of checks.keys()) stateOf(id);

  for (const [id, s] of rawState) s.state = finalState.get(id);
  return { rawState, runs, blockers, decisions, verdicts };
}

export function buildRoadmap({ plan, planSource = "seed", planError = null, evidenceText = "" } = {}) {
  const base = { available: false, valid: false, source: planSource, diagnostics: [], phases: [], definitions: [], capabilities: [], blockers: [], decisions: [], gates: null, nextAction: null, alternatives: [], taskToPhases: {}, release: null, milestones: {}, today: null, todayRef: null };
  if (!plan) {
    return { ...base, diagnostics: [planError || "План ещё не подключён"] };
  }
  const diagnostics = validatePlan(plan);
  if (diagnostics.length) {
    return { ...base, available: true, valid: false, planId: plan.planId || null, diagnostics };
  }
  const graph = buildCheckGraph(plan);
  const evidence = parseEvidence(evidenceText);
  const dev = projectBuild(plan, graph, evidence.rows, plan.developmentBuild ? plan.developmentBuild.id : null);
  const cand = plan.candidate ? projectBuild(plan, graph, evidence.rows, plan.candidate.id) : null;

  const phaseStates = new Map();
  const phaseOfCheck = graph.checkToPhase;
  const stateOfCheck = (id) => dev.rawState.get(id).state;
  const phaseState = (id) => {
    if (phaseStates.has(id)) return phaseStates.get(id);
    const p = graph.phases.get(id);
    const checks = (p.checks || []).map((c) => stateOfCheck(c.id));
    const reqStates = (p.requires || []).map((r) => phaseState(r));
    let st;
    if (reqStates.some((r) => r === "failed")) st = "failed";
    else if (checks.some((s) => s === "failed")) st = "failed";
    else if (checks.some((s) => s === "blocked")) st = "blocked";
    else if (checks.every((s) => s === "pass") && reqStates.every((r) => r === "done")) st = "done";
    else if (checks.some((s) => s === "pass" || s === "review")) st = "progress";
    else if (reqStates.some((r) => r !== "done")) st = "waiting";
    else st = "ready";
    phaseStates.set(id, st);
    return st;
  };

  const phases = plan.phases.map((p, pi) => {
    const checks = (p.checks || []).map((c) => {
      const s = dev.rawState.get(c.id);
      const lastRun = s.latest.length ? s.latest[s.latest.length - 1] : null;
      return {
        id: c.id, revision: c.revision ?? 1, kind: c.kind || "command", owner: c.owner || null,
        expect: c.expect || "", profiles: s.profiles, proof: Array.isArray(c.proof) ? c.proof : [],
        state: s.state, reasons: s.reasons,
        run: lastRun ? { id: lastRun.id, profile: lastRun.profile, result: lastRun.result, at: lastRun.at || null, exitCode: lastRun.exitCode, actual: lastRun.actual || null, expected: lastRun.expected || null, command: lastRun.command || null, authorIds: lastRun.authorIds || [] } : null,
        verdict: s.verdict ? { verifierId: s.verdict.verifierId, verdict: s.verdict.verdict, reportRef: s.verdict.reportRef || null, reportDigest: s.verdict.reportDigest || null, at: s.verdict.at || null } : null,
      };
    });
    return {
      id: p.id, order: p.order ?? pi, title: p.title || "", outcome: p.outcome || "",
      requires: p.requires || [], estimateWaves: p.estimateWaves || null,
      risk: p.risk || "", taskIds: p.taskIds || [],
      command: p.command || null,
      state: phaseState(p.id),
      checksTotal: checks.length,
      checksPassed: checks.filter((c) => c.state === "pass").length,
      checks,
    };
  });

  const definitions = (plan.definition || []).map((d) => {
    const states = d.checkIds.map((id) => stateOfCheck(id));
    let state;
    if (states.every((s) => s === "pass")) state = "pass";
    else if (states.some((s) => s === "failed")) state = "failed";
    else if (states.some((s) => s === "blocked")) state = "blocked";
    else if (states.some((s) => s === "review")) state = "review";
    else state = "open";
    return { id: d.id, label: d.label || "", checkIds: d.checkIds.slice(), state, missing: d.checkIds.filter((id) => stateOfCheck(id) !== "pass"), checkStates: d.checkIds.map((id) => ({ id, state: stateOfCheck(id) })) };
  });

  // next action: prefer regression (failed), then review, stale, open; skip passed/blocked/waiting
  const flat = [];
  for (const p of plan.phases) for (const c of p.checks || []) flat.push({ c, p, s: dev.rawState.get(c.id) });
  const runnable = flat.filter((f) => f.s.state === "failed" || f.s.state === "review" || f.s.state === "stale" || f.s.state === "open");
  const prio = { failed: 0, review: 1, stale: 2, open: 3 };
  runnable.sort((a, b) => (prio[a.s.state] - prio[b.s.state]) || ((a.p.order ?? 0) - (b.p.order ?? 0)) || (a.p.checks.indexOf(a.c) - b.p.checks.indexOf(b.c)));
  const toAction = (f) => ({
    checkId: f.c.id, phaseId: f.p.id, owner: f.c.owner || null, kind: f.c.kind || "command",
    state: f.s.state, expect: f.c.expect || "", proof: f.c.proof || [], reasons: f.s.reasons,
    command: f.p.command || null,
    missingProfiles: f.s.missingProfiles, missingArtifacts: f.s.missingArtifacts,
  });
  const nextAction = runnable.length ? toAction(runnable[0]) : null;
  const alternatives = runnable.slice(1, 4).map(toAction);

  // milestones: P1, P4, P8
  const milestones = {};
  for (const m of ["P1", "P4", "P8"]) {
    const ph = phases.find((p) => p.id === m);
    if (ph) milestones[m] = { id: m, title: ph.title, state: ph.state, passed: ph.state === "done" };
  }

  // release state from candidate view
  const scopeApproved = !!plan.scopeApproved;
  let release = { state: "no-candidate", label: "Нет кандидата", detail: "Кандидат на поставку не выбран" };
  if (cand) {
    const defsOk = definitions.every((d) => d.checkIds.every((id) => cand.rawState.get(id).state === "pass"));
    const phasesOk = phases.every((p) => (p.checks || []).every((c) => cand.rawState.get(c.id).state === "pass"));
    const openBlockers = cand.blockers.length;
    const decision = evidence.rows.some((r) => r.type === "releaseDecision" && r.planId === plan.planId && r.buildId === plan.candidate.id);
    if (decision) release = { state: "published", label: "Опубликовано", detail: "Есть решение владельца по этому кандидату" };
    else if (defsOk && phasesOk && scopeApproved && !openBlockers) release = { state: "ready", label: "Готово к решению", detail: "Все критерии D1–D7 и фазы пройдены на кандидате; ждёт решения владельца" };
    else release = { state: "in-progress", label: "Ожидает сборку", detail: !scopeApproved ? "Объём не утверждён владельцем" : (!defsOk || !phasesOk ? "Не все критерии кандидата пройдены" : "Открытые блокеры") };
  }

  // task -> phases map
  const taskToPhases = {};
  for (const p of plan.phases) for (const t of p.taskIds || []) (taskToPhases[t] ??= []).push(p.id);

  const buildOut = plan.developmentBuild ? {
    id: plan.developmentBuild.id || null, sourceCommit: plan.developmentBuild.sourceCommit || null,
    exeSha256: plan.developmentBuild.exeSha256 || null, builtAt: plan.developmentBuild.builtAt || null,
    bound: !!(plan.developmentBuild.sourceCommit && plan.developmentBuild.exeSha256),
  } : null;

  return {
    available: true, valid: true, source: planSource, planId: plan.planId, revision: plan.revision ?? null,
    scopeApproved, developmentBuild: buildOut, candidate: plan.candidate || null,
    phases, definitions,
    capabilities: Array.isArray(plan.capabilities) ? plan.capabilities : [],
    blockers: dev.blockers, decisions: dev.decisions,
    gates: plan.gates || { g1: null, g2: null, g3: null },
    nextAction, alternatives, milestones, taskToPhases, release,
    today: plan.today || null, todayRef: plan.todayRef || null,
    diagnostics: evidence.diagnostics,
  };
}
