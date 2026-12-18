// ═════════ EDIT BAY: a Premiere-style editor where you watch Claude cut the video live ═════════
// Claude (on the Mac) writes every edit step to projects/<id>/ops/<n> as {n, at, kind, text, why, t, track, patch}
// and where it is working to projects/<id>/edit/live as {state, step, t, track, progress}. The page rebuilds the
// timeline from the steps in order, so the history slider can replay the whole edit one step at a time.
// patch = {source, duration, add:[clip], update:[{id,...}], remove:[id]}; clip = {id, track, start, end, in, label, text, pos, image, audio}
const TRK = [
  { id: "V2", name: "Graphics", col: "#a27dff" }, { id: "T1", name: "Text", col: "#6a8cff" }, { id: "V1", name: "Video", col: "#2ee6c8" },
  { id: "A1", name: "Voice", col: "#5ee6a2" }, { id: "A2", name: "Music", col: "#ff3b5c" }, { id: "A3", name: "SFX", col: "#ffcf4a" } ];
const TKC = Object.fromEntries(TRK.map(t => [t.id, t]));
const OPTAG = { look: ["Watch", "#2ee6c8"], think: ["Think", "#a59fd0"], cut: ["Cut", "#ff3b5c"], trim: ["Trim", "#ff8fbd"], add: ["Add", "#5ee6a2"], move: ["Move", "#6a8cff"], delete: ["Delete", "#ff6b5e"], render: ["Render", "#ffcf4a"], done: ["Done", "#ffcf4a"], note: ["Your note", "#ffcf4a"] };
let BAY = false, bayUpto = null, baySel = null, bayT = 0, bayPrevT = 0, bayZoom = 1;
let bayDemo = null, bayPlaying = false, bayCur = null, bayLast = 0, bayRaf = 0, bayRep = 0, bayAud = [], bayOvlKey = "", BS = { src: null, clips: [], end: 10, n: 0 };
const bayOps = () => bayDemo ? bayDemo.ops : realOps;
const bayL = () => bayDemo ? bayDemo.live : bayLive;
const cin = c => c.in ?? c.start;
const ago = iso => { const m = (Date.now() - Date.parse(iso)) / 60000; return !isFinite(m) ? "" : m < 1 ? "just now" : m < 60 ? Math.round(m) + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " d ago"; };
function applyOps(ops, n) {
  const clips = new Map(); let src = null, dur = 0;
  ops.slice(0, n).forEach(o => { const p = o.patch || {}; if (p.source) src = p.source; if (+p.duration) dur = +p.duration;
    (p.remove || []).forEach(id => clips.delete(id));
    (p.add || []).forEach(c => clips.set(c.id, Object.assign({}, c)));
    (p.update || []).forEach(u => { const c = clips.get(u.id); if (c) Object.assign(c, u); }); });
  const list = [...clips.values()].map(c => Object.assign(c, { start: +c.start || 0, end: +c.end || 0, in: c.in == null ? undefined : +c.in })).filter(c => c.end > c.start).sort((a, b) => a.start - b.start);
  const vEnd = Math.max(0, ...list.map(c => c.end));
  return { src, clips: list, end: Math.max(vEnd || dur, 5) };
}
function bayCompute() { const ops = bayOps(), n = bayUpto == null ? ops.length : Math.min(bayUpto, ops.length);
  BS = Object.assign(applyOps(ops, n), { n }); if (!BS.src && !bayDemo) BS.src = proj && (proj.source || proj.preview) || null; }
function bayOn() { const L = bayL(), ops = bayOps(), last = ops[ops.length - 1];
  if (L && L.state) return L.state === "working" || L.state === "rendering";
  return !!(last && last.at && Date.now() - Date.parse(last.at) < 120000); }

function bayBuild() {
  const b = $("#bay"); b.dataset.built = "1";
  b.innerHTML = `<div id="bayBanner"></div>
  <div class="bay-main">
    <section class="bp"><div class="bh"><h3>Claude's process</h3><span class="w" id="bayCount"></span></div><ol id="bayFeed"></ol></section>
    <section class="bp monw"><div class="mon" id="bayMon"><video id="bayVid" playsinline preload="metadata"></video><div id="bayOvl"></div><div id="bayEmpty" hidden></div></div>
      <div class="transport"><button class="tb gold" id="bayPlay">Play</button><button class="tb" id="bayBack" aria-label="Back 5 seconds">−5 s</button><button class="tb" id="bayFwd" aria-label="Forward 5 seconds">+5 s</button><span class="tc" id="bayTc">0:00 / 0:00</span></div></section>
    <section class="bp"><div id="bayInsp"></div><hr>
      <label class="bl" for="bayNote">Note for Claude at the playhead</label><textarea id="bayNote" rows="3" placeholder="e.g. cut this pause, bigger text here, swap this graphic"></textarea>
      <div class="row" style="margin-top:8px"><button class="tb gold" id="baySend">Send note at 0:00</button></div><div id="bayNotes" style="margin-top:8px"></div></section>
  </div>
  <section class="bp"><div class="tlbar"><h3>Timeline</h3>
      <div class="hist"><button class="tb" id="bayReplay">Replay the process</button><input type="range" id="bayHist" min="0" max="0" value="0" aria-label="Edit history step"><span class="w" id="bayHistLbl"></span><button class="tb" id="bayLatest">Latest</button></div>
      <div class="row"><button class="tb" id="bayZout" aria-label="Zoom out">−</button><button class="tb" id="bayZin" aria-label="Zoom in">+</button></div></div>
    <div class="tl"><div class="heads"><div class="rh"></div>${TRK.map(t => `<div><b style="background:${t.col}"></b>${t.name}</div>`).join("")}</div>
      <div class="tlscroll" id="bayScroll"><div class="tlin" id="bayTl"></div></div></div></section>`;
  $("#bayPlay").onclick = bayPlay; $("#bayBack").onclick = () => baySeek(bayT - 5); $("#bayFwd").onclick = () => baySeek(bayT + 5);
  $("#bayReplay").onclick = bayReplay; $("#bayLatest").onclick = () => { if (bayRep) bayReplay(); bayUpto = null; bayCompute(); bayRender(); };
  $("#bayHist").oninput = e => { const ops = bayOps(), v = +e.target.value; if (bayRep) bayReplay(); bayUpto = v >= ops.length ? null : v; bayCompute(); bayRender(); const o = ops[v - 1]; if (o && o.t != null) baySeek(+o.t); };
  $("#bayZin").onclick = () => { bayZoom = Math.min(16, bayZoom * 2); bayTimeline(); };
  $("#bayZout").onclick = () => { bayZoom = Math.max(1, bayZoom / 2); bayTimeline(); };
  $("#baySend").onclick = baySend; $("#bayNote").onkeydown = e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) baySend(); };
  const tl = $("#bayTl"); let drag = false;
  const seekAt = e => { const r = tl.getBoundingClientRect(); baySeek((e.clientX - r.left) / r.width * BS.end); };
  tl.onpointerdown = e => { if (!e.target.closest(".ruler")) return; drag = true; try { tl.setPointerCapture(e.pointerId); } catch (x) {} seekAt(e); };
  tl.onpointermove = e => { if (drag) seekAt(e); }; tl.onpointerup = tl.onpointercancel = () => { drag = false; };
  tl.onclick = e => { if (e.target.closest("[data-clip]") || e.target.closest(".ruler")) return; seekAt(e); };
  document.addEventListener("keydown", e => { if (!BAY || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "")) return;
    if (e.key === " ") { e.preventDefault(); bayPlay(); } else if (e.key === "ArrowLeft") baySeek(bayT - (e.shiftKey ? 5 : 1)); else if (e.key === "ArrowRight") baySeek(bayT + (e.shiftKey ? 5 : 1)); });
}
function bayRender(fresh) { bayHead(); bayStatus(); bayBanner(); bayFeed(fresh); bayTimeline(); bayInsp(); bayNotesRender(); baySrc();
  const ops = bayOps(), h = $("#bayHist"); h.max = ops.length; h.value = BS.n; h.disabled = !ops.length; $("#bayReplay").disabled = !ops.length;
  $("#bayHistLbl").textContent = !ops.length ? "No steps yet" : bayUpto == null ? `Latest · ${ops.length} step${ops.length === 1 ? "" : "s"}` : `Step ${BS.n} of ${ops.length}`; }
function bayHead() { const el = $("#bayHead"); if (!el) return; const v = VIEWS.find(x => x[0] === VIEW); el.innerHTML = `<span class="w">${v ? v[1] : "Edit Bay"}</span><h1>${esc(projTitle())}</h1>`; }
function bayStatus() { const L = bayL(), ops = bayOps(), last = ops[ops.length - 1], on = bayOn();
  const txt = on ? (L && L.state === "rendering" ? `Claude is rendering${L.progress != null ? " · " + Math.round(L.progress * 100) + "%" : ""}` : `Claude is editing${L && L.step ? " · " + L.step : last ? " · " + (last.text || "") : ""}`)
    : last ? `Claude is idle${last.at ? " · last step " + ago(last.at) : ""}` : "Claude hasn't started this edit";
  const p = $("#bayStatus"); p.className = "pill" + (on ? " on" : ""); p.innerHTML = `<i></i><span>${esc(txt)}</span>`; bayCursor(); }
function bayBanner() { const el = $("#bayBanner"); if (!el) return; const pend = bayNotes.some(r => r.kind === "start-edit" && r.status !== "done");
  if (bayDemo) el.innerHTML = `<div class="banner"><span>Sample session: this shows what a live edit looks like. Nothing here is saved to your project.</span><div class="row"><button class="tb" id="bayDemoAgain">Watch again</button><button class="tb gold" id="bayDemoEnd">Back to the real project</button></div></div>`;
  else if (!realOps.length) el.innerHTML = `<div class="banner"><span>${pend ? "You asked Claude to edit this video. Every step shows up here live once Claude starts on the Mac." : "Claude hasn't edited this project in the Edit Bay yet."}</span><div class="row"><button class="tb" id="bayDemoGo">Watch a sample session</button>${pend || !db ? "" : `<button class="tb gold" id="bayStart">Ask Claude to edit it</button>`}</div></div>`;
  else el.innerHTML = "";
  const g = id => el.querySelector(id);
  if (g("#bayDemoGo")) g("#bayDemoGo").onclick = bayStartDemo;
  if (g("#bayDemoAgain")) g("#bayDemoAgain").onclick = () => { bayEndDemo(); bayStartDemo(); };
  if (g("#bayDemoEnd")) g("#bayDemoEnd").onclick = bayEndDemo;
  if (g("#bayStart")) g("#bayStart").onclick = () => { if (!db || !pid) return;
    queue(() => db.collection("requests").add({ project: pid, kind: "start-edit", text: "Edit this video in the Edit Bay and log every step", t: null, at: new Date().toISOString(), status: "new" }).then(() => toast("Asked Claude to start the edit"))); };
}
function bayFeed(fresh) { const ops = bayOps(), n = BS.n, el = $("#bayFeed"); if (!el) return;
  const near = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  $("#bayCount").textContent = ops.length ? `${ops.length} step${ops.length === 1 ? "" : "s"}` : "";
  el.innerHTML = (ops.map((o, i) => { const [tg, col] = OPTAG[o.kind] || [o.kind || "Step", "#a59fd0"];
    return `<li><button class="op ${i === n - 1 ? "cur" : ""} ${i >= n ? "future" : ""} ${fresh && i === n - 1 ? "live" : ""}" data-op="${i}">
      <span class="row" style="gap:8px"><span class="tg" style="background:${col}">${esc(tg)}</span>${o.t != null ? `<span class="tcs">${fmt(+o.t)}</span>` : ""}<span class="w">${o.at ? esc(ago(o.at)) : ""}</span></span>
      <span>${esc(o.text || "")}</span>${o.why ? `<span class="w">Why: ${esc(o.why)}</span>` : ""}</button></li>`; }).join("")
    || `<li class="w" style="padding:8px">No steps yet. When Claude edits this video, every cut, caption and sound shows up here as it happens, with the reason for it.</li>`)
    + (bayOn() && bayUpto == null ? `<li class="w typing">Claude is working on the next step <b>…</b></li>` : "");
  el.querySelectorAll("[data-op]").forEach(b => b.onclick = () => { const i = +b.dataset.op; if (bayRep) bayReplay(); bayUpto = i + 1 >= ops.length ? null : i + 1; bayCompute(); bayRender(); if (ops[i].t != null) baySeek(+ops[i].t); });
  if (bayUpto == null && (fresh || near)) el.scrollTop = el.scrollHeight; else { const c = el.querySelector(".op.cur"); if (c) c.scrollIntoView({ block: "nearest" }); }
}
function bayTimeline() { const tl = $("#bayTl"); if (!tl) return; const S = BS, E = S.end, pct = t => (100 * t / E).toFixed(3) + "%";
  const lp = (bayOps()[S.n - 1] || {}).patch || {}, fresh = new Set([...(lp.add || []), ...(lp.update || [])].map(c => c.id));
  const step = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600].find(s => E / s <= 10 * bayZoom) || 600;
  let ticks = ""; for (let t = 0; t <= E; t += step) ticks += `<span style="left:${pct(t)}">${fmt(t)}</span>`;
  const pins = bayNotes.filter(r => r.kind === "note" && r.t != null && +r.t <= E).map(r => `<i class="pin" style="left:${pct(+r.t)}" title="${esc(r.text)}"></i>`).join("");
  tl.style.setProperty("--z", bayZoom);
  tl.innerHTML = `<div class="ruler">${ticks}${pins}</div>` + TRK.map(tk => `<div class="lane">${S.clips.filter(c => c.track === tk.id).map(c =>
    `<button class="clip ${fresh.has(c.id) ? "fresh" : ""} ${baySel === c.id ? "sel" : ""}" data-clip="${esc(c.id)}" style="left:${pct(c.start)};width:${pct(c.end - c.start)};--c:${tk.col}" title="${esc(c.label || c.text || "")}">${esc(c.label || c.text || "")}</button>`).join("")}</div>`).join("")
    + `<div class="ph" id="bayPh"></div><div class="cc" id="bayCc" hidden><span></span></div>`;
  tl.querySelectorAll("[data-clip]").forEach(b => b.onclick = e => { e.stopPropagation(); baySel = b.dataset.clip; const c = BS.clips.find(x => x.id === baySel); if (c) baySeek(c.start); bayTimeline(); bayInsp(); });
  bayCursor(); bayPaint(true);
}
function bayCursor() { const cc = $("#bayCc"); if (!cc) return; const L = bayL(), on = bayOn() && L && L.t != null && bayUpto == null;
  cc.hidden = !on; if (!on) return; const i = Math.max(0, TRK.findIndex(t => t.id === L.track));
  cc.style.left = (100 * Math.min(+L.t || 0, BS.end) / BS.end) + "%"; cc.style.top = (24 + i * 38) + "px"; cc.style.height = "38px";
  cc.querySelector("span").textContent = "Claude" + (L.step ? " · " + L.step : ""); }
function bayInsp() { const el = $("#bayInsp"); if (!el) return; const c = BS.clips.find(x => x.id === baySel);
  if (!c) { const by = TRK.map(t => [t.name, BS.clips.filter(x => x.track === t.id).length]).filter(x => x[1]);
    const cuts = bayOps().slice(0, BS.n).filter(o => o.kind === "cut").length;
    el.innerHTML = `<h3>Sequence</h3><div class="kv"><span class="w">Length</span><span>${fmt(BS.end)}</span><span class="w">Cuts</span><span>${cuts}</span>${by.map(([k, v]) => `<span class="w">${k}</span><span>${v} clip${v === 1 ? "" : "s"}</span>`).join("")}</div><p class="w" style="margin:8px 0 0">Tap a clip on the timeline to see what Claude did and why.</p>`; return; }
  let why = null; bayOps().slice(0, BS.n).forEach(o => { const p = o.patch || {}; if ([...(p.add || []), ...(p.update || [])].some(x => x.id === c.id)) why = o; });
  el.innerHTML = `<h3>${esc(c.label || c.text || "Clip")}</h3><div class="kv">
    <span class="w">Track</span><span>${esc((TKC[c.track] || {}).name || c.track)}</span>
    <span class="w">On timeline</span><span>${fmt(c.start)} to ${fmt(c.end)} (${(c.end - c.start).toFixed(1)} s)</span>
    ${c.track === "V1" ? `<span class="w">From footage</span><span>${fmt(cin(c))} to ${fmt(cin(c) + c.end - c.start)}</span>` : ""}
    ${c.text ? `<span class="w">Text</span><span>${esc(c.text)}</span>` : ""}</div>
    ${why ? `<p style="margin:8px 0 0"><b>Claude:</b> ${esc(why.text || "")}${why.why ? `<br><span class="w">Why: ${esc(why.why)}</span>` : ""}</p>` : ""}
    <div class="row" style="margin-top:8px"><button class="tb" id="bayAsk">Ask Claude to change this</button><button class="tb" id="bayDesel">Close</button></div>`;
  $("#bayAsk").onclick = () => { const n = $("#bayNote"); n.value = `${c.label || c.text || "This clip"} (${fmt(c.start)}): `; n.focus(); };
  $("#bayDesel").onclick = () => { baySel = null; bayTimeline(); bayInsp(); };
}
function bayNotesRender() { const el = $("#bayNotes"); if (!el) return; const ns = bayNotes.filter(r => r.kind === "note");
  el.innerHTML = ns.length ? ns.slice(-12).reverse().map(r => `<div class="nt"><span class="tcs">${r.t != null ? fmt(+r.t) : "·"}</span><span>${esc(r.text)}<br><span class="w">${r.status === "done" ? "Claude did this" : r.status === "working" ? "Claude is on it" : "Waiting for Claude"}${r.at ? " · " + esc(ago(r.at)) : ""}</span></span></div>`).join("")
    : `<p class="w" style="margin:0">Notes you send land on the timeline as gold pins and show here with what Claude did about them.</p>`; }
function baySend() { const txt = $("#bayNote").value.trim(); if (!txt) return; if (!db || !pid) { toast(db ? "Open a project first" : "Open this page on claude.ai to send notes"); return; }
  const t = Math.round(bayT * 10) / 10;
  queue(() => db.collection("requests").add({ project: pid, kind: "note", t, text: txt, at: new Date().toISOString(), status: "new" }).then(() => { $("#bayNote").value = ""; toast(`Note sent at ${fmt(t)}`); })); }
function baySrc() { const v = $("#bayVid"); if (!v) return; const s = BS.src || "", em = $("#bayEmpty");
  em.hidden = !!s; if (!s) em.textContent = "No footage in this project yet. Claude adds it when the edit starts.";
  if (v.dataset.src === s) return; v.dataset.src = s; bayStop(); if (s) v.src = blob(s); else v.removeAttribute("src"); try { v.load(); } catch (e) {} }

// ── playback: plays the source footage through the V1 cuts, with text and graphics drawn on top ──
function bayPlay() { if (bayPlaying) return bayStop(); if (bayT >= BS.end - .05) baySeek(0); bayPlaying = true; bayCur = null; bayPrevT = bayT; $("#bayPlay").textContent = "Pause"; }
function bayStop() { bayPlaying = false; const v = $("#bayVid"); if (v && !v.paused) v.pause(); bayAud.forEach(a => { try { a.pause(); } catch (e) {} }); bayAud = []; const b = $("#bayPlay"); if (b) b.textContent = "Play"; }
function baySeek(t) { bayT = Math.max(0, Math.min(BS.end, +t || 0)); bayPrevT = bayT; bayCur = null; const v = $("#bayVid");
  if (v && BS.src) { const vs = BS.clips.filter(c => c.track === "V1"), c = vs.find(x => bayT >= x.start && bayT < x.end);
    try { if (!vs.length) v.currentTime = bayT; else if (c) v.currentTime = cin(c) + bayT - c.start; } catch (e) {} }
  bayPaint(true); }
function bayLoop(now) { bayRaf = requestAnimationFrame(bayLoop); const dt = Math.min(.1, (now - (bayLast || now)) / 1000); bayLast = now; if (!BAY) return;
  const v = $("#bayVid");
  if (bayPlaying && v) { const vs = BS.clips.filter(c => c.track === "V1");
    if (!vs.length || !BS.src) { if (BS.src) { if (v.paused) v.play().catch(() => bayStop()); bayT = v.currentTime; } else bayT += dt; if (bayT >= BS.end || v.ended) { bayT = Math.min(bayT, BS.end); bayStop(); } }
    else { let c = bayCur && vs.find(x => x.id === bayCur);
      if (c && !v.paused) bayT = c.start + (v.currentTime - cin(c)); else if (!c) bayT += dt;
      if (!c || bayT < c.start - .05 || bayT >= c.end) { const n = vs.find(x => bayT >= x.start - .02 && bayT < x.end - .02);
        if (n) { bayCur = n.id; const want = cin(n) + Math.max(0, bayT - n.start); if (Math.abs(v.currentTime - want) > .25) { try { v.currentTime = want; } catch (e) {} } if (v.paused) v.play().catch(() => bayStop()); }
        else { bayCur = null; if (!v.paused) v.pause(); if (bayT >= BS.end) { bayT = BS.end; bayStop(); } } } } }
  bayPaint(); }
function bayPaint(force) { const ph = $("#bayPh"); if (ph) ph.style.left = (100 * bayT / BS.end) + "%";
  const tc = `${fmt(bayT)} / ${fmt(BS.end)}`, tce = $("#bayTc"); if (tce && tce.textContent !== tc) tce.textContent = tc;
  const sl = `Send note at ${fmt(bayT)}`, sb = $("#baySend"); if (sb && sb.textContent !== sl) sb.textContent = sl;
  const vs = BS.clips.filter(c => c.track === "V1"), inV = !vs.length || vs.some(c => bayT >= c.start && bayT < c.end), mon = $("#bayMon"); if (mon) mon.classList.toggle("gap", !inV);
  const act = BS.clips.filter(c => (c.track === "T1" || c.track === "V2") && bayT >= c.start && bayT < c.end), key = act.map(c => c.id + "|" + (c.text || "") + "|" + (c.label || "")).join("/");
  if ((key !== bayOvlKey || force) && $("#bayOvl")) { bayOvlKey = key; $("#bayOvl").innerHTML = act.map(c => c.track === "T1" ? `<div class="ot ${c.pos === "center" ? "center" : ""}">${esc(c.text || c.label || "")}</div>`
    : `<div class="og">${c.image ? `<img alt="${esc(c.label || "")}" src="${esc(blob(c.image))}">` : esc(c.label || "")}</div>`).join(""); }
  if (bayPlaying) BS.clips.forEach(c => { if (c.audio && bayPrevT < c.start && bayT >= c.start) { try { const a = new Audio(blob(c.audio)); a.volume = c.track === "A2" ? .35 : .8; a.play().catch(() => {}); bayAud.push(a); } catch (e) {} } });
  bayPrevT = bayT; }

// ── replay: rebuild the timeline one step at a time, the way Claude made it ──
function bayReplay() { const b = $("#bayReplay");
  if (bayRep) { clearInterval(bayRep); bayRep = 0; if (b) b.textContent = "Replay the process"; return; }
  const ops = bayOps(); if (!ops.length) return; bayUpto = 0; b.textContent = "Stop replay"; bayCompute(); bayRender();
  bayRep = setInterval(() => { bayUpto++; const o = ops[bayUpto - 1];
    if (bayUpto >= ops.length) { bayUpto = null; clearInterval(bayRep); bayRep = 0; b.textContent = "Replay the process"; }
    bayCompute(); bayRender(true); if (o && o.t != null) baySeek(+o.t); }, 1100); }

// ── sample session: shows the live view before Claude's first real edit. Runs in this browser only, saves nothing ──
function bayDemoOps(D, src) { const r = x => Math.round(x * 10) / 10;
  const seg = [[2.5, r(D * .3)], [r(D * .34), r(D * .62)], [r(D * .66), r(D * .97)]]; let at = 0;
  const v = seg.map((s, i) => { const c = { id: "v" + (i + 1), track: "V1", start: r(at), end: r(at + s[1] - s[0]), in: s[0], label: ["Hook", "Middle", "Close"][i] }; at += s[1] - s[0]; return c; });
  const voice = c => ({ id: "a" + c.id, track: "A1", start: c.start, end: c.end, label: "Voice" }), E = v[2].end, t1 = Math.min(4, v[0].end);
  return [
    { kind: "look", t: 0, track: "V1", text: "Opened the footage and read the script", why: "I watch the whole thing first so every cut serves the story.", patch: { source: src, duration: D, add: [{ id: "raw", track: "V1", start: 0, end: D, in: 0, label: "Raw footage" }, { id: "araw", track: "A1", start: 0, end: D, label: "Voice" }] } },
    { kind: "think", t: 0, track: "V1", text: `The first ${seg[0][0]} s is warm-up before the first real line.`, why: "People decide in the first few seconds, so the video should open on the point." },
    { kind: "cut", t: 0, track: "V1", text: "Cut the slow open. The video now starts on the hook.", why: "Opens on the point, not the warm-up.", patch: { remove: ["raw", "araw"], add: [v[0], voice(v[0])] } },
    { kind: "cut", t: v[1].start, track: "V1", text: `Removed a ${r(seg[1][0] - seg[0][1])} s pause and kept the middle section`, why: "Dead air between ideas makes people click away.", patch: { add: [v[1], voice(v[1])] } },
    { kind: "cut", t: v[2].start, track: "V1", text: "Dropped a repeated line and kept the close", why: "It said the same thing twice.", patch: { add: [v[2], voice(v[2])] } },
    { kind: "add", t: .3, track: "T1", text: "Big hook title over the first line", why: "Gives sound-off viewers the point right away.", patch: { add: [{ id: "t1", track: "T1", start: .3, end: t1, text: "Sample hook title", label: "Hook title", pos: "center" }] } },
    { kind: "add", t: r(v[1].start + .4), track: "T1", text: "Caption on the key line in the middle", why: "Marks the line that matters most.", patch: { add: [{ id: "t2", track: "T1", start: r(v[1].start + .4), end: r(Math.min(v[1].end, v[1].start + 4)), text: "Sample key-line caption", label: "Key line" }] } },
    { kind: "add", t: r(v[2].start + .5), track: "V2", text: "Proof card where the result is mentioned", why: "Showing proof lands harder than saying it.", patch: { add: [{ id: "g1", track: "V2", start: r(v[2].start + .5), end: r(Math.min(E, v[2].start + 5)), label: "Proof card (sample)" }] } },
    { kind: "add", t: 0, track: "A2", text: "Low music bed under the whole video", why: "Keeps energy up without fighting the voice.", patch: { add: [{ id: "m1", track: "A2", start: 0, end: E, label: "Music bed (low)" }] } },
    { kind: "add", t: v[1].start, track: "A3", text: "Whoosh on each cut", why: "Makes the jumps feel on purpose.", patch: { add: [1, 2].map(i => ({ id: "s" + i, track: "A3", start: r(Math.max(0, v[i].start - .3)), end: r(v[i].start + .5), label: "Whoosh" })) } },
    { kind: "trim", t: .3, track: "T1", text: "Hook title now leaves 1 s earlier", why: "It was still up when the next sentence started.", patch: { update: [{ id: "t1", end: r(Math.max(1.5, t1 - 1)) }] } },
    { kind: "render", t: E, track: "V1", text: "Rendering a preview of this cut" },
    { kind: "done", t: 0, track: "V1", text: "First cut ready. Press Play, then send notes where you want changes." } ];
}
async function bayStartDemo() { if (bayDemo) return; const src = proj && (proj.source || proj.preview) || null; let D = 60;
  bayDemo = { ops: [], live: { state: "working", step: "Opening the footage", t: 0, track: "V1" }, timer: 0 }; bayUpto = null; baySel = null; bayStop(); bayT = 0;
  if (src) { const v = $("#bayVid"); if (v.dataset.src !== src) { v.dataset.src = src; v.src = blob(src); }
    D = await new Promise(res => { if (isFinite(v.duration) && v.duration > 0) return res(v.duration); const to = setTimeout(() => res(60), 6000); v.addEventListener("loadedmetadata", () => { clearTimeout(to); res(v.duration || 60); }, { once: true }); }); }
  if (!bayDemo) return; const all = bayDemoOps(Math.max(12, D), src); let i = 0; bayCompute(); bayRender();
  bayDemo.timer = setInterval(() => { if (!bayDemo) return; const o = all[i++];
    if (!o) { clearInterval(bayDemo.timer); bayDemo.live = { state: "idle" }; bayStatus(); bayFeed(); return; }
    o.at = new Date().toISOString(); o.n = i; bayDemo.ops.push(o); bayDemo.live = { state: o.kind === "render" ? "rendering" : o.kind === "done" ? "idle" : "working", step: o.text, t: o.t ?? 0, track: o.track || "V1" };
    bayCompute(); bayRender(true); if (o.t != null && !bayPlaying) baySeek(o.t); }, 1800); }
function bayEndDemo() { if (!bayDemo) return; clearInterval(bayDemo.timer); bayDemo = null; if (bayRep) bayReplay(); bayUpto = null; baySel = null; bayStop(); bayT = 0; bayCompute(); bayRender(); }
setInterval(() => { if (BAY) bayStatus(); }, 20000);

