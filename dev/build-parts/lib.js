// ═════════ graphics library: built-in graphics per video style, plus your own uploads (db: library/<id>) ═════════
const GSTYLES = [
  { id: "premium", name: "Clean Premium", img: "04ebc23e513366f5b9a631ce9b954018", desc: "Warm off-white, heavy sans, soft shadows, gold on one word.", best: "Coaching and consulting offers, VSLs, anything that should feel calm and expensive." },
  { id: "cinematic", name: "Engine Cinematic", img: "084fb89890703d484a165175ab8998be", desc: "Warm near-black with glowing gold line-work and lit cards.", best: "Story-driven long-form, case studies, brand films." },
  { id: "iso", name: "3D Isometric", img: "d50704329d2688adaa142246f6025c7a", desc: "Small isometric boards with people and data.", best: "Explaining systems, funnels and processes." },
  { id: "glass", name: "Glass UI", img: "abc43359419a7ae68a6d99fab28d6284", desc: "Navy with frosted, app-style cards.", best: "AI, tech and software topics, product demos." },
  { id: "whiteboard", name: "Whiteboard", img: null, desc: "Black marker on white, hand-drawn boxes, one red accent.", best: "Teaching a framework step by step." },
  { id: "sketch", name: "Sketchnote", img: null, desc: "Cream paper, chunky outlines and orange highlighter.", best: "Friendly explainers and list videos." } ];
const GTYPES = [
  { id: "title", name: "Title card", use: "Opens the video or a new part." }, { id: "lower", name: "Lower third", use: "Names the speaker or a guest." },
  { id: "proof", name: "Proof card", use: "Pops a result screenshot in beside you." }, { id: "stat", name: "Big number", use: "Lands one key figure." },
  { id: "quote", name: "Quote card", use: "Pulls out a line worth remembering." }, { id: "caption", name: "Key-word caption", use: "Captions with one word in the accent colour." },
  { id: "steps", name: "Step list", use: "Shows a process or framework." }, { id: "compare", name: "Before and after", use: "Contrasts two options or outcomes." },
  { id: "cta", name: "End card", use: "Closes on the call to action." } ];
const SIL = (pos) => `<svg class="sil" style="${pos}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="34" r="17"/><path d="M12 100c4-27 21-39 38-39s34 12 38 39z"/></svg>`;
function gmock(type) {
  const c = "display:grid;place-content:center;text-align:center;inset:0;padding:7cqw";
  switch (type) {
    case "title": return `<div class="x" style="${c}"><div style="font-size:2.6cqw;opacity:.7">Part 1</div><div class="hv" style="font-size:6.6cqw;margin-top:1.2cqw">How we turn video into <span class="ac">booked calls</span></div></div>`;
    case "lower": return `${SIL("right:12%")}<div class="x crd" style="left:5cqw;bottom:7cqw;padding:2cqw 3.2cqw"><div class="hv" style="font-size:3.8cqw">Your name</div><div style="font-size:2.3cqw;opacity:.8;margin-top:.4cqw">Founder, <span class="ac">Engine Social</span></div></div>`;
    case "proof": return `${SIL("left:6%")}<div class="x crd" style="right:6cqw;top:11cqw;width:44cqw;padding:2.6cqw"><div class="hv" style="font-size:3cqw">Client result</div><div class="bar" style="width:90%"></div><div class="bar" style="width:70%"></div><div style="margin-top:1.6cqw;padding:1cqw 1.4cqw;border-radius:1cqw;border:max(1px,.25cqw) solid var(--ac);font-size:2.6cqw" class="ac hv">Revenue screenshot here</div><div class="bar" style="width:55%"></div></div>`;
    case "stat": return `<div class="x" style="${c}"><div class="hv ac" style="font-size:17cqw;line-height:1">5–20</div><div style="font-size:3.8cqw;margin-top:1cqw">booked calls</div></div>`;
    case "quote": return `<div class="x" style="${c}"><div class="crd" style="padding:4cqw 5cqw;max-width:74cqw;text-align:left"><div class="ac hv" style="font-size:11cqw;line-height:.6;height:5cqw">“</div><div class="hv" style="font-size:4.4cqw">Content is the cheapest salesperson you will ever hire.</div></div></div>`;
    case "caption": return `${SIL("left:32%;width:36%")}<div class="x hv" style="left:6cqw;right:6cqw;bottom:8cqw;text-align:center;font-size:5.8cqw">You're using AI <span class="ac" style="font-size:1.2em">wrong</span></div>`;
    case "steps": return `<div class="x" style="inset:0;padding:6cqw 7cqw;display:grid;grid-template-columns:1fr 1.3fr;gap:4cqw;align-items:center"><div class="hv" style="font-size:6cqw">The <span class="ac">3-step</span> system</div><div style="display:grid;gap:2cqw">${["Record once", "We edit and post", "Calls get booked"].map((s, i) => `<div class="crd" style="display:flex;gap:2cqw;align-items:center;padding:1.8cqw 2.2cqw;font-size:3cqw"><span class="num">${i + 1}</span><span class="hv">${s}</span></div>`).join("")}</div></div>`;
    case "compare": return `<div class="x" style="inset:0;padding:7cqw;display:grid;grid-template-columns:1fr 1fr;gap:4cqw">${[["Before", "Posting with no plan", .55], ["After", "Every video books calls", 1]].map(([h, t, o], i) => `<div class="crd" style="padding:3cqw;opacity:${o};display:grid;align-content:center;gap:1.4cqw${i ? ";border-color:var(--ac)" : ""}"><div class="hv ${i ? "ac" : ""}" style="font-size:4.4cqw">${h}</div><div style="font-size:3cqw">${t}</div></div>`).join("")}</div>`;
    case "cta": return `<div class="x" style="${c}"><div class="hv" style="font-size:5.6cqw">Want this for your channel?</div><div style="margin-top:3cqw"><span class="btn" style="font-size:3.4cqw">Book a call</span></div></div>`;
  } return ""; }
let libStyle = (() => { try { return localStorage.getItem("ese-lib-style") || ""; } catch (e) { return ""; } })(), libCustom = [], libModal = null;
const gpicks = () => new Set(((prep.graphics || {}).picks) || []);
function libCard(st, t, picks) { const k = st.id + ":" + t.id, on = picks.has(k);
  return `<div class="gcard ${on ? "on" : ""}"><button class="gopen" data-lopen="${k}" aria-label="Preview ${t.name}, ${st.name}"><div class="gm s-${st.id}">${gmock(t.id)}</div></button>
    <div class="bh"><b>${t.name}</b><button class="tb sm ${on ? "gold" : ""}" data-lpick="${k}" aria-pressed="${on}" ${pid ? "" : "disabled"}>${on ? "Picked" : "Use"}</button></div><span class="w">${t.use}</span></div>`; }
function libCustomCard(c, picks) { const k = "custom:" + c.id, on = picks.has(k), img = /^image\//.test(c.type || "");
  return `<div class="gcard ${on ? "on" : ""}">${img ? `<button class="gopen" data-lopen="${esc(k)}" aria-label="Preview ${esc(c.name)}"><img class="cimg" alt="" src="${esc(blob(c.asset))}" loading="lazy"></button>` : `<video class="cimg" controls playsinline preload="none" src="${esc(blob(c.asset))}"></video>`}
    <div class="bh"><b>${esc(c.name)}</b><button class="tb sm ${on ? "gold" : ""}" data-lpick="${esc(k)}" aria-pressed="${on}" ${pid ? "" : "disabled"}>${on ? "Picked" : "Use"}</button></div>
    <span class="w">Your upload</span><div class="row"><button class="tb sm" data-ldel="${esc(c.id)}">Remove</button></div></div>`; }
function libHtml() { const g = prep.graphics || {}, st = GSTYLES.find(s => s.id === libStyle) || GSTYLES.find(s => s.id === g.style) || GSTYLES[0], picks = gpicks();
  const cur = GSTYLES.find(s => s.id === g.style), mine = libCustom.filter(c => c.style === st.id);
  return `<section class="glass pad lib"><div class="bh"><h3>Graphics library</h3><span class="w">${pid ? `${picks.size} picked for this video${cur ? " · style: " + cur.name : ""}` : "Open a project to pick graphics"}</span></div>
    <div class="lib-chips" role="toolbar" aria-label="Video style">${GSTYLES.map(s => `<button class="chip2" data-lstyle="${s.id}" aria-pressed="${s.id === st.id}">${s.name}${g.style === s.id ? " ✓" : ""}</button>`).join("")}</div>
    <div class="lib-head">${st.img ? `<img alt="${st.name} reference still" src="${esc(blob(st.img))}">` : `<div class="gm s-${st.id}">${gmock("title")}</div>`}
      <div><h3>${st.name}</h3><p class="w">${st.desc}</p><p class="w"><b style="color:var(--tx)">Best for:</b> ${st.best}</p>
      <div class="row" style="margin-top:10px"><button class="tb ${g.style === st.id ? "" : "gold"}" id="libUseStyle" ${pid && g.style !== st.id ? "" : "disabled"}>${g.style === st.id ? "This video's style" : "Use this style for this video"}</button></div></div></div>
    <div class="lib-grid">${GTYPES.map(t => libCard(st, t, picks)).join("")}${mine.map(c => libCustomCard(c, picks)).join("")}</div>
    <div class="row">${assetsApi && db ? `<label class="tb" for="libUp">Add your own ${st.name} graphic</label><input type="file" id="libUp" hidden accept="image/*,video/*">` : ""}<span class="w">Mock-ups use sample text. Claude rebuilds the ones you pick with your real lines.</span></div></section>`; }
function libTogglePick(k) { if (!pid) return; prep.graphics = prep.graphics || {}; const p = gpicks(); p.has(k) ? p.delete(k) : p.add(k); prep.graphics.picks = [...p];
  if (!prep.graphics.style && !k.startsWith("custom:")) prep.graphics.style = k.split(":")[0];
  savePrep(p.has(k) ? "Added to this video" : "Removed from this video"); }
function libOpen(k) { libModal = k; libModalRender(); }
function libModalRender() { let m = $("#libModal"); if (!libModal) { if (m) m.hidden = true; return; }
  if (!m) { m = document.createElement("div"); m.id = "libModal"; m.className = "lmodal"; $("#hub").appendChild(m);
    m.onclick = e => { if (e.target === m || e.target.closest("[data-lclose]")) { libModal = null; libModalRender(); } else if (e.target.closest("[data-mpick]")) { libTogglePick(libModal); libModalRender(); renderView(); } }; }
  const [sid, tid] = libModal.split(":"), on = gpicks().has(libModal), cu = sid === "custom" ? libCustom.find(c => c.id === tid) : null, st = GSTYLES.find(s => s.id === sid), t = GTYPES.find(x => x.id === tid);
  m.hidden = false; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
  m.innerHTML = `<div class="glass lbox">${cu ? `<img alt="" src="${esc(blob(cu.asset))}" style="width:100%;border-radius:12px">` : `<div class="gm s-${sid}">${gmock(tid)}</div>`}
    <div class="bh"><div><h3>${cu ? esc(cu.name) : t.name}</h3><span class="w">${cu ? "Your upload" : st.name + " · " + t.use}</span></div>
    <div class="row"><button class="tb ${on ? "gold" : ""}" data-mpick ${pid ? "" : "disabled"}>${on ? "Picked for this video" : "Use in this video"}</button><button class="tb" data-lclose>Close</button></div></div></div>`;
  const cl = m.querySelector("[data-lclose]"); if (cl) cl.focus(); }
document.addEventListener("keydown", e => { if (e.key === "Escape" && libModal) { libModal = null; libModalRender(); } });
function libWire(el) {
  el.querySelectorAll("[data-lstyle]").forEach(b => b.onclick = () => { libStyle = b.dataset.lstyle; try { localStorage.setItem("ese-lib-style", libStyle); } catch (e) {} renderView(); });
  el.querySelectorAll("[data-lpick]").forEach(b => b.onclick = () => { libTogglePick(b.dataset.lpick); renderView(); });
  el.querySelectorAll("[data-lopen]").forEach(b => b.onclick = () => libOpen(b.dataset.lopen));
  const us = el.querySelector("#libUseStyle"); if (us) us.onclick = () => { const st = GSTYLES.find(s => s.id === (libStyle || "premium")) || GSTYLES[0]; prep.graphics = prep.graphics || {}; prep.graphics.style = st.id; savePrep(`${st.name} is this video's style`); renderView(); };
  el.querySelectorAll("[data-ldel]").forEach(b => b.onclick = () => { const c = libCustom.find(x => x.id === b.dataset.ldel); if (!c || !db) return;
    queue(() => db.doc("library/" + c.id).delete().then(() => toast("Removed from the library"))); if (assetsApi) assetsApi.delete(c.asset).catch(() => {}); });
  const up = el.querySelector("#libUp"); if (up) up.onchange = async () => { const f = up.files[0]; up.value = ""; if (!f) return; if (f.size > 20 * 1024 * 1024) { toast(`${f.name} is over 20 MB`); return; }
    const st = GSTYLES.find(s => s.id === libStyle) || GSTYLES[0]; toast(`Uploading ${f.name}…`);
    try { const r = await assetsApi.upload(f); await queue(() => db.collection("library").add({ style: st.id, name: f.name.replace(/\.[^.]+$/, ""), asset: r.id, type: r.contentType || f.type, at: new Date().toISOString() })); toast(`Added to ${st.name}`); }
    catch (e) { toast(e && e.message ? e.message : "Upload failed"); } };
}

