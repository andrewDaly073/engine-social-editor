const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [name, vp] of [["desk",{width:1300,height:900}],["phone",{width:390,height:844}]]) {
    const p = await b.newPage({ viewport: vp });
    p.on('pageerror', e => errs.push(name+': '+e.message)); p.on('console', m => m.type()==='error' && !/fonts|ERR_/.test(m.text()) && errs.push(name+' console: '+m.text()));
    await p.goto('file://' + __dirname + '/look/page.html#edit-bay'); await p.waitForTimeout(800);
    await p.click('#bayDemoGo'); await p.waitForTimeout(name==="desk"?14000:9000);
    await p.click('#bayPlay'); await p.waitForTimeout(1500);
    await p.screenshot({ path: `look/${name}.png`, fullPage: name==="phone" });
    if (name==="desk") { await p.click('.clip >> nth=2'); await p.waitForTimeout(300); await p.click('#bayReplay'); await p.waitForTimeout(3000); await p.screenshot({ path: 'look/desk2.png' }); await p.click('#bayBtn'); await p.waitForTimeout(500); await p.screenshot({ path:'look/back.png'}); }
  }
  console.log(JSON.stringify(errs)); await b.close();
})();
