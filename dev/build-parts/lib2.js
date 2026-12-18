// ═════════ music + sound-effect libraries: built-in sketch previews made live with Web Audio, plus your own uploads ═════════
const MCATS = [
  { id: "uplift", name: "Uplifting", note: "Positive, forward motion. Wins, results, intros." },
  { id: "cine", name: "Cinematic build", note: "Big, slow swell. Stories and turning points." },
  { id: "lofi", name: "Lo-fi chill", note: "Laid-back bed under talking." },
  { id: "tech", name: "Tech and AI", note: "Clean pulses. Software, AI, systems." },
  { id: "hype", name: "High energy", note: "Punchy. Hooks, montages, fast cuts." },
  { id: "emo", name: "Emotional", note: "Soft and sincere. Founder story, client wins." },
  { id: "tense", name: "Tension", note: "Problem, stakes, 'here's the mistake'." },
  { id: "amb", name: "Ambient bed", note: "Barely there. Talking-head sections." } ];
const MUSIC = [
  ["uplift", "Morning Launch", 118, 60, [[0, "M"], [7, "M"], [9, "m"], [5, "M"]], { pad: "sawtooth", drums: "four", arp: 1, bass: 1 }],
  ["uplift", "Good News", 104, 62, [[0, "M"], [5, "M"], [9, "m"], [7, "M"]], { pad: "triangle", drums: "pop", arp: 1, bass: 1 }],
  ["cine", "Wide Shot", 72, 50, [[0, "m"], [8, "M"], [3, "M"], [10, "M"]], { pad: "sawtooth", drums: "boom", swell: 1, bass: 1 }],
  ["cine", "The Turn", 80, 53, [[0, "m"], [5, "m"], [8, "M"], [7, "M"]], { pad: "sawtooth", drums: "half", swell: 1, bass: 1 }],
  ["lofi", "Desk Plant", 82, 57, [[0, "M7"], [5, "M7"], [2, "m7"], [7, "M"]], { pad: "triangle", drums: "lofi", bass: 1, soft: 1 }],
  ["lofi", "Late Edit", 76, 55, [[0, "m7"], [5, "m7"], [10, "M7"], [3, "M7"]], { pad: "sine", drums: "lofi", bass: 1, soft: 1 }],
  ["tech", "Pipeline", 112, 57, [[0, "m"], [0, "m"], [8, "M"], [10, "M"]], { pad: "square", drums: "four", arp: 2, bass: 1 }],
  ["tech", "Neural", 96, 54, [[0, "m"], [3, "M"], [10, "M"], [5, "m"]], { pad: "sine", drums: "half", arp: 2, bass: 1 }],
  ["hype", "Full Send", 140, 57, [[0, "m"], [8, "M"], [10, "M"], [7, "M"]], { pad: "sawtooth", drums: "trap", arp: 1, bass: 2 }],
  ["hype", "Hook", 128, 55, [[0, "m"], [10, "M"], [8, "M"], [10, "M"]], { pad: "sawtooth", drums: "four", arp: 1, bass: 2 }],
  ["emo", "First Client", 70, 60, [[0, "M"], [9, "m"], [5, "M"], [7, "M"]], { pad: "sine", drums: "none", arp: 3, soft: 1 }],
  ["emo", "Why We Started", 66, 57, [[0, "m"], [8, "M"], [3, "M"], [7, "M"]], { pad: "triangle", drums: "none", arp: 3, soft: 1 }],
  ["tense", "The Mistake", 90, 50, [[0, "m"], [1, "M"], [0, "m"], [1, "M"]], { pad: "sawtooth", drums: "pulse", bass: 1 }],
  ["tense", "Clock Running", 100, 52, [[0, "m"], [0, "m"], [6, "d"], [7, "M"]], { pad: "square", drums: "pulse", arp: 2, bass: 1 }],
  ["amb", "Still Room", 60, 60, [[0, "M7"], [5, "M7"]], { pad: "sine", drums: "none", soft: 1 }],
  ["amb", "Night Drive", 64, 55, [[0, "m7"], [10, "M7"]], { pad: "triangle", drums: "none", soft: 1 }]
].map(([cat, name, bpm, root, prog, o], i) => Object.assign({ id: "m" + i, cat, name, bpm, root, prog }, o));
const SCATS = [
  { id: "trans", name: "Transitions", note: "Between sections and cuts." }, { id: "pop", name: "Pops and clicks", note: "Text and graphics landing." },
  { id: "hit", name: "Hits and impacts", note: "Big moments, reveals, numbers." }, { id: "rise", name: "Risers", note: "Building into a reveal." },
  { id: "ui", name: "Typing and UI", note: "Screens, apps, notes." }, { id: "notif", name: "Notifications", note: "Messages, sales, bookings." },
  { id: "glitch", name: "Glitch and tech", note: "AI, errors, digital moments." }, { id: "funny", name: "Comedy", note: "Light moments, wrong answers." } ];
const SFX = [
  ["trans", "Whoosh", "whoosh"], ["trans", "Fast swish", "swish"], ["trans", "Reverse whoosh", "rwhoosh"], ["trans", "Swipe", "swipe"],
  ["pop", "Pop", "pop"], ["pop", "Bubble pop", "bubble"], ["pop", "Click", "click"], ["pop", "Soft tick", "tick"],
  ["hit", "Boom", "boom"], ["hit", "Punch hit", "punch"], ["hit", "Bass drop", "drop"], ["hit", "Cinematic hit", "cinehit"],
  ["rise", "Noise riser", "riser"], ["rise", "Tone riser", "triser"], ["rise", "Suck back", "suck"],
  ["ui", "Typing", "typing"], ["ui", "Camera shutter", "shutter"], ["ui", "Toggle", "toggle"],
  ["notif", "Ding", "ding"], ["notif", "Message", "msg"], ["notif", "Sale chime", "cash"], ["notif", "Success", "success"],
  ["glitch", "Glitch", "glitch"], ["glitch", "Data blips", "blips"], ["glitch", "Power down", "pdown"],
  ["funny", "Error buzz", "buzz"], ["funny", "Record scratch", "scratch"], ["funny", "Boing", "boing"]
].map(([cat, name, fx], i) => ({ id: "s" + i, cat, name, fx }));
let AC = null, NB = null, playing = null;
function ac() { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); NB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (AC.state === "suspended") AC.resume(); return AC; }
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
function tone(out, t, f, dur, o = {}) { const a = AC, osc = a.createOscillator(), g = a.createGain(), v = o.vol == null ? .2 : o.vol, at = o.at || .005, rl = o.rl || dur * .8;
  osc.type = o.type || "sine"; osc.frequency.setValueAtTime(f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || dur));
  if (o.det) osc.detune.value = o.det; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.setTargetAtTime(0.0001, t + Math.max(at, dur - rl), rl / 4);
  let n = osc; if (o.lp) { const fl = a.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = o.lp; osc.connect(fl); n = fl; } n.connect(g); g.connect(out); osc.start(t); osc.stop(t + dur + rl + .1); }
function noise(out, t, dur, o = {}) { const a = AC, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), v = o.vol == null ? .2 : o.vol;
  s.buffer = NB; s.loop = true; f.type = o.ft || "bandpass"; f.Q.value = o.q || 1; f.frequency.setValueAtTime(o.f0 || 1000, t); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.at || .005)); if (o.hold) g.gain.setValueAtTime(v, t + dur * o.hold); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + .05); }
const kick = (o, t, v = .9) => tone(o, t, 150, .35, { to: 42, glide: .12, vol: v, rl: .25 });
const snare = (o, t, v = .35) => { noise(o, t, .18, { ft: "highpass", f0: 1500, vol: v }); tone(o, t, 190, .08, { vol: v * .5, type: "triangle" }); };
const hat = (o, t, v = .12) => noise(o, t, .045, { ft: "highpass", f0: 7500, vol: v });
const CH = { M: [0, 4, 7], m: [0, 3, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], d: [0, 3, 6] };
function playMusic(out, t0, tr) { const b = 60 / tr.bpm, bar = b * 4, bars = Math.max(4, Math.min(8, Math.round(16 / bar))), pv = tr.soft ? .045 : .06;
  for (let i = 0; i < bars; i++) { const [off, q] = tr.prog[i % tr.prog.length], t = t0 + i * bar, root = tr.root + off, ns = CH[q];
    const sw = tr.swell ? Math.min(1, .35 + i / bars) : 1;
    ns.forEach(n => [-7, 7].forEach(d => tone(out, t, mf(root + n), bar, { type: tr.pad, vol: pv * sw / ns.length * 2, at: tr.swell ? bar * .6 : .25, rl: .5, det: d, lp: tr.soft ? 1100 : 2200 })));
    if (tr.bass) for (let k = 0; k < 4; k++) if (tr.bass === 2 || k % 2 === 0) tone(out, t + k * b, mf(root - 12), b * .9, { type: "sawtooth", vol: .16, lp: 380, rl: .1 });
    if (tr.arp) { const step = tr.arp === 3 ? b : b / 2, cnt = Math.round(bar / step); for (let k = 0; k < cnt; k++) tone(out, t + k * step, mf(root + 12 + ns[k % ns.length] + (tr.arp === 3 ? 12 * (k % 2) : 0)), step * (tr.arp === 3 ? 1.6 : .7), { type: tr.arp === 2 ? "square" : "triangle", vol: tr.arp === 2 ? .035 : .06, lp: 3500, rl: .15 }); }
    for (let s = 0; s < 16; s++) { const st = t + s * b / 4, d = tr.drums;
      if (d === "four") { if (s % 4 === 0) kick(out, st); if (s % 8 === 4) snare(out, st); if (s % 2 === 0) hat(out, st + (s % 4 === 2 ? 0 : 0)); }
      if (d === "pop") { if (s === 0 || s === 10) kick(out, st); if (s % 8 === 4) snare(out, st, .28); if (s % 2 === 0) hat(out, st, .08); }
      if (d === "boom") { if (s === 0) { kick(out, st, 1); noise(out, st, 1.2, { ft: "lowpass", f0: 400, vol: .25 }); } }
      if (d === "half") { if (s === 0 || s === 6) kick(out, st); if (s === 8) snare(out, st, .3); if (s % 4 === 2) hat(out, st, .07); }
      if (d === "lofi") { if (s === 0 || s === 7 || s === 10) kick(out, st + .02, .6); if (s % 8 === 4) snare(out, st + .03, .18); if (s % 2 === 0) hat(out, st + (s % 4 ? .04 : 0), .05); }
      if (d === "trap") { if (s === 0 || s === 11) kick(out, st, 1); if (s === 8) snare(out, st, .4); hat(out, st, s % 4 === 0 ? .1 : .05); if (s >= 12 && i % 2) hat(out, st + b / 8, .05); }
      if (d === "pulse") { if (s % 4 === 0) tone(out, st, 55, .25, { vol: .35, to: 40 }); if (s % 4 === 2) hat(out, st, .04); } } }
  if (tr.soft) noise(out, t0, bars * bar, { ft: "lowpass", f0: 2500, vol: .012, hold: .95 });
  return bars * bar; }
function playFx(o, t, k) { const n = noise, s = tone;
  switch (k) {
    case "whoosh": n(o, t, .7, { f0: 300, f1: 3000, q: 2, vol: .5, at: .3 }); return .8;
    case "swish": n(o, t, .25, { f0: 1500, f1: 6000, q: 3, vol: .5, at: .08 }); return .3;
    case "rwhoosh": n(o, t, .8, { f0: 4000, f1: 400, q: 2, vol: .5, at: .7 }); return .9;
    case "swipe": n(o, t, .18, { f0: 2500, f1: 900, q: 4, vol: .45, at: .03 }); return .25;
    case "pop": s(o, t, .1, 900, { to: 220, glide: .06, vol: .6 }); return .2;
    case "bubble": s(o, t, .12, 400, { to: 1400, glide: .08, vol: .45 }); return .2;
    case "click": n(o, t, .03, { ft: "highpass", f0: 3000, vol: .6 }); s(o, t, 1800, .02, { vol: .2 }); return .1;
    case "tick": s(o, t, 2600, .03, { vol: .25 }); return .1;
    case "boom": kick(o, t, 1); s(o, t, 70, 1.5, { to: 30, vol: .8, rl: 1.2 }); n(o, t, 1.2, { ft: "lowpass", f0: 600, f1: 80, vol: .4 }); return 1.6;
    case "punch": s(o, t, 180, .25, { to: 50, vol: .9 }); n(o, t, .12, { ft: "lowpass", f0: 3000, vol: .5 }); return .4;
    case "drop": s(o, t, 120, 1.6, { to: 30, glide: 1.4, vol: .8, type: "sine", rl: .4 }); return 1.7;
    case "cinehit": kick(o, t, 1); [36, 43, 48].forEach(m => s(o, t, mf(m), 2.2, { type: "sawtooth", vol: .1, lp: 900, rl: 2 })); n(o, t, 2, { ft: "lowpass", f0: 1500, f1: 100, vol: .3 }); return 2.3;
    case "riser": n(o, t, 2.4, { f0: 300, f1: 9000, q: 3, vol: .45, at: 2.3 }); return 2.5;
    case "triser": s(o, t, 2.4, 110, { to: 880, glide: 2.4, type: "sawtooth", vol: .15, lp: 2500, at: 2, rl: .1 }); return 2.6;
    case "suck": n(o, t, 1, { f0: 6000, f1: 200, q: 2, vol: .45, at: .9 }); return 1.1;
    case "typing": for (let i = 0; i < 14; i++) { const tt = t + i * .085 + Math.random() * .04; n(o, tt, .025, { ft: "bandpass", f0: 2500 + Math.random() * 1500, q: 2, vol: .5 }); } return 1.4;
    case "shutter": n(o, t, .04, { ft: "highpass", f0: 2000, vol: .6 }); n(o, t + .09, .06, { ft: "highpass", f0: 1500, vol: .5 }); return .3;
    case "toggle": s(o, t, 1200, .04, { vol: .3, type: "square", lp: 3000 }); s(o, t + .06, 1600, .04, { vol: .3, type: "square", lp: 3000 }); return .2;
    case "ding": [0, 12, 19].forEach((m, i) => s(o, t, mf(84 + m), 1.4, { vol: .18 / (i + 1), rl: 1.2 })); return 1.5;
    case "msg": s(o, t, mf(79), .15, { vol: .3 }); s(o, t + .12, mf(84), .3, { vol: .3, rl: .25 }); return .6;
    case "cash": n(o, t, .06, { ft: "highpass", f0: 4000, vol: .4 }); [88, 91, 96].forEach((m, i) => s(o, t + .05 + i * .07, mf(m), .9, { vol: .15, rl: .8 })); return 1.2;
    case "success": [72, 76, 79, 84].forEach((m, i) => s(o, t + i * .09, mf(m), .5, { vol: .2, type: "triangle", rl: .4 })); return 1;
    case "glitch": for (let i = 0; i < 9; i++) { const tt = t + i * .05; Math.random() > .5 ? s(o, tt, 100 + Math.random() * 2000, .04, { type: "square", vol: .15 }) : n(o, tt, .04, { ft: "bandpass", f0: 500 + Math.random() * 5000, vol: .5 }); } return .6;
    case "blips": for (let i = 0; i < 8; i++) s(o, t + i * .07, 1000 + Math.random() * 2500, .04, { type: "square", vol: .1, lp: 5000 }); return .7;
    case "pdown": s(o, t, 900, 1.2, { to: 40, glide: 1.1, type: "sawtooth", vol: .18, lp: 2000, rl: .2 }); return 1.3;
    case "buzz": s(o, t, 110, .5, { type: "sawtooth", vol: .2, lp: 1500, rl: .05 }); s(o, t, 116, .5, { type: "square", vol: .1, lp: 1500, rl: .05 }); return .6;
    case "scratch": n(o, t, .18, { f0: 800, f1: 3500, q: 6, vol: .6 }); n(o, t + .2, .25, { f0: 3000, f1: 400, q: 6, vol: .6 }); return .5;
    case "boing": s(o, t, 180, .7, { to: 600, glide: .12, vol: .35, type: "triangle" }); s(o, t + .12, 600, .5, { to: 300, vol: .2, type: "triangle" }); return .8; }
  return .5; }
function stopAudio() { if (!playing) return; const p = playing; playing = null; clearTimeout(p.timer); try { p.out.gain.setTargetAtTime(0, AC.currentTime, .03); setTimeout(() => p.out.disconnect(), 250); } catch (e) {} syncPlayBtns(); }
function playItem(id) { if (playing && playing.id === id) { stopAudio(); return; } stopAudio(); let a; try { a = ac(); } catch (e) { toast("Sound can't play in this browser"); return; }
  const out = a.createGain(), comp = a.createDynamicsCompressor(); out.gain.value = .9; out.connect(comp); comp.connect(a.destination); const t = a.currentTime + .05;
  const tr = MUSIC.find(m => m.id === id), fx = SFX.find(x => x.id === id), dur = tr ? playMusic(out, t, tr) : playFx(out, t, fx.fx);
  playing = { id, out, timer: setTimeout(() => { if (playing && playing.id === id) stopAudio(); }, (dur + .6) * 1000) }; syncPlayBtns(); }
function syncPlayBtns() { document.querySelectorAll("[data-lplay]").forEach(b => { const on = playing && playing.id === b.dataset.lplay; b.setAttribute("aria-pressed", on); b.textContent = on ? "■" : "▶"; b.setAttribute("aria-label", (on ? "Stop " : "Play ") + b.dataset.lname); }); }

let libTab = (() => { try { return localStorage.getItem("ese-lib-tab") || "graphics"; } catch (e) { return "graphics"; } })(), libCat = { music: "all", sfx: "all" }, libQ = "";
const LTABS = [["graphics", "Graphics"], ["music", "Music"], ["sfx", "Sound effects"]];
const picksOf = k => new Set(((prep[k] || {}).picks) || []);
function audioCard(kind, it, cats, picks) { const c = cats.find(x => x.id === it.cat), on = picks.has(it.id), q = (it.name + " " + c.name + " " + (it.bpm ? it.bpm + " bpm" : "")).toLowerCase();
  const bars = Array.from({ length: 18 }, (_, i) => 20 + Math.round(70 * Math.abs(Math.sin((i + 1) * (it.id.length + it.name.length) * .37)))).map(h => `<i style="height:${h}%"></i>`).join("");
  return `<div class="acard ${on ? "on" : ""}" data-q="${esc(q)}"><button class="pbtn" data-lplay="${it.id}" data-lname="${esc(it.name)}" aria-label="Play ${esc(it.name)}" aria-pressed="false">▶</button>
    <div class="ainfo"><b>${esc(it.name)}</b><span class="w">${c.name}${it.bpm ? ` · ${it.bpm} bpm` : ""}</span><div class="wave" aria-hidden="true">${bars}</div></div>
    <button class="tb sm ${on ? "gold" : ""}" data-apick="${kind}:${it.id}" aria-pressed="${on}" ${pid ? "" : "disabled"}>${on ? "Picked" : "Use"}</button></div>`; }
function audioCustomCard(kind, c, cats, picks) { const k = "custom:" + c.id, on = picks.has(k), cat = cats.find(x => x.id === c.style);
  return `<div class="acard ${on ? "on" : ""}" data-q="${esc((c.name + " " + (cat ? cat.name : "")).toLowerCase())}"><div class="ainfo" style="grid-column:1/3"><b>${esc(c.name)}</b><span class="w">Your upload${cat ? " · " + cat.name : ""}</span>
    <audio controls preload="none" src="${esc(blob(c.asset))}"></audio></div><div style="display:grid;gap:6px"><button class="tb sm ${on ? "gold" : ""}" data-apick="${kind}:${esc(k)}" aria-pressed="${on}" ${pid ? "" : "disabled"}>${on ? "Picked" : "Use"}</button><button class="tb sm" data-ldel="${esc(c.id)}">Remove</button></div></div>`; }
function audioLib(kind) { const cats = kind === "music" ? MCATS : SCATS, items = kind === "music" ? MUSIC : SFX, picks = picksOf(kind), cur = libCat[kind], mine = libCustom.filter(c => c.kind === kind);
  const show = cats.filter(c => cur === "all" || c.id === cur);
  return `<div class="lib-chips" role="toolbar" aria-label="Category"><button class="chip2" data-lcat="${kind}:all" aria-pressed="${cur === "all"}">All</button>${cats.map(c => { const n = items.filter(i => i.cat === c.id && picks.has(i.id)).length; return `<button class="chip2" data-lcat="${kind}:${c.id}" aria-pressed="${c.id === cur}">${c.name}${n ? ` · ${n}` : ""}</button>`; }).join("")}</div>
    ${show.map(c => { const list = items.filter(i => i.cat === c.id), own = mine.filter(m => m.style === c.id);
      return `<div class="lcat" data-lcatbox><div class="bh"><h3>${c.name}</h3><span class="w">${c.note}</span></div><div class="alist">${list.map(i => audioCard(kind, i, cats, picks)).join("")}${own.map(m => audioCustomCard(kind, m, cats, picks)).join("")}</div></div>`; }).join("")}
    <div class="row">${assetsApi && db ? `<label class="tb" for="libUpA">Add your own ${kind === "music" ? "track" : "sound"}${cur !== "all" ? " to " + cats.find(c => c.id === cur).name : ""}</label><input type="file" id="libUpA" hidden accept="audio/*" data-kind="${kind}">` : ""}
    <span class="w">${kind === "music" ? "Built-in tracks are sketches made live in your browser, to show the feel. For the final video Claude uses your uploaded tracks, or a licensed track that matches the sketch you picked." : "Built-in sounds are made live in your browser. Upload your own and they're used as-is."}</span></div>`; }
function briefHtml() { if (!pid) return ""; const g = prep.graphics || {}, st = GSTYLES.find(s => s.id === g.style), gp = [...gpicks()], mp = [...picksOf("music")], sp = [...picksOf("sfx")];
  const nm = (k, arr, all) => arr.map(id => { if (id.startsWith("custom:")) { const c = libCustom.find(x => x.id === id.slice(7)); return c ? c.name : null; } if (k === "g") { const [s, t] = id.split(":"); const T = GTYPES.find(x => x.id === t), S = GSTYLES.find(x => x.id === s); return T && S ? `${T.name}${S.id !== g.style ? " (" + S.name + ")" : ""}` : null; } const it = all.find(x => x.id === id); return it ? it.name : null; }).filter(Boolean);
  const row = (label, list, tab) => `<button class="brow" data-ltab="${tab}"><span class="w">${label}</span><b>${list.length ? esc(list.join(", ")) : "Nothing yet"}</b></button>`;
  return `<div class="brief"><div class="bh"><b>What Claude will use for this video</b><span class="w">Saved with the project</span></div>
    ${row("Style", st ? [st.name] : [], "graphics")}${row("Graphics", nm("g", gp), "graphics")}${row("Music", nm("m", mp, MUSIC), "music")}${row("Sound effects", nm("s", sp, SFX), "sfx")}</div>`; }
function libHtml() { const total = gpicks().size + picksOf("music").size + picksOf("sfx").size;
  return `<section class="glass pad lib" id="library"><div class="bh"><h3>Library</h3><span class="w">${pid ? `${total} picked for this video` : "Open a project to pick for a video"}</span></div>
    ${briefHtml()}
    <div class="ltabs" role="tablist">${LTABS.map(([k, n]) => `<button role="tab" class="ltab" data-ltab="${k}" aria-selected="${k === libTab}">${n}</button>`).join("")}
      <input id="libQ" class="lq" type="search" placeholder="Search ${LTABS.find(t => t[0] === libTab)[1].toLowerCase()}" aria-label="Search the library" value="${esc(libQ)}" autocomplete="off"></div>
    ${libTab === "graphics" ? libGraphics() : audioLib(libTab)}<p class="w" id="libNone" hidden>Nothing matches that search.</p></section>`; }
function libFilter(el) { const q = libQ.trim().toLowerCase(), cards = el.querySelectorAll(".lib [data-q]"); let n = 0;
  cards.forEach(c => { const hit = !q || c.dataset.q.includes(q); c.hidden = !hit; if (hit) n++; });
  el.querySelectorAll("[data-lcatbox]").forEach(b => b.hidden = !!q && !b.querySelector("[data-q]:not([hidden])"));
  const none = el.querySelector("#libNone"); if (none) none.hidden = !(q && cards.length && !n); }
function libWire2(el) {
  el.querySelectorAll("[data-ltab]").forEach(b => b.onclick = () => { libTab = b.dataset.ltab; libQ = ""; try { localStorage.setItem("ese-lib-tab", libTab); } catch (e) {} stopAudio(); renderView(); const L = $("#library"); if (L && b.classList.contains("brow")) L.querySelector(".ltabs").scrollIntoView({ block: "start", behavior: "smooth" }); });
  el.querySelectorAll("[data-lcat]").forEach(b => b.onclick = () => { const [k, c] = b.dataset.lcat.split(":"); libCat[k] = c; renderView(); });
  el.querySelectorAll("[data-lplay]").forEach(b => b.onclick = () => playItem(b.dataset.lplay));
  el.querySelectorAll("[data-apick]").forEach(b => b.onclick = () => { if (!pid) return; const i = b.dataset.apick.indexOf(":"), k = b.dataset.apick.slice(0, i), id = b.dataset.apick.slice(i + 1);
    prep[k] = prep[k] || {}; const p = picksOf(k); p.has(id) ? p.delete(id) : p.add(id); prep[k].picks = [...p]; savePrep(p.has(id) ? "Added to this video" : "Removed from this video"); renderView(); });
  const q = el.querySelector("#libQ"); if (q) { q.oninput = () => { libQ = q.value; libFilter(el); }; libFilter(el); }
  const up = el.querySelector("#libUpA"); if (up) up.onchange = async () => { const f = up.files[0], kind = up.dataset.kind; up.value = ""; if (!f) return; if (f.size > 20 * 1024 * 1024) { toast(`${f.name} is over 20 MB`); return; }
    const cats = kind === "music" ? MCATS : SCATS, cat = libCat[kind] !== "all" ? libCat[kind] : cats[0].id; toast(`Uploading ${f.name}…`);
    try { const r = await assetsApi.upload(f); await queue(() => db.collection("library").add({ kind, style: cat, name: f.name.replace(/\.[^.]+$/, ""), asset: r.id, type: r.contentType || f.type, at: new Date().toISOString() })); toast(`Added to ${cats.find(c => c.id === cat).name}`); }
    catch (e) { toast(e && e.message ? e.message : "Upload failed"); } };
  syncPlayBtns(); }
