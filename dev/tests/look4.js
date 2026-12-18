const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const errs = []; const p = await b.newPage({ viewport:{width:1200,height:800} });
  p.on('pageerror', e => errs.push(e.message)); await p.goto('file://' + __dirname + '/look/page.html'); await p.waitForTimeout(1000);
  await p.screenshot({ path: 'look/studio.png' }); await p.goto('file://' + __dirname + '/look/page.html#music'); await p.waitForTimeout(800);
  console.log(JSON.stringify(errs)); await b.close(); })();
