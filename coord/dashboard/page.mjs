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
.p-working{color:#f0c96b;border-color:rgba(210,153,34,.5);background:rgba(210,153,34,.1)}
.p-queued{color:#9ecbff;border-color:rgba(88,166,255,.45);background:rgba(88,166,255,.08)}
.p-failed{color:#ffb3ad;border-color:rgba(248,81,73,.5);background:rgba(248,81,73,.1)}
.p-stopped{color:var(--muted)}
.p-review{color:#d9c2ff;border-color:rgba(188,140,255,.5);background:rgba(188,140,255,.1)}
.p-offline{color:var(--muted)}
.p-stale{color:#ffb3ad;border-color:rgba(248,81,73,.55);background:rgba(248,81,73,.12)}
.stale{color:#ffb3ad;font-weight:600}
.okchip{color:#9be3a7}
.expr{color:#f0c96b;font-size:11.5px}
.sprog{display:flex;align-items:center;gap:5px;margin-top:5px;font-size:10.5px;color:var(--muted)}
.sprog i{flex:1;height:4px;border-radius:3px;background:#1a2532;overflow:hidden;min-width:16px}
.sprog b{display:block;height:100%;border-radius:3px;background:var(--accent)}
.stage.st-done .sprog b{background:var(--green)}
.stage.st-active .sprog b{background:var(--amber)}
.stage.st-blocked .sprog b{background:var(--red)}
.dep{font-size:11px;border-radius:999px;padding:1px 8px;border:1px solid var(--line2);overflow-wrap:anywhere}
.dep.ok{color:#9be3a7;border-color:rgba(63,185,80,.35);background:rgba(63,185,80,.08)}
.dep.wait{color:#f0c96b;border-color:rgba(210,153,34,.4);background:rgba(210,153,34,.08)}
.depc{border-radius:4px;padding:0 4px;border:1px solid var(--line2)}
.depc.done{color:#9be3a7;border-color:rgba(63,185,80,.4)}
.depc.external{color:#9ecbff;border-color:rgba(88,166,255,.4)}
.depc.pending{color:#f0c96b;border-color:rgba(210,153,34,.45);background:rgba(210,153,34,.08)}
.alerts{display:none;margin-bottom:12px;padding:10px 13px;border:1px solid rgba(248,81,73,.55);background:rgba(248,81,73,.09);border-radius:12px;font-size:12.5px;overflow-wrap:anywhere}
.alerts.on{display:block}
.alerts .at{color:#ffb3ad;font-weight:650;margin-bottom:4px;letter-spacing:.3px;text-transform:uppercase;font-size:12px}
.alerts ul{margin:0;padding-left:18px}
.alerts li{margin:1px 0}
.panel.next{border-color:rgba(88,166,255,.45);background:linear-gradient(180deg,rgba(88,166,255,.10),rgba(88,166,255,.02)),var(--panel)}
.panel.next h2{color:#cfe6ff}
.nextlist{margin:0;padding-left:20px;font-size:13px;color:#dbe7f3}
.nextlist li{margin:3px 0;overflow-wrap:anywhere}
.nextlist li:first-child{font-weight:600;color:#eef5fc}
.panel.orcnotes{border-color:rgba(188,140,255,.35)}
.panel.orcnotes h2{color:#d9c2ff}
.plan-group{margin:0 0 12px}
.plan-group:last-child{margin-bottom:0}
.plan-group .pg-title{font-size:11.5px;text-transform:uppercase;letter-spacing:.5px;color:var(--muted);margin-bottom:4px}
.plan-list{display:flex;flex-direction:column}
.plan-item{padding:6px 0;border-bottom:1px solid var(--line)}
.plan-item:last-child{border-bottom:none}
.plan-item .pi-head{display:flex;gap:6px 8px;align-items:baseline;flex-wrap:wrap;font-size:13px}
.plan-item .pi-note{color:#b6c3d0;font-size:12px;margin-top:2px;overflow-wrap:anywhere}
.agent.stale-item{border-color:rgba(248,81,73,.55);background:linear-gradient(180deg,rgba(248,81,73,.08),var(--panel2))}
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
.hero{background:linear-gradient(180deg,rgba(88,166,255,.13),rgba(88,166,255,.02)),var(--panel);border:1px solid rgba(88,166,255,.45);border-radius:14px;padding:16px 18px;margin-bottom:14px}
.hero h1{font-size:22px;margin:0}
.hero .hbuild{display:flex;gap:8px 12px;flex-wrap:wrap;align-items:center;color:var(--muted);font-size:12.5px}
.hero .hbuild b{color:var(--text)}
.hero .today{font-size:15px;margin:10px 0 4px;color:#eef5fc;overflow-wrap:anywhere}
.hero .today b{color:var(--accent);text-transform:uppercase;font-size:11.5px;letter-spacing:.6px;margin-right:8px}
.hero-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin-top:10px}
.hcard{background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:10px 12px;min-width:0}
.hcard .hl{font-size:11px;text-transform:uppercase;letter-spacing:.5px;color:var(--muted)}
.hcard .hv{font-size:14px;font-weight:600;margin:3px 0;overflow-wrap:anywhere}
.hcard .hs{font-size:12px;color:#b6c3d0;overflow-wrap:anywhere}
.hcard.next{border-color:rgba(88,166,255,.55);background:linear-gradient(180deg,rgba(88,166,255,.10),var(--panel2))}
.hcard details{margin-top:6px}
.hcard details summary{font-size:12px}
.hcard pre.cmd{white-space:pre-wrap;word-break:break-all}
details.port{margin-top:16px;border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:0}
details.port>summary{cursor:pointer;padding:12px 16px;font-weight:600;color:#bcd0e3;list-style:none}
details.port>summary::-webkit-details-marker{display:none}
details.port>summary::before{content:"▸ ";color:var(--accent)}
details.port[open]>summary::before{content:"▾ "}
details.port>.portbody{padding:0 16px 14px}
.phase{border:1px solid var(--line);border-radius:10px;background:var(--panel2);margin-bottom:8px;overflow:hidden}
.phase>summary{cursor:pointer;padding:9px 12px;display:flex;gap:8px 12px;flex-wrap:wrap;align-items:baseline;list-style:none}
.phase>summary::-webkit-details-marker{display:none}
.phase .pid{font-weight:700;color:var(--accent);font-family:ui-monospace,Consolas,monospace}
.phase .ptit{font-weight:600;flex:1 1 240px;min-width:0}
.phase .pmeta{color:var(--muted);font-size:12px}
.phase .pbody{padding:0 12px 12px;border-top:1px dashed var(--line2);font-size:12.5px;color:#c4d0dc}
.phase .pbody p{margin:6px 0}
.phase .chk{border-top:1px solid var(--line);padding:7px 0;margin-top:4px}
.phase .chk .ch{display:flex;gap:6px 8px;align-items:baseline;flex-wrap:wrap}
.phase .chk .cid{font-family:ui-monospace,Consolas,monospace;font-weight:650;color:var(--accent)}
.phase .chk .cexp{color:#dbe7f3;margin:2px 0;overflow-wrap:anywhere}
.phase .chk .cdet{color:var(--muted);font-size:12px;overflow-wrap:anywhere}
.phase .chk .creasons{color:#ffb3ad;font-size:12px;margin-top:2px;overflow-wrap:anywhere}
.pst{font-size:11px;border-radius:999px;padding:1px 8px;border:1px solid var(--line2);white-space:nowrap}
.pst-pass,.pst-done{color:#9be3a7;border-color:rgba(63,185,80,.45);background:rgba(63,185,80,.1)}
.pst-failed,.pst-blocked{color:#ffb3ad;border-color:rgba(248,81,73,.5);background:rgba(248,81,73,.1)}
.pst-review{color:#d9c2ff;border-color:rgba(188,140,255,.5);background:rgba(188,140,255,.1)}
.pst-ready,.pst-progress,.pst-waiting,.pst-stale{color:#f0c96b;border-color:rgba(210,153,34,.5);background:rgba(210,153,34,.1)}
.pst-open{color:var(--muted)}
.pst-observed{color:#9be3a7;border-color:rgba(63,185,80,.45);background:rgba(63,185,80,.1)}
.pst-model{color:#9ecbff;border-color:rgba(88,166,255,.45);background:rgba(88,166,255,.08)}
.pst-recon{color:#d9c2ff;border-color:rgba(188,140,255,.4);background:rgba(188,140,255,.08)}
.pst-deferred{color:var(--muted)}
.pst-unknown{color:#ffb3ad;border-color:rgba(248,81,73,.4);background:rgba(248,81,73,.08)}
.cap-row{display:grid;grid-template-columns:190px 110px 1fr;gap:8px;padding:6px 0;border-bottom:1px solid var(--line);font-size:12.5px}
.cap-row:last-child{border-bottom:none}
.cap-row .cname{font-weight:600}
.cap-row .csrc{color:var(--muted);font-size:11.5px;overflow-wrap:anywhere;margin-top:2px}
.defs{display:flex;flex-direction:column}
.defrow{padding:7px 0;border-bottom:1px solid var(--line)}
.defrow:last-child{border-bottom:none}
.defrow .dh{display:flex;gap:6px 8px;align-items:baseline;flex-wrap:wrap}
.defrow .did{font-weight:650;font-family:ui-monospace,Consolas,monospace;color:var(--accent)}
.defrow .chips{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}
@media (max-width:620px){.wrap{padding:12px 10px 30px}.cols{grid-template-columns:1fr}.tile .tv{font-size:22px}.fitem{grid-template-columns:52px 1fr}.stages{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}.panel{padding:12px 12px}.tiles{gap:8px}.cap-row{grid-template-columns:1fr}.hero{padding:12px}.phase>summary{padding:8px 10px}.hero-grid{grid-template-columns:1fr}}
</style>
</head>
<body>
<div class="wrap">
<header class="top">
  <div class="brand"><span class="dot" id="livedot"></span><h1>BloodBound</h1><span class="sub">порт OpenStarbound → Blood · панель прогресса</span></div>
  <div class="meta" id="headmeta"></div>
</header>
<main>
  <section class="hero" id="firstscreen"></section>
  <section class="panel" id="roadmappanel">
    <h2>Путь к игре <span class="muted small" id="roadmapsub"></span></h2>
    <div id="roadmap"></div>
  </section>
  <div class="cols">
    <section class="panel" id="defpanel">
      <h2>Приёмка D1–D7 <span class="muted small" id="defsub"></span></h2>
      <div class="defs" id="defs"></div>
      <h2 style="margin-top:12px">Решения владельца <span class="muted small">ожидают ввода</span></h2>
      <div class="list" id="decisions"></div>
    </section>
    <section class="panel" id="cappanel">
      <h2>Что работает в сборке <span class="muted small" id="capsub"></span></h2>
      <div id="caps"></div>
    </section>
  </div>
  <section class="panel" id="gatepanel">
    <h2>Цели G1 / G2 / G3 <span class="muted small">отдельные цели вне D-строк</span></h2>
    <div class="defs" id="gates"></div>
  </section>
  <details class="port" id="portdetails">
    <summary id="portsummary">Порт по модулям (справочно)</summary>
    <div class="portbody">
  <section class="tiles" id="tiles"></section>
  <section class="alerts" id="alerts"></section>
  <section class="panel next" id="planpanel" hidden>
    <h2>Работы по модулям <span class="muted small">очередь из coord/tasks.json</span></h2>
    <div id="planbody"></div>
  </section>
  <section class="panel orcnotes" id="nextpanel" hidden>
    <h2>Заметки ORC <span class="muted small">coord/status-board.md · «Следующие шаги» — ведёт ORC, может отставать от coord/tasks.json</span></h2>
    <ol class="nextlist" id="nextsteps"></ol>
  </section>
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
      <section class="panel">
        <h2>Capy-агенты <span class="muted small" id="capyagentsub"></span></h2>
        <div id="capyagents"></div>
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
    </div>
  </details>
</main>
<footer>
  <span id="footleft"></span>
  <span>данные: coord/tasks.json · agents.json · capy-agents.json · action-log.jsonl · status-board.md · reports/ · wiki/ · git log</span>
</footer>
</div>
<script id="snapshot" type="application/json">__SNAPSHOT__</script>
<script>
(function(){
  var DATA = JSON.parse(document.getElementById("snapshot").textContent);
  var state = { filter: "all", stage: null, wikiQ: "", open: {}, openPhase: {} };
  var NL = String.fromCharCode(10), CR = String.fromCharCode(13);
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === '"' ? "&quot;" : "&#39;"; }); }
  function ago(iso){ if(!iso) return "—"; var t = new Date(iso).getTime(); if(isNaN(t)) return "—"; var s = Math.max(0, (Date.now() - t) / 1000); if(s < 45) return "только что"; if(s < 3600) return Math.round(s / 60) + " мин назад"; if(s < 86400) return Math.round(s / 3600) + " ч назад"; return Math.round(s / 86400) + " дн назад"; }
  function full(iso){ if(!iso) return ""; var d = new Date(iso); return isNaN(d.getTime()) ? String(iso) : d.toLocaleString("ru-RU"); }
  function kb(n){ return n >= 1024 ? (n / 1024).toFixed(1) + " КБ" : n + " Б"; }
  function isHttp(){ return location.protocol === "http:" || location.protocol === "https:"; }
  function rawLink(rel, text, title){
    if(!isHttp() || !(rel.startsWith("wiki/") || rel.startsWith("coord/")) || rel.startsWith("coord/dashboard/")) return esc(text);
    return '<a href="/raw?p=' + encodeURIComponent(rel) + '" target="_blank" rel="noopener" title="' + esc(title || rel) + '">' + esc(text) + '</a>';
  }
  function statusLabel(s){ return s === "done" ? "готово" : (s === "claimed" || s === "in_progress") ? "в работе" : s === "blocked" ? "блок" : s === "review" ? "ревью" : s === "active" ? "активен" : s === "idle" ? "ожидает" : s === "offline" ? "офлайн" : "в очереди"; }
  function capyStatusLabel(s){ return s === "working" ? "в работе" : s === "queued" ? "в очереди" : s === "done" ? "готово" : s === "failed" ? "ошибка" : s === "stopped" ? "остановлен" : s === "waiting" ? "ожидает" : s === "idle" ? "ожидает" : "черновик"; }
  function tr(s, n){ s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function TTL(){ var n = Number(DATA.leaseTtlMin); return n > 0 ? n : 30; }
  function sinceMin(iso){ if(!iso) return null; var t = new Date(iso).getTime(); return isNaN(t) ? null : (Date.now() - t) / 60000; }
  function durMin(m){ m = Math.max(0, m); if(m < 1) return "<1 мин"; if(m < 60) return Math.round(m) + " мин"; var h = m / 60; return (h >= 10 ? Math.round(h) : Math.round(h * 10) / 10) + " ч"; }
  function leaseInfo(iso){ if(!iso) return null; var left = (new Date(iso).getTime() - Date.now()) / 60000; if(isNaN(left)) return null; return left < 0 ? { stale: true, text: "lease истёк " + durMin(-left) + " назад" } : { stale: false, text: "lease ещё " + durMin(left) }; }
  function hbStale(iso){ var m = sinceMin(iso); return m != null && m > TTL(); }
  function leaseChip(iso){ var li = leaseInfo(iso); if(!li) return ""; return '<span class="' + (li.stale ? "stale" : "okchip") + '" title="' + esc(full(iso)) + '">' + esc(li.text) + '</span>'; }
  function hbChip(iso){ if(!iso) return ""; return '<span class="' + (hbStale(iso) ? "stale" : "") + '" title="' + esc(full(iso)) + '">heartbeat ' + esc(ago(iso)) + (hbStale(iso) ? " · устарел" : "") + '</span>'; }
  function depChip(t){
    if(!t.depsTotal) return "";
    if(t.depsPending && t.depsPending.length) return '<span class="dep wait" title="ожидают выполнения: ' + esc(t.depsPending.join(", ")) + '">deps ' + t.depsDone + '/' + t.depsTotal + ' · ждёт ' + esc(t.depsPending.join(", ")) + '</span>';
    return '<span class="dep ok" title="все зависимости выполнены">deps ' + t.depsDone + '/' + t.depsTotal + ' ✓</span>';
  }
  function activeAlerts(){
    var out = [], T = TTL(), activeById = {};
    (DATA.active || []).forEach(function(t){
      activeById[t.id] = t;
      var bits = [];
      var li = leaseInfo(t.lease_until); if(li && li.stale) bits.push(li.text);
      var m = sinceMin(t.heartbeat); if(m != null && m > T) bits.push("heartbeat " + durMin(m) + " назад");
      if(bits.length) out.push('задача <b class="mono">' + esc(t.id) + '</b> (' + esc(t.owner || "—") + '): ' + esc(bits.join(" · ")));
    });
    (DATA.agents || []).forEach(function(a){
      if(a.status !== "active") return;
      var bits = [];
      var m = sinceMin(a.last_heartbeat); if(m != null && m > T) bits.push("heartbeat " + durMin(m) + " назад");
      var ct = a.current_task ? activeById[a.current_task] : null;
      if(ct){ var li = leaseInfo(ct.lease_until); if(li && li.stale) bits.push("по задаче " + ct.id + " " + li.text); }
      if(bits.length) out.push('агент <b class="mono">' + esc(a.agent_id) + '</b> активен: ' + esc(bits.join(" · ")));
    });
    return out;
  }
  function staleAgentCount(){
    var T = TTL(), n = 0;
    (DATA.agents || []).forEach(function(a){ if(a.status !== "active") return; var m = sinceMin(a.last_heartbeat); if(m != null && m > T) n++; });
    return n;
  }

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

  function phaseLabel(s){ return s === "done" ? "пройдена" : s === "failed" ? "провал" : s === "blocked" ? "блокер" : s === "progress" ? "в работе" : s === "waiting" ? "ждёт" : "готова"; }
  function phaseIcon(s){ return s === "done" ? "✓" : s === "failed" ? "✕" : s === "blocked" ? "⛔" : s === "progress" ? "▶" : s === "waiting" ? "⏳" : "○"; }
  function stateLabelRoadmap(s){ return s === "pass" ? "пройден" : s === "failed" ? "провален" : s === "blocked" ? "блокер" : s === "waiting" ? "ждёт зависимостей" : s === "stale" ? "доказательство устарело" : s === "review" ? "ждёт независимой проверки" : "не начат"; }
  function stateIcon(s){ return s === "pass" ? "✓" : s === "failed" ? "✕" : s === "blocked" ? "⛔" : s === "review" ? "◎" : s === "waiting" ? "⏳" : "○"; }
  function capLabel(s){ return s === "observed" ? "наблюдение" : s === "model" ? "модель" : s === "recon" ? "разведка" : s === "deferred" ? "отложено" : "неизвестно"; }
  function gateLabel(gate, kind){
    if(kind === "g1"){
      if(!gate || (!gate.frozenMods && gate.frozenMods !== 0)) return "Набор не зафиксирован";
      return "моды " + (gate.modsPassed ?? "?") + "/" + gate.frozenMods + " · сценарии " + (gate.scenariosPassed ?? "?") + "/" + (gate.mandatoryScenarios ?? "?");
    }
    if(kind === "g2"){
      if(!gate) return "Нет подтверждённого сеанса";
      var parts = [];
      if(gate.connect != null) parts.push("2 процесса " + (gate.connect ? "✓" : "—"));
      if(gate.shared != null) parts.push("3 процесса " + (gate.shared ? "✓" : "—"));
      if(gate.reconnect != null) parts.push("переподключение " + (gate.reconnect ? "✓" : "—"));
      if(gate.modded != null) parts.push("моды " + (gate.modded ? "✓" : "—"));
      return parts.join(" · ") || "Нет подтверждённого сеанса";
    }
    if(!gate || gate.verified == null) return "Не завершён";
    return (gate.verified ?? 0) + "/" + (gate.total ?? 39) + " проверено";
  }
  function renderFirstScreen(){
    var r = DATA.roadmap || {}, g = DATA.git || {}, c = DATA.counters || {}, el = $("firstscreen");
    if(!r.available){
      el.innerHTML = '<div class="hbuild"><h1>BloodBound</h1></div><div class="today"><b>План</b>' + esc((r.diagnostics || []).join("; ") || "План ещё не подключён") + '</div>';
      return;
    }
    if(!r.valid){
      el.innerHTML = '<div class="hbuild"><h1>BloodBound</h1></div><div class="today"><b>План</b>Файл плана не прошёл проверку — работа с релизом приостановлена</div><div class="hs">' + esc((r.diagnostics || []).join("; ")) + '</div>';
      return;
    }
    var b = r.developmentBuild;
    var buildTxt = b && b.id ? ('Сборка <b class="mono">' + esc(b.id) + '</b>' + (b.bound ? ' · исходник связан' : ' · связь с исходником не подтверждена')) : ('HEAD <b class="mono">' + esc((g.head || {}).short || "—") + '</b> · связь с исходником не подтверждена');
    var todayTxt = r.today || "—";
    var next = r.nextAction;
    var nextHtml = next
      ? '<div class="hv"><span class="mono">' + esc(next.checkId) + '</span> · ' + esc(tr(next.expect, 110)) + '</div>' +
        '<div class="hs">владелец: <b>' + esc(next.owner || "—") + '</b> · ' + esc(stateIcon(next.state) + " " + stateLabelRoadmap(next.state)) +
        (next.missingProfiles && next.missingProfiles.length ? ' · нет профилей: ' + esc(next.missingProfiles.join(", ")) : '') +
        (next.missingArtifacts && next.missingArtifacts.length ? ' · нет артефактов: ' + esc(next.missingArtifacts.join(", ")) : '') + '</div>' +
        (next.reasons && next.reasons.length ? '<div class="hs">' + esc(next.reasons.join(" · ")) + '</div>' : '') +
        '<details><summary>Что проверить</summary>' +
        (next.command ? '<pre class="cmd"><code>' + esc((next.command.argv || []).join(" ")) + '</code>' + (next.command.available ? '' : ' · сценарий ещё не создан') + '</pre>' : '') +
        '<div class="hs">ожидание: ' + esc(next.expect) + '</div>' +
        '<div class="hs">доказательства: ' + esc((next.proof || []).join(", ") || "—") + '</div>' +
        (r.alternatives && r.alternatives.length ? '<div class="hs">параллельно доступно: ' + esc(r.alternatives.map(function(a){ return a.checkId; }).join(", ")) + '</div>' : '') +
        '</details>'
      : '<div class="hv">нет доступных критериев</div><div class="hs">все критерии либо пройдены, либо заблокированы</div>';
    var ms = r.milestones || {};
    var demo = null;
    ["P1", "P4", "P8"].forEach(function(id){ if(!demo && ms[id] && !ms[id].passed) demo = ms[id]; });
    var demoHtml = demo ? ('<div class="hv">' + esc(demo.id) + ' · ' + esc(demo.title) + '</div><div class="hs">состояние: ' + esc(phaseIcon(r.phases.filter(function(p){ return p.id === demo.id; })[0].state) + " " + phaseLabel(r.phases.filter(function(p){ return p.id === demo.id; })[0].state)) + '</div>') : '<div class="hv">все демо пройдены</div>';
    var firstGame = r.phases.filter(function(p){ return p.id === "P4"; })[0];
    var passedMilestones = ["P1", "P4", "P8"].filter(function(id){ return ms[id] && ms[id].passed; });
    var defs = r.definitions || [], defsPass = defs.filter(function(d){ return d.state === "pass"; }).length;
    var cards = [];
    cards.push('<div class="hcard"><div class="hl">Ближайшее демо</div>' + demoHtml + '</div>');
    cards.push('<div class="hcard next"><div class="hl">Следующий шаг</div>' + nextHtml + '</div>');
    cards.push('<div class="hcard"><div class="hl">Первая игра · P4</div><div class="hv">' + esc(firstGame ? firstGame.title : "P4") + '</div><div class="hs">' + esc(firstGame ? phaseIcon(firstGame.state) + " " + phaseLabel(firstGame.state) : "—") + '</div></div>');
    cards.push('<div class="hcard"><div class="hl">Моды G1</div><div class="hv">' + esc(gateLabel((r.gates || {}).g1, "g1")) + '</div><div class="hs">утверждённый набор модов и сценариев</div></div>');
    cards.push('<div class="hcard"><div class="hl">Сеть G2</div><div class="hv">' + esc(gateLabel((r.gates || {}).g2, "g2")) + '</div><div class="hs">два процесса · три процесса · переподключение</div></div>');
    cards.push('<div class="hcard"><div class="hl">Релиз</div><div class="hv">' + esc((r.release || {}).label || "—") + '</div><div class="hs">' + esc((r.release || {}).detail || "") + '</div></div>');
    cards.push('<div class="hcard"><div class="hl">Приёмка D1–D7</div><div class="hv">' + defsPass + ' / ' + defs.length + '</div><div class="hs">' + (r.candidate ? 'кандидат выбран' : 'ожидает сборку') + (passedMilestones.length ? ' · демо пройдены: ' + esc(passedMilestones.join(", ")) : '') + '</div></div>');
    cards.push('<div class="hcard"><div class="hl">Отдельно</div><div class="hv">Порт модулей ' + (c.done || 0) + '/' + (c.total || 0) + '</div><div class="hs">G3: ' + esc(gateLabel((r.gates || {}).g3, "g3")) + '</div></div>');
    var srcNote = r.source === "coord/plan.json" ? 'coord/plan.json' : 'черновой seed (coord/plan.json ещё не создан)';
    el.innerHTML = '<div class="hbuild"><h1>BloodBound</h1><span>' + buildTxt + '</span><span>план <b class="mono">' + esc(r.planId || "—") + '</b> · ' + esc(srcNote) + (r.scopeApproved ? ' · объём утверждён' : ' · объём не утверждён') + '</span></div>' +
      '<div class="today"><b>Сегодня</b>' + esc(todayTxt) + (r.todayRef ? ' <span class="muted small">(' + rawLink(r.todayRef, r.todayRef, r.todayRef) + ')</span>' : '') + '</div>' +
      '<div class="hero-grid">' + cards.join("") + '</div>';
  }
  function renderRoadmap(){
    var r = DATA.roadmap || {}, wrap = $("roadmap");
    if(!r.available || !r.valid){
      $("roadmapsub").textContent = r.available ? "(план не прошёл проверку)" : "(план не подключён)";
      wrap.innerHTML = '<div class="empty">' + esc((r.diagnostics || []).join("; ") || "План ещё не подключён") + '</div>';
      return;
    }
    var tasksById = {};
    (DATA.stages || []).forEach(function(s){ s.tasks.forEach(function(t){ tasksById[t.id] = t; }); });
    $("roadmapsub").innerHTML = "(" + esc(r.planId) + " · " + esc(r.source) + ")";
    wrap.innerHTML = r.phases.map(function(p){
      var met = p.requires.length ? p.requires.join(", ") : "—";
      var est = p.estimateWaves ? (p.estimateWaves.min + "–" + p.estimateWaves.max + (p.estimateWaves.openEnded ? "+" : "")) : "—";
      var open = !!state.openPhase[p.id];
      var checksHtml = p.checks.map(function(ch){
        var bits = [];
        bits.push('<div class="ch"><span class="cid">' + esc(ch.id) + '</span><span class="pst pst-' + esc(ch.state) + '">' + esc(stateIcon(ch.state) + " " + stateLabelRoadmap(ch.state)) + '</span><span class="muted small">' + esc(ch.kind) + (ch.owner ? ' · ' + esc(ch.owner) : '') + '</span></div>');
        bits.push('<div class="cexp">' + esc(ch.expect) + '</div>');
        bits.push('<div class="cdet">профили: ' + esc((ch.profiles || []).join(", ")) + ' · доказательства: ' + esc((ch.proof || []).join(", ")) + '</div>');
        if(ch.run) bits.push('<div class="cdet">прогон ' + esc(ch.run.id) + ' (' + esc(ch.run.profile) + '): ' + esc(ch.run.result) + (ch.run.at ? ' · ' + esc(full(ch.run.at)) : '') + (ch.run.actual != null ? ' · факт: ' + esc(String(ch.run.actual)) : '') + '</div>');
        if(ch.verdict) bits.push('<div class="cdet">вердикт ' + esc(ch.verdict.verdict) + ' · ' + esc(ch.verdict.verifierId || "") + (ch.verdict.reportRef ? ' · ' + rawLink(ch.verdict.reportRef, ch.verdict.reportRef, ch.verdict.reportRef) : '') + '</div>');
        if(ch.reasons && ch.reasons.length) bits.push('<div class="creasons">' + esc(ch.reasons.join(" · ")) + '</div>');
        return '<div class="chk">' + bits.join("") + '</div>';
      }).join("");
      var taskChips = p.taskIds.map(function(id){
        var t = tasksById[id];
        return t ? '<span class="dep ' + (t.status === "done" ? "ok" : "wait") + '" title="' + esc((t.title || "") + " (" + t.status + ")") + '">' + esc(id) + '</span>' : '<span class="dep wait" title="нет в реестре задач">' + esc(id) + '</span>';
      }).join(" ");
      return '<details class="phase st-' + esc(p.state) + '" data-phase="' + esc(p.id) + '"' + (open ? " open" : "") + '>' +
        '<summary><span class="pid">' + esc(p.id) + '</span><span class="ptit">' + esc(p.title) + '</span><span class="pst pst-' + esc(p.state) + '">' + esc(phaseIcon(p.state) + " " + phaseLabel(p.state)) + '</span><span class="pmeta">критерии ' + p.checksPassed + '/' + p.checksTotal + ' · волн ' + esc(est) + ' · требует: ' + esc(met) + '</span></summary>' +
        '<div class="pbody"><p><b>Результат игрока:</b> ' + esc(p.outcome || "—") + '</p>' +
        '<p class="muted">Риск: ' + esc(p.risk || "—") + '</p>' +
        (p.command ? '<p class="muted">Проверка: <code>' + esc((p.command.argv || []).join(" ")) + '</code>' + (p.command.available ? '' : ' · сценарий ещё не создан') + '</p>' : '') +
        '<p class="muted">Задачи: ' + (taskChips || "—") + '</p>' + checksHtml + '</div></details>';
    }).join("");
  }
  function renderDefinitions(){
    var r = DATA.roadmap || {}, defs = r.definitions || [];
    $("defsub").textContent = "(" + defs.filter(function(d){ return d.state === "pass"; }).length + " из " + defs.length + " пройдено)";
    $("defs").innerHTML = defs.map(function(d){
      var chips = d.checkStates.map(function(c){ return '<span class="pst pst-' + esc(c.state) + '" title="' + esc(stateLabelRoadmap(c.state)) + '">' + esc(c.id) + '</span>'; }).join("");
      return '<div class="defrow"><div class="dh"><span class="did">' + esc(d.id) + '</span><span class="muted small">' + esc(d.label) + '</span><span class="pst pst-' + esc(d.state) + '">' + esc(stateIcon(d.state) + " " + stateLabelRoadmap(d.state)) + '</span></div><div class="chips">' + chips + '</div>' +
        (d.missing.length ? '<div class="muted small" style="margin-top:3px">не пройдено: ' + esc(d.missing.join(", ")) + '</div>' : '') + '</div>';
    }).join("") || '<div class="empty">определений нет</div>';
    var dec = r.decisions || [];
    $("decisions").innerHTML = dec.length ? dec.map(function(x){
      return '<div class="row"><div class="rx"><b class="mono">' + esc(x.id) + '</b> ' + esc(x.text || "") + '<div class="rsub">до: ' + esc(x.dueBefore || "—") + (x.affectedChecks && x.affectedChecks.length ? ' · затрагивает ' + esc(x.affectedChecks.join(", ")) : '') + '</div></div><span class="pill p-in_progress">ожидает</span></div>';
    }).join("") : '<div class="empty">нет открытых решений владельца</div>';
  }
  function renderCapabilities(){
    var r = DATA.roadmap || {}, caps = r.capabilities || [];
    $("capsub").textContent = "(" + caps.length + ")";
    $("caps").innerHTML = caps.map(function(c){
      return '<div class="cap-row"><div class="cname">' + esc(c.label || c.id) + '</div><div><span class="pst pst-' + esc(c.state || "unknown") + '">' + esc(capLabel(c.state)) + '</span></div><div>' + esc(c.note || "") + '<div class="csrc">' + esc(c.source || "") + '</div></div></div>';
    }).join("") || '<div class="empty">данных о возможностях нет</div>';
  }
  function renderGates(){
    var r = DATA.roadmap || {}, g = r.gates || {}, c = DATA.counters || {};
    var rows = [];
    rows.push('<div class="defrow"><div class="dh"><span class="did">G1</span><span class="muted small">моды работают в игре</span></div><div class="hs" style="margin-top:4px">' + esc(gateLabel(g.g1, "g1")) + '</div></div>');
    rows.push('<div class="defrow"><div class="dh"><span class="did">G2</span><span class="muted small">совместная игра без расхождения</span></div><div class="hs" style="margin-top:4px">' + esc(gateLabel(g.g2, "g2")) + '</div></div>');
    rows.push('<div class="defrow"><div class="dh"><span class="did">G3</span><span class="muted small">аудит 39 исходных карточек</span></div><div class="hs" style="margin-top:4px">' + esc(gateLabel(g.g3, "g3")) + ' · реестр задач: ' + (c.done || 0) + '/' + (c.total || 0) + ' done</div></div>');
    $("gates").innerHTML = rows.join("");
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
    var wip = (DATA.active || []).length || ((c.claimed || 0) + (c.in_progress || 0));
    var staleAg = staleAgentCount();
    var tiles = [];
    tiles.push(tile("Задачи", (c.done || 0) + '<small>/' + (c.total || 0) + '</small>', "в работе " + wip + " · в очереди " + (c.todo || 0) + (c.ready != null ? " · готовы " + (c.ready || 0) + ", ждут deps " + (c.waiting || 0) : ""), c.total ? c.done / c.total * 100 : 0, null, true));
    tiles.push(tile("Этапы", (c.stagesDone || 0) + '<small>/' + (c.stages || 0) + '</small>', "активных " + (c.stagesActive || 0), c.stages ? c.stagesDone / c.stages * 100 : 0, null, true));
    if(t) tiles.push(tile("Тесты native", t.passed + '<small>/' + t.total + '</small>', "по coord/status-board.md" + (DATA.statusBoardUpdatedAt ? " · " + esc(full(DATA.statusBoardUpdatedAt)) : ""), t.total ? t.passed / t.total * 100 : 0, t.passed === t.total ? "ok" : "amber", t.passed === t.total));
    else tiles.push(tile("Тесты native", "—", "по coord/status-board.md — нет строки тестов", null));
    tiles.push(tile("Вики", c.wiki, "страниц · растёт с каждым модулем", null, "accent"));
    tiles.push(tile("Отчёты агентов", c.reports, "recon · verify · imp", null));
    tiles.push(tile("Агенты", (c.activeAgents || 0) + '<small>/' + (c.totalAgents || 0) + '</small>', "активны сейчас" + (staleAg ? " · heartbeat устарел: " + staleAg : ""), c.totalAgents ? c.activeAgents / c.totalAgents * 100 : 0, staleAg ? "amber" : null));
    var pv = (DATA.derivedPlan || {}).pendingVerification || [];
    if(pv.length) tiles.push(tile("Ждут верификации", String(pv.length), pv.map(function(p){ return p.wave; }).join(", "), null, "amber"));
    if(h) tiles.push(tile("HEAD", '<span class="mono" style="font-size:19px">' + esc(h.short) + '</span>', esc(tr(h.subject, 42)), null));
    $("tiles").innerHTML = tiles.join("");
  }
  function renderAlerts(){
    var el = $("alerts"), list = activeAlerts();
    el.className = "alerts" + (list.length ? " on" : "");
    el.innerHTML = list.length ? '<div class="at">Сигналы: lease / heartbeat старше ' + TTL() + ' мин</div><ul>' + list.map(function(x){ return "<li>" + x + "</li>"; }).join("") + "</ul>" : "";
  }
  function renderNext(){
    var steps = DATA.nextSteps || [], panel = $("nextpanel");
    if(!steps.length){ panel.hidden = true; $("nextsteps").innerHTML = ""; return; }
    panel.hidden = false;
    $("nextsteps").innerHTML = steps.map(function(s){ return "<li>" + inlineMd(s.text) + "</li>"; }).join("");
  }
  function renderPlan(){
    var plan = DATA.derivedPlan || {}, panel = $("planpanel");
    var act = plan.inProgress || [], pv = plan.pendingVerification || [], ready = plan.ready || [], waiting = plan.waiting || [];
    if(!act.length && !pv.length && !ready.length && !waiting.length){ panel.hidden = true; $("planbody").innerHTML = ""; return; }
    panel.hidden = false;
    var html = "";
    if(pv.length){
      html += '<div class="plan-group"><div class="pg-title">Ждут независимой проверки (' + pv.length + ')</div><div class="plan-list">' + pv.map(function(p){
        return '<div class="plan-item"><div class="pi-head"><span class="tid">' + esc(p.wave) + '</span><span class="muted small">задача ' + esc(p.task) + '</span>' + (p.commit ? '<code class="commit">' + esc(p.commit) + '</code>' : '') + '<span class="pill p-review">ждёт верификации</span></div><div class="pi-note">' + inlineMd(p.note) + '</div></div>';
      }).join("") + '</div></div>';
    }
    function taskRow(t){
      return '<div class="plan-item"><div class="pi-head"><span class="tid">' + esc(t.id) + '</span><span>' + esc(t.title || "") + '</span><span class="pill p-' + esc(t.status || "todo") + '">' + statusLabel(t.status || "todo") + '</span><span class="muted small">' + esc(t.owner || "—") + (t.commit ? ' · <span class="mono">' + esc(t.commit) + '</span>' : '') + '</span></div>' + (t.module ? '<div class="pi-note">' + inlineMd(t.module) + '</div>' : '') + '</div>';
    }
    if(act.length) html += '<div class="plan-group"><div class="pg-title">В работе (' + act.length + ')</div><div class="plan-list">' + act.map(taskRow).join("") + '</div></div>';
    if(ready.length) html += '<div class="plan-group"><div class="pg-title">Готовы к старту — todo без ожидающих deps (' + ready.length + ')</div><div class="plan-list">' + ready.map(function(t){ return '<div class="plan-item"><div class="pi-head"><span class="tid">' + esc(t.id) + '</span><span>' + esc(t.title || "") + '</span><span class="muted small">' + esc(t.module || "") + '</span></div></div>'; }).join("") + '</div></div>';
    if(waiting.length) html += '<div class="plan-group"><div class="pg-title">Ждут deps (' + waiting.length + ')</div><div class="plan-list">' + waiting.map(function(t){ return '<div class="plan-item"><div class="pi-head"><span class="tid">' + esc(t.id) + '</span><span>' + esc(t.title || "") + '</span></div>' + (t.module ? '<div class="pi-note">' + inlineMd(t.module) + '</div>' : '') + '</div>'; }).join("") + '</div></div>';
    $("planbody").innerHTML = html;
  }
  function renderStages(){
    var c = DATA.counters || {};
    $("stagesub").textContent = "(" + c.stagesDone + " из " + c.stages + " готово)";
    $("stages").innerHTML = (DATA.stages || []).map(function(s){
      var mod = String(s.module || "").split("/").pop().trim();
      var com = s.commits && s.commits.length ? s.commits.join(" ") : (s.status === "active" ? "в работе" : "");
      var pct = s.pct != null ? s.pct : (s.total ? s.doneCount / s.total * 100 : 0);
      pct = Math.max(0, Math.min(100, pct));
      return '<button class="stage st-' + esc(s.status) + (state.stage === s.stage ? " sel" : "") + '" data-stage="' + esc(s.stage) + '" title="' + esc(s.stage + " · " + s.module + " · " + s.doneCount + "/" + s.total) + '">' +
        '<div class="sid"><span class="sd"></span>' + esc(s.stage) + '</div><div class="smod">' + esc(mod || "—") + '</div>' +
        '<div class="sprog"><i><b style="width:' + pct + '%"></b></i><span>' + s.doneCount + '/' + s.total + '</span></div>' +
        '<div class="scom mono">' + esc(com) + '</div></button>';
    }).join("");
  }
  function renderTasks(){
    var all = [];
    (DATA.stages || []).forEach(function(s){ s.tasks.forEach(function(t){ all.push({ t: t, s: s }); }); });
    function match(x){
      if(state.stage && x.s.stage !== state.stage) return false;
      var t = x.t;
      var st = t.status || "todo";
      if(state.filter === "active") return st === "claimed" || st === "in_progress" || st === "review";
      if(state.filter === "done") return st === "done";
      if(state.filter === "todo") return st === "todo";
      if(state.filter === "ready") return st === "todo" && (!t.depsPending || t.depsPending.length === 0);
      return true;
    }
    var list = all.filter(match);
    var tb = [];
    [["all", "все"], ["active", "в работе"], ["todo", "в очереди"], ["ready", "готовы к старту"], ["done", "готово"]].forEach(function(f){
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
        (t.commit ? '<span>коммит <code class="commit">' + esc(t.commit) + '</code></span>' : "") +
        (st !== "done" ? depChip(t) : "") + '</div>';
      if(open){
        var d = "";
        if(t.notes) d += "<p>" + inlineMd(t.notes) + "</p>";
        if(t.deferred && t.deferred.length) d += "<p><b>deferred:</b></p><ul>" + t.deferred.map(function(z){ return "<li>" + inlineMd(typeof z === "string" ? z : JSON.stringify(z)) + "</li>"; }).join("") + "</ul>";
        if(t.acceptance && t.acceptance.length) d += "<p><b>acceptance:</b></p><ul>" + t.acceptance.map(function(z){ return "<li>" + inlineMd(z) + "</li>"; }).join("") + "</ul>";
        if(t.artifacts && t.artifacts.length) d += '<p><b>артефакты:</b> ' + t.artifacts.map(function(z){ return '<span class="art">' + rawLink(z, z, z) + '</span>'; }).join("") + '</p>';
        if(t.deps && t.deps.length){
          var ds = t.depStates || t.deps.map(function(id){ return { id: id, state: "pending" }; });
          var stTitle = { done: "выполнено", external: "внешняя зависимость, закрыта", pending: "ожидает выполнения" };
          d += '<p><b>deps:</b> ' + ds.map(function(z){ return '<code class="depc ' + esc(z.state) + '" title="' + esc(stTitle[z.state] || "") + '">' + esc(z.id) + (z.state === "pending" ? " …" : " ✓") + '</code>'; }).join(" ") + '</p>';
        }
        if(t.lease_until) d += '<p class="small">' + leaseChip(t.lease_until) + ' <span class="muted">· lease до ' + esc(full(t.lease_until)) + '</span></p>';
        if(t.updated_at || t.heartbeat){
          d += '<p class="muted small">' + (t.updated_at ? 'обновлено: ' + esc(full(t.updated_at)) : '') +
            (t.heartbeat ? (t.updated_at ? ' · ' : '') + 'heartbeat: ' + esc(full(t.heartbeat)) + (hbStale(t.heartbeat) ? ' · <span class="stale">устарел (' + esc(ago(t.heartbeat)) + ')</span>' : '') : '') + '</p>';
        }
        h += '<div class="t-detail">' + (d || '<span class="muted">нет деталей</span>') + '</div>';
      }
      return h + '</div>';
    }).join("") : '<div class="empty">нет задач под фильтром</div>';
  }
  function renderActive(){
    var act = DATA.active || [];
    $("active").innerHTML = act.length ? act.map(function(t){
      var li = leaseInfo(t.lease_until), stale = (li && li.stale) || hbStale(t.heartbeat);
      return '<div class="agent' + (stale ? " stale-item" : "") + '"><div class="an"><span class="tid">' + esc(t.id) + '</span><span>' + esc(t.title || "") + '</span><span class="pill p-' + esc(t.status) + '">' + statusLabel(t.status) + '</span>' + (stale ? '<span class="pill p-stale">просрочено</span>' : "") + '</div>' +
        '<div class="a-meta">' + esc(t.owner || "—") + ' · ' + esc(t.role_hint || "") + (t.heartbeat ? ' · ' + hbChip(t.heartbeat) : '') + (t.lease_until ? ' · ' + leaseChip(t.lease_until) : '') + '</div>' +
        (t.depsTotal ? '<div class="a-meta">' + depChip(t) + '</div>' : '') +
        (t.notes ? '<div class="notes">' + inlineMd(t.notes) + '</div>' : '') + '</div>';
    }).join("") : '<div class="empty">нет активных задач</div>';
    var bl = DATA.blocked || [];
    if(bl.length) $("active").innerHTML += '<h2 style="margin-top:10px">Blocked</h2>' + bl.map(function(t){ return '<div class="agent"><div class="an"><span class="tid">' + esc(t.id) + '</span><span>' + esc(t.title || "") + '</span><span class="pill p-blocked">блок</span></div>' + (t.blocked_reason ? '<div class="notes">' + inlineMd(t.blocked_reason) + '</div>' : '') + '</div>'; }).join("");
  }
  function renderAgents(){
    var ag = DATA.agents || [], c = DATA.counters || {}, T = TTL(), activeById = {};
    (DATA.active || []).forEach(function(t){ activeById[t.id] = t; });
    $("agentsub").textContent = "(" + (c.activeAgents || 0) + " активны из " + ag.length + ")";
    $("agents").innerHTML = ag.map(function(a){
      var st = a.status || "idle";
      var m = sinceMin(a.last_heartbeat);
      var hbStaleA = st === "active" && m != null && m > T;
      var ct = a.current_task ? activeById[a.current_task] : null;
      var li = ct ? leaseInfo(ct.lease_until) : null;
      var leaseExp = !!(li && li.stale);
      var stale = hbStaleA || leaseExp;
      var badges = "";
      if(hbStaleA) badges += '<span class="pill p-stale" title="' + esc(full(a.last_heartbeat)) + '">heartbeat ' + esc(durMin(m)) + ' назад</span>';
      if(leaseExp) badges += '<span class="pill p-stale" title="' + esc(full(ct.lease_until)) + '">lease истёк</span>';
      return '<div class="agent' + (stale ? " stale-item" : "") + '"><div class="an"><span>' + esc(a.agent_id) + '</span><span class="pill p-' + esc(st) + '">' + statusLabel(st) + '</span><span class="muted small">' + esc(a.role || "") + '</span>' + badges + '</div>' +
        '<div class="a-meta">' + esc(a.provider || "") + ' · ' + esc(a.model || "") + (a.current_task ? ' · задача <b class="mono" style="color:var(--accent)">' + esc(a.current_task) + '</b>' + (ct ? ' ' + leaseChip(ct.lease_until) : '') : '') + ' · heartbeat ' + ago(a.last_heartbeat) + '</div>' +
        (a.notes ? '<div class="notes">' + inlineMd(a.notes) + '</div>' : '') + '</div>';
    }).join("") || '<div class="empty">агентов нет</div>';
  }
  function renderCapyAgents(){
    var capy = DATA.capyAgents || {}, th = capy.threads || [];
    var upd = capy.updatedAt || null, age = sinceMin(upd), lim = Number(DATA.capyAgentsStaleMin) > 0 ? Number(DATA.capyAgentsStaleMin) : 30;
    var stale = age == null || age > lim;
    var updTxt = upd ? "обновлён " + ago(upd) + " (" + full(upd) + ")" : "updated_at не указан";
    $("capyagentsub").innerHTML = "(" + (capy.active || 0) + " активны, " + (capy.queued || 0) + " в очереди" + (capy.total ? " · " + capy.total + " субагентов" : "") + ' · <span class="' + (stale ? "stale" : "okchip") + '" title="coord/capy-agents.json updated_at">' + esc(updTxt) + '</span>' + (stale ? ' · <span class="pill p-stale">устарел</span>' : '') + ")";
    var notice = stale ? '<div class="empty stale">coord/capy-agents.json устарел: ' + esc(upd ? "обновлён " + ago(upd) + " (" + full(upd) + ")" : "updated_at отсутствует") + ', порог ' + lim + ' мин. Состав потоков на панели может не совпадать с текущей командой.</div>' : "";
    $("capyagents").innerHTML = notice + (th.map(function(t){
      var subs = t.subagents || [];
      var rows = subs.length ? subs.map(function(s){
        var st = s.status || "idle";
        var meta = esc(s.model || "") + (s.model ? " · " : "") + "ходов " + (s.turns || 0) + " · " + (s.tokens || 0).toLocaleString("ru-RU") + " токенов";
        if(s.queued_since) meta += " · в очереди с " + esc(full(s.queued_since));
        return '<div class="agent"><div class="an"><span class="tid">' + esc(t.code + " · Subagent " + s.path) + '</span><span>' + esc(s.title || "") + '</span><span class="pill p-' + esc(st) + '">' + capyStatusLabel(st) + '</span></div><div class="a-meta">' + meta + '</div></div>';
      }).join("") : '<div class="empty">субагентов нет</div>';
      return '<div class="agent"><div class="an"><span class="tid">' + esc(t.code) + '</span><span>' + esc(t.title || "") + '</span><span class="pill p-' + esc(t.status || "idle") + '">' + capyStatusLabel(t.status) + '</span><span class="muted small">' + subs.length + ' субагентов</span></div><div class="a-meta">активность ' + esc(ago(t.last_activity_at)) + '</div></div>' + rows;
    }).join("") || '<div class="empty">данных Capy-агентов нет</div>');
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
    renderHead(); renderFirstScreen(); renderRoadmap(); renderDefinitions(); renderCapabilities(); renderGates(); renderTiles(); renderAlerts(); renderPlan(); renderNext(); renderStages(); renderTasks(); renderActive(); renderAgents(); renderCapyAgents(); renderLog(); renderCommits(); renderReports(); renderWiki(); renderStatus(); renderFoot();
    var d = $("livedot"); if(d) d.className = "dot" + (activeAlerts().length ? " red" : ((DATA.counters || {}).activeAgents ? " amber" : ""));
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
  document.addEventListener("toggle", function(e){ var d = e.target; if(d && d.getAttribute && d.getAttribute("data-phase")){ state.openPhase[d.getAttribute("data-phase")] = d.open; } }, true);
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
