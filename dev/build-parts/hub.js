// ═════════ PRODUCTION HUB: the glass shell around the edit bay (overview, prep, review) ═════════
const ICO = { overview: '<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z"/>', "edit-bay": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 15h18M8 15v4M14 15v4"/>',
  prep: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>', review: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5.5 3.5-5.5 3.5z"/>', studio: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>' };
const HUBV = [["overview", "Overview"], ["edit-bay", "Edit Bay"], ["prep", "Prep"], ["review", "Review"], ["studio", "Style picks"]];
let HUB = null;
function hubShell() { const h = $("#hub"); if (h.dataset.built) return; h.dataset.built = "1";
  h.innerHTML = `<aside class="hside glass"><div class="brand"><span class="w">Engine Social</span><b>Production hub</b></div>
    <nav class="hnav" aria-label="Hub">${HUBV.map(([k, n]) => `<button class="nv" data-nav="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg><span>${n}</span></button>`).join("")}</nav></aside>
    <main class="hmain"><header class="htop"><div id="bayHead"></div><div id="bayStatus" class="pill" role="status"></div></header><div id="hubView"></div><div id="bay" hidden></div></main>`;
  h.querySelectorAll("[data-nav]").forEach(b => b.onclick = () => { location.hash = b.dataset.nav; }); }
function openHub(view) { hubShell(); HUB = view; document.body.classList.add("hubmode"); $("#game").hidden = true; $("#hub").hidden = false; anim = []; current = null;
  document.querySelectorAll("[data-nav]").forEach(b => b.setAttribute("aria-current", b.dataset.nav === view ? "page" : "false"));
  const isBay = view === "edit-bay"; $("#bay").hidden = !isBay; $("#hubView").hidden = isBay; bayWatch();
  if (isBay) { BAY = true; const b = $("#bay"); if (!b.dataset.built) bayBuild(); bayCompute(); bayRender(); if (!bayRaf) bayRaf = requestAnimationFrame(bayLoop); }
  else { leaveBay(); renderHubView(); }
  hubTop(); scrollTo(0, 0); }
function leaveBay() { if (!BAY) return; BAY = false; bayStop(); if (bayRep) bayReplay(); cancelAnimationFrame(bayRaf); bayRaf = 0; }
function closeHub() { if (!HUB) return; leaveBay(); HUB = null; document.body.classList.remove("hubmode"); $("#hub").hidden = true; $("#game").hidden = false; }
function hubTop() { if (!HUB) return; bayHead(); bayStatus(); }
function hubSoft() { if (!HUB || BAY) return; const f = document.activeElement; if (f && /INPUT|TEXTAREA/.test(f.tagName)) return;
  if ([...document.querySelectorAll("#hubView video")].some(v => !v.paused)) return; renderHubView(); }
function renderHubView() { const el = $("#hubView"); el.innerHTML = HUB === "prep" ? hubPrep() : HUB === "review" ? hubReview() : hubOverview(); wireHub(); }
const projTitle = () => videoTitle() || (ep && (ep.titleRec || ep.fileTitle)) || "No project open";
function hubStages() { const st = [], has = !!(prep.script || (prep.assets || []).length);
  st.push({ name: "Prep", sub: has ? "Script and assets in" : "Add script and assets", state: has ? "done" : "todo", go: "prep" });
  const label = { music: "Music", graphics: "Graphics", text: "Text", sfx: "Sound" };
  ["music", "graphics", "text", "sfx"].forEach(id => { const s = ep ? status(id) : "locked";
    st.push({ name: label[id], sub: s === "cleared" ? "Locked in" : s === "ready" ? "Your picks needed" : s === "working" ? "Claude is building" : "Waiting", state: s === "cleared" ? "done" : s === "ready" ? "now" : s === "working" ? "busy" : "todo", go: id }); });
  const fin = (rooms.final || {}).video, ex = cleared("final");
  st.push({ name: "Review", sub: fin ? "Preview ready" : "No preview yet", state: ex ? "done" : fin ? "now" : "todo", go: "review" });
  st.push({ name: "Export", sub: ex ? "Approved" : "Not approved yet", state: ex ? "done" : "todo", go: "review" });
  return st; }
function hubOverview() { const t = projTitle(), f = rooms.final || {}, n = realOps.length;
  return `<section class="glass hero"><div class="poster">${f.poster ? `<img alt="" src="${esc(blob(f.poster))}">` : `<span>${esc(t)}</span>`}</div>
    <div class="hero-b"><span class="w">Current project</span><h2>${esc(t)}</h2>
      <p class="w">${ep && ep.created ? "Started " + esc(ep.created) + " · " : ""}${n ? n + " edit step" + (n === 1 ? "" : "s") + " logged" : "No edit steps logged yet"}</p>
      <div class="row" style="gap:8px;margin-top:6px"><button class="tb gold" data-go="edit-bay">Open Edit Bay</button><button class="tb" data-go="review">Review the cut</button><button class="tb" data-go="prep">Script and assets</button></div></div></section>
  <section><h3 class="sec">Pipeline</h3><ol class="stages">${hubStages().map(s => `<li><button class="stage ${s.state}" data-go="${s.go}"><i></i><span><b>${s.name}</b><span class="w">${s.sub}</span></span></button></li>`).join("")}</ol></section>
  <section><h3 class="sec">Projects</h3><div class="cards">${projects.map(p => `<button class="glass card ${p.id === vidId ? "on" : ""}" data-proj="${esc(p.id)}"><b>${esc(p.title)}</b><span class="w">${p.id === vidId ? "Open now" : "Switch to this project"}${p.created ? " · " + esc(p.created) : ""}</span></button>`).join("")}
    <div class="glass card new"><b>New project</b><span class="w">Paste a Google Drive or Dropbox link to the raw video, or drop it in ~/Editing/studio/inbox on the Mac.</span>
      <form class="row" id="hubLink" style="gap:8px"><input type="text" id="hubLinkIn" placeholder="https://drive.google.com/…" aria-label="Video link"><button class="tb gold" type="submit">Add</button></form>
      <div class="row"><button class="tb" id="hubInbox">It's in the Mac inbox</button></div>${prep.video ? `<span class="w">Waiting for Claude to set up: ${esc(prep.video.name || prep.video.url || "")}</span>` : ""}</div></div></section>`; }
function hubPrep() { const as = prep.assets || [];
  return `<div class="two"><section class="glass pad"><label class="bl" for="hubScript">Script</label><textarea id="hubScript" rows="14" placeholder="Paste the script for this video">${esc(prep.script || "")}</textarea>
    <label class="bl" for="hubVision" style="margin-top:16px">Vision and notes</label><textarea id="hubVision" rows="6" placeholder="Who it's for, the feel, must-haves, things to avoid, reference videos">${esc(prep.notes || "")}</textarea>
    <div class="row" style="margin-top:12px;gap:12px"><button class="tb gold" id="hubPrepSave">Save for Claude</button>${prep.updatedAt ? `<span class="w">Saved ${esc(ago(prep.updatedAt))}</span>` : ""}</div></section>
  <section class="glass pad"><div class="bh"><h3>Assets</h3><span class="w">${as.length} file${as.length === 1 ? "" : "s"}</span></div>
    <p class="w">Proof, screenshots, logos and b-roll for Claude to use. Big files go in the Drive folder Editing assets.</p>
    <div class="assets">${as.map((a, i) => `<div class="asset">${/^image\//.test(a.type || "") ? `<img alt="" src="${esc(blob(a.id))}" loading="lazy">` : /^video\//.test(a.type || "") ? `<video controls playsinline preload="none" src="${esc(blob(a.id))}"></video>` : `<div class="w ftype">${esc(a.type || "file")}</div>`}
      <b>${esc(a.name)}</b><input type="text" data-anote="${i}" value="${esc(a.note || "")}" placeholder="What is it? Where does it go?" aria-label="Note for ${esc(a.name)}"><button class="tb" data-adel="${i}">Remove</button></div>`).join("")}</div>
    ${assetsApi ? `<label class="tb gold" for="hubFiles">Upload assets</label><input type="file" id="hubFiles" multiple hidden accept="image/*,video/*,application/pdf,text/*,.csv,.md,.json">` : `<p class="w">Open this page on claude.ai to upload.</p>`}</section></div>`; }
function hubReview() { const f = rooms.final || {}, notes = (picks.final && picks.final.notes) || [], ready = ORDER.slice(0, 4).every(cleared), done = cleared("final");
  return `<div class="rv"><section class="glass pad">${f.video ? `<video id="hubPrev" class="prev" controls playsinline preload="metadata" ${f.poster ? `poster="${esc(blob(f.poster))}"` : ""} src="${esc(blob(f.video))}"></video><p class="w">${esc(f.videoLabel || "Latest preview")}</p>`
      : `<div class="prev empty w">No preview yet. It shows up here when Claude renders one.</div>`}
    <label class="bl" for="hubPin" style="margin-top:14px">Note at the current second</label><textarea id="hubPin" rows="2" placeholder="e.g. the whoosh here is too loud"></textarea>
    <div class="row" style="margin-top:10px"><button class="tb gold" id="hubPinBtn" ${f.video ? "" : "disabled"}>Pin note</button></div></section>
  <section class="glass pad"><h3>Notes on this cut</h3><div style="margin-top:6px">${notes.map(n => `<div class="nt"><span class="tcs">${fmt(+n.t)}</span><span>${esc(n.text)}</span></div>`).join("") || `<p class="w">No notes yet. Pause where something needs changing and pin a note.</p>`}</div><hr>
    <h3>Final export</h3><p class="w">${done ? "Approved. Claude is running the final export." : ready ? "Every style pick is locked in. Approve when the cut is right." : "Lock in the style picks first: music, graphics, text and sound."}</p>
    <div class="row" style="margin-top:12px"><button class="tb gold" id="hubExport" ${ready && !done ? "" : "disabled"}>${done ? "Export approved" : "Approve final export"}</button></div></section></div>`; }
function wireHub() { const el = $("#hubView"), g = s => el.querySelector(s);
  el.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { location.hash = b.dataset.go; });
  el.querySelectorAll("[data-proj]").forEach(b => b.onclick = () => openProject(b.dataset.proj));
  if (g("#hubLink")) g("#hubLink").onsubmit = e => { e.preventDefault(); const u = g("#hubLinkIn").value.trim(); if (!/^https:\/\//.test(u)) { toast("Paste a link that starts with https://"); return; }
    setVideo({ kind: "link", url: u, name: u.replace(/^https:\/\/(www\.)?/, "").slice(0, 60) }); renderHubView(); };
  if (g("#hubInbox")) g("#hubInbox").onclick = () => { setVideo({ kind: "inbox", name: "Newest video in the Mac inbox" }); renderHubView(); };
  if (g("#hubPrepSave")) g("#hubPrepSave").onclick = () => { prep.script = g("#hubScript").value; prep.notes = g("#hubVision").value; savePrep("Saved for Claude").then(() => renderHubView()); };
  el.querySelectorAll("[data-anote]").forEach(i => i.onchange = () => { prep.assets[+i.dataset.anote].note = i.value.trim(); savePrep("Asset note saved"); });
  el.querySelectorAll("[data-adel]").forEach(b => b.onclick = () => { const a = prep.assets.splice(+b.dataset.adel, 1)[0]; savePrep("Removed"); if (assetsApi && a) assetsApi.delete(a.id).catch(() => {}); renderHubView(); });
  const fi = g("#hubFiles"); if (fi) fi.onchange = async () => { const files = [...fi.files]; fi.value = ""; prep.script = g("#hubScript").value; prep.notes = g("#hubVision").value;
    for (const file of files) { if (file.size > 20 * 1024 * 1024) { toast(`${file.name} is over 20 MB: put it in the Drive folder instead`); continue; } toast(`Uploading ${file.name}…`);
      try { const r = await assetsApi.upload(file); (prep.assets = prep.assets || []).push({ id: r.id, name: file.name, type: r.contentType || file.type, size: r.sizeBytes, at: new Date().toISOString() }); await savePrep(`${file.name} added`); }
      catch (e) { toast(e && e.message ? e.message : `Couldn't upload ${file.name}`); } } renderHubView(); };
  if (g("#hubPinBtn")) g("#hubPinBtn").onclick = () => { const txt = g("#hubPin").value.trim(); if (!txt) return; const t = (g("#hubPrev") || {}).currentTime || 0;
    picks.final = picks.final || { slots: {} }; (picks.final.notes = picks.final.notes || []).push({ t, text: txt, at: new Date().toISOString() }); picks.final.notes.sort((a, b) => a.t - b.t);
    writePicks("final"); toast(`Note pinned at ${fmt(t)}`); renderHubView(); };
  if (g("#hubExport")) g("#hubExport").onclick = () => { picks.final = picks.final || { slots: {} }; picks.final.exported = new Date().toISOString();
    if (db && vidId) queue(() => db.collection("requests").add({ video: vidId, room: "final", kind: "export", text: "Final export approved in the hub: run the final export", at: new Date().toISOString(), status: "new" }));
    writePicks("final"); toast("Final export approved"); renderHubView(); };
}

