const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = '/home/user/engine-social-editor';
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  if (f.endsWith('config.js')) { r.end('window.ESE_CONFIG={clientId:"test.apps.googleusercontent.com",folderName:"Engine Social Editor",pollMs:500}'); return; }
  fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; r.end(); } else { r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : 'text/html'); r.end(d); } }); }).listen(8765);
// in-memory Drive
const D = new Map(); let n = 0; const now = () => new Date(Date.now() + (n++)).toISOString();
function mk(meta, content) { const id = 'f' + (++n); D.set(id, Object.assign({ id, parents: ['root'], trashed: false, modifiedTime: now() }, meta, { content })); return D.get(id); }
async function drive(route) { const req = route.request(), u = new URL(req.url()), m = req.method(), p = u.pathname;
  const json = (o, h = {}) => route.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(o) });
  if (!/Bearer tok/.test(req.headers()['authorization'] || '') && !p.startsWith('/resumable')) return route.fulfill({ status: 401, body: '{}' });
  if (p === '/drive/v3/files' && m === 'GET') { const qs = u.searchParams.get('q'); let list = [...D.values()].filter(f => !f.trashed);
    const name = /name='([^']+)'/.exec(qs), par = /'([^']+)' in parents/.exec(qs); if (name) list = list.filter(f => f.name === name[1]); if (par) list = list.filter(f => f.parents.includes(par[1]));
    if (/mimeType='application\/vnd.google-apps.folder'/.test(qs)) list = list.filter(f => f.mimeType === 'application/vnd.google-apps.folder');
    return json({ files: list.map(f => ({ id: f.id, name: f.name, modifiedTime: f.modifiedTime })) }); }
  if (p === '/drive/v3/files' && m === 'POST') { const b = JSON.parse(req.postData()); return json({ id: mk(b).id }); }
  let mm = /^\/drive\/v3\/files\/([^/]+)$/.exec(p);
  if (mm && m === 'GET') { const f = D.get(mm[1]); return route.fulfill({ status: 200, contentType: f.mimeType || 'application/json', body: f.content || '' }); }
  if (mm && m === 'PATCH') { const f = D.get(mm[1]); Object.assign(f, JSON.parse(req.postData())); return json({ id: f.id }); }
  mm = /^\/upload\/drive\/v3\/files\/([^/]+)$/.exec(p);
  if (mm && m === 'PATCH') { const f = D.get(mm[1]); f.content = req.postData(); f.modifiedTime = now(); return json({ id: f.id, modifiedTime: f.modifiedTime }); }
  if (p === '/upload/drive/v3/files' && u.searchParams.get('uploadType') === 'multipart') { const body = req.postDataBuffer().toString(); const parts = body.split(/------\S+/).map(s => s.split('\r\n\r\n').slice(1).join('\r\n\r\n').replace(/\r\n$/, '')).filter(Boolean);
    const f = mk(JSON.parse(parts[0]), parts[1]); return json({ id: f.id, modifiedTime: f.modifiedTime }); }
  if (p === '/upload/drive/v3/files' && u.searchParams.get('uploadType') === 'resumable') { const f = mk(Object.assign(JSON.parse(req.postData()), { mimeType: req.headers()['x-upload-content-type'] })); return json({}, { Location: 'https://www.googleapis.com/resumable/' + f.id }); }
  mm = /^\/resumable\/(.+)$/.exec(p); if (mm) { const f = D.get(mm[1]); f.content = req.postDataBuffer(); return json({ id: f.id, mimeType: f.mimeType, size: String(f.content.length) }); }
  return route.fulfill({ status: 404, body: '{}' }); }
(async () => {
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1300, height: 850 } });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.route('https://accounts.google.com/gsi/client', r => r.fulfill({ contentType: 'text/javascript', body: `window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>setTimeout(()=>o.callback({access_token:'tok',expires_in:3600}),50)})}}}` }));
  await p.route('https://www.googleapis.com/**', drive);
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '' }));
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(500);
  await p.screenshot({ path: 'look/d-gate.png' });
  await p.click('#egBtn'); await p.waitForTimeout(1500);
  await p.fill('#npTitle', 'Drive test'); await p.fill('#npLink', 'https://drive.google.com/x'); await p.click('#newProj button[type=submit]'); await p.waitForTimeout(2500);
  // simulate Claude writing its own file
  const dataF = [...D.values()].find(f => f.name === 'data').id;
  const pid = JSON.parse([...D.values()].find(f => f.name === 'meta.app.json').content).current.project;
  mk({ name: `projects__${pid}__ops.claude.json`, parents: [dataF] }, JSON.stringify({ '0001': { n: 1, at: new Date().toISOString(), kind: 'cut', text: 'Cut the slow intro', why: 'Hook faster', t: 0, track: 'V1', patch: { add: [{ id: 'c1', track: 'V1', start: 0, end: 30, in: 4, label: 'A-roll' }] } } }));
  mk({ name: `requests.claude.json`, parents: [dataF] }, JSON.stringify(Object.fromEntries(Object.entries(JSON.parse([...D.values()].find(f => f.name === 'requests.app.json').content)).map(([k]) => [k, { status: 'done' }]))));
  await p.waitForTimeout(1500);
  await p.click('[data-nav="prep"]'); await p.waitForTimeout(500); await p.click('[data-lpick="premium:title"]'); await p.waitForTimeout(1500);
  await p.click('[data-nav="overview"]'); await p.waitForTimeout(500); await p.screenshot({ path: 'look/d-overview.png' });
  console.log('files:', [...D.values()].map(f => f.name).join(' | '));
  console.log('prep:', [...D.values()].find(f => f.name === 'prep.app.json')?.content?.slice(0, 160));
  console.log('ops shown:', await p.textContent('.hero-b'));
  console.log(JSON.stringify(errs)); await b.close(); srv.close();
})();
