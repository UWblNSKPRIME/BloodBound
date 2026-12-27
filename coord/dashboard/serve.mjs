import path from "node:path";
import { readFile } from "node:fs/promises";
import { collectData, BLOODBOUND_ROOT } from "./collect.mjs";
import { renderPage } from "./page.mjs";

const port = Number(process.env.DASH_PORT || 7317);
const hostname = "127.0.0.1";
const root = BLOODBOUND_ROOT;
const SEP = String.fromCharCode(92);

function escHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === '"' ? "&quot;" : "&#39;"));
}

async function rawFile(p) {
  if (typeof p !== "string" || !p) return null;
  const norm = p.split(SEP).join("/");
  if (norm.includes("..")) return null;
  if (!(norm.startsWith("wiki/") || norm.startsWith("coord/"))) return null;
  if (norm.startsWith("coord/dashboard/")) return null;
  const full = path.resolve(root, norm);
  if (!full.startsWith(root + path.sep)) return null;
  try { return { name: norm, text: await readFile(full, "utf8") }; } catch { return null; }
}

const server = Bun.serve({
  port,
  hostname,
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/api/data") {
      const data = await collectData(root);
      return new Response(JSON.stringify(data), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
    }
    if (url.pathname === "/raw") {
      const f = await rawFile(url.searchParams.get("p") || "");
      if (!f) return new Response("not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
      const html = '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + escHtml(f.name) + '</title><style>body{margin:0;background:#0b0f14;color:#dbe5ee;font:14px/1.5 ui-sans-serif,system-ui,Segoe UI,Roboto,Arial,sans-serif}header{padding:10px 16px;border-bottom:1px solid #1e2936;color:#8b98a5;font:12.5px ui-monospace,Consolas,monospace}pre{margin:0;padding:16px;white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace}</style></head><body><header>' + escHtml(f.name) + ' · <a style="color:#58a6ff" href="/">← к панели</a></header><pre>' + escHtml(f.text) + '</pre></body></html>';
      return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    }
    if (url.pathname === "/" || url.pathname === "/index.html") {
      const html = renderPage(await collectData(root));
      return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    }
    return new Response("not found", { status: 404 });
  },
});
console.log("BloodBound dashboard: http://localhost:" + server.port + "  (root: " + root + ")");
