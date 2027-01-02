#!/usr/bin/env bun
// Playable-release harness. One command runs every sub-check of a phase and writes one run
// directory: manifest, per-check logs, results and a short report. See docs/playable-release-plan.md.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { scanText } from "./check-comments.mjs";

const ROOT = path.resolve(process.env.BLOODBOUND_ROOT || path.join(import.meta.dir, ".."));
const BLOOD = process.env.BLOOD_EXE || "D:/Projects/BloodStarBound/.blood-0.0.30/bin/blood.exe";
const BLOOD_CACHE = process.env.BLOOD_CACHE_DIR || "D:\\Projects\\BloodStarBound\\.blood-0.0.30\\cache";
const BLOOD_RUN = process.env.BLOOD_RUN || "C:/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh";
const STEAM = process.env.BLOODBOUND_STEAM || "D:/Steam/steamapps/common/Starbound";
const WORKSHOP = process.env.BLOODBOUND_WORKSHOP || "D:/Steam/steamapps/workshop/content/211820";
const RUNS_DIR = process.env.PLAYABLE_RUNS || "D:/Projects/BloodStarBound/.playable-runs";
const EXE = process.env.BLOODBOUND_EXE || path.join(ROOT, "bloodbound.exe");

const MAX_LOG_BYTES = 1_048_576;

function boundedText(text, cap = MAX_LOG_BYTES) {
  const buf = Buffer.from(text);
  if (buf.length <= cap) return text;
  return `${buf.subarray(0, cap).toString("utf8")}
[playable] ${buf.length - cap} bytes dropped (cap ${cap})
`;
}

function writeBounded(file, text, cap = MAX_LOG_BYTES) {
  writeFileSync(file, boundedText(text, cap));
}

const SCENARIOS = {
  baseline: {
    command: "baseline",
    revision: 1,
    checks: [
      { id: "gate.check", kind: "blood", args: ["check", "main.blood"], expect: /ok: check/ },
      { id: "gate.tests", kind: "blood", args: ["test", "--engine", "native", "main.blood"], expect: /failed=0/ },
      { id: "gate.lint", kind: "blood", args: ["lint", "main.blood"], expect: null, errorLines: ": error lint", maxErrors: 0 },
      { id: "gate.build", kind: "blood", args: ["build", "--release", "--opt", "2", "-o", "bloodbound.exe"], expect: /built/ },
      { id: "profile.clean", kind: "exe", args: ["--check", "--clean", "--steam", STEAM], expect: /OK \d+ sources/ },
      { id: "profile.workshop", kind: "exe", args: ["--workshop", WORKSHOP], expect: /OK \d+ sources[\s\S]*Loaded \/interface\/title\/starbound\.png/ },
      {
        id: "reference.title-config",
        kind: "reference",
        asset: "/interface/windowconfig/title.config",
        args: ["--json", "/interface/windowconfig/title.config", "--workshop", WORKSHOP],
        expect: /OK \d+ sources/,
      },
      {
        id: "profile.missing-pak",
        kind: "exe",
        args: ["--check", "--clean", "--pak", path.join(RUNS_DIR, "no-such-base.pak"), "--steam", STEAM],
        expect: /BloodBound error - Missing/,
        expectNonZero: true,
      },
    ],
  },
  title: {
    command: "title",
    revision: 2,
    checks: [
      { id: "entry.noargs", kind: "exe", args: [], expect: /SDL_CreateWindow failed/, expectNonZero: true },
      { id: "entry.help", kind: "exe", args: ["--help"], expect: /--workshop DIR/ },
      { id: "entry.preview", kind: "exe", args: ["--check", "--workshop", WORKSHOP], expect: /OK \d+ sources/ },
      {
        id: "title.run",
        kind: "exe",
        args: (runDir) => ["--title-run", path.join(runDir, "title"), "--workshop", WORKSHOP],
        expect: /BloodBound: title session frames=9 saved=9 exit=0 state=Quit/,
      },
      { id: "title.frames", kind: "frames", dir: "title" },
    ],
  },
  persist: {
    command: "persist",
    revision: 1,
    checks: [
      {
        id: "persist.play",
        kind: "persist",
        step: "play",
        profile: "main",
        expect: /BloodBound: persist play ok uuid=00112233445566778899aabbccddeeff world=20x50 chunks=7 tile=3,25:65535:65531 object=chest1 slot=extra:0:stone:1 exit=0/,
      },
      {
        id: "persist.reopen",
        kind: "persist",
        step: "reopen",
        profile: "main",
        expect: /BloodBound: persist reopen ok matched=5 uuid=00112233445566778899aabbccddeeff world=20x50 chunks=7 tile=3,25:65535:65531 object=chest1 slot=extra:0:stone:1 exit=0/,
      },
      {
        id: "persist.clean",
        kind: "persist",
        step: "clean",
        profile: "clean",
        expect: /BloodBound: persist clean ok edits=0 tile=3,25:100:65535 uuid=none exit=0/,
      },
      {
        id: "persist.repeat",
        kind: "persist",
        step: "repeat",
        profile: "main",
        expect: /BloodBound: persist repeat ok writes=2 reads=2 equal=1 leftovers=0 exit=0/,
      },
      {
        id: "persist.error",
        kind: "persist",
        step: "error",
        profile: "error",
        source: "main",
        expect: /BloodBound: persist error ok blocked=2 kept=1 retry=1 exit=0/,
      },
      { id: "persist.files", kind: "persist-files", profile: "main" },
    ],
  },
  mods: { command: "mods", revision: 1, checks: [] },
  session: { command: "session", revision: 0, checks: [] },
  enter: { command: "enter", revision: 0, checks: [] },
  release: { command: "release", revision: 0, checks: [] },
};

function sha256(file) {
  if (!existsSync(file)) return null;
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function blood(args, logFile, timeout) {
  const inner = [BLOOD, ...args];
  const useWrapper = existsSync(BLOOD_RUN);
  const cmd = useWrapper ? "bash" : BLOOD;
  const argv = useWrapper ? [BLOOD_RUN, ...inner] : args;
  return spawnSync(cmd, argv, {
    cwd: ROOT,
    env: { ...process.env, ...HEADLESS_ENV, BLOOD_CACHE_DIR: BLOOD_CACHE },
    encoding: "utf8",
    timeout,
    maxBuffer: 128 * 1024 * 1024,
  });
}

const HEADLESS_ENV = { SDL_VIDEODRIVER: "dummy", SDL_AUDIODRIVER: "dummy" };

function exe(args, timeout, env) {
  return spawnSync(EXE, args, { cwd: ROOT, encoding: "utf8", timeout, maxBuffer: 32 * 1024 * 1024, env: { ...process.env, ...HEADLESS_ENV, ...(env ?? {}) } });
}

function parseSources(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const m = /^\[(\d+)\] (.+?) \((.+?)\) (.+)$/.exec(line);
    if (m) out.push({ index: Number(m[1]), name: m[2], detail: m[3], path: m[4] });
  }
  return out;
}

function stamp(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\..*/, "Z");
}

function referenceDocument(output) {
  const line = output
    .split(/\r?\n/)
    .find((l) => l.startsWith("{") && l.trim().endsWith("}"));
  if (!line) return null;
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}

const TITLE_LOG_LINES = [
  "hover singleplayer",
  "press singleplayer",
  "activate singleplayer",
  "state SinglePlayerSelectCharacter",
  "title_back",
  "activate quit",
  "state Quit",
  "Application: quit requested",
  "Application: stopped gracefully",
];

function titleFramesProblems(dir, log) {
  const problems = [];
  const framesDir = path.join(dir, "frames");
  const names = existsSync(framesDir) ? readdirSync(framesDir).filter((f) => f.endsWith(".png")).sort() : [];
  const frames = [];
  if (names.length !== 9) problems.push(`frames ${names.length}`);
  for (const name of names) {
    const buf = readFileSync(path.join(framesDir, name));
    const signature = buf.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
    const width = buf.length >= 24 ? buf.readUInt32BE(16) : 0;
    const height = buf.length >= 24 ? buf.readUInt32BE(20) : 0;
    if (!signature) problems.push(`${name} signature`);
    if (width !== 800 || height !== 600) problems.push(`${name} ${width}x${height}`);
    frames.push({ name, bytes: buf.length, sha256: createHash("sha256").update(buf).digest("hex") });
  }
  const byName = (name) => frames.find((f) => f.name === name);
  if (byName("000-main.png")?.sha256 === byName("001-main.png")?.sha256) problems.push("frames 1 and 2 identical");
  if (byName("008-quit.png")?.sha256 !== byName("007-quit.png")?.sha256) problems.push("quit frame is not a repeat");
  const crc = (n) => new RegExp(`^frame ${n} Main ([0-9a-f]+)$`, "m").exec(log)?.[1];
  if (!crc(1) || !crc(2)) problems.push("frame 1/2 crc missing");
  else if (crc(1) === crc(2)) problems.push("frame 1/2 crc equal");
  const box = /diff 2 \((\d+),(\d+)\)-\((\d+),(\d+)\)/.exec(log);
  if (!box) problems.push("diff 2 box missing");
  else {
    const [x0, y0, x1, y1] = box.slice(1).map(Number);
    if (!(x1 > 0 && y1 > 0 && x1 - x0 < 800 && y1 - y0 < 600)) problems.push(`diff 2 box ${box[0]}`);
  }
  if (!log.includes("diff 3 (")) problems.push("diff 3 missing");
  if (!log.includes("diff 9 none")) problems.push("diff 9 none missing");
  for (const line of TITLE_LOG_LINES) if (!log.includes(line)) problems.push(`missing ${line}`);
  return { problems, frames };
}

function runCheck(check, runDir, timeoutMs, seed) {
  const logFile = path.join(runDir, "logs", `${check.id}.log`);
  const started = Date.now();
  if (check.kind === "persist") {
    const dir = path.join(runDir, "persist");
    mkdirSync(dir, { recursive: true });
    const profile = path.join(runDir, "profiles", check.profile);
    mkdirSync(path.dirname(profile), { recursive: true });
    const request = { step: check.step, profile, seed };
    if (check.source) request.source = path.join(runDir, "profiles", check.source);
    writeBounded(path.join(dir, "request.json"), JSON.stringify(request));
    const r = exe(["--persist-run", dir, "--workshop", WORKSHOP], timeoutMs);
    const output = `${r.stdout ?? ""}${r.stderr ?? ""}`;
    writeBounded(logFile, output);
    const exitCode = r.status ?? (r.error ? 1 : 0);
    return {
      id: check.id,
      ok: exitCode === 0 && check.expect.test(output),
      exitCode,
      timedOut: r.error?.code === "ETIMEDOUT" || Boolean(r.signal),
      durationMs: Date.now() - started,
      log: path.relative(runDir, logFile),
      expected: String(check.expect),
      actual: output.trim().split(/\r?\n/).slice(-1).join("").slice(0, 300),
    };
  }
  if (check.kind === "persist-files") {
    const prof = path.join(runDir, "profiles", check.profile);
    const files = (d) => (existsSync(d) ? readdirSync(d) : []);
    const chunks = files(path.join(prof, "universe", "12_34_56_3_1.world", "chunks"));
    const players = files(path.join(prof, "player"));
    const need = ["00.chk", "0100000000.chk", "0100000001.chk", "0200000000.chk", "0200000001.chk", "03fc223d74.chk", "0400000001.chk"];
    const problems = need.filter((n) => !chunks.includes(n)).map((n) => `missing ${n}`);
    if (chunks.some((n) => n.endsWith(".new")) || players.some((n) => n.endsWith(".new"))) problems.push("stale .new");
    if (!players.includes("00112233445566778899aabbccddeeff.player")) problems.push("player file");
    const metaPath = path.join(prof, "player", "metadata");
    if (existsSync(metaPath)) {
      const meta = JSON.parse(readFileSync(metaPath, "utf8"));
      if (JSON.stringify(meta.order) !== JSON.stringify(["00112233445566778899aabbccddeeff"])) problems.push("metadata order");
    } else problems.push("metadata file");
    return {
      id: check.id,
      ok: problems.length === 0,
      exitCode: 0,
      timedOut: false,
      durationMs: Date.now() - started,
      log: "",
      expected: "7 chunk files, character file, metadata order, no .new",
      actual: problems.length ? problems.join("; ") : `chunks ${chunks.length} players ${players.length}`,
    };
  }
  if (check.kind === "frames") {
    const dir = path.join(runDir, check.dir);
    const logPath = path.join(dir, "events.log");
    const log = existsSync(logPath) ? readFileSync(logPath, "utf8") : "";
    const { problems, frames } = titleFramesProblems(dir, log);
    writeBounded(logFile, `${frames.map((f) => `${f.name} ${f.bytes} ${f.sha256}`).join("\n")}\n`);
    return {
      id: check.id,
      ok: problems.length === 0,
      exitCode: 0,
      timedOut: false,
      durationMs: Date.now() - started,
      log: path.relative(runDir, logFile),
      expected: "9 PNG 800x600, frame 1/2 differ, diff boxes and journal lines",
      actual: problems.length ? problems.join("; ").slice(0, 300) : `frames ${frames.length}`,
      frames,
    };
  }
  const args = typeof check.args === "function" ? check.args(runDir) : check.args;
  const r = check.kind === "exe" || check.kind === "reference" ? exe(args, timeoutMs, check.env) : blood(args, logFile, timeoutMs);
  const output = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  writeBounded(logFile, output);
  const exitCode = r.status ?? (r.error ? 1 : 0);
  const errorLines = check.errorLines ? output.split(/\r?\n/).filter((l) => l.includes(check.errorLines)).length : 0;
  let ok;
  if (check.errorLines) ok = errorLines <= (check.maxErrors ?? 0);
  else if (check.expectNonZero) ok = exitCode !== 0 && (!check.expect || check.expect.test(output));
  else ok = exitCode === 0 && (!check.expect || check.expect.test(output));
  const result = {
    id: check.id,
    ok,
    exitCode,
    timedOut: r.error?.code === "ETIMEDOUT" || Boolean(r.signal),
    durationMs: Date.now() - started,
    log: path.relative(runDir, logFile),
    expected: check.expectNonZero ? "non-zero exit and diagnostic" : check.expect ? String(check.expect) : `<=${check.maxErrors ?? 0} ${check.errorLines ?? ""}`.trim(),
    actual: check.errorLines ? `${errorLines} ${check.errorLines}` : output.trim().split(/\r?\n/).slice(-2).join(" | ").slice(0, 300),
  };
  if (check.kind === "reference") {
    const doc = referenceDocument(output);
    const line = output.split(/\r?\n/).find((l) => l.startsWith("{") && l.trim().endsWith("}")) ?? "";
    writeBounded(path.join(runDir, "references", `${check.asset.replace(/[^a-z0-9.]/gi, "_")}.json`), line);
    result.reference = {
      asset: check.asset,
      parsed: Boolean(doc),
      bytes: Buffer.byteLength(line),
      sha256: createHash("sha256").update(line).digest("hex"),
      command: `${path.basename(EXE)} ${args.join(" ")}`,
    };
    if (!doc) ok = false;
    result.ok = ok;
    result.actual = doc ? `json ${result.reference.bytes} B sha256 ${result.reference.sha256.slice(0, 16)}…` : "no JSON document in output";
  }
  if (check.kind === "blood" && check.id === "gate.tests") {
    const m = /executed=(\d+) passed=(\d+) failed=(\d+)/.exec(output);
    if (m) result.counts = { executed: Number(m[1]), passed: Number(m[2]), failed: Number(m[3]) };
  }
  return result;
}

const G1_PNG_1X1 = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c63f8cfc0f01f00050001ff89993d1d0000000049454e44ae426082", "hex");
const G1_PNG_2X2 = Buffer.from("89504e470d0a1a0a0000000d494844520000000200000002080600000072b60d240000000e49444154789c6360f80f8530060043ce07f9f7a2e2ef0000000049454e44ae426082", "hex");

const G1_BASE_ITEM = {
  itemName: "g1probe",
  itemType: "generic",
  shortdescription: "Base item",
  description: "base",
  itemTags: ["g1"],
  rarity: "common",
  inventoryIcon: "/interface/g1probe.png",
};

const G1_MODS = [
  { id: "g1.jsonpatch", version: "1.0.0", requires: [], files: { "items/g1probe.items.patch": '{"shortdescription":"G1 JSON patched"}' } },
  {
    id: "g1.luapatch",
    version: "1.0.0",
    requires: [],
    files: { "items/g1probe.items.patch.lua": 'function patch(t)\n  t.shortdescription = "G1 Lua patched"\n  return t\nend\n' },
  },
  { id: "g1.image", version: "1.0.0", requires: [], files: { "interface/g1probe.png": G1_PNG_2X2 } },
  {
    id: "g1.load",
    version: "1.0.0",
    requires: [],
    scripts: { postLoad: ["/scripts/g1load.lua"] },
    files: {
      "scripts/g1load.lua":
        'local d = assets.json("/data/g1.json")\nassert(d.values.a == 1, "g1load data")\nassert(assets.exists("/items/g1probe.items"), "g1load item")\nlocal m = sb.jsonMerge({a=1}, {b=2})\nassert(m.a == 1 and m.b == 2, "g1load merge")\nsb.logInfo("g1load effect %s", "ok")\n',
    },
  },
  {
    id: "g1.world",
    version: "1.0.0",
    requires: [],
    files: { "scripts/g1world.lua": "function worldRun()\n  local ids = world.entityQuery({0, 0}, 100)\n  return { count = #ids }\nend\n" },
  },
  {
    id: "g1.depbase",
    version: "1.0.0",
    requires: [],
    files: { "items/g1dep.items": '{"itemName":"g1dep","itemType":"generic","shortdescription":"Dep base"}' },
  },
  {
    id: "g1.dep",
    version: "1.0.0",
    requires: ["g1.depbase"],
    files: { "items/g1dep.items.patch": '{"shortdescription":"G1 dependency patched"}' },
  },
];

const G1_SCENARIOS = [
  {
    name: "json-patch.item",
    mod: "g1.jsonpatch",
    probe: { scenario: "item-config", target: "/items/g1probe.items", key: "shortdescription", item: "g1probe" },
    expected: "item=g1probe friendly=G1 JSON patched key=G1 JSON patched",
  },
  {
    name: "lua-patch.item",
    mod: "g1.luapatch",
    probe: { scenario: "item-config", target: "/items/g1probe.items", key: "shortdescription", item: "g1probe" },
    expected: "item=g1probe friendly=G1 Lua patched key=G1 Lua patched",
  },
  {
    name: "image.replace",
    mod: "g1.image",
    probe: { scenario: "image", target: "/interface/g1probe.png" },
    expected: `dims=2x2 sha=${createHash("sha256").update(G1_PNG_2X2).digest("hex").slice(0, 16)} bytes=${G1_PNG_2X2.length}`,
  },
  { name: "load-script.assets", mod: "g1.load", probe: { scenario: "load", target: "/scripts/g1load.lua" }, expected: "script=ok" },
  {
    name: "world-script.query",
    mod: "g1.world",
    probe: { scenario: "world", target: "/scripts/g1world.lua" },
    expected: 'result={"count":2}',
  },
  {
    name: "item.new",
    mod: "g1.depbase",
    probe: { scenario: "item-config", target: "/items/g1dep.items", key: "shortdescription", item: "g1dep" },
    expected: "item=g1dep friendly=Dep base key=Dep base",
  },
  {
    name: "dependency.chain",
    mod: "g1.dep",
    probe: { scenario: "item-config", target: "/items/g1dep.items", key: "shortdescription", item: "g1dep" },
    expected: "item=g1dep friendly=G1 dependency patched key=G1 dependency patched",
  },
  {
    name: "save.reopen",
    mod: "g1.jsonpatch",
    probe: { scenario: "item-config", target: "/items/g1probe.items", key: "shortdescription", item: "g1probe" },
    expected: "item=g1probe friendly=G1 JSON patched key=G1 JSON patched",
    check: "saved",
  },
];

function vlqBytes(v) {
  const out = [];
  let n = v;
  while (n >= 128) {
    out.push((n & 127) | 128);
    n >>= 7;
  }
  out.push(n);
  return Buffer.from(out);
}

function encStr(s) {
  const b = Buffer.from(s, "utf8");
  return Buffer.concat([Buffer.from([5]), vlqBytes(b.length), b]);
}

function encKey(s) {
  const b = Buffer.from(s, "utf8");
  return Buffer.concat([vlqBytes(b.length), b]);
}

function encMeta(obj) {
  const parts = [vlqBytes(Object.keys(obj).length)];
  for (const k of Object.keys(obj)) {
    parts.push(encKey(k));
    const v = obj[k];
    if (typeof v === "string") parts.push(encStr(v));
    else if (Array.isArray(v)) parts.push(Buffer.concat([Buffer.from([6]), vlqBytes(v.length), ...v.map(encStr)]));
  }
  return Buffer.concat(parts);
}

function pakBytes(meta, entries) {
  const head = Buffer.alloc(16);
  head.write("SBAsset6", 0, "ascii");
  const parts = [];
  const spans = [];
  let off = 16;
  for (const [name, content] of entries) {
    const buf = Buffer.isBuffer(content) ? content : Buffer.from(content, "utf8");
    spans.push([name, off, buf.length]);
    parts.push(buf);
    off += buf.length;
  }
  const idx = [Buffer.from("INDEX", "ascii"), meta, vlqBytes(spans.length)];
  for (const [name, o, l] of spans) {
    const nb = Buffer.from(name, "utf8");
    const tail = Buffer.alloc(16);
    tail.writeBigUInt64BE(BigInt(o), 0);
    tail.writeBigUInt64BE(BigInt(l), 8);
    idx.push(vlqBytes(nb.length), nb, tail);
  }
  head.writeBigUInt64BE(BigInt(off), 8);
  return Buffer.concat([head, ...parts, ...idx]);
}

function writeMod(root, mod) {
  const dir = path.join(root, mod.id);
  mkdirSync(dir, { recursive: true });
  const meta = { name: mod.id, version: mod.version };
  if (mod.requires && mod.requires.length) meta.requires = mod.requires;
  if (mod.scripts) meta.scripts = mod.scripts;
  writeFileSync(path.join(dir, "_metadata"), JSON.stringify(meta));
  for (const [rel, content] of Object.entries(mod.files)) {
    const p = path.join(dir, rel);
    mkdirSync(path.dirname(p), { recursive: true });
    writeFileSync(p, content);
  }
}

function hashModDir(root, mod) {
  const h = createHash("sha256");
  const rels = Object.keys(mod.files).sort();
  for (const rel of rels) {
    h.update(rel);
    h.update("\0");
    h.update(mod.files[rel]);
    h.update("\0");
  }
  return h.digest("hex");
}

function mergeJson(base, patch) {
  if (patch && typeof patch === "object" && !Array.isArray(patch) && base && typeof base === "object" && !Array.isArray(base)) {
    const out = { ...base };
    for (const k of Object.keys(patch)) out[k] = mergeJson(out[k], patch[k]);
    return out;
  }
  return patch;
}

function g1Original(sc, modsById) {
  const mod = modsById[sc.mod];
  if (sc.probe.scenario !== "item-config") return { value: sc.expected, source: "declared" };
  if (mod.files["items/g1probe.items.patch"]) {
    const merged = mergeJson(G1_BASE_ITEM, JSON.parse(mod.files["items/g1probe.items.patch"]));
    return { value: `item=${merged.itemName} friendly=${merged.shortdescription} key=${merged.shortdescription}`, source: "computed" };
  }
  const depBase = mod.files["items/g1dep.items"] ? mod : Object.values(modsById).find((m) => m.requires.includes(sc.mod));
  if (depBase && depBase.files["items/g1dep.items"]) {
    let item = JSON.parse(depBase.files["items/g1dep.items"]);
    if (mod.files["items/g1dep.items.patch"]) item = mergeJson(item, JSON.parse(mod.files["items/g1dep.items.patch"]));
    return { value: `item=${item.itemName} friendly=${item.shortdescription} key=${item.shortdescription}`, source: "computed" };
  }
  return { value: sc.expected, source: "declared" };
}

function parseModsRun(output) {
  const sources = [];
  let summary = null;
  for (const line of output.split(/\r?\n/)) {
    const m = /^\[(\d+)\] (.+?) \((.+?)\) (.+)$/.exec(line);
    if (m) sources.push({ index: Number(m[1]), name: m[2], kind: m[3], path: m[4] });
    const s = /^BloodBound: mods run (ok|fail) scenario=(\S*) target=(\S*) effect=(.*) errors=(\d+) saved=(.*) exit=(\d+)$/.exec(line);
    if (s) summary = { ok: s[1] === "ok", scenario: s[2], target: s[3], effect: s[4], errors: Number(s[5]), saved: s[6], exit: Number(s[7]) };
  }
  return { sources, summary };
}

function g1Exe(args, timeoutMs) {
  const r = exe(args, timeoutMs);
  return { output: `${r.stdout ?? ""}${r.stderr ?? ""}`, exitCode: r.status ?? (r.error ? 1 : 0), timedOut: r.error?.code === "ETIMEDOUT" || Boolean(r.signal) };
}

function writeReq(dir, req) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "request.json"), JSON.stringify(req));
}

function runModsMatrix(opts) {
  const startedAt = new Date();
  const matrix = opts.matrix || "g1";
  if (matrix !== "g1") {
    console.error(`playable mods: unknown matrix ${matrix} (only g1)`);
    return 64;
  }
  const runId = `${stamp(startedAt)}-${opts.seed}-mods`;
  const runDir = path.join(opts.out || RUNS_DIR, runId);
  mkdirSync(path.join(runDir, "logs"), { recursive: true });
  const harness = path.join(runDir, "harness", matrix);
  const baseDir = path.join(harness, "base");
  mkdirSync(baseDir, { recursive: true });
  const basePak = path.join(baseDir, "base.pak");
  const opensbPak = path.join(baseDir, "opensb.pak");
  writeFileSync(
    basePak,
    pakBytes(encMeta({ name: "base" }), [
      ["/data/g1.json", '{"version":1,"values":{"a":1}}'],
      ["/items/g1probe.items", JSON.stringify(G1_BASE_ITEM)],
      ["/interface/g1probe.png", G1_PNG_1X1],
    ]),
  );
  writeFileSync(opensbPak, pakBytes(encMeta({ name: "opensb_base", version: "0.1.16", requires: ["base"] }), []));
  const modsById = Object.fromEntries(G1_MODS.map((m) => [m.id, m]));
  const catalog = path.join(harness, "mods");
  for (const mod of G1_MODS) writeMod(catalog, mod);

  const cleanCache = new Map();
  const runClean = (sc) => {
    const key = JSON.stringify(sc.probe);
    if (cleanCache.has(key)) return cleanCache.get(key);
    const dir = path.join(runDir, "clean", sc.name);
    writeReq(dir, { ...sc.probe, step: "probe" });
    const r = g1Exe(["--clean", "--pak", basePak, "--opensb", opensbPak, "--mods-run", dir], opts.timeoutMs);
    writeBounded(path.join(runDir, "logs", `clean-${sc.name}.log`), r.output);
    const p = parseModsRun(r.output);
    const value = p.summary ? p.summary.effect : `no-summary exit=${r.exitCode}`;
    cleanCache.set(key, value);
    return value;
  };

  const results = [];
  for (const sc of G1_SCENARIOS) {
    const mod = modsById[sc.mod];
    const scDir = path.join(runDir, "scenarios", sc.name);
    const closure = [mod];
    for (const dep of mod.requires) closure.push(modsById[dep]);
    const cat = path.join(scDir, "mods");
    for (const m of closure) writeMod(cat, m);
    const profile = path.join(scDir, "profile");
    const probeDir = path.join(scDir, "probe");
    writeReq(probeDir, { ...sc.probe, step: "probe", profile, item: sc.probe.item ?? "g1probe" });
    const head = new Date();
    const r1 = g1Exe(["--clean", "--pak", basePak, "--opensb", opensbPak, "--mods", cat, "--mods-run", probeDir], opts.timeoutMs);
    writeBounded(path.join(runDir, "logs", `${sc.name}-probe.log`), r1.output);
    const p1 = parseModsRun(r1.output);
    const logPath = path.join(probeDir, "probe.log");
    const logText = existsSync(logPath) ? readFileSync(logPath, "utf8") : "";
    const errors = logText
      .split(/\r?\n/)
      .filter((l) => l.startsWith("error "))
      .map((l) => l.slice(6));

    const reopenDir = path.join(scDir, "reopen");
    writeReq(reopenDir, { ...sc.probe, step: "reopen", profile, item: sc.probe.item ?? "g1probe" });
    const r2 = g1Exe(["--clean", "--pak", basePak, "--opensb", opensbPak, "--mods", cat, "--mods-run", reopenDir], opts.timeoutMs);
    writeBounded(path.join(runDir, "logs", `${sc.name}-reopen.log`), r2.output);
    const p2 = parseModsRun(r2.output);
    const reopenLog = existsSync(path.join(reopenDir, "reopen.log")) ? readFileSync(path.join(reopenDir, "reopen.log"), "utf8") : "";
    const slotLine = reopenLog.split(/\r?\n/).find((l) => l.startsWith("saved slot=")) ?? "";
    const savedSlot = /^saved slot=(\S+)/.exec(slotLine)?.[1] ?? "";

    const clean = runClean(sc);
    const original = g1Original(sc, modsById);
    const order = p1.sources.findIndex((s) => s.name === mod.id);
    const actual = p1.summary ? p1.summary.effect : `no-summary exit=${r1.exitCode}`;
    const savedEffect = p2.summary ? p2.summary.saved : "no-summary";
    const passed = sc.check === "saved" ? savedEffect === sc.expected && errors.length === 0 : actual === sc.expected && savedEffect === sc.expected && clean !== sc.expected && errors.length === 0 && savedSlot !== "";
    results.push({
      scenario: sc.name,
      id: mod.id,
      version: mod.version,
      hash: hashModDir(cat, mod),
      dependencies: mod.requires,
      order,
      probe: sc.probe,
      expected: sc.expected,
      actual,
      clean,
      original: original.value,
      originalSource: original.source,
      errors,
      saved: { effect: savedEffect, slot: savedSlot },
      exitCode: r1.exitCode,
      durationMs: Date.now() - head.getTime(),
      passed,
    });
    process.stdout.write(`${passed ? "ok  " : "FAIL"} ${sc.name} mod=${mod.id} order=${order} actual=${actual}\n`);
    if (!passed) process.stdout.write(`     expected=${sc.expected} clean=${clean} saved=${savedEffect} slot=${savedSlot} errors=${errors.length}\n`);
  }

  const mods = G1_MODS.map((mod) => {
    const rows = results.filter((r) => r.id === mod.id);
    const passed = rows.length > 0 && rows.every((r) => r.passed) && rows.some((r) => r.scenario !== "save.reopen");
    const first = rows[0];
    return {
      id: mod.id,
      version: mod.version,
      hash: first.hash,
      dependencies: mod.requires,
      order: first.order,
      scenario: rows.map((r) => r.scenario).join(","),
      expected: rows.map((r) => r.expected).join(" | "),
      actual: rows.map((r) => r.actual).join(" | "),
      clean: rows.map((r) => r.clean).join(" | "),
      original: rows.map((r) => r.original).join(" | "),
      errors: rows.flatMap((r) => r.errors),
      saved: rows.map((r) => r.saved.effect).join(" | "),
      savedSlot: rows.map((r) => r.saved.slot).join(" | "),
      passed,
    };
  });
  const modsPassed = mods.filter((m) => m.passed).length;
  const scenariosPassed = results.filter((r) => r.passed).length;

  for (const m of mods) {
    process.stdout.write(`${JSON.stringify(m)}\n`);
  }
  const frac = `mods: ${modsPassed}/${mods.length} passed; scenarios: ${scenariosPassed}/${results.length} passed`;
  process.stdout.write(`${frac}\n`);

  const manifest = {
    runId,
    scenario: "mods",
    matrix,
    startedAt: startedAt.toISOString(),
    finishedAt: new Date().toISOString(),
    seed: opts.seed,
    exe: EXE,
    environment: { platform: process.platform, arch: process.arch, bun: Bun.version, host: process.env.COMPUTERNAME || null },
    inputs: { mainBlood: sha256(path.join(ROOT, "main.blood")), exe: sha256(EXE) },
    fixedSet: { mods: G1_MODS.map((m) => ({ id: m.id, version: m.version, requires: m.requires })), scenarios: G1_SCENARIOS.map((s) => s.name) },
  };
  writeBounded(path.join(runDir, "manifest.json"), JSON.stringify(manifest, null, 2));
  writeBounded(path.join(runDir, "results.json"), JSON.stringify({ runId, matrix, mods, scenarios: results }, null, 2));
  const report = [
    `# Playable mods matrix ${matrix} run ${runId}`,
    "",
    `- started: ${manifest.startedAt}; finished: ${manifest.finishedAt}`,
    `- exe: ${EXE}`,
    `- ${frac}`,
    "",
    "| scenario | mod | version | hash | requires | order | expected | actual | clean | original | errors | saved | result |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|---|",
    ...results.map(
      (r) =>
        `| ${r.scenario} | ${r.id} | ${r.version} | ${r.hash.slice(0, 12)} | ${r.dependencies.join(",")} | ${r.order} | ${r.expected} | ${r.actual} | ${r.clean} | ${r.original} | ${r.errors.length} | ${r.saved.effect} | ${r.passed ? "pass" : "FAIL"} |`,
    ),
    "",
    `Verdict: ${modsPassed === mods.length && scenariosPassed === results.length ? "PASS" : "FAIL"}`,
    "",
  ].join("\n");
  writeBounded(path.join(runDir, "report.md"), report);
  console.log(`run dir: ${runDir}`);
  return modsPassed === mods.length && scenariosPassed === results.length ? 0 : 1;
}

function runScenario(name, opts) {
  const startedAt = new Date();
  const runId = `${stamp(startedAt)}-${opts.seed}`;
  const runDir = path.join(opts.out || RUNS_DIR, runId);
  mkdirSync(path.join(runDir, "logs"), { recursive: true });
  mkdirSync(path.join(runDir, "references"), { recursive: true });

  const scenario = SCENARIOS[name];
  const manifest = {
    runId,
    scenario: scenario.command,
    name,
    scenarioRevision: scenario.revision,
    startedAt: startedAt.toISOString(),
    seed: opts.seed,
    environment: {
      platform: process.platform,
      arch: process.arch,
      bun: Bun.version,
      host: process.env.COMPUTERNAME || null,
      steam: STEAM,
      workshop: WORKSHOP,
      blood: BLOOD,
      bloodCache: BLOOD_CACHE,
    },
    inputs: {
      mainBlood: { lines: existsSync(path.join(ROOT, "main.blood")) ? readFileSync(path.join(ROOT, "main.blood"), "utf8").split(/\r?\n/).length - 1 : null, sha256: sha256(path.join(ROOT, "main.blood")) },
      packageBlood: sha256(path.join(ROOT, "package.blood")),
      workspaceBlood: sha256(path.join(ROOT, "workspace.blood")),
      tasks: sha256(path.join(ROOT, "coord", "tasks.json")),
      settings: sha256(path.join(ROOT, "coord", "status-board.md")),
      exeBefore: sha256(EXE),
    },
  };

  const results = [];
  for (const check of scenario.checks) {
    if (opts.skipGates && check.kind === "blood") {
      results.push({ id: check.id, ok: null, skipped: true, reason: "--skip-gates" });
      continue;
    }
    results.push(runCheck(check, runDir, opts.timeoutMs, opts.seed));
    process.stdout.write(`${results.at(-1).ok ? "ok  " : results.at(-1).skipped ? "skip" : "FAIL"} ${check.id}\n`);
  }

  const references = Object.fromEntries(results.filter((r) => r.reference).map((r) => [r.reference.asset, r.reference]));
  const manifestAfter = {
    ...manifest,
    references,
    finishedAt: new Date().toISOString(),
    outputs: { exeAfter: sha256(EXE), exeBytes: existsSync(EXE) ? statSync(EXE).size : null },
  };
  const previewCheck = results.find((r) => r.id === "profile.workshop");
  if (previewCheck && existsSync(path.join(runDir, previewCheck.log))) {
    manifestAfter.sources = parseSources(readFileSync(path.join(runDir, previewCheck.log), "utf8"));
  }

  writeBounded(path.join(runDir, "manifest.json"), JSON.stringify(manifestAfter, null, 2));
  writeBounded(path.join(runDir, "results.json"), JSON.stringify({ runId, results }, null, 2));

  const failed = results.filter((r) => r && r.ok === false);
  const skipped = results.filter((r) => r && r.skipped);
  const report = [
    `# Playable ${name} run ${runId}`,
    "",
    `- scenario: ${scenario.command} r${scenario.revision}; seed ${opts.seed}`,
    `- started: ${manifestAfter.startedAt}; finished: ${manifestAfter.finishedAt}`,
    `- inputs: main.blood ${manifestAfter.inputs.mainBlood.sha256}; exe ${manifestAfter.outputs.exeAfter}`,
    `- sources: ${(manifestAfter.sources ?? []).length}`,
    "",
    "| check | result | exit | what was observed |",
    "|---|---|---|---|",
    ...results.map((r) => `| ${r.id} | ${r.skipped ? "skipped" : r.ok ? "pass" : "FAIL"} | ${r.exitCode ?? ""} | ${(r.actual ?? r.reason ?? "").replace(/\|/g, "/")} |`),
    "",
    failed.length ? `Verdict: FAIL (${failed.length} failing checks)` : skipped.length ? "Verdict: PARTIAL (checks skipped)" : "Verdict: PASS",
    "",
  ].join("\n");
  writeBounded(path.join(runDir, "report.md"), report);

  console.log(`run dir: ${runDir}`);
  console.log(failed.length ? `${name} FAIL: ${failed.map((r) => r.id).join(", ")}` : `${name} PASS`);
  return failed.length ? 1 : 0;
}

function nativePath(p) {
  if (p.startsWith("/tmp/")) return path.join(tmpdir(), p.slice(5));
  const drive = /^\/([a-zA-Z])\//.exec(p);
  if (drive) return `${drive[1].toUpperCase()}:/${p.slice(3)}`;
  return p;
}

function checkParts(files) {
  if (!files.length) {
    console.error("playable parts: name at least one part file");
    return 64;
  }
  let bad = 0;
  for (const raw of files) {
    const file = nativePath(raw);
    if (!existsSync(file)) {
      console.error(`playable parts: missing ${file}`);
      bad += 1;
      continue;
    }
    const findings = scanText(readFileSync(file, "utf8"));
    for (const f of findings) {
      console.error(`${file}:${f.line}: ${f.rule}: ${f.text.trim()}`);
    }
    bad += findings.length;
    if (!findings.length) console.log(`ok   ${file}`);
  }
  if (bad) console.error(`parts comment hygiene: ${bad} finding(s)`);
  return bad ? 1 : 0;
}

function notYet(name) {
  console.error(`playable ${name}: сценарий ещё не создан (P0 создаёт только baseline)`);
  return 2;
}

function usage() {
  console.log("usage: bun scripts/playable.mjs <baseline|title|persist|mods|session|enter|release> [--matrix g1] [--seed N] [--out DIR] [--skip-gates] [--timeout-ms N]");
  console.log("       bun scripts/playable.mjs parts <file>...   (comment hygiene on sandbox parts before append)");
}

const argv = process.argv.slice(2);
const command = argv[0] && !argv[0].startsWith("-") ? argv[0] : "baseline";
const flag = (name, fallback) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const opts = {
  seed: Number(flag("--seed", "42")),
  out: flag("--out", ""),
  timeoutMs: Number(flag("--timeout-ms", String(45 * 60 * 1000))),
  skipGates: argv.includes("--skip-gates"),
  matrix: flag("--matrix", "g1"),
};

if (argv.includes("--help") || argv.includes("-h")) {
  usage();
  process.exit(0);
}
if (command !== "parts" && !(command in SCENARIOS)) {
  console.error(`playable: unknown command ${command}`);
  usage();
  process.exit(64);
}
if (command === "parts") process.exit(checkParts(argv.slice(1).filter((a) => !a.startsWith("-"))));
if (command === "mods") process.exit(runModsMatrix(opts));
if (SCENARIOS[command].checks.length === 0) process.exit(notYet(command));
process.exit(runScenario(command, opts));
