#!/usr/bin/env bun
// check-comments.mjs — heuristic comment-hygiene gate for BloodBound .blood files.
// Rules: separator, commented-out-code, label, restatement, narrative-keyword, narrative-block.
// Exit 1 when findings exist. Provenance citations (file:line, Star*.cpp/hpp, Deferred/
// Injected/Divergence, report/vector refs) are never flagged.
//
// Usage:
//   bun scripts/check-comments.mjs [--root <dir>] [--json] [file ...]
// Default target: main.blood under --root (or cwd).

import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const PROVENANCE = new RegExp(
  String.raw`(:\d|Star[A-Za-z0-9_]+\.[a-z]+|main\.blood:\d|Deferred|Injected|Divergen|report|coord/|wiki/|Prefix|prefix|quirk|Quirk|original|Original|C\+\+|upstream|seam|Seam|SDL|libpng|Dragonbox|fast_float|StarJson|vector|Vector|V\d+|round-trip|round trip|Endian|endian|overflow|wrap)`
);
const SEPARATOR = /^\/\/+\s*[-=_*~#.]{3,}\s*$/;
const CODE_HEAD = /^(let|var|const|priv fn|pub fn|fn|struct|enum|test|assert|return|if|else|for|while|match|use)\b/;
const UNSAFE_LABEL = "0123456789=+-*/\\>:()[]{}<>";

function commentText(line) {
  return line.trim().replace(/^\/\/+/, "").trim();
}

function isCommentedOutCode(s) {
  const b = s.trim().replace(/^\/\/+/, "").trim();
  if (!b) return false;
  if (b === "{" || b === "}" || b === "};") return true;
  if (CODE_HEAD.test(b) && /[()[\]{};=]/.test(b) && /[;{}]\s*$/.test(b)) {
    if (/\b(the|this|that|then|when|with|from|for|and|or|not|into|after|before|see|per)\b/i.test(b)) return false;
    return true;
  }
  return false;
}

function isLabel(s, prevLine, nextLine, next2Line) {
  if (prevLine.trim().startsWith("//")) return false;
  if (!nextLine || nextLine.trim().startsWith("//")) return false;
  const b = commentText(s);
  if (!b || b.endsWith(".")) return false;
  if (PROVENANCE.test(b)) return false;
  const words = (b.match(/[A-Za-z_][\w-]*/g) || []).length;
  if (words > 3 || b.length > 32) return false;
  if ([...b].some((c) => UNSAFE_LABEL.includes(c))) return false;
  return true;
}

function isRestatement(s, nextLine) {
  const b = commentText(s).toLowerCase();
  if (!b || PROVENANCE.test(b)) return false;
  if (!/^[a-z]/.test(b)) return false;
  const words = (b.match(/[A-Za-z_][\w-]*/g) || []).filter((w) => w.length >= 4);
  if (words.length === 0 || /[^a-z_\s-]/.test(b)) return false;
  if (/[A-Z]/.test(commentText(s))) return false;
  const code = nextLine.toLowerCase();
  return words.every((w) => code.includes(w));
}

const NARRATIVE_KEY = /\b(Policy|Exit codes|C ABI shim|Wiring applied|Source of truth)\s*:/;
const CITATION = /(:\d|Star[A-Za-z0-9_]+\.[a-z]+|main\.blood:\d)/;

function isProseSentence(line) {
  const b = commentText(line);
  const words = (b.match(/[A-Za-z]{2,}/g) || []).length;
  return words >= 9 && (b.endsWith(".") || b.endsWith(","));
}

// Maximal run of consecutive comment-only lines starting at i, or null.
function commentRun(lines, i) {
  if (!lines[i] || !lines[i].trim().startsWith("//")) return null;
  if (i > 0 && lines[i - 1].trim().startsWith("//")) return null;
  let j = i;
  while (j < lines.length && lines[j].trim().startsWith("//")) j++;
  return { start: i, end: j };
}

export function scanText(text) {
  const lines = text.split("\n");
  const findings = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const s = line.trim();
    if (!s.startsWith("//")) continue;
    const lineno = i + 1;
    const run = commentRun(lines, i);
    if (run) {
      const block = lines.slice(run.start, run.end);
      if (
        block.length >= 4 &&
        block.filter(isProseSentence).length >= 3 &&
        !block.some((l) => CITATION.test(commentText(l)))
      ) {
        findings.push({ line: run.start + 1, rule: "narrative-block", text: block[0].trim() });
        i = run.end - 1;
        continue;
      }
    }
    if (SEPARATOR.test(s)) {
      findings.push({ line: lineno, rule: "separator", text: s });
      continue;
    }
    if (NARRATIVE_KEY.test(commentText(s))) {
      findings.push({ line: lineno, rule: "narrative-keyword", text: s });
      continue;
    }
    if (CODE_HEAD.test(commentText(s)) || s === "//" || commentText(s) === "") {
      // fall through; empty comment handled by separator/noise check below
    }
    if (isCommentedOutCode(s)) {
      findings.push({ line: lineno, rule: "commented-out-code", text: s });
      continue;
    }
    if (PROVENANCE.test(commentText(s))) continue;
    const prev = i > 0 ? lines[i - 1] : "";
    let j = i + 1;
    while (j < lines.length && lines[j].trim() === "") j++;
    const next = j < lines.length ? lines[j] : "";
    if (isLabel(s, prev, next)) {
      findings.push({ line: lineno, rule: "label", text: s });
      continue;
    }
    if (next && !next.trim().startsWith("//") && isRestatement(s, next)) {
      findings.push({ line: lineno, rule: "restatement", text: s });
    }
  }
  return findings;
}

function main() {
  const args = process.argv.slice(2);
  let root = process.cwd();
  let json = false;
  const files = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--root") root = resolve(args[++i]);
    else if (args[i] === "--json") json = true;
    else files.push(args[i]);
  }
  const targets = files.length
    ? files.map((f) => resolve(root, f))
    : [resolve(root, "main.blood")];
  const all = [];
  for (const t of targets) {
    if (!existsSync(t)) {
      console.error(`check-comments: missing file ${t}`);
      process.exitCode = 2;
      continue;
    }
    const text = readFileSync(t, "utf8");
    for (const f of scanText(text)) all.push({ file: t, ...f });
  }
  if (json) console.log(JSON.stringify(all, null, 2));
  else for (const f of all) console.log(`${f.file}:${f.line}: ${f.rule}: ${f.text.trim()}`);
  if (all.length > 0) process.exitCode = 1;
}

if (import.meta.main) main();
