/* Engine Social Editor: Google Drive storage.
   Gives the editor the same `window.claude.use("db" | "assets")` API it has on claude.ai,
   backed by JSON files in a Drive folder. Each writer (this page, or Claude) writes only its own
   files; readers merge them, newest file last. See DRIVE.md for the layout. */
(() => {
  if (window.claude && window.claude.use) return;
  const CFG = window.ESE_CONFIG || {}, SCOPE = "https://www.googleapis.com/auth/drive";
  const API = "https://www.googleapis.com/drive/v3/files", UP = "https://www.googleapis.com/upload/drive/v3/files", FOLDER = "application/vnd.google-apps.folder";
  const ME = "app", clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
  let token = null, tokenExp = 0, tokenClient = null, dataF = null, assetF = null, waiters = [];
  const files = new Map();   // file name -> { id, modifiedTime, writer, coll, docs }
  const subs = new Set(); let ready, readyRes; ready = new Promise(r => readyRes = r);

  // ── sign-in gate ──
  const gate = document.createElement("div");
  gate.id = "eseGate";
  gate.innerHTML = `<div class="eg-box"><div class="eg-logo">E</div><h1>Engine Social Editor</h1>
    <p id="egMsg">Sign in with the Google account whose Drive holds your projects.</p>
    <button id="egBtn" type="button">Sign in with Google</button><p class="eg-fine">Your projects stay in your own Google Drive, in a folder called “${(CFG.folderName || "Engine Social Editor")}”.</p></div>`;
  const css = document.createElement("style");
  css.textContent = `#eseGate{position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:20px;background:radial-gradient(60% 60% at 20% 10%,#1d2a5a,transparent),radial-gradient(50% 50% at 90% 90%,#3b1d5a,transparent),#070912;font-family:Inter,system-ui,sans-serif;color:#eef0f6}
  #eseGate[hidden]{display:none}.eg-box{width:min(420px,100%);display:grid;gap:14px;justify-items:center;text-align:center;padding:32px 24px;border-radius:22px;background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.11);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
  .eg-logo{width:52px;height:52px;border-radius:14px;display:grid;place-items:center;background:#f5c542;color:#140f02;font:800 24px Inter,sans-serif}
  #eseGate h1{margin:0;font-size:22px}#eseGate p{margin:0;color:#a9afc3;font-size:15px}.eg-fine{font-size:13px!important}
  #egBtn{min-height:48px;padding:0 22px;border-radius:12px;border:0;background:#f5c542;color:#140f02;font:700 16px Inter,sans-serif;cursor:pointer}#egBtn:disabled{opacity:.5;cursor:default}`;
  document.head.appendChild(css);
  const showGate = (msg, btn = "Sign in with Google", disabled = false) => {
    if (!gate.isConnected) document.body.appendChild(gate);
    gate.hidden = false; gate.querySelector("#egMsg").textContent = msg; const b = gate.querySelector("#egBtn"); b.textContent = btn; b.disabled = disabled; };
  document.addEventListener("DOMContentLoaded", () => {
    if (!CFG.clientId) return showGate("Setup needed: add your Google OAuth client ID to config.js, then reload.", "Sign in with Google", true);
    showGate("Sign in with the Google account whose Drive holds your projects.");
    gate.querySelector("#egBtn").onclick = () => signIn(true);
    const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onload = () => { tokenClient = google.accounts.oauth2.initTokenClient({ client_id: CFG.clientId, scope: SCOPE, callback: onToken, error_callback: e => showGate(e && e.type === "popup_closed" ? "Sign-in was closed. Try again." : "Couldn't sign in. Try again.", "Sign in with Google") }); };
    s.onerror = () => showGate("Couldn't load Google sign-in. Check your connection and reload.", "Sign in", true);
    document.head.appendChild(s);
  });
  function signIn(interactive) { if (!tokenClient) return; tokenClient.requestAccessToken({ prompt: interactive && !token ? "consent" : "" }); }
  async function onToken(r) {
    if (!r || r.error) { showGate("Couldn't sign in. Try again."); return; }
    token = r.access_token; tokenExp = Date.now() + (r.expires_in - 120) * 1000; gate.hidden = true;
    const w = waiters; waiters = []; w.forEach(f => f());
    if (!dataF) { try { await setupFolders(); await poll(); readyRes(); loop(); } catch (e) { console.error(e); showGate("Signed in, but Drive couldn't be reached: " + (e.message || e), "Try again"); token = null; } }
  }
  const needToken = () => token && Date.now() < tokenExp ? Promise.resolve() : new Promise(res => { waiters.push(res); showGate("Your Google session timed out. Tap to carry on.", "Continue"); });

  async function api(url, opt = {}, retry = true) {
    await needToken();
    const r = await fetch(url, Object.assign({}, opt, { headers: Object.assign({ Authorization: "Bearer " + token }, opt.headers || {}) }));
    if (r.status === 401 && retry) { token = null; return api(url, opt, false); }
    if (!r.ok) { let m = r.status + ""; try { m = (await r.json()).error.message; } catch (e) {} throw new Error(m); }
    return r;
  }
  const q = s => encodeURIComponent(s);
  async function findOrMake(name, parent) {
    const qs = `name='${name.replace(/'/g, "\\'")}' and mimeType='${FOLDER}' and trashed=false` + (parent ? ` and '${parent}' in parents` : " and 'root' in parents");
    const r = await (await api(`${API}?q=${q(qs)}&fields=files(id)&pageSize=1`)).json();
    if (r.files.length) return r.files[0].id;
    return (await (await api(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, mimeType: FOLDER, parents: [parent || "root"] }) })).json()).id;
  }
  async function setupFolders() { const root = CFG.folderId || await findOrMake(CFG.folderName || "Engine Social Editor"); dataF = await findOrMake("data", root); assetF = await findOrMake("assets", root); }

  // file name: <collection path with / as __>.<writer>.json  e.g. projects__abc__ops.app.json
  const fname = coll => coll.split("/").join("__") + "." + ME + ".json";
  const parseName = n => { const m = /^(.+)\.([a-z0-9-]+)\.json$/i.exec(n); return m ? { coll: m[1].split("__").join("/"), writer: m[2] } : null; };
  function collDocs(coll) { const out = {}, list = [...files.values()].filter(f => f.coll === coll).sort((a, b) => String(a.modifiedTime).localeCompare(String(b.modifiedTime)));
    for (const f of list) for (const [id, d] of Object.entries(f.docs || {})) { if (d === null) { delete out[id]; continue; } out[id] = Object.assign(out[id] || {}, d); }
    return out; }
  async function poll() {
    let page = "", seen = new Set(), changed = new Set();
    do { const r = await (await api(`${API}?q=${q(`'${dataF}' in parents and trashed=false`)}&fields=nextPageToken,files(id,name,modifiedTime)&pageSize=1000${page ? "&pageToken=" + page : ""}`)).json();
      for (const f of r.files) { const p = parseName(f.name); if (!p) continue; seen.add(f.name); const cur = files.get(f.name);
        if (cur && cur.modifiedTime === f.modifiedTime) continue;
        try { const docs = await (await api(`${API}/${f.id}?alt=media`)).json(); files.set(f.name, { id: f.id, modifiedTime: f.modifiedTime, writer: p.writer, coll: p.coll, docs: docs && typeof docs === "object" ? docs : {} }); changed.add(p.coll); } catch (e) { console.warn("skip", f.name, e); } }
      page = r.nextPageToken; } while (page);
    for (const [n, f] of files) if (!seen.has(n) && !f.pending) { files.delete(n); changed.add(f.coll); }
    changed.forEach(notify);
  }
  let polling = false;
  function loop() { setTimeout(async () => { if (!polling && token) { polling = true; try { await poll(); } catch (e) { console.warn(e); } polling = false; } loop(); }, document.visibilityState === "visible" ? (CFG.pollMs || 4000) : 20000); }

  // writes: each collection's own file, one write at a time
  const chains = new Map();
  function write(coll, mutate) {
    const run = async () => { const name = fname(coll); let f = files.get(name);
      const docs = clone(f ? f.docs : {}) || {}; mutate(docs);
      const body = JSON.stringify(docs); let meta;
      if (f && f.id) meta = await (await api(`${UP}/${f.id}?uploadType=media&fields=id,modifiedTime`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body })).json();
      else { const fd = new FormData(); fd.append("metadata", new Blob([JSON.stringify({ name, parents: [dataF], mimeType: "application/json" })], { type: "application/json" })); fd.append("file", new Blob([body], { type: "application/json" }));
        meta = await (await api(`${UP}?uploadType=multipart&fields=id,modifiedTime`, { method: "POST", body: fd })).json(); }
      files.set(name, { id: meta.id, modifiedTime: meta.modifiedTime, writer: ME, coll, docs }); notify(coll); };
    const p = (chains.get(coll) || Promise.resolve()).then(() => ready).then(run); chains.set(coll, p.catch(() => {})); return p; }
  const split = path => { const s = String(path).split("/").filter(Boolean); return { coll: s.slice(0, -1).join("/"), id: s[s.length - 1] }; };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const snapDoc = (id, d) => ({ id, exists: d !== undefined, data: () => clone(d) });

  function notify(coll) { for (const s of subs) if (s.coll === coll) fire(s); }
  function fire(s) { const all = collDocs(s.coll); let snap, key;
    if (s.id) { const d = all[s.id]; key = JSON.stringify(d === undefined ? null : d); snap = snapDoc(s.id, d); }
    else { const docs = Object.entries(all).filter(([, d]) => !s.filt || s.filt(d)).map(([id, d]) => snapDoc(id, d)); key = JSON.stringify(docs.map(d => [d.id, d.data()])); snap = { docs, size: docs.length, empty: !docs.length }; }
    if (key === s.last) return; s.last = key; try { s.cb(snap); } catch (e) { console.error(e); } }
  function sub(o) { const s = Object.assign({ last: undefined }, o); subs.add(s); ready.then(() => subs.has(s) && fire(s)); return () => subs.delete(s); }

  function doc(path) { const { coll, id } = split(path); return {
    id, onSnapshot: (cb, err) => sub({ coll, id, cb, err }),
    get: () => ready.then(() => snapDoc(id, collDocs(coll)[id])),
    set: data => write(coll, d => { d[id] = clone(data); }),
    update: data => write(coll, d => { d[id] = Object.assign(d[id] || collDocs(coll)[id] || {}, clone(data)); }),
    delete: () => write(coll, d => { d[id] = null; }) }; }
  function collection(path, filt) { const c = String(path).split("/").filter(Boolean).join("/"); return {
    where: (k, op, v) => collection(c, d => (!filt || filt(d)) && (op === "==" ? d[k] === v : op === "!=" ? d[k] !== v : op === "in" ? (v || []).includes(d[k]) : true)),
    doc: id => doc(c + "/" + id),
    add: data => { const id = newId(); return write(c, d => { d[id] = clone(data); }).then(() => ({ id })); },
    onSnapshot: (cb, err) => sub({ coll: c, filt, cb, err }),
    get: () => ready.then(() => { const docs = Object.entries(collDocs(c)).filter(([, d]) => !filt || filt(d)).map(([id, d]) => snapDoc(id, d)); return { docs, size: docs.length, empty: !docs.length }; }) }; }
  const db = { doc, collection };

  // assets: files in the Drive "assets" folder
  const assets = {
    async upload(file) { await ready; const meta = { name: file.name, parents: [assetF] };
      const init = await api(`${UP}?uploadType=resumable&fields=id,mimeType,size`, { method: "POST", headers: { "Content-Type": "application/json", "X-Upload-Content-Type": file.type || "application/octet-stream" }, body: JSON.stringify(meta) });
      const loc = init.headers.get("Location"); const r = await fetch(loc, { method: "PUT", headers: { "Content-Type": file.type || "application/octet-stream" }, body: file });
      if (!r.ok) throw new Error("Upload failed (" + r.status + ")"); const m = await r.json();
      return { id: m.id, contentType: m.mimeType || file.type, sizeBytes: +m.size || file.size }; },
    async delete(id) { await api(`${API}/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ trashed: true }) }); } };

  // blob(id): Drive files need the sign-in token, so fetch them once and hand back a local URL
  const blobs = new Map(), EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
  window.ESE_BLOB = id => { id = String(id); const b = blobs.get(id); if (b && b !== 1) return b; if (b === 1) return EMPTY;
    if (/^(https?:|img\/|data:)/.test(id)) return id;
    blobs.set(id, 1); ready.then(() => api(`${API}/${id}?alt=media`)).then(r => r.blob()).then(bl => { blobs.set(id, URL.createObjectURL(bl)); if (typeof window.refresh === "function") window.refresh(); }).catch(() => blobs.set(id, EMPTY));
    return EMPTY; };

  window.claude = { use: async n => { if (n === "db" || n === "assets") { await ready; return n === "db" ? db : assets; } return null; } };
})();
