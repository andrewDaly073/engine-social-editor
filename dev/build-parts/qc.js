// ═════════ quality check: instant page checks + Claude's timed report + Andrew's own sign-off list ═════════
let qcReport = null, qcChecks = {};
const QC_AREAS = { hook: "Hook", pacing: "Pacing", audio: "Audio", captions: "Captions", graphics: "Graphics", facts: "Facts", brand: "Brand", cta: "Call to action", tech: "Technical" };
const QC_MANUAL = [["hook", "The hook lands in the first 30 seconds"], ["air", "No dead air or long pauses"], ["audio", "Voice is clear and music sits under it"], ["captions", "Captions are spelled right"],
  ["graphics", "Graphics match the style and stay up long enough to read"], ["facts", "Names, numbers and claims are correct"], ["brand", "Colours, logo and fonts are on brand"], ["cta", "The call to action is clear"], ["end", "The ending doesn't drag"]];
function qcAuto() { const p = proj || {}, open = bayNotes.filter(r => (r.kind === "review-note" || r.kind === "note") && r.status !== "done").length, g = prep.graphics || {};
  return [
    [!!(p.source || p.sourceLink), "Tella export linked", "Link it on the Overview."],
    [!!prep.script, "Script added", "Paste the script in Prep so Claude can check captions and facts against it."],
    [!!g.style, "Graphics style picked", "Pick one in the Prep library."],
    [picksOf("music").size > 0, "Music picked", "Pick a mood in the Prep library, or say no music in your notes."],
    [realOps.some(o => o.kind === "done"), "Claude finished the edit", "Still editing."],
    [!!p.preview, "Preview rendered", "Waiting on Claude."],
    [open === 0, open ? `${open} note${open === 1 ? "" : "s"} still open` : "All notes done", "Claude is still working through your notes."],
    [!!(qcReport && qcReport.state === "done"), "Claude's quality check run", "Tap Run quality check."] ]; }
const qcFails = () => ((qcReport && qcReport.items) || []).filter(i => i.level === "fail" && !i.fixed).length;
function qcSummary() { const a = qcAuto(), ok = a.filter(x => x[0]).length, m = QC_MANUAL.filter(([k]) => qcChecks[k]).length, f = qcFails();
  return { ok, total: a.length, m, mt: QC_MANUAL.length, fails: f, ready: ok === a.length && m === QC_MANUAL.length && !f }; }
function viewQC() { const s = qcSummary(), r = qcReport, items = (r && r.items) || [], running = r && r.state === "running", asked = bayNotes.some(x => x.kind === "qc" && x.status !== "done");
  const lv = { fail: ["Fix", "fail"], warn: ["Check", "warn"], pass: ["Good", "pass"] };
  const groups = Object.keys(QC_AREAS).map(k => [k, items.filter(i => i.area === k)]).filter(([, l]) => l.length).concat([["other", items.filter(i => !QC_AREAS[i.area])]].filter(([, l]) => l.length));
  return `<section class="glass pad qc" id="qc"><div class="bh"><div><h3>Quality check</h3><span class="w">${s.ready ? "Everything passes. Ready to export." : `${s.ok}/${s.total} basics · ${s.m}/${s.mt} of your checks${s.fails ? ` · ${s.fails} to fix` : ""}`}</span></div>
    <button class="tb gold" id="qcRun" ${pid && !running && !asked ? "" : "disabled"}>${running ? "Claude is checking…" : asked ? "Waiting for Claude" : r ? "Run it again" : "Run quality check"}</button></div>
    <div class="qcmeter" aria-hidden="true"><i style="width:${Math.round(100 * (s.ok + s.m) / (s.total + s.mt))}%" class="${s.ready ? "ok" : ""}"></i></div>
    <div class="qcg">
      <div class="qcbox"><b>Basics</b><span class="w">Checked by the page as you go</span><ul class="qcl">${qcAuto().map(([ok, t, h]) => `<li class="${ok ? "pass" : "todo"}"><i aria-hidden="true">${ok ? "✓" : "•"}</i><span>${esc(t)}${ok ? "" : `<br><span class="w">${esc(h)}</span>`}</span></li>`).join("")}</ul></div>
      <div class="qcbox"><b>Claude's report</b><span class="w">${r && r.at ? "Last run " + esc(new Date(r.at).toLocaleString()) : "Hook, pacing, audio, captions, graphics, facts, brand and tech, with timestamps"}</span>
        ${items.length ? groups.map(([k, l]) => `<div class="qca"><span class="w">${QC_AREAS[k] || "Other"}</span>${l.map(i => { const [lab, c] = lv[i.level] || lv.warn, idx = items.indexOf(i);
          return `<div class="qci ${c} ${i.fixed ? "fixed" : ""}"><span class="qcb">${i.fixed ? "Fixed" : lab}</span><span>${i.t != null ? `<button class="tcs qct" data-qct="${+i.t}">${fmt(+i.t)}</button> ` : ""}${esc(i.text)}${i.fix ? `<br><span class="w">${esc(i.fix)}</span>` : ""}</span>
            ${i.level !== "pass" && !i.fixed ? `<button class="tb sm" data-qcfix="${idx}" ${i.sent ? "disabled" : ""}>${i.sent ? "Sent" : "Fix this"}</button>` : "<span></span>"}</div>`; }).join("")}</div>`).join("")
        : `<p class="w" style="margin-top:8px">${running || asked ? "Claude is watching the cut. Results show up here as it goes." : "Not run yet. Claude watches the preview and lists anything off, each with a timestamp."}</p>`}</div>
      <div class="qcbox"><b>Your sign-off</b><span class="w">Tick as you watch the preview</span><div class="qcl">${QC_MANUAL.map(([k, t]) => `<label class="qcm"><input type="checkbox" data-qcm="${k}" ${qcChecks[k] ? "checked" : ""} ${pid ? "" : "disabled"}><span>${t}</span></label>`).join("")}</div></div>
    </div></section>`; }
function qcWire(el) {
  const run = el.querySelector("#qcRun"); if (run) run.onclick = () => { if (!db || !pid) return;
    queue(() => db.collection("requests").add({ project: pid, kind: "qc", text: "Run the quality check on the latest preview", at: new Date().toISOString(), status: "new" }).then(() => toast("Quality check sent to Claude"))); };
  el.querySelectorAll("[data-qcm]").forEach(c => c.onchange = () => { qcChecks[c.dataset.qcm] = c.checked; const data = { ticks: Object.assign({}, qcChecks), at: new Date().toISOString() };
    queue(() => db.doc(`projects/${pid}/qc/checks`).set(data)); renderView(); });
  el.querySelectorAll("[data-qct]").forEach(b => b.onclick = () => { const v = el.querySelector("#hubPrev"); if (v) { v.currentTime = +b.dataset.qct; v.scrollIntoView({ block: "center", behavior: "smooth" }); } else toast("No preview to jump to yet"); });
  el.querySelectorAll("[data-qcfix]").forEach(b => b.onclick = () => { const i = qcReport.items[+b.dataset.qcfix]; if (!i || !db) return;
    queue(() => db.collection("requests").add({ project: pid, kind: "review-note", t: i.t != null ? +i.t : 0, text: `Quality check: ${i.text}${i.fix ? " (" + i.fix + ")" : ""}`, at: new Date().toISOString(), status: "new" }).then(() => toast("Sent to Claude as a note")));
    i.sent = true; b.disabled = true; b.textContent = "Sent"; });
}
