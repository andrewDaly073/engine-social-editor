const { chromium } = require('playwright');
const FAKE = require('fs').readFileSync(__dirname + '/look3.js','utf8').match(/const FAKE = `([\s\S]*?)`;/)[1];
(async () => {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const errs = [];
  for (const [name, vp] of [["desk",{width:1400,height:900}],["phone",{width:390,height:844}]]) {
    const p = await b.newPage({ viewport: vp, deviceScaleFactor: 1 }); await p.addInitScript(FAKE);
    p.on('pageerror', e => errs.push(name+': '+e.message)); p.on('console', m => { if (m.type()==='error') errs.push(name+' console: '+m.text()); });
    await p.goto('file://' + __dirname + '/editor/index.html'); await p.waitForTimeout(500);
    await p.fill('#npTitle', 'Demo'); await p.fill('#npLink', 'https://drive.google.com/x'); await p.click('#newProj button[type=submit]'); await p.waitForTimeout(700);
    await p.click('[data-nav="prep"]'); await p.waitForTimeout(400);
    await p.click('[data-lstyle="glass"]'); await p.waitForTimeout(300); await p.click('[data-lpick="glass:proof"]'); await p.waitForTimeout(300);
    await p.click('[data-ltab="music"]'); await p.waitForTimeout(300);
    for (const m of ["m0","m2","m4","m6","m8","m10","m12","m14"]) { await p.click(`[data-lplay="${m}"]`); await p.waitForTimeout(150); }
    await p.click('[data-apick="music:m6"]'); await p.waitForTimeout(300);
    await (await p.$('#library')).screenshot({ path: `look/m-${name}.png` });
    await p.click('[data-ltab="sfx"]'); await p.waitForTimeout(300);
    for (let i=0;i<28;i++){ await p.click(`[data-lplay="s${i}"]`); await p.waitForTimeout(40); }
    await p.click('[data-apick="sfx:s0"]'); await p.click('[data-apick="sfx:s20"]'); await p.waitForTimeout(300);
    await p.fill('#libQ', 'whoosh'); await p.waitForTimeout(200);
    await (await p.$('#library')).screenshot({ path: `look/s-${name}.png` });
    console.log(name, await p.evaluate(()=>JSON.stringify(window.__fakeDump ? window.__fakeDump() : null)).catch(()=>''));
  }
  console.log(JSON.stringify(errs)); await b.close();
})();
