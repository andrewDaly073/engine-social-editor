const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [name, vp] of [["desk",{width:1400,height:900}],["phone",{width:390,height:844}]]) {
    const p = await b.newPage({ viewport: vp });
    p.on('pageerror', e => errs.push(name+': '+e.message)); p.on('console', m => m.type()==='error' && !/fonts|ERR_/.test(m.text()) && errs.push(name+' console: '+m.text()));
    await p.goto('file://' + __dirname + '/look/page.html'); await p.waitForTimeout(800);
    await p.screenshot({ path: `look/h-${name}-overview.png`, fullPage: true });
    await p.click('[data-nav="edit-bay"]'); await p.waitForTimeout(500); await p.click('#bayDemoGo'); await p.waitForTimeout(12000);
    await p.screenshot({ path: `look/h-${name}-bay.png`, fullPage: name==="phone" });
    await p.click('[data-nav="prep"]'); await p.waitForTimeout(400); await p.screenshot({ path: `look/h-${name}-prep.png` });
    await p.click('[data-nav="review"]'); await p.waitForTimeout(400); await p.screenshot({ path: `look/h-${name}-review.png` });
    await p.click('[data-nav="studio"]'); await p.waitForTimeout(600); await p.screenshot({ path: `look/h-${name}-studio.png` });
    await p.click('#bayBtn'); await p.waitForTimeout(400);
  }
  console.log(JSON.stringify(errs)); await b.close();
})();
