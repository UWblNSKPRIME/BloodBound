import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

export async function collectData(root = BLOODBOUND_ROOT) {
  const coord = path.join(root, "coord");
  const wikiDir = path.join(root, "wiki");
  const reportsDir = path.join(coord, "reports");

  const [tasksRaw, agentsRaw, logRaw, statusRaw, reportFiles, wikiFiles] = await Promise.all([
    readText(path.join(coord, "tasks.json"), "{}"),
    readText(path.join(coord, "agents.json"), "{}"),
    readText(path.join(coord, "action-log.jsonl"), ""),
    readText(path.join(coord, "status-board.md"), ""),
    readdir(reportsDir, { withFileTypes: true }).catch(() => []),
    readdir(wikiDir, { withFileTypes: true }).catch(() => []),
  ]);

  let tasks = [], schemaUpdatedAt = null;
  try { const t = JSON.parse(tasksRaw); tasks = t.tasks || []; schemaUpdatedAt = t.updated_at || null; } catch {}
  let agents = [];
  try { const a = JSON.parse(agentsRaw); agents = a.agents || []; } catch {}

  const log = logRaw.split(/\r?\n/).filter((l) => l.trim()).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const logAsc = log.slice();
  const logDesc = log.slice().reverse();

  const stageOrder = [];
  const stageMap = new Map();
  for (const t of tasks) {
    const s = t.stage || "—";
    if (!stageMap.has(s)) { stageMap.set(s, { stage: s, module: t.module || "", tasks: [], commit: null }); stageOrder.push(s); }
    stageMap.get(s).tasks.push(t);
  }
  const scroll = [], active = [], blocked = [];
  const counts = { total: tasks.length, done: 0, claimed: 0, in_progress: 0, todo: 0, blocked: 0, other: 0 };
  for (const t of tasks) {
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
    return { stage: s, module: g.module, status, doneCount: st.filter((x) => x === "done").length, total: g.tasks.length, commits, tasks: g.tasks.map((t) => ({ id: t.id, title: t.title, status: t.status || "todo", owner: t.owner || null, role: t.role_hint || null, commit: t.commit || null })) };
  });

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

  const tm = /Тесты:\s*(\d+)\s*\/\s*(\d+)/.exec(statusRaw || "");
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
    counters: { ...counts, stages: stages.length, stagesDone: stages.filter((s) => s.status === "done").length, stagesActive: stages.filter((s) => s.status === "active").length, wiki: wiki.length, reports: reports.length, log: log.length, activeAgents: agents.filter((a) => a.status === "active").length, totalAgents: agents.length },
    active, blocked, stages,
    agents: agents.map((a) => ({ ...a })),
    log: logDesc.slice(0, 60),
    reports, wiki,
    statusBoard: statusRaw || "",
  };
}

if (import.meta.main) {
  const d = await collectData();
  console.log(JSON.stringify({ counters: d.counters, head: d.git.head, branch: d.git.branch, dirty: d.git.dirty, tests: d.tests }, null, 1));
}
