// BloodBound progress dashboard — HTML shell with embedded snapshot.
export function renderPage(data) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return SHELL.replace("__SNAPSHOT__", () => json);
}

const SHELL = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>BloodBound · прогресс порта</title>
<style>
:root{--bg:#0b0f14;--panel:#111821;--panel2:#0f151d;--line:#1e2936;--line2:#2a394b;--text:#e6edf3;--muted:#8b98a5;--accent:#58a6ff;--green:#3fb950;--amber:#d29922;--red:#f85149;--purple:#bc8cff;--cyan:#39c5cf}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{background:radial-gradient(1200px 600px at 15% -10%, #142131 0%, transparent 60%),var(--bg);color:var(--text);font:14px/1.45 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;min-height:100vh}
a{color:var(--accent);text-decoration:none}
a:hover{text-decoration:underline}
code,.mono{font-family:ui-monospace,SFMono-Regular,Consolas,"Cascadia Mono",monospace;font-size:12.5px}
.wrap{max-width:1500px;margin:0 auto;padding:18px 18px 40px}
header.top{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;justify-content:space-between;padding:6px 2px 14px}
.brand{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.brand h1{font-size:21px;margin:0;letter-spacing:.3px}
.brand .sub{color:var(--muted);font-size:13px}
.dot{width:10px;height:10px;border-radius:50%;background:var(--green);box-shadow:0 0 0 4px rgba(63,185,80,.15);display:inline-block}
.dot.amber{background:var(--amber);box-shadow:0 0 0 4px rgba(210,153,34,.15)}
.dot.red{background:var(--red);box-shadow:0 0 0 4px rgba(248,81,73,.15)}
.meta{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;color:var(--muted);font-size:12.5px}
.meta .chip{background:var(--panel);border:1px solid var(--line);border-radius:999px;padding:3px 10px;white-space:nowrap}
.meta .chip b{color:var(--text);font-weight:600}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:10px;margin-bottom:14px}
.tile{background:linear-gradient(180deg,#131b25,#0f151d);border:1px solid var(--line);border-radius:12px;padding:12px 14px;min-width:0}
.tile .tl{color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.6px}
.tile .tv{font-size:25px;font-weight:650;letter-spacing:.2px;margin:2px 0 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tile .tv small{color:var(--muted);font-size:14px;font-weight:500}
.tile .ts{color:var(--muted);font-size:12px;line-height:1.35}
.tile.tone-ok .tv{color:var(--green)}
.tile.tone-amber .tv{color:var(--amber)}
.tile.tone-accent .tv{color:var(--accent)}
.bar{height:5px;border-radius:4px;background:#1a2532;overflow:hidden;margin:4px 0 7px}
.bar i{display:block;height:100%;background:linear-gradient(90deg,var(--accent),var(--cyan));border-radius:4px}
.bar.g i{background:linear-gradient(90deg,#2ea043,var(--green))}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-bottom:14px;min-width:0}
.panel h2{font-size:14px;margin:0 0 10px;letter-spacing:.4px;text-transform:uppercase;color:#bcd0e3;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.panel h2 .muted{font-weight:400;text-transform:none;letter-spacing:0}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:14px;margin-bottom:0}
.cols>.panel{margin-bottom:14px}
.muted{color:var(--muted)}
.small{font-size:12px}
.stages{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
.stage{appearance:none;text-align:left;cursor:pointer;background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:8px 9px;color:var(--text);font:inherit;transition:border-color .15s,transform .15s;min-width:0}
.stage:hover{border-color:var(--line2);transform:translateY(-1px)}
.stage .sid{font-weight:650;font-size:13px;display:flex;align-items:center;gap:6px}
.stage .smod{color:var(--muted);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stage .scom{color:var(--muted);font-size:11px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stage .sd{width:8px;height:8px;border-radius:50%;background:#3a4a5c;flex:none}
.stage.st-done{border-color:rgba(63,185,80,.35);background:linear-gradient(180deg,rgba(63,185,80,.12),rgba(63,185,80,.03))}
.stage.st-done .sd{background:var(--green)}
.stage.st-done .sid{color:#9be3a7}
.stage.st-active{border-color:rgba(210,153,34,.55);background:linear-gradient(180deg,rgba(210,153,34,.16),rgba(210,153,34,.03))}
.stage.st-active .sd{background:var(--amber);box-shadow:0 0 0 3px rgba(210,153,34,.2)}
.stage.st-active .sid{color:#f0c96b}
.stage.st-blocked{border-color:rgba(248,81,73,.55)}
.stage.st-blocked .sd{background:var(--red)}
.stage.sel{outline:2px solid var(--accent);outline-offset:1px}
.legend{display:flex;gap:14px;flex-wrap:wrap;color:var(--muted);font-size:12px;margin-top:10px}
.legend i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px}
.toolbar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
.fbtn{appearance:none;cursor:pointer;background:var(--panel2);border:1px solid var(--line);color:var(--text);border-radius:999px;padding:4px 11px;font:inherit;font-size:12.5px}
.fbtn:hover{border-color:var(--line2)}
.fbtn.on{background:rgba(88,166,255,.16);border-color:rgba(88,166,255,.6);color:#cfe6ff}
.fchip{appearance:none;cursor:pointer;background:rgba(88,166,255,.14);border:1px solid rgba(88,166,255,.5);color:#cfe6ff;border-radius:999px;padding:3px 9px;font:inherit;font-size:12px}
.tasks{display:flex;flex-direction:column;gap:6px}
.task{border:1px solid var(--line);border-radius:10px;padding:8px 11px;background:var(--panel2);cursor:pointer}
.task:hover{border-color:var(--line2)}
.task.s-claimed,.task.s-in_progress{border-left:3px solid var(--amber)}
.task.s-done{border-left:3px solid var(--green)}
.task.s-blocked{border-left:3px solid var(--red)}
.task.s-todo{border-left:3px solid #34465a}
.t-head{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
.tid{font-family:ui-monospace,Consolas,monospace;font-size:12px;color:var(--accent);font-weight:600}
.ttitle{font-weight:550;flex:1 1 240px;min-width:0;overflow-wrap:anywhere}
.t-meta{display:flex;gap:4px 10px;flex-wrap:wrap;color:var(--muted);font-size:12px;margin-top:3px;align-items:center}
.pill{font-size:11px;border-radius:999px;padding:1px 8px;border:1px solid var(--line2);white-space:nowrap}
.p-done{color:#9be3a7;border-color:rgba(63,185,80,.45);background:rgba(63,185,80,.1)}
.p-claimed,.p-in_progress{color:#f0c96b;border-color:rgba(210,153,34,.5);background:rgba(210,153,34,.1)}
.p-todo{color:var(--muted)}
.p-blocked{color:#ffb3ad;border-color:rgba(248,81,73,.5);background:rgba(248,81,73,.1)}
.p-active{color:#9be3a7;border-color:rgba(63,185,80,.45);background:rgba(63,185,80,.1)}
.p-idle{color:var(--muted)}
.p-review{color:#d9c2ff;border-color:rgba(188,140,255,.5);background:rgba(188,140,255,.1)}
.commit{background:#16222f;border:1px solid #24354a;border-radius:5px;padding:0 5px;color:#9ecbff;font-size:11.5px}
.t-detail{margin-top:8px;padding-top:8px;border-top:1px dashed var(--line2);font-size:12.5px;color:#c4d0dc;cursor:default}
.t-detail p{margin:3px 0}
.t-detail ul{margin:3px 0 3px 18px;padding:0}
.t-detail .art{margin-right:6px;white-space:nowrap}
.empty{color:var(--muted);font-size:12.5px;padding:4px 0}
.agent{border:1px solid var(--line);border-radius:10px;padding:8px 11px;background:var(--panel2);margin-bottom:6px}
.agent .an{font-weight:600;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.a-meta{color:var(--muted);font-size:12px;margin-top:2px}
.agent .notes{color:#b6c3d0;font-size:12px;margin-top:4px;overflow-wrap:anywhere}
.feed{display:flex;flex-direction:column;gap:0}
.fitem{display:grid;grid-template-columns:64px 1fr;gap:8px;padding:7px 0;border-bottom:1px solid var(--line)}
.fitem:last-child{border-bottom:none}
.ftime{color:var(--muted);font-size:11.5px;white-space:nowrap;padding-top:1px}
.fhead{display:flex;gap:6px 8px;flex-wrap:wrap;align-items:center;font-size:12.5px}
.fnotes{color:#b6c3d0;font-size:12px;margin-top:2px;overflow-wrap:anywhere}
.act{font-size:11px;border-radius:5px;padding:0 6px;border:1px solid var(--line2);color:#c4d0dc;text-transform:lowercase}
.act.commit{color:#9be3a7;border-color:rgba(63,185,80,.4);background:rgba(63,185,80,.08)}
.act.claim{color:#f0c96b;border-color:rgba(210,153,34,.4);background:rgba(210,153,34,.08)}
.act.report,.act.recon{color:#9ecbff}
.act.verify{color:#d9c2ff;border-color:rgba(188,140,255,.4)}
.list{display:flex;flex-direction:column}
.row{display:flex;gap:8px;align-items:baseline;padding:6px 0;border-bottom:1px solid var(--line);min-width:0}
.row:last-child{border-bottom:none}
.row .rx{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
.row .rmeta{color:var(--muted);font-size:11.5px;white-space:nowrap}
.row .rsub{color:var(--muted);font-size:11.5px}
input.search{width:100%;background:var(--panel2);border:1px solid var(--line);border-radius:8px;color:var(--text);padding:6px 10px;font:inherit;margin-bottom:6px;outline:none}
input.search:focus{border-color:var(--accent)}
.md{font-size:13px;color:#cbd6e2;overflow-wrap:anywhere}
.md h2,.md h3,.md h4{font-size:14px;margin:12px 0 4px;color:#e6edf3}
.md p{margin:4px 0}
.md ul{margin:4px 0 4px 18px;padding:0}
.md blockquote{margin:4px 0;padding:2px 10px;border-left:3px solid var(--line2);color:var(--muted)}
.md code{background:#16222f;border:1px solid #24354a;border-radius:4px;padding:0 4px}
.md pre.code{background:#0c1219;border:1px solid var(--line);border-radius:8px;padding:8px 10px;overflow-x:auto}
.tw{overflow-x:auto}
.md table{border-collapse:collapse;font-size:12.5px;margin:6px 0;min-width:60%}
.md th,.md td{border:1px solid var(--line);padding:3px 7px;text-align:left;vertical-align:top}
.md th{background:#0f1720;color:#bcd0e3}
details summary{cursor:pointer;color:var(--accent);font-size:13px;outline:none}
footer{color:var(--muted);font-size:12px;padding:8px 2px 0;display:flex;flex-wrap:wrap;gap:6px 16px;justify-content:space-between}
@media (max-width:620px){.wrap{padding:12px 10px 30px}.cols{grid-template-columns:1fr}.tile .tv{font-size:22px}.fitem{grid-template-columns:52px 1fr}}
</style>
</head>
<body>
<div class="wrap">
<header class="top">
  <div class="brand"><span class="dot" id="livedot"></span><h1>BloodBound</h1><span class="sub">порт OpenStarbound → Blood · панель прогресса</span></div>
  <div class="meta" id="headmeta"></div>
</header>
<main>
  <section class="tiles" id="tiles"></section>
  <section class="panel">
    <h2>Этапы <span class="muted small" id="stagesub"></span></h2>
    <div class="stages" id="stages"></div>
    <div class="legend"><span><i style="background:var(--green)"></i>готово</span><span><i style="background:var(--amber)"></i>в работе</span><span><i style="background:#3a4a5c"></i>в очереди</span><span><i style="background:var(--red)"></i>блок</span><span class="muted">клик по этапу фильтрует список задач</span></div>
  </section>
  <div class="cols">
    <section class="panel">
      <h2>Задачи <span class="muted small" id="tasksub"></span></h2>
      <div class="toolbar" id="toolbar"></div>
      <div class="tasks" id="tasklist"></div>
    </section>
    <div>
      <section class="panel">
        <h2>Сейчас в работе</h2>
        <div id="active"></div>
      </section>
      <section class="panel">
        <h2>Агенты <span class="muted small" id="agentsub"></span></h2>
        <div id="agents"></div>
      </section>
    </div>
  </div>
  <div class="cols">
    <section class="panel">
      <h2>Лента активности <span class="muted small" id="logsub"></span></h2>
      <div class="feed" id="log"></div>
    </section>
    <div>
      <section class="panel">
        <h2>Коммиты</h2>
        <div class="list" id="commits"></div>
      </section>
      <section class="panel">
        <h2>Отчёты агентов <span class="muted small" id="reportsub"></span></h2>
        <div class="list" id="reports"></div>
      </section>
    </div>
  </div>
  <section class="panel">
    <h2>Вики <span class="muted small" id="wikisub"></span></h2>
    <input class="search" id="wikisearch" type="search" placeholder="поиск по вики (имя файла или заголовок)…" autocomplete="off">
    <div class="list" id="wikilist"></div>
  </section>
  <section class="panel">
    <h2>Status board</h2>
    <details id="sbdetails"><summary>показать полный текст status-board.md</summary><div class="md" id="statusboard"></div></details>
  </section>
</main>
<footer>
  <span id="footleft"></span>
  <span>данные: coord/tasks.json · agents.json · action-log.jsonl · status-board.md · reports/ · wiki/ · git log</span>
</footer>
</div>
<script id="snapshot" type="application/json">__SNAPSHOT__</script>
<script>
(function(){
  var DATA = JSON.parse(document.getElementById("snapshot").textContent);
  var state = { filter: "all", stage: null, wikiQ: "", open: {} };
  var NL = String.fromCharCode(10), CR = String.fromCharCode(13);
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === '"' ? "&quot;" : "&#39;"; }); }
  function ago(iso){ if(!iso) return "—"; var t = new Date(iso).getTime(); if(isNaN(t)) return "—"; var s = Math.max(0, (Date.now() - t) / 1000); if(s < 45) return "только что"; if(s < 3600) return Math.round(s / 60) + " мин назад"; if(s < 86400) return Math.round(s / 3600) + " ч назад"; return Math.round(s / 86400) + " дн назад"; }
  function full(iso){ if(!iso) return ""; var d = new Date(iso); return isNaN(d.getTime()) ? String(iso) : d.toLocaleString("ru-RU"); }
  function kb(n){ return n >= 1024 ? (n / 1024).toFixed(1) + " КБ" : n + " Б"; }
  function isHttp(){ return location.protocol === "http:" || location.protocol === "https:"; }
  function rawLink(rel, text, title){ if(!isHttp()) return esc(text); return '<a href="/raw?p=' + encodeURIComponent(rel) + '" target="_blank" rel="noopener" title="' + esc(title || rel) + '">' + esc(text) + '</a>'; }
  function statusLabel(s){ return s === "done" ? "готово" : (s === "claimed" || s === "in_progress") ? "в работе" : s === "blocked" ? "блок" : s === "review" ? "ревью" : s === "active" ? "активен" : s === "idle" ? "ожидает" : "в очереди"; }
  function tr(s, n){ s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; }

  function wrapParts(parts, open, close){ var r = ""; for(var i = 0; i < parts.length; i++){ r += (i % 2 ? open + parts[i] + close : parts[i]); } return r; }
  function inlineMd(s){ s = esc(s); s = wrapParts(s.split("**"), "<b>", "</b>"); s = wrapParts(s.split(String.fromCharCode(96)), "<code>", "</code>"); return s; }
  function md(src){
    var lines = String(src || "").split(NL).map(function(l){ return l.split(CR).join(""); });
    var out = [], i = 0;
    while(i < lines.length){
      var line = lines[i];
      if(line.indexOf(String.fromCharCode(96,96,96)) === 0){ var code = []; i++; while(i < lines.length && lines[i].indexOf(String.fromCharCode(96,96,96)) !== 0){ code.push(lines[i]); i++; } i++; out.push('<pre class="code">' + esc(code.join(NL)) + '</pre>'); continue; }
      if(line.trim().charAt(0) === "|"){
        var rows = []; while(i < lines.length && lines[i].trim().charAt(0) === "|"){ rows.push(lines[i].trim()); i++; }
        var html = '<div class="tw"><table>', first = true;
        for(var r = 0; r < rows.length; r++){
          var t = rows[r], inner = t.slice(1); if(inner.charAt(inner.length - 1) === "|") inner = inner.slice(0, -1);
          var cells = inner.split("|").map(function(c){ return c.trim(); });
          var isSep = cells.every(function(c){ return /^:?-+:?$/.test(c); });
          if(isSep) continue;
          var tag = first ? "th" : "td"; first = false;
          html += "<tr>" + cells.map(function(c){ return "<" + tag + ">" + inlineMd(c) + "</" + tag + ">"; }).join("") + "</tr>";
        }
        html += "</table></div>"; out.push(html); continue;
      }
      if(line.charAt(0) === "#"){ var n = 0; while(line.charAt(n) === "#") n++; if(n <= 4 && line.charAt(n) === " "){ var hn = Math.min(n + 2, 6); out.push("<h" + hn + ">" + inlineMd(line.slice(n + 1)) + "</h" + hn + ">"); i++; continue; } }
      if(line.trim() === ""){ i++; continue; }
      if(line.indexOf("- ") === 0 || line.indexOf("* ") === 0){ var items = []; while(i < lines.length && (lines[i].indexOf("- ") === 0 || lines[i].indexOf("* ") === 0)){ items.push("<li>" + inlineMd(lines[i].slice(2)) + "</li>"); i++; } out.push("<ul>" + items.join("") + "</ul>"); continue; }
      if(/^[0-9]+[.] /.test(line)){ var oitems = []; while(i < lines.length && /^[0-9]+[.] /.test(lines[i])){ oitems.push("<li>" + inlineMd(lines[i].replace(/^[0-9]+[.] /, "")) + "</li>"); i++; } out.push("<ol>" + oitems.join("") + "</ol>"); continue; }
      if(line.indexOf("> ") === 0){ out.push("<blockquote>" + inlineMd(line.slice(2)) + "</blockquote>"); i++; continue; }
      out.push("<p>" + inlineMd(line) + "</p>"); i++;
    }
    return out.join("");
  }

  function renderHead(){
    var g = DATA.git || {}, c = DATA.counters || {}, h = g.head;
    var chips = [];
    if(h) chips.push('<span class="chip">HEAD <b class="mono">' + esc(h.short) + '</b></span>');
    if(g.branch) chips.push('<span class="chip">ветка <b>' + esc(g.branch) + '</b></span>');
    if(DATA.tests) chips.push('<span class="chip">тесты <b>' + DATA.tests.passed + '/' + DATA.tests.total + '</b></span>');
    if(g.dirty) chips.push('<span class="chip">незакоммичено <b>' + g.dirty + '</b></span>');
    chips.push('<span class="chip">снимок <b>' + ago(DATA.generatedAt) + '</b> <span title="' + esc(full(DATA.generatedAt)) + '">⏱</span></span>');
    chips.push('<span class="chip" id="livechip">' + (isHttp() ? 'живые данные · автообновление 15 с' : 'статический снимок') + '</span>');
    $("headmeta").innerHTML = chips.join("");
  }
  function tile(label, value, sub, pct, tone, green){
    var bar = pct == null ? "" : '<div class="bar' + (green ? " g" : "") + '"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></div>';
    return '<div class="tile' + (tone ? ' tone-' + tone : '') + '"><div class="tl">' + esc(label) + '</div><div class="tv">' + value + '</div>' + bar + '<div class="ts">' + sub + '</div></div>';
  }
  function renderTiles(){
    var c = DATA.counters || {}, t = DATA.tests, g = DATA.git || {}, h = g.head;
    var wip = (c.claimed || 0) + (c.in_progress || 0) + ((c.other || 0) > 0 ? 0 : 0);
    var tiles = [];
    tiles.push(tile("Задачи", c.done + '<small>/' + c.total + '</small>', "в работе " + ((c.claimed || 0) + (c.in_progress || 0)) + " · в очереди " + (c.todo || 0), c.total ? c.done / c.total * 100 : 0, null, true));
    tiles.push(tile("Этапы", c.stagesDone + '<small>/' + c.stages + '</small>', "активных " + c.stagesActive, c.stages ? c.stagesDone / c.stages * 100 : 0, null, true));
    if(t) tiles.push(tile("Тесты native", t.passed + '<small>/' + t.total + '</small>', "gate: check · lint · release", t.total ? t.passed / t.total * 100 : 0, t.passed === t.total ? "ok" : "amber", t.passed === t.total));
    else tiles.push(tile("Тесты native", "—", "см. status-board", null));
    tiles.push(tile("Вики", c.wiki, "страниц · растёт с каждым модулем", null, "accent"));
    tiles.push(tile("Отчёты агентов", c.reports, "recon · verify · imp", null));
    tiles.push(tile("Агенты", c.activeAgents + '<small>/' + c.totalAgents + '</small>', "активны сейчас", c.totalAgents ? c.activeAgents / c.totalAgents * 100 : 0));
    if(h) tiles.push(tile("HEAD", '<span class="mono" style="font-size:19px">' + esc(h.short) + '</span>', esc(tr(h.subject, 42)), null));
    $("tiles").innerHTML = tiles.join("");
  }
  function renderStages(){
    var c = DATA.counters || {};
    $("stagesub").textContent = "(" + c.stagesDone + " из " + c.stages + " готово)";
    $("stages").innerHTML = (DATA.stages || []).map(function(s){
      var mod = String(s.module || "").split("/").pop().trim();
      var com = s.commits && s.commits.length ? s.commits.join(" ") : (s.status === "active" ? "в работе" : "");
      return '<button class="stage st-' + esc(s.status) + (state.stage === s.stage ? " sel" : "") + '" data-stage="' + esc(s.stage) + '" title="' + esc(s.stage + " · " + s.module + " · " + s.doneCount + "/" + s.total) + '">' +
        '<div class="sid"><span class="sd"></span>' + esc(s.stage) + '</div><div class="smod">' + esc(mod || "—") + '</div><div class="scom mono">' + esc(com) + '</div></button>';
    }).join("");
  }
  function stageMap(){ var m = {}; (DATA.stages || []).forEach(function(s){ s.tasks.forEach(function(t){ m[t.id] = s; }); }); return m; }
  function renderTasks(){
    var all = [], sm = stageMap();
    (DATA.stages || []).forEach(function(s){ s.tasks.forEach(function(t){ all.push({ t: t, s: s }); }); });
    function match(t){
      if(state.stage && t.id.indexOf(state.stage) !== 0 && String(sm[t.id] ? sm[t.id].stage : "") !== state.stage) return false;
      var st = t.status || "todo";
      if(state.filter === "active") return st === "claimed" || st === "in_progress" || st === "review";
      if(state.filter === "done") return st === "done";
      if(state.filter === "todo") return st === "todo";
      return true;
    }
    var list = all.filter(function(x){ return match(x.t); });
    var tb = [];
    [["all", "все"], ["active", "в работе"], ["todo", "в очереди"], ["done", "готово"]].forEach(function(f){
      tb.push('<button class="fbtn' + (state.filter === f[0] ? " on" : "") + '" data-filter="' + f[0] + '">' + f[1] + '</button>');
    });
    if(state.stage) tb.push('<button class="fchip" data-stage-clear="1" title="сбросить фильтр этапа">этап ' + esc(state.stage) + ' ×</button>');
    $("toolbar").innerHTML = tb.join("");
    $("tasksub").textContent = "(" + list.length + " из " + all.length + ")";
    $("tasklist").innerHTML = list.length ? list.map(function(x){
      var t = x.t, s = x.s, st = t.status || "todo", open = !!state.open[t.id];
      var h = '<div class="task s-' + esc(st) + (open ? " open" : "") + '" data-task="' + esc(t.id) + '">' +
        '<div class="t-head"><span class="tid">' + esc(t.id) + '</span><span class="ttitle">' + esc(t.title || "") + '</span><span class="pill p-' + esc(st) + '">' + statusLabel(st) + '</span></div>' +
        '<div class="t-meta"><span class="stage-tag">' + esc(s.stage) + '</span><span>' + esc(s.module || "") + '</span>' +
        '<span>владелец: ' + esc(t.owner || "—") + (t.role ? " · " + esc(t.role) : "") + '</span>' +
        (t.commit ? '<span>коммит <code class="commit">' + esc(t.commit) + '</code></span>' : "") + '</div>';
      if(open){
        var d = "";
        if(t.notes) d += "<p>" + inlineMd(t.notes) + "</p>";
        if(t.deferred && t.deferred.length) d += "<p><b>deferred:</b></p><ul>" + t.deferred.map(function(z){ return "<li>" + inlineMd(typeof z === "string" ? z : JSON.stringify(z)) + "</li>"; }).join("") + "</ul>";
        if(t.acceptance && t.acceptance.length) d += "<p><b>acceptance:</b></p><ul>" + t.acceptance.map(function(z){ return "<li>" + inlineMd(z) + "</li>"; }).join("") + "</ul>";
        if(t.artifacts && t.artifacts.length) d += '<p><b>артефакты:</b> ' + t.artifacts.map(function(z){ return '<span class="art">' + rawLink(z, z, z) + '</span>'; }).join("") + '</p>';
        if(t.deps && t.deps.length) d += '<p class="muted"><b>deps:</b> ' + esc(t.deps.join(", ")) + (t.lease_until ? ' · lease до ' + esc(full(t.lease_until)) : '') + '</p>';
        if(t.updated_at) d += '<p class="muted small">обновлено: ' + esc(full(t.updated_at)) + (t.heartbeat ? ' · heartbeat: ' + esc(full(t.heartbeat)) : '') + '</p>';
        h += '<div class="t-detail">' + (d || '<span class="muted">нет деталей</span>') + '</div>';
      }
      return h + '</div>';
    }).join("") : '<div class="empty">нет задач под фильтром</div>';
  }
  function renderActive(){
    var act = DATA.active || [];
    $("active").innerHTML = act.length ? act.map(function(t){
      return '<div class="agent"><div class="an"><span class="tid">' + esc(t.id) + '</span><span>' + esc(t.title || "") + '</span><span class="pill p-' + esc(t.status) + '">' + statusLabel(t.status) + '</span></div>' +
        '<div class="a-meta">' + esc(t.owner || "—") + ' · ' + esc(t.role_hint || "") + (t.heartbeat ? ' · heartbeat ' + ago(t.heartbeat) : '') + (t.lease_until ? ' · lease до ' + esc(full(t.lease_until)) : '') + '</div>' +
        (t.notes ? '<div class="notes">' + inlineMd(t.notes) + '</div>' : '') + '</div>';
    }).join("") : '<div class="empty">нет активных задач</div>';
    var bl = DATA.blocked || [];
    if(bl.length) $("active").innerHTML += '<h2 style="margin-top:10px">Blocked</h2>' + bl.map(function(t){ return '<div class="agent"><div class="an"><span class="tid">' + esc(t.id) + '</span><span>' + esc(t.title || "") + '</span><span class="pill p-blocked">блок</span></div>' + (t.blocked_reason ? '<div class="notes">' + inlineMd(t.blocked_reason) + '</div>' : '') + '</div>'; }).join("");
  }
  function renderAgents(){
    var ag = DATA.agents || [], c = DATA.counters || {};
    $("agentsub").textContent = "(" + (c.activeAgents || 0) + " активны из " + ag.length + ")";
    $("agents").innerHTML = ag.map(function(a){
      return '<div class="agent"><div class="an"><span>' + esc(a.agent_id) + '</span><span class="pill p-' + esc(a.status || "idle") + '">' + statusLabel(a.status || "idle") + '</span><span class="muted small">' + esc(a.role || "") + '</span></div>' +
        '<div class="a-meta">' + esc(a.provider || "") + ' · ' + esc(a.model || "") + (a.current_task ? ' · задача <b class="mono" style="color:var(--accent)">' + esc(a.current_task) + '</b>' : '') + ' · heartbeat ' + ago(a.last_heartbeat) + '</div>' +
        (a.notes ? '<div class="notes">' + inlineMd(a.notes) + '</div>' : '') + '</div>';
    }).join("") || '<div class="empty">агентов нет</div>';
  }
  function renderLog(){
    var log = DATA.log || [];
    $("logsub").textContent = "(" + log.length + " последних из " + ((DATA.counters || {}).log || log.length) + ")";
    $("log").innerHTML = log.length ? log.map(function(e){
      return '<div class="fitem"><div class="ftime" title="' + esc(full(e.ts)) + '">' + esc(ago(e.ts)) + '</div><div>' +
        '<div class="fhead"><span class="act ' + esc(e.action || "") + '">' + esc(e.action || "—") + '</span>' + (e.task_id ? '<span class="tid">' + esc(e.task_id) + '</span>' : "") + '<span class="mono">' + esc(e.agent_id || "") + '</span>' + (e.commit ? '<span>коммит <code class="commit">' + esc(e.commit) + '</code></span>' : "") + (e.result && e.result !== "ok" ? '<span class="pill p-blocked">' + esc(e.result) + '</span>' : "") + '</div>' +
        (e.notes ? '<div class="fnotes">' + inlineMd(e.notes) + '</div>' : "") + '</div></div>';
    }).join("") : '<div class="empty">записей нет</div>';
  }
  function renderCommits(){
    var rec = (DATA.git || {}).recent || [];
    $("commits").innerHTML = rec.slice(0, 14).map(function(c){
      return '<div class="row"><code class="commit">' + esc(c.short) + '</code><div class="rx">' + esc(c.subject) + '</div><div class="rmeta">' + esc(ago(c.date)) + '</div></div>';
    }).join("") || '<div class="empty">git log недоступен</div>';
  }
  function renderReports(){
    var rep = DATA.reports || [];
    $("reportsub").textContent = "(" + rep.length + ")";
    $("reports").innerHTML = rep.map(function(r){
      return '<div class="row"><div class="rx">' + rawLink(r.path, r.title, r.path) + '<div class="rsub"><span class="mono">' + esc(r.name) + '</span></div></div><div class="rmeta">' + kb(r.size) + ' · ' + r.lines + ' стр · ' + esc(ago(r.mtime)) + '</div></div>';
    }).join("") || '<div class="empty">отчётов нет</div>';
  }
  function renderWiki(){
    var w = DATA.wiki || [], q = state.wikiQ.trim().toLowerCase();
    var list = q ? w.filter(function(x){ return (x.title + " " + x.name).toLowerCase().indexOf(q) >= 0; }) : w;
    $("wikisub").textContent = "(" + (q ? list.length + " найдено из " + w.length : w.length + " страниц") + ")";
    var shown = list.slice(0, 40);
    $("wikilist").innerHTML = shown.map(function(x){
      return '<div class="row"><div class="rx">' + rawLink(x.path, x.title, x.path) + '<div class="rsub mono">' + esc(x.name) + '</div></div><div class="rmeta">' + kb(x.size) + ' · ' + x.lines + ' стр · ' + esc(ago(x.mtime)) + '</div></div>';
    }).join("") + (list.length > shown.length ? '<div class="empty">… и ещё ' + (list.length - shown.length) + ' — уточните запрос</div>' : "") || '<div class="empty">ничего не найдено</div>';
  }
  function renderStatus(){
    if($("sbdetails").open) $("statusboard").innerHTML = md(DATA.statusBoard || "");
  }
  function renderFoot(){
    $("footleft").textContent = "снимок собран: " + full(DATA.generatedAt) + " · этапы " + ((DATA.counters || {}).stagesDone || 0) + "/" + ((DATA.counters || {}).stages || 0) + " · Wiki: wiki/00-plan-modules.md";
  }
  function renderAll(){
    renderHead(); renderTiles(); renderStages(); renderTasks(); renderActive(); renderAgents(); renderLog(); renderCommits(); renderReports(); renderWiki(); renderStatus(); renderFoot();
    var d = $("livedot"); if(d) d.className = "dot" + ((DATA.counters || {}).activeAgents ? " amber" : "");
  }
  document.addEventListener("click", function(e){
    var el = e.target.closest ? e.target.closest("[data-stage],[data-filter],[data-task],[data-stage-clear]") : null;
    if(!el) return;
    if(el.hasAttribute("data-stage")){ var s = el.getAttribute("data-stage"); state.stage = state.stage === s ? null : s; renderStages(); renderTasks(); }
    else if(el.hasAttribute("data-stage-clear")){ state.stage = null; renderStages(); renderTasks(); }
    else if(el.hasAttribute("data-filter")){ state.filter = el.getAttribute("data-filter"); renderTasks(); }
    else if(el.hasAttribute("data-task")){ if(e.target.closest("a")) return; var id = el.getAttribute("data-task"); state.open[id] = !state.open[id]; renderTasks(); }
  });
  $("wikisearch").addEventListener("input", function(e){ state.wikiQ = e.target.value; renderWiki(); });
  $("sbdetails").addEventListener("toggle", renderStatus);
  var refreshTimer = null;
  function setLive(ok){
    var chip = $("livechip"); if(!chip) return;
    chip.textContent = ok ? "живые данные · автообновление 15 с" : "сервер недоступен · показан снимок";
  }
  function refresh(){
    if(!isHttp()) return;
    fetch("/api/data", { cache: "no-store" }).then(function(r){ if(!r.ok) throw new Error("http " + r.status); return r.json(); }).then(function(d){ DATA = d; renderAll(); setLive(true); }).catch(function(){ setLive(false); });
  }
  if(isHttp()) refreshTimer = setInterval(function(){ if(!document.hidden) refresh(); }, 15000);
  renderAll();
})();
</script>
</body>
</html>`;
