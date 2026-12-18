// ═════════ views ═════════
const ICO = { overview: '<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z"/>', "edit-bay": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 15h18M8 15v4M14 15v4"/>',
  prep: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>', review: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5.5 3.5-5.5 3.5z"/>' };
const VIEWS = [["overview", "Overview"], ["edit-bay", "Edit Bay"], ["prep", "Prep"], ["review", "Review"]];
let VIEW = "overview";
$("#nav").innerHTML = VIEWS.map(([k, n]) => `<button class="nv" data-nav="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg><span>${n}</span></button>`).join("");
document.querySelectorAll("[data-nav]").forEach(b => b.onclick = () => { location.hash = b.dataset.nav; });
function route() { const h = location.hash.slice(1); VIEW = VIEWS.some(v => v[0] === h) ? h : "overview";
  document.querySelectorAll("[data-nav]").forEach(b => b.setAttribute("aria-current", b.dataset.nav === VIEW ? "page" : "false"));
  const isBay = VIEW === "edit-bay"; $("#bay").hidden = !isBay; $("#hubView").hidden = isBay;
  if (isBay) { BAY = true; const b = $("#bay"); if (!b.dataset.built) bayBuild(); bayCompute(); bayRender(); if (!bayRaf) bayRaf = requestAnimationFrame(bayLoop); }
  else { if (BAY) { BAY = false; bayStop(); if (bayRep) bayReplay(); if (bayDemo) bayEndDemo(); cancelAnimationFrame(bayRaf); bayRaf = 0; } renderView(); }
  bayHead(); bayStatus(); scrollTo(0, 0); }
function soft() { if (BAY) return; const f = document.activeElement; if (f && /INPUT|TEXTAREA/.test(f.tagName)) return;
  if ([...document.querySelectorAll("#hubView video")].some(v => !v.paused)) return; renderView(); }
function renderView() { $("#hubView").innerHTML = VIEW === "prep" ? viewPrep() : VIEW === "review" ? viewReview() : viewOverview(); wire(); }
const exported = () => !!(proj && proj.exportApprovedAt);
function stages() { const has = !!(prep.script || (prep.assets || []).length), on = bayOn(), n = realOps.length, done = realOps.some(o => o.kind === "done");
  return [
    { name: "Prep", sub: has ? "Script and assets in" : "Add script and assets", state: has ? "done" : "now", go: "prep" },
    { name: "Edit", sub: on ? "Claude is editing" : done ? "First cut done" : n ? `${n} steps so far` : "Not started", state: done ? "done" : on ? "busy" : n ? "now" : "todo", go: "edit-bay" },
    { name: "Review", sub: proj && proj.preview ? "Preview ready" : "No preview yet", state: exported() ? "done" : proj && proj.preview ? "now" : "todo", go: "review" },
    { name: "Export", sub: exported() ? "Approved" : "Not approved yet", state: exported() ? "done" : "todo", go: "review" } ]; }
function viewOverview() { const t = projTitle(), n = realOps.length;
  const hero = pid ? `<section class="glass hero"><div class="poster">${proj && proj.poster ? `<img alt="" src="${esc(blob(proj.poster))}">` : `<span>${esc(t)}</span>`}</div>
    <div class="hero-b"><span class="w">Current project</span><h2>${esc(t)}</h2>
      <p class="w">${proj && proj.created ? "Started " + esc(proj.created) + " · " : ""}${n ? n + " edit step" + (n === 1 ? "" : "s") + " logged" : "No edit steps logged yet"}</p>
      <div class="row" style="gap:8px;margin-top:6px"><button class="tb gold" data-go="edit-bay">Open Edit Bay</button><button class="tb" data-go="review">Review the cut</button><button class="tb" data-go="prep">Script and assets</button></div></div></section>
  <section><h3 class="sec">Pipeline</h3><ol class="stages">${stages().map(s => `<li><button class="stage ${s.state}" data-go="${s.go}"><i></i><span><b>${s.name}</b><span class="w">${s.sub}</span></span></button></li>`).join("")}</ol></section>`
    : `<section class="glass hero"><div class="poster"><span>Watch Claude edit</span></div><div class="hero-b"><span class="w">Engine Social Editor</span><h2>Start your first project</h2>
      <p class="w">Add the raw video below. Claude edits it in the Edit Bay while you watch every cut, caption and sound land, with the reason for each.</p>
      <div class="row" style="margin-top:6px"><button class="tb" data-go="edit-bay">See a sample edit</button></div></div></section>`;
  return hero + `<section><h3 class="sec">Projects</h3><div class="cards">${projects.map(p => `<button class="glass card ${p.id === pid ? "on" : ""}" data-proj="${esc(p.id)}"><b>${esc(p.title || p.id)}</b><span class="w">${p.id === pid ? "Open now" : "Switch to this project"}${p.created ? " · " + esc(p.created) : ""}</span></button>`).join("")}
    <form class="glass card new" id="newProj"><b>New project</b>
      <input type="text" id="npTitle" placeholder="Video title" aria-label="Video title" required>
      <input type="text" id="npLink" placeholder="Google Drive or Dropbox link to the raw video" aria-label="Video link">
      <span class="w">Or upload a short clip (up to 20 MB). Long footage: use a Drive link.</span>
      <input type="file" id="npFile" accept="video/*" aria-label="Upload a clip">
      <div class="row"><button class="tb gold" type="submit">Create project</button></div></form></div></section>`; }
function viewPrep() { if (!pid) return `<section class="glass pad"><h3>No project open</h3><p class="w">Create or open a project on the Overview first.</p></section>`; const as = prep.assets || [];
  return `<div class="two"><section class="glass pad"><label class="bl" for="hubScript">Script</label><textarea id="hubScript" rows="14" placeholder="Paste the script for this video">${esc(prep.script || "")}</textarea>
    <label class="bl" for="hubVision" style="margin-top:16px">Vision and notes</label><textarea id="hubVision" rows="6" placeholder="Who it's for, the feel, must-haves, things to avoid, reference videos">${esc(prep.notes || "")}</textarea>
    <div class="row" style="margin-top:12px;gap:12px"><button class="tb gold" id="hubPrepSave">Save for Claude</button>${prep.updatedAt ? `<span class="w">Saved ${esc(ago(prep.updatedAt))}</span>` : ""}</div></section>
  <section class="glass pad"><div class="bh"><h3>Assets</h3><span class="w">${as.length} file${as.length === 1 ? "" : "s"}</span></div>
    <p class="w">Proof, screenshots, logos and b-roll for Claude to use. Big files go in the Drive folder Editing assets.</p>
    <div class="assets">${as.map((a, i) => `<div class="asset">${/^image\//.test(a.type || "") ? `<img alt="" src="${esc(blob(a.id))}" loading="lazy">` : /^video\//.test(a.type || "") ? `<video controls playsinline preload="none" src="${esc(blob(a.id))}"></video>` : `<div class="w ftype">${esc(a.type || "file")}</div>`}
      <b>${esc(a.name)}</b><input type="text" data-anote="${i}" value="${esc(a.note || "")}" placeholder="What is it? Where does it go?" aria-label="Note for ${esc(a.name)}"><button class="tb" data-adel="${i}">Remove</button></div>`).join("")}</div>
    ${assetsApi ? `<label class="tb gold" for="hubFiles">Upload assets</label><input type="file" id="hubFiles" multiple hidden accept="image/*,video/*,application/pdf,text/*,.csv,.md,.json">` : `<p class="w">Open this page on claude.ai to upload.</p>`}</section></div>`; }
function viewReview() { if (!pid) return `<section class="glass pad"><h3>No project open</h3><p class="w">Create or open a project on the Overview first.</p></section>`;
  const p = proj || {}, notes = bayNotes.filter(r => r.kind === "review-note"), done = exported();
  return `<div class="rv"><section class="glass pad">${p.preview ? `<video id="hubPrev" class="prev" controls playsinline preload="metadata" ${p.poster ? `poster="${esc(blob(p.poster))}"` : ""} src="${esc(blob(p.preview))}"></video><p class="w">${esc(p.previewLabel || "Latest preview")}</p>`
      : `<div class="prev empty w">No preview yet. It shows up here when Claude renders one.</div>`}
    <label class="bl" for="hubPin" style="margin-top:14px">Note at the current second</label><textarea id="hubPin" rows="2" placeholder="e.g. the whoosh here is too loud"></textarea>
    <div class="row" style="margin-top:10px"><button class="tb gold" id="hubPinBtn" ${p.preview ? "" : "disabled"}>Pin note</button></div></section>
  <section class="glass pad"><h3>Notes on this cut</h3><div style="margin-top:6px">${notes.map(n => `<div class="nt"><span class="tcs">${fmt(n.t)}</span><span>${esc(n.text)}<br><span class="w">${n.status === "done" ? "Claude did this" : n.status === "working" ? "Claude is on it" : "Waiting for Claude"}</span></span></div>`).join("") || `<p class="w">No notes yet. Pause where something needs changing and pin a note.</p>`}</div><hr>
    <h3>Final export</h3><p class="w">${done ? "Approved. Claude is running the final export." : p.preview ? "Approve when the cut is right. Claude then renders the full-quality export." : "Available once Claude renders a preview."}</p>
    <div class="row" style="margin-top:12px"><button class="tb gold" id="hubExport" ${p.preview && !done ? "" : "disabled"}>${done ? "Export approved" : "Approve final export"}</button></div></section></div>`; }
function wire() { const el = $("#hubView"), g = s => el.querySelector(s);
  el.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { location.hash = b.dataset.go; });
  el.querySelectorAll("[data-proj]").forEach(b => b.onclick = () => openProject(b.dataset.proj));
  if (g("#newProj")) g("#newProj").onsubmit = e => { e.preventDefault(); const t = g("#npTitle").value.trim(), l = g("#npLink").value.trim(), f = g("#npFile").files[0];
    if (!t) { toast("Give the video a title"); return; } if (l && !/^https:\/\//.test(l)) { toast("Links must start with https://"); return; }
    if (!l && !f) { toast("Add a link or upload a clip"); return; } createProject(t, l, f); };
  if (g("#hubPrepSave")) g("#hubPrepSave").onclick = () => { prep.script = g("#hubScript").value; prep.notes = g("#hubVision").value; savePrep("Saved for Claude").then(() => renderView()); };
  el.querySelectorAll("[data-anote]").forEach(i => i.onchange = () => { prep.assets[+i.dataset.anote].note = i.value.trim(); savePrep("Asset note saved"); });
  el.querySelectorAll("[data-adel]").forEach(b => b.onclick = () => { const a = prep.assets.splice(+b.dataset.adel, 1)[0]; savePrep("Removed"); if (assetsApi && a) assetsApi.delete(a.id).catch(() => {}); renderView(); });
  const fi = g("#hubFiles"); if (fi) fi.onchange = async () => { const files = [...fi.files]; fi.value = ""; prep.script = g("#hubScript").value; prep.notes = g("#hubVision").value;
    for (const file of files) { if (file.size > 20 * 1024 * 1024) { toast(`${file.name} is over 20 MB: put it in the Drive folder instead`); continue; } toast(`Uploading ${file.name}…`);
      try { const r = await assetsApi.upload(file); (prep.assets = prep.assets || []).push({ id: r.id, name: file.name, type: r.contentType || file.type, size: r.sizeBytes, at: new Date().toISOString() }); await savePrep(`${file.name} added`); }
      catch (e) { toast(e && e.message ? e.message : `Couldn't upload ${file.name}`); } } renderView(); };
  if (g("#hubPinBtn")) g("#hubPinBtn").onclick = () => { const txt = g("#hubPin").value.trim(); if (!txt || !db) return; const t = Math.round(((g("#hubPrev") || {}).currentTime || 0) * 10) / 10;
    queue(() => db.collection("requests").add({ project: pid, kind: "review-note", t, text: txt, at: new Date().toISOString(), status: "new" }).then(() => toast(`Note pinned at ${fmt(t)}`))); };
  if (g("#hubExport")) g("#hubExport").onclick = () => { if (!db) return; const at = new Date().toISOString();
    queue(() => db.doc("projects/" + pid).set(Object.assign(clone(proj), { exportApprovedAt: at })));
    queue(() => db.collection("requests").add({ project: pid, kind: "export", text: "Final export approved: run the full-quality export", at, status: "new" }).then(() => toast("Final export approved"))); };
}

// ═════════ boot ═════════
window.addEventListener("hashchange", () => { if (BAY && VIEW === "edit-bay" && location.hash.slice(1) === "edit-bay") return; route(); });
route();
(async () => {
  const timer = setTimeout(() => toast("The editor's data can't be reached yet"), 10000);
  try { db = await (window.claude && window.claude.use ? window.claude.use("db") : null); } catch (e) { db = null; }
  if (!db) { clearTimeout(timer); refresh(); return; }
  try { assetsApi = await window.claude.use("assets"); } catch (e) { assetsApi = null; }
  db.collection("projects").onSnapshot(s => { projects = s.docs.map(d => Object.assign({ id: d.id }, clone(d.data()))).sort((a, b) => String(b.at || b.created || "").localeCompare(String(a.at || a.created || ""))); soft(); }, () => {});
  db.doc("meta/current").onSnapshot(s => { clearTimeout(timer); const d = s.exists ? s.data() : {}; if ((d.project || null) !== pid) subscribeProject(d.project || null); else refresh(); }, () => { clearTimeout(timer); refresh(); });
})();
}
</script>
