const { chromium } = require('playwright');
const FAKE = require('fs').readFileSync(__dirname + '/look3.js','utf8').match(/const FAKE = `([\s\S]*?)`;/)[1];
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [name, vp] of [["desk",{width:1400,height:900}],["phone",{width:390,height:844}]]) {
    const p = await b.newPage({ viewport: vp, deviceScaleFactor: 1 }); await p.addInitScript(FAKE);
    p.on('pageerror', e => errs.push(name+': '+e.message));
    await p.goto('file://' + __dirname + '/editor/index.html'); await p.waitForTimeout(500);
    await p.fill('#npTitle', 'Demo'); await p.fill('#npLink', 'https://drive.google.com/x'); await p.click('#newProj button[type=submit]'); await p.waitForTimeout(700);
    await p.click('[data-nav="prep"]'); await p.waitForTimeout(400);
    await p.click('[data-lstyle="cinematic"]'); await p.waitForTimeout(300); await p.click('[data-lpick="cinematic:stat"]'); await p.waitForTimeout(400);
    const lib = await p.$('.lib'); await lib.screenshot({ path: `look/l-${name}-cinematic.png` });
    for (const st of ["premium","glass","whiteboard","sketch","iso"]) { await p.click(`[data-lstyle="${st}"]`); await p.waitForTimeout(300); if (name==="desk") await (await p.$('.lib-grid')).screenshot({ path: `look/l-${st}.png` }); }
    await p.click('[data-lopen="iso:steps"]'); await p.waitForTimeout(300); await p.screenshot({ path: `look/l-${name}-modal.png` }); await p.keyboard.press('Escape');
  }
  console.log(JSON.stringify(errs)); await b.close();
})();
