// Practice data seeder: loads saved Practice data (kv.json), runs a seed file inside the app (its own perform(), so every
// record is checked like a tap), lists every task the app would now show (NEW = no video teaches it yet) and saves the data.
// Usage: node seedkv.js <in-kv.json|-> <seed.js|-> [out-kv.json]
const { chromium } = require('playwright'); const fs = require('fs');
const APP = 'https://prashantashwable-cmyk.github.io/UNLIT-GPT-HTML/AIEC-Elevator-OS.html';
const [kvf, seedf, outKv] = process.argv.slice(2); const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ locale: 'mr-IN' }); const page = await ctx.newPage();
  page.on('dialog', d => d.accept().catch(() => {})); page.on('pageerror', e => console.log('PAGEERR', e.message.slice(0, 200)));
  await page.goto(APP, { waitUntil: 'networkidle', timeout: 60000 }); await page.getByText('सराव मोड').first().waitFor({ timeout: 20000 });
  if (kvf && kvf !== '-') { const kv = JSON.parse(fs.readFileSync(kvf, 'utf8'));
    await page.evaluate(async kv => { for (const [k, v] of kv) await KV.set(k, k === 'settings' && v ? Object.assign({}, v, { mode: 'real' }) : v); }, kv);
    await page.reload({ waitUntil: 'networkidle' }); await page.getByText('सराव मोड').first().waitFor({ timeout: 20000 }); }
  await page.getByText('सराव मोड').first().click(); await sleep(2500);   // opening Practice mode loads the data into the app
  if (seedf && seedf !== '-') { const r = await page.evaluate(async src => { try { return String(await (0, eval)(src)); } catch (e) { return 'SEEDERR ' + e.stack; } }, fs.readFileSync(seedf, 'utf8')); console.log('seed:', r); }
  const res = await page.evaluate(() => {
    const all = []; try { drawMemoClear && drawMemoClear(); } catch (e) {}
    for (const P of Object.values(S.projects || {})) { try { for (const n of needs0(P)) all.push([n.k, P.id, P.stage, (n.roles || []).join('/')]); } catch (e) { all.push(['ERR', P.id, e.message]); } }
    try { for (const n of globalNeeds0(S.users.POWNER, true)) all.push([n.k, '-', '-', (n.roles || []).join('/')]); } catch (e) { all.push(['GERR', e.message]); }
    const st = {}; for (const P of Object.values(S.projects || {})) st[P.stage] = (st[P.stage] || 0) + 1;
    return { all, st, n: Object.keys(S.projects || {}).length, keys: Object.keys(S).join(',') }; });
  console.log('projects', res.n, JSON.stringify(res.st)); console.log('S keys', res.keys);
  const cov = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../coverage/coverage.json'),'utf8')).tasks; const c = {}; for (const [k, pid, stg, r] of res.all) (c[k] = c[k] || []).push(pid + ':' + stg + ':' + r);
  for (const [k, v] of Object.entries(c).sort()) console.log((cov['tk_'+k] ? (cov['tk_'+k].covered ? '   ' : 'NEW') : ' ? ')+' '+k.padEnd(22), v.length, v.slice(0, 3).join(' '));
  if (outKv) { const kv = await page.evaluate(async () => { await saveAll(); const out = []; for (const k of await KV.keys('p:')) if (k !== 'p:snap') out.push([k, await KV.get(k)]); out.push(['settings', await KV.get('settings')]); return out; });
    fs.writeFileSync(outKv, JSON.stringify(kv)); console.log('saved', kv.length); }
  await b.close(); })();
