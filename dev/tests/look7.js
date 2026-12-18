const { chromium } = require('playwright');
const FAKE = require('fs').readFileSync(__dirname + '/look3.js','utf8').match(/const FAKE = `([\s\S]*?)`;/)[1];
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [name, vp] of [["desk",{width:1400,height:900}],["phone",{width:390,height:844}]]) {
    const p = await b.newPage({ viewport: vp, deviceScaleFactor: 1 }); await p.addInitScript(FAKE);
    p.on('pageerror', e => errs.push(name+': '+e.message));
    await p.goto('file://' + __dirname + '/editor/index.html'); await p.waitForTimeout(500);
    await p.fill('#npTitle', 'Demo'); await p.fill('#npLink', 'https://drive.google.com/x'); await p.click('#newProj button[type=submit]'); await p.waitForTimeout(700);
    await p.click('[data-nav="review"]'); await p.waitForTimeout(400);
    await p.click('#qcRun'); await p.waitForTimeout(300);
    await p.click('[data-qcm="hook"]'); await p.click('[data-qcm="cta"]'); await p.waitForTimeout(300);
    // simulate Claude writing a report
    await p.evaluate(async () => { const db = await window.claude.use('db'); const pid = await new Promise(r => db.doc('meta/current').onSnapshot(x => r(x.data().project))); 
      await db.doc(`projects/${pid}/qc/report`).set({ state: 'done', at: new Date().toISOString(), items: [
        { area: 'hook', level: 'warn', t: 4, text: 'First line takes 6 seconds to get to the point', fix: 'Start on "Most agencies get this wrong"' },
        { area: 'audio', level: 'fail', t: 72.5, text: 'Music is louder than your voice for 8 seconds', fix: 'Duck music by 6 dB' },
        { area: 'captions', level: 'fail', t: 131, text: 'Caption says "there" instead of "their"' },
        { area: 'graphics', level: 'pass', text: 'All 5 graphics are in Glass UI style' },
        { area: 'tech', level: 'pass', text: '1080p, no black frames' } ] }); });
    await p.waitForTimeout(500);
    await p.click('[data-qcfix="1"]'); await p.waitForTimeout(400);
    await (await p.$('#qc')).screenshot({ path: `look/qc-${name}.png` });
    await p.click('[data-nav="overview"]'); await p.waitForTimeout(300);
    if (name === 'desk') await (await p.$('.stages')).screenshot({ path: `look/qc-stages.png` });
    const reqs = await p.evaluate(async () => { const db = await window.claude.use('db'); return new Promise(r => db.collection('requests').onSnapshot(s => r(s.docs.map(d => d.data().kind)))); });
    console.log(name, reqs.join(','));
  }
  console.log(JSON.stringify(errs)); await b.close();
})();
