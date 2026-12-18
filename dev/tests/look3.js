const { chromium } = require('playwright');
const FAKE = `(() => { const store = new Map(), subs = [];
  const notify = () => subs.forEach(f => f());
  const docObj = p => ({ get exists() { return store.has(p); }, data: () => store.get(p), id: p.split('/').pop() });
  const doc = p => ({ set: async d => { store.set(p, JSON.parse(JSON.stringify(d))); setTimeout(notify); }, update: async d => { store.set(p, Object.assign({}, store.get(p), d)); setTimeout(notify); },
    onSnapshot: (cb) => { const f = () => cb(docObj(p)); subs.push(f); setTimeout(f); return () => {}; } });
  const col = (p, filt) => ({ where: (k, op, v) => col(p, d => d[k] === v), doc: id => doc(p + '/' + id),
    add: async d => { const id = Math.random().toString(36).slice(2); store.set(p + '/' + id, d); setTimeout(notify); return { id }; },
    onSnapshot: cb => { const f = () => { const docs = [...store.keys()].filter(k => k.startsWith(p + '/') && k.split('/').length === p.split('/').length + 1).map(docObj).filter(d => !filt || filt(d.data())); cb({ docs }); }; subs.push(f); setTimeout(f); return () => {}; } });
  window.__store = store;
  window.claude = { use: async n => n === 'db' ? { doc, collection: col } : null }; })();`;
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [name, vp] of [["desk",{width:1400,height:900}],["phone",{width:390,height:844}]]) {
    const p = await b.newPage({ viewport: vp }); await p.addInitScript(FAKE);
    p.on('pageerror', e => errs.push(name+': '+e.message)); p.on('console', m => m.type()==='error' && !/fonts|ERR_/.test(m.text()) && errs.push(name+' console: '+m.text()));
    await p.goto('file://' + __dirname + '/editor/index.html'); await p.waitForTimeout(600);
    await p.screenshot({ path: `look/e-${name}-empty.png` });
    await p.fill('#npTitle', 'Scale client acquisition'); await p.fill('#npLink', 'https://drive.google.com/x'); await p.click('#newProj button[type=submit]'); await p.waitForTimeout(800);
    await p.evaluate(() => { const s = window.__store; });
    await p.screenshot({ path: `look/e-${name}-overview.png`, fullPage: true });
    await p.click('[data-nav="prep"]'); await p.waitForTimeout(300); await p.fill('#hubScript', 'Hook line here'); await p.click('#hubPrepSave'); await p.waitForTimeout(500);
    await p.click('[data-nav="edit-bay"]'); await p.waitForTimeout(400); await p.fill('#bayNote','cut this pause'); await p.click('#baySend'); await p.waitForTimeout(400);
    await p.click('#bayDemoGo'); await p.waitForTimeout(10000); await p.screenshot({ path: `look/e-${name}-bay.png` });
    await p.click('[data-nav="review"]'); await p.waitForTimeout(400); await p.screenshot({ path: `look/e-${name}-review.png` });
    await p.click('[data-nav="overview"]'); await p.waitForTimeout(400); await p.screenshot({ path: `look/e-${name}-overview2.png`, fullPage: true });
    if (name==="desk") console.log(JSON.stringify([...(await p.evaluate(() => [...window.__store.keys()]))]));
  }
  console.log(JSON.stringify(errs)); await b.close();
})();
