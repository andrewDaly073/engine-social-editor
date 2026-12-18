// ═════════ basics ═════════
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const blob = id => "/_blob/" + encodeURIComponent(String(id));
const fmt = t => { t = Math.max(0, +t || 0); return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => el.hidden = true, 2800); }
let q = Promise.resolve();
function queue(fn) { q = q.then(fn).catch(() => toast("Couldn't save. Try again")); return q; }
const clone = d => JSON.parse(JSON.stringify(d || {}));

// ═════════ data: projects/<id>, projects/<id>/ops, projects/<id>/edit/live, prep/<id>, requests, meta/current ═════════
let db = null, assetsApi = null, pid = null, proj = null, projects = [], prep = { script: "", notes: "", assets: [] };
let realOps = [], bayLive = null, bayNotes = [], projUnsubs = [];
const projTitle = () => (proj && proj.title) || (pid ? pid : "No project open");
function subscribeProject(id) {
  projUnsubs.forEach(u => u()); projUnsubs = []; pid = id; proj = null; realOps = []; bayLive = null; bayNotes = []; prep = { script: "", notes: "", assets: [] }; bayUpto = null; baySel = null;
  if (bayDemo) bayEndDemo();
  if (!id) return refresh();
  projUnsubs.push(db.doc("projects/" + id).onSnapshot(s => { proj = s.exists ? clone(s.data()) : null; refresh(); }, () => {}));
  projUnsubs.push(db.collection(`projects/${id}/ops`).onSnapshot(s => { const prev = realOps.length;
    realOps = s.docs.map(d => clone(d.data())).sort((a, b) => (+a.n || 0) - (+b.n || 0) || String(a.at || "").localeCompare(String(b.at || "")));
    if (BAY && !bayDemo) { bayCompute(); bayRender(realOps.length > prev); } else { bayStatus(); soft(); } }, () => {}));
  projUnsubs.push(db.doc(`projects/${id}/edit/live`).onSnapshot(s => { bayLive = s.exists ? clone(s.data()) : null; if (!bayDemo) { bayStatus(); if (BAY) bayFeed(); } }, () => {}));
  projUnsubs.push(db.doc("prep/" + id).onSnapshot(s => { prep = s.exists ? clone(s.data()) : { script: "", notes: "", assets: [] }; prep.assets = prep.assets || []; soft(); }, () => {}));
  projUnsubs.push(db.collection("requests").where("project", "==", id).onSnapshot(s => {
    bayNotes = s.docs.map(d => Object.assign({ id: d.id }, clone(d.data()))).sort((a, b) => String(a.at || "").localeCompare(String(b.at || "")));
    if (BAY) { bayNotesRender(); bayBanner(); bayTimeline(); } else soft(); }, () => {}));
}
function refresh() { bayHead(); bayStatus(); if (BAY) { bayCompute(); baySrc(); bayBanner(); bayInsp(); } else soft(); }
function savePrep(msg) { if (!db || !pid) { toast("Open a project first"); return Promise.resolve(); }
  prep.updatedAt = new Date().toISOString(); const body = clone(prep); return queue(() => db.doc("prep/" + pid).set(body).then(() => { if (msg) toast(msg); })); }
function openProject(id) { if (!db || id === pid) return; queue(() => db.doc("meta/current").set({ project: id, at: new Date().toISOString() })); toast("Opening project"); }
async function createProject(title, link, file) {
  if (!db) { toast("Open this page on claude.ai to add projects"); return; }
  const id = (title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "project") + "-" + Date.now().toString(36);
  const doc = { title, created: today(), at: new Date().toISOString(), status: "new", sourceLink: link || null, source: null };
  if (file) { if (!assetsApi) { toast("Uploads need claude.ai"); return; } if (file.size > 20 * 1024 * 1024) { toast(`${file.name} is over 20 MB: use a Drive link instead`); return; }
    toast(`Uploading ${file.name}…`); try { const r = await assetsApi.upload(file); doc.source = r.id; doc.sourceName = file.name; } catch (e) { toast(e && e.message ? e.message : "Upload failed"); return; } }
  await queue(() => db.doc("projects/" + id).set(doc));
  await queue(() => db.collection("requests").add({ project: id, kind: "new-project", text: `New project: ${title}`, link: link || null, at: new Date().toISOString(), status: "new" }));
  await queue(() => db.doc("meta/current").set({ project: id, at: new Date().toISOString() }));
  toast("Project created"); location.hash = "overview";
}

