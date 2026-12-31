import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PLAN_SEED, buildRoadmap } from "./plan.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
export const BLOODBOUND_ROOT = path.resolve(here, "..", "..");

async function readText(p, fallback = null) {
  try { return await readFile(p, "utf8"); } catch { return fallback; }
}

function git(root, args) {
  try {
    const r = Bun.spawnSync(["git", "-C", root, ...args], { stdout: "pipe", stderr: "ignore" });
    if (r.exitCode !== 0) return "";
    return r.stdout.toString("utf8").trim();
  } catch { return ""; }
}

function mdTitle(text, fallback) {
  const m = /^#\s+(.+)$/m.exec(text || "");
  return m ? m[1].trim() : fallback;
}

function statusRank(s) {
  if (s === "done") return 3;
  if (s === "blocked") return 2;
  if (s === "claimed" || s === "in_progress" || s === "review") return 1;
  return 0;
}

export const LEASE_TTL_MIN = 30;
export const CAPY_AGENTS_STALE_MIN = 30;

// Lines of a "## <heading>" section of a markdown document (until the next "## ").
function mdSection(text, headingPrefix) {
  const lines = String(text || "").split(/\r?\n/);
  const want = headingPrefix.toLowerCase();
  const start = lines.findIndex((l) => {
    const m = /^##\s+(.+?)\s*$/.exec(l);
    return m && m[1].trim().toLowerCase().startsWith(want);
  });
  if (start < 0) return [];
  const out = [];
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##\s+/.test(lines[i])) break;
    out.push(lines[i]);
  }
  return out;
}

function parseNextSteps(statusRaw) {
  const steps = [];
  let cur = null;
  const lines = mdSection(statusRaw, "Следующие шаги");
  for (const line of lines.length ? lines : mdSection(statusRaw, "Следующий шаг")) {
    const m = /^\s*(\d+)\.\s+(.*)$/.exec(line);
    if (m) { cur = { n: Number(m[1]), text: m[2].trim() }; steps.push(cur); }
    else if (cur && line.trim()) cur.text += " " + line.trim();
  }
  return steps.filter((s) => s.text);
}

export async function collectData(root = BLOODBOUND_ROOT) {
  const coord = path.join(root, "coord");
  const wikiDir = path.join(root, "wiki");
  const reportsDir = path.join(coord, "reports");

  const [tasksRaw, agentsRaw, capyAgentsRaw, logRaw, statusRaw, reportFiles, wikiFiles] = await Promise.all([
    readText(path.join(coord, "tasks.json"), "{}"),
    readText(path.join(coord, "agents.json"), "{}"),
    readText(path.join(coord, "capy-agents.json"), "{}"),
    readText(path.join(coord, "action-log.jsonl"), ""),
    readText(path.join(coord, "status-board.md"), ""),
    readdir(reportsDir, { withFileTypes: true }).catch(() => []),
    readdir(wikiDir, { withFileTypes: true }).catch(() => []),
  ]);

  let tasks = [], schemaUpdatedAt = null, externalDone = [];
  try {
    const t = JSON.parse(tasksRaw);
    tasks = t.tasks || [];
    schemaUpdatedAt = t.updated_at || null;
    externalDone = Array.isArray(t.external_done) ? t.external_done : [];
  } catch {}
  const externalSet = new Set(externalDone);
  const taskById = new Map(tasks.map((t) => [t.id, t]));

  // Dependency readiness: done (in registry), external (closed before registry) or pending.
  function depStatesOf(t) {
    const deps = Array.isArray(t.deps) ? t.deps : [];
    const states = deps.map((id) => {
      const d = taskById.get(id);
      if (d) return { id, state: d.status === "done" ? "done" : "pending" };
      return { id, state: externalSet.has(id) ? "external" : "pending" };
    });
    const pending = states.filter((d) => d.state === "pending").map((d) => d.id);
    return { deps, depStates: states, depsTotal: deps.length, depsDone: deps.length - pending.length, depsPending: pending };
  }
  // Enriched task views (registry fields + readiness); everything downstream reads these.
  const views = tasks.map((t) => ({ ...t, ...depStatesOf(t) }));

  let agents = [];
  try { const a = JSON.parse(agentsRaw); agents = a.agents || []; } catch {}

  let capyAgents = { updatedAt: null, threads: [], total: 0, active: 0, queued: 0 };
  try {
    const c = JSON.parse(capyAgentsRaw);
    const threads = Array.isArray(c.threads) ? c.threads : [];
    const flat = threads.flatMap((t) => (Array.isArray(t.subagents) ? t.subagents : []));
    capyAgents = {
      updatedAt: c.updated_at || null,
      threads,
      total: flat.length,
      active: flat.filter((s) => s.status === "working" || s.status === "waiting").length,
      queued: flat.filter((s) => s.status === "queued").length,
    };
  } catch {}

  const log = logRaw.split(/\r?\n/).filter((l) => l.trim()).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const logAsc = log.slice();
  const logDesc = log.slice().reverse();

  const stageOrder = [];
  const stageMap = new Map();
  for (const t of views) {
    const s = t.stage || "—";
    if (!stageMap.has(s)) { stageMap.set(s, { stage: s, module: t.module || "", tasks: [], commit: null }); stageOrder.push(s); }
    stageMap.get(s).tasks.push(t);
  }
  const scroll = [], active = [], blocked = [];
  const counts = { total: views.length, done: 0, claimed: 0, in_progress: 0, todo: 0, blocked: 0, other: 0 };
  for (const t of views) {
    const s = t.status || "todo";
    if (s in counts) counts[s]++; else counts.other++;
    if (s === "claimed" || s === "in_progress" || s === "review") active.push(t);
    if (s === "blocked") blocked.push(t);
    if (t.commit && !scroll.includes(t.commit)) scroll.push(t.commit);
  }
  const stages = stageOrder.map((s) => {
    const g = stageMap.get(s);
    const st = g.tasks.map((t) => t.status || "todo");
    let status = "todo";
    if (st.every((x) => x === "done")) status = "done";
    else if (st.some((x) => x === "blocked")) status = "blocked";
    else if (st.some((x) => x === "claimed" || x === "in_progress" || x === "review")) status = "active";
    const commits = [...new Set(g.tasks.map((t) => t.commit).filter(Boolean))];
    const doneCount = st.filter((x) => x === "done").length;
    const tasks = g.tasks.map((t) => ({
      id: t.id, title: t.title, status: t.status || "todo", owner: t.owner || null, role: t.role_hint || null, commit: t.commit || null,
      deps: t.deps, depsTotal: t.depsTotal, depsDone: t.depsDone, depsPending: t.depsPending, depStates: t.depStates,
      notes: t.notes, deferred: t.deferred, acceptance: t.acceptance, artifacts: t.artifacts,
      lease_until: t.lease_until, heartbeat: t.heartbeat, updated_at: t.updated_at,
    }));
    return { stage: s, module: g.module, status, doneCount, total: tasks.length, pct: tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0, commits, tasks };
  });
  // Queue readiness: queued tasks whose deps are all done vs still waiting on deps.
  const queued = views.filter((t) => (t.status || "todo") === "todo");
  const readyCount = queued.filter((t) => t.depsPending.length === 0).length;
  const waitingCount = queued.length - readyCount;
  const nextSteps = parseNextSteps(statusRaw);

  // Playable-release roadmap: coord/plan.json (ORC) + coord/playable-evidence.jsonl, falling back to the seed draft.
  const planPath = path.join(coord, "plan.json");
  const planRaw = await readText(planPath, null);
  let plan = null, planSource = "seed (coord/plan.json ещё не создан)", planError = null;
  if (planRaw != null) {
    try {
      plan = JSON.parse(planRaw);
      planSource = "coord/plan.json";
    } catch (e) {
      planSource = "coord/plan.json";
      planError = "coord/plan.json не разбирается: " + e.message;
    }
  } else {
    plan = PLAN_SEED;
  }
  const evidencePath = plan && typeof plan.evidenceIndex === "string" ? path.join(root, plan.evidenceIndex) : path.join(coord, "playable-evidence.jsonl");
  let evidenceText = "";
  try { evidenceText = await readFile(evidencePath, "utf8"); } catch {}
  const roadmap = buildRoadmap({ plan, planSource, planError, evidenceText });
  const sbUpdated = /Обновлено \(UTC\)\s*(\S+)/.exec(statusRaw || "");

  // Plan derived from the task registry: active waves, ready todo waves and waves flagged as awaiting independent verification.
  const pendingVerRe = /(awaiting independent verification|independent verification pending|verification pending|ждёт независимой проверки|ожидает независимой проверки)/i;
  const pendingVerification = [];
  for (const t of views) {
    if ((t.status || "todo") === "done") continue;
    // Only the module field tracks the current wave state; notes keep the whole history and would match old waves.
    for (const clause of String(t.module || "").split(/[;\n]+/)) {
      if (!pendingVerRe.test(clause)) continue;
      for (const wave of new Set(clause.match(/\bE\d{3}[a-z]\b/g) || [])) {
        if (pendingVerification.some((x) => x.wave === wave)) continue;
        const clauseCommit = (clause.match(/\b[0-9a-f]{7}\b/) || [])[0] || null;
        const notesCommit = ((String(t.notes || "").match(new RegExp(wave + "[^\\n]{0,400}?\\b([0-9a-f]{7})\\b")) || [])[1]) || null;
        const commit = clauseCommit || notesCommit;
        pendingVerification.push({ wave, task: t.id, note: clause.trim(), commit });
      }
    }
  }
  const planItem = (t) => ({ id: t.id, title: t.title || "", module: t.module || "", owner: t.owner || null, status: t.status || "todo", commit: t.commit || null, updated_at: t.updated_at || null });
  const derivedPlan = {
    inProgress: active.map(planItem),
    pendingVerification,
    ready: queued.filter((t) => t.depsPending.length === 0).map(planItem),
    waiting: queued.filter((t) => t.depsPending.length > 0).map(planItem),
  };

  const reports = [];
  for (const f of reportFiles) {
    if (!f.isFile() || !f.name.endsWith(".md")) continue;
    const full = path.join(reportsDir, f.name);
    const [txt, st] = await Promise.all([readText(full, ""), stat(full).catch(() => null)]);
    const m = /^([A-Za-z0-9]+-[A-Za-z0-9]+)--(.+?)--r(\d+)\.md$/.exec(f.name);
    reports.push({ path: "coord/reports/" + f.name, name: f.name, task: m ? m[1] : null, agent: m ? m[2] : null, round: m ? Number(m[3]) : null, title: mdTitle(txt, f.name), size: st ? st.size : txt.length, mtime: st ? st.mtime.toISOString() : null, lines: txt ? txt.split(/\r?\n/).length : 0 });
  }
  reports.sort((a, b) => (b.mtime || "").localeCompare(a.mtime || ""));

  const wiki = [];
  for (const f of wikiFiles) {
    if (!f.isFile() || !f.name.endsWith(".md")) continue;
    const full = path.join(wikiDir, f.name);
    const [txt, st] = await Promise.all([readText(full, ""), stat(full).catch(() => null)]);
    wiki.push({ path: "wiki/" + f.name, name: f.name, title: mdTitle(txt, f.name), size: st ? st.size : txt.length, mtime: st ? st.mtime.toISOString() : null, lines: txt ? txt.split(/\r?\n/).length : 0, plan: f.name === "00-plan-modules.md" });
  }
  wiki.sort((a, b) => (b.mtime || "").localeCompare(a.mtime || ""));

  let head = null; const recent = [];
  const gl = git(root, ["log", "-n", "24", "--date=iso-strict", "--format=%h%x1f%ad%x1f%s%x1e"]);
  for (const rec of gl.split("\x1e")) {
    const line = rec.trim(); if (!line) continue;
    const [short, date, subject] = line.split("\x1f");
    const item = { short, date, subject };
    if (!head) head = item;
    recent.push(item);
  }
  const branch = git(root, ["rev-parse", "--abbrev-ref", "HEAD"]);
  const dirty = git(root, ["status", "--porcelain"]).split(/\r?\n/).filter((l) => l.trim()).length;

  const tm = /Тесты:\s*(\d+)\s*\/\s*(\d+)/.exec(statusRaw || "") || /blood test --engine native main\.blood[^\n]*?\*\*(\d+)\s*\/\s*(\d+)\*\*/.exec(statusRaw || "");
  const tests = tm ? { passed: Number(tm[1]), total: Number(tm[2]) } : null;
  const hm = /HEAD:\s*`([0-9a-f]+)`/.exec(statusRaw || "");
  const sbHead = hm ? hm[1] : null;

  const tsFiles = { tasks: path.join(coord, "tasks.json"), agents: path.join(coord, "agents.json"), status: path.join(coord, "status-board.md") };
  const [tst, ast, sst] = await Promise.all([stat(tsFiles.tasks).catch(() => null), stat(tsFiles.agents).catch(() => null), stat(tsFiles.status).catch(() => null)]);

  return {
    generatedAt: new Date().toISOString(),
    project: "BloodBound",
    root,
    coordUpdatedAt: schemaUpdatedAt,
    coordMtime: { tasks: tst ? tst.mtime.toISOString() : null, agents: ast ? ast.mtime.toISOString() : null, status: sst ? sst.mtime.toISOString() : null },
    git: { branch, head, recent, dirty },
    tests, sbHead,
    leaseTtlMin: LEASE_TTL_MIN,
    capyAgentsStaleMin: CAPY_AGENTS_STALE_MIN,
    externalDone,
    nextSteps,
    derivedPlan,
    roadmap,
    statusBoardUpdatedAt: sbUpdated ? sbUpdated[1] : null,
    testSource: { path: "coord/status-board.md", updatedAt: sbUpdated ? sbUpdated[1] : null },
    counters: { ...counts, stages: stages.length, stagesDone: stages.filter((s) => s.status === "done").length, stagesActive: stages.filter((s) => s.status === "active").length, wiki: wiki.length, reports: reports.length, log: log.length, activeAgents: agents.filter((a) => a.status === "active").length, totalAgents: agents.length, queued: queued.length, ready: readyCount, waiting: waitingCount, capyAgents: capyAgents.total, capyAgentsActive: capyAgents.active, capyAgentsQueued: capyAgents.queued },
    active, blocked, stages,
    agents: agents.map((a) => ({ ...a })),
    capyAgents,
    log: logDesc.slice(0, 60),
    reports, wiki,
    statusBoard: statusRaw || "",
  };
}

if (import.meta.main) {
  const d = await collectData();
  console.log(JSON.stringify({ counters: d.counters, head: d.git.head, branch: d.git.branch, dirty: d.git.dirty, tests: d.tests, nextSteps: d.nextSteps.length, leaseTtlMin: d.leaseTtlMin, pendingVerification: d.derivedPlan.pendingVerification.map((p) => p.wave) }, null, 1));
}
