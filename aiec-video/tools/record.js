// Record AIEC Elevator OS screen clips for the explainer video.
// Usage: node record.js <script.json> <outDir> [segmentId ...]
// Each segment: fresh browser context, setup steps (not recorded), then scenes recorded via the
// Chrome screencast (full device-pixel frames) with visible tap ripples and highlight boxes.
// Writes <outDir>/<segment>/frames/*.jpg, frames.json (timestamps) and markers.json (scene start/end).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const APP = 'https://prashantashwable-cmyk.github.io/UNLIT-GPT-HTML/AIEC-Elevator-OS.html';
const [scriptPath, outDir, ...only] = process.argv.slice(2);
const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
const scenes = Object.fromEntries(script.chapters.flatMap(c => c.scenes.map(s => [s.id, s])));
const CPS = 12.5;                                    // estimated Marathi narration speed (chars/sec)
const VOICE = process.env.DURATIONS ? JSON.parse(fs.readFileSync(process.env.DURATIONS, 'utf8')) : null; // seconds per scene
const estDur = id => VOICE && VOICE[id] ? VOICE[id] + 0.5 : Math.max(3.5, scenes[id].narration.length / CPS + 0.9);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- in-page helpers (ripple, highlight, card lookup) ----------
const HELPERS = () => {
  if (window.__vh) return;
  const st = document.createElement('style');
  st.textContent = `
  .__rip{position:fixed;z-index:2147483647;pointer-events:none;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;
    background:rgba(201,162,39,.45);border:3px solid #c9a227;animation:__r .7s ease-out forwards}
  @keyframes __r{0%{transform:scale(.3);opacity:1}100%{transform:scale(1.6);opacity:0}}
  .__hl{position:fixed;z-index:2147483646;pointer-events:none;border:4px solid #c9a227;border-radius:14px;
    box-shadow:0 0 0 9999px rgba(20,22,30,.28),0 0 18px rgba(201,162,39,.9);transition:all .35s ease}`;
  document.head.appendChild(st);
  window.__vh = {
    z() { const g = e => parseFloat(getComputedStyle(e).zoom) || 1; return g(document.documentElement) * g(document.body); },
    ripple(x, y) { const z = this.z(); const d = document.createElement('div'); d.className = '__rip'; d.style.left = (x / z) + 'px'; d.style.top = (y / z) + 'px';
      document.body.appendChild(d); setTimeout(() => d.remove(), 800); },
    el() { let d = document.querySelector('.__hl'); if (!d) { d = document.createElement('div'); d.className = '__hl'; document.body.appendChild(d); } return d; },
    place(r, pad) { const z = this.z(); Object.assign(this.el().style, { left: (r.left / z - pad) + 'px', top: (r.top / z - pad) + 'px', width: (r.width / z + 2 * pad) + 'px', height: (r.height / z + 2 * pad) + 'px' }); },
    box(r, pad = 6) { this.target = null; this.place(r, pad); },
    track(t, pad = 6) { this.target = t; this.pad = pad; this.place(t.getBoundingClientRect(), pad);
      if (!this.loop) { const f = () => { if (this.target && document.querySelector('.__hl')) this.place(this.target.getBoundingClientRect(), this.pad); requestAnimationFrame(f); }; this.loop = true; requestAnimationFrame(f); } },
    clear() { this.target = null; document.querySelectorAll('.__hl').forEach(e => e.remove()); },
  };
};

function rectOf(el) { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; }

async function main() {
  const browser = await chromium.launch();
  const segs = SEGMENTS.filter(s => only.length === 0 || only.includes(s.id));
  for (const seg of segs) {
    const dir = path.join(outDir, seg.id); fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(path.join(dir, 'frames'), { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, locale: 'mr-IN' });
    const page = await ctx.newPage();
    page.on('dialog', d => d.accept().catch(() => {}));
    page.setDefaultTimeout(5000);
    const A = actions(page);
    A.t0 = Date.now() / 1000;
    await page.goto(APP, { waitUntil: 'networkidle', timeout: 60000 });
    await sleep(1200);
    await page.evaluate(HELPERS);
    for (const step of seg.setup || []) await step(A);
    await page.evaluate(HELPERS); await page.evaluate(() => window.__vh.clear());
    await sleep(600);

    // start screencast
    const cdp = await ctx.newCDPSession(page);
    const frames = [];
    cdp.on('Page.screencastFrame', async f => {
      const n = frames.length; const file = `f${String(n).padStart(5, '0')}.jpg`;
      fs.writeFileSync(path.join(dir, 'frames', file), Buffer.from(f.data, 'base64'));
      frames.push({ file, t: f.metadata.timestamp });
      cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 860, maxHeight: 1864, everyNthFrame: 1 });
    await sleep(300);
    const markers = [];
    for (const sc of seg.scenes) {
      await page.evaluate(HELPERS);
      const t0 = Date.now() / 1000, dur = estDur(sc.id); A.t0 = t0;
      try { await sc.run(A, dur); } catch (e) { console.log(`[${seg.id}/${sc.id}] action error: ${e.message.split('\n')[0]}`); }
      const left = dur - (Date.now() / 1000 - t0);
      if (left > 0) await sleep(left * 1000);
      markers.push({ id: sc.id, start: t0, end: Date.now() / 1000, est: dur });
    }
    await page.evaluate(() => window.__vh && window.__vh.clear());
    await sleep(400);
    await cdp.send('Page.stopScreencast');
    await sleep(300);
    fs.writeFileSync(path.join(dir, 'frames.json'), JSON.stringify(frames));
    fs.writeFileSync(path.join(dir, 'markers.json'), JSON.stringify(markers, null, 1));
    fs.writeFileSync(path.join(dir, 'focus.json'), JSON.stringify(A.focus));
    console.log(`${seg.id}: ${frames.length} frames, ${markers.length} scenes, ${(markers.at(-1).end - markers[0].start).toFixed(1)}s`);
    await ctx.close();
  }
  await browser.close();
}

// ---------- action helpers ----------
function actions(page) {
  const A = {
    page, sleep, focus: [],
    mark(r) { if (r && r.height > 0) A.focus.push({ t: Date.now() / 1000, top: r.top * 2, h: r.height * 2 }); }, // device px
    loc(t, exact = false) { return typeof t === 'string' ? page.getByText(t, { exact }).filter({ visible: true }).first() : t; },
    bt(text) { return page.locator('button').filter({ hasText: text }).first(); },
    btn(name) { return page.getByRole('button', { name, exact: typeof name === 'string' }).first(); },
    async tap(t, after = 900) {
      const l = A.loc(t); await l.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {});
      const b = await l.boundingBox({ timeout: 4000 }); A.mark({ top: b.y, height: b.height });
      await page.evaluate(([x, y]) => window.__vh.ripple(x, y), [b.x + b.width / 2, b.y + b.height / 2]);
      await sleep(320); await l.click({ timeout: 4000 }); await sleep(after);
      await page.evaluate(HELPERS);
    },
    async ripple(t) { const b = await A.loc(t).boundingBox(); A.mark({ top: b.y, height: b.height }); await page.evaluate(([x, y]) => window.__vh.ripple(x, y), [b.x + b.width / 2, b.y + b.height / 2]); await sleep(700); },
    // highlight an element, or its surrounding card when card=true
    async hl(t, ms = 1600, { card = false, pad = 6 } = {}) {
      const l = A.loc(t); await l.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {});
      const r = await l.evaluate((el, [card, pad]) => {
        if (card) { const c = el.closest('button,a,[role=button],[data-a]'); if (c && c.offsetWidth >= 280) el = c; else { let e = el; while (e.parentElement && (e.offsetWidth < 330 || e.offsetHeight < 60)) e = e.parentElement; el = e; } }
        window.__vh.track(el, pad); const q = el.getBoundingClientRect(); return { top: q.top, height: q.height };
      }, [card, pad]);
      A.mark(r); await sleep(ms);
    },
    async hlSel(sel, ms = 1600, pad = 6) { A.mark(await page.locator(sel).first().evaluate((el, pad) => { window.__vh.track(el, pad); const q = el.getBoundingClientRect(); return { top: q.top, height: q.height }; }, pad)); await sleep(ms); },
    async hlRect(r, ms = 1600, pad = 6) { A.mark(r); await page.evaluate(([r, pad]) => window.__vh.box(r, pad), [r, pad]); await sleep(ms); },
    remain(d) { return d - (Date.now() / 1000 - A.t0); },
    async spread(items, d, fn, reserve = 0.4) { const each = Math.max(0.9, (A.remain(d) - reserve) / items.length); for (const it of items) await fn(it, each * 1000).catch(() => {}); },
    async clear() { await page.evaluate(() => window.__vh.clear()); },
    async scrollTo(t, block = 'center') {
      await A.loc(t).evaluate((el, block) => el.scrollIntoView({ behavior: 'smooth', block }), block); await A.settle();
      A.mark(await A.loc(t).evaluate(el => { const q = el.getBoundingClientRect(); return { top: q.top, height: q.height }; }).catch(() => null));
    },
    async scrollBy(dy, ms = 1200) { await page.evaluate(dy => window.scrollBy({ top: dy, behavior: 'smooth' }), dy); await sleep(ms); },
    async settle() { let last = -1, same = 0; for (let i = 0; i < 40 && same < 3; i++) { await sleep(100); const y = await page.evaluate(() => window.scrollY); same = (y === last) ? same + 1 : 0; last = y; } },
    async top() { await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await sleep(900); A.mark({ top: 0, height: 120 }); },
    async pin() { for (let i = 0; i < 4; i++) await A.tap(A.btn('1'), 350); await A.btn('✓').click({ timeout: 1200 }).catch(() => {}); await sleep(1500); },
    async optional(name) { await A.btn(name).click({ timeout: 2000 }).catch(() => {}); await sleep(900); },
    // practice login without recording (setup)
    async loginAs(who) {
      await page.getByText('सराव मोड').first().click(); await sleep(1200);
      await page.getByText(who).first().click(); await sleep(1000);
      for (let i = 0; i < 4; i++) await A.btn('1').click(); await A.btn('✓').click({ timeout: 1200 }).catch(() => {}); await sleep(1500);
      await A.optional(/मला मान्य आहे/); await A.optional(/वगळा/); await A.optional(/समजले/);
    },
    // element rect helpers evaluated in-page
    async rectOfRow(t) { // the full-width row/bar that contains element t
      return A.loc(t).evaluate(el => { let e = el; while (e.parentElement && e.offsetWidth < 400) e = e.parentElement; const q = e.getBoundingClientRect(); return { left: q.left, top: q.top, width: q.width, height: q.height }; });
    },
    async rectOfFixed(re) {
      return page.evaluate(src => { const rx = new RegExp(src); const el = [...document.querySelectorAll('button,div,a')].find(e => getComputedStyle(e).position === 'fixed' && rx.test(e.innerText || '') && e.offsetWidth < 140 && e.offsetWidth > 20);
        if (!el) return null; const q = el.getBoundingClientRect(); return { left: q.left, top: q.top, width: q.width, height: q.height }; }, re.source);
    },
  };
  return A;
}

// ---------- segments and scenes ----------
const SEGMENTS = [
  // Chapter 0 (trailer): short separate shots
  { id: 'c0a', scenes: [{ id: 'c0s1', run: async (A) => { await A.sleep(800); await A.hl('ALL INDIA ELEVATORS COMPANY', 0, { pad: 10 }); } }] },
  { id: 'c0b', setup: [A => A.loginAs('Priya Kulkarni'), A => A.tap(A.page.locator('nav.nav button[data-v="projects"]'), 1200)],
    scenes: [{ id: 'c0s2', run: async (A, d) => { await A.sleep(700); for (let i = 0; i < 5; i++) await A.scrollBy(260, (d * 1000 - 1500) / 6); } }] },
  { id: 'c0c', setup: [A => A.page.getByText('सराव मोड').first().click(), A => A.sleep(1200)],
    scenes: [{ id: 'c0s3', run: async (A, d) => { await A.sleep(600); for (let i = 0; i < 4; i++) await A.scrollBy(200, (d * 1000 - 1200) / 5); } }] },
  { id: 'c0d', scenes: [{ id: 'c0s4', run: async (A) => {
      await A.tap(A.btn('हिंदी'), 900); await A.tap(A.btn('English'), 900); await A.tap(A.btn('मराठी'), 900);
      await A.hl(A.bt('🔊'), 0, { pad: 8 }); } }] },
  { id: 'c0e', setup: [A => A.loginAs('Mrs. Kale')],
    scenes: [{ id: 'c0s5', run: async (A) => { await A.sleep(600); await A.hl('AIEC-P002', 3000, { card: true }); await A.scrollBy(380, 1500); } }] },

  // Chapter 1: one continuous take from the landing page
  { id: 'c1', scenes: [
    { id: 'c1s1', run: async (A) => { await A.sleep(1500); await A.hl('ALL INDIA ELEVATORS COMPANY', 3000, { pad: 10 }); await A.clear(); } },
    { id: 'c1s2', run: async (A) => { await A.hlRect(await A.rectOfRow(A.btn('मराठी')), 1600); await A.clear();
        await A.tap(A.btn('हिंदी'), 1400); await A.tap(A.btn('English'), 1400); await A.tap(A.btn('मराठी'), 1200); } },
    { id: 'c1s3', run: async (A) => { await A.hl(A.bt('🔊'), 1800, { pad: 8 }); await A.ripple(A.bt('🔊')); await A.hl(A.bt('🔊'), 0, { pad: 8 }); } },
    { id: 'c1s4', run: async (A, d) => { await A.clear(); await A.hl('एक दरवाजा निवडा', 1800, { pad: 8 });
        await A.spread(['ग्राहक किंवा बिल्डर', 'आमच्यासोबत जोडा', 'कर्मचारी लॉगिन'], d, (t, ms) => A.hl(t, ms, { card: true })); await A.clear(); } },
    { id: 'c1s5', run: async (A, d) => { await A.tap('ग्राहक किंवा बिल्डर', 1500);
        await A.spread(['नवीन चौकशी', '4 प्रश्नांत अंदाजे किंमत', 'माझ्याकडे ऑफिसचा लॉगिन कोड आहे'], d, (t, ms) => A.hl(t, ms, { card: true })); await A.clear(); } },
    { id: 'c1s6', run: async (A, d) => { await A.tap(A.bt('←'), 1100); await A.tap('आमच्यासोबत जोडा', 1500);
        await A.hlRect(await A.page.evaluate(() => { const m = document.querySelector('main') || document.body; const q = m.getBoundingClientRect(); return { left: q.left + 8, top: 120, width: q.width - 16, height: 560 }; }), 0); } },
    { id: 'c1s7', run: async (A, d) => { await A.clear(); await A.tap(A.bt('←'), 1100); await A.tap('कर्मचारी लॉगिन', 1500);
        await A.spread(['माझ्याकडे ऑफिसचा लॉगिन कोड आहे', 'ऑफिसकडून आलेली माझी फाइल उघडा'], d, (t, ms) => A.hl(t, ms, { card: true })); await A.clear(); } },
    { id: 'c1s8', run: async (A, d) => { await A.tap(A.bt('←'), 1100);
        await A.spread(['नवीन कंपनी सुरू करा', 'बॅकअपमधून कंपनी परत आणा', 'शेअर करा', 'सराव मोड', 'फाइल उघडा', 'हे कसे काम करते'], d, (t, ms) => A.hl(t, ms, { pad: 5 })); await A.clear(); } },
    { id: 'c1s9', run: async (A, d) => { await A.tap('हे कसे काम करते', 1200); const gap = (d * 1000 - 2500) / 4;
        for (let i = 0; i < 3; i++) { await A.sleep(gap - 1200); await A.tap(A.btn(/पुढे/), 900); } await A.sleep(gap - 900);
        await A.optional(/पुढे|समजले|सुरू/); } },
    { id: 'c1s10', run: async (A, d) => {
        if (!(await A.page.getByText('नवीन कंपनी सुरू करा').first().isVisible().catch(() => false))) { await A.page.goto(APP, { waitUntil: 'networkidle' }); await A.sleep(1000); await A.page.evaluate(HELPERS); }
        await A.tap('नवीन कंपनी सुरू करा', 1500); await A.spread(['ॲप इन्स्टॉल करा', 'ब्राउझरमध्ये सुरू ठेवा'], d, (t, ms) => A.hl(t, ms, { card: true })); await A.clear(); } },
  ] },

  // Chapter 2: practice mode
  { id: 'c2', scenes: [
    { id: 'c2s1', run: async (A, d) => { await A.tap('सराव मोड', 1500); await A.scrollBy(500, 2200); await A.scrollBy(500, 2200); await A.top(); } },
    { id: 'c2s2', run: async (A) => { await A.hl('येथे काहीही खरे नाही', 3500, { pad: 4 }); await A.clear();
        await A.scrollTo('प्रत्येक PIN 1111 आहे'); await A.hl('प्रत्येक PIN 1111 आहे', 3500, { card: true }); await A.clear(); await A.top(); } },
    { id: 'c2s3', run: async (A) => { await A.tap('Ganesh Kale', 1800); await A.pin(); } },
    { id: 'c2s4', run: async (A) => { await A.hl('गोपनीयता सूचना', 4500, { card: true }); await A.clear(); await A.hl(A.btn(/मला मान्य आहे/), 2000); await A.clear(); await A.tap(A.btn(/मला मान्य आहे/), 1500); } },
    { id: 'c2s5', run: async (A, d) => { const gap = (d * 1000 - 1000) / 3;
        for (let i = 0; i < 2; i++) { await A.sleep(gap - 1300); await A.tap(A.btn(/पुढे/), 900).catch(() => {}); }
        await A.sleep(gap - 1300); await A.tap(A.btn(/समजले/), 900).catch(() => {}); } },
  ] },
  { id: 'c2b', setup: [A => A.page.getByText('सराव मोड').first().click(), A => A.sleep(1200), A => A.scrollTo('सराव बंद करा')],
    scenes: [{ id: 'c2s6', run: async (A) => { await A.sleep(500); await A.hl('सराव बंद करा', 0, { card: true }); } }] },

  // Chapter 3: the shared home screen (technician)
  { id: 'c3', setup: [A => A.loginAs('Ganesh Kale'), A => A.top()], scenes: [
    { id: 'c3s1', run: async (A) => { await A.sleep(800); await A.hl('नमस्कार, Ganesh Kale', 0, { card: true }).catch(async () => A.hl('Ganesh Kale', 0, { card: true })); } },
    { id: 'c3s2', run: async (A, d) => { await A.clear(); await A.hlSel('header.top', 2200, 2);
        await A.spread(['🔊', '❓', /^(म|EN|हि)$/, '🔔', '🚪'].map(t => A.page.locator('header.top button').filter({ hasText: t }).first()), d, (l, ms) => A.hl(l, ms, { pad: 4 })); await A.clear(); } },
    { id: 'c3s3', run: async (A) => { await A.scrollTo('आजचे नियोजन', 'start'); await A.scrollBy(-90, 600); await A.hl('आजचे नियोजन', 0, { card: true }); } },
    { id: 'c3s4', run: async (A) => { await A.clear(); await A.scrollTo('माझे पुढचे काम सुरू करा'); await A.hl(A.btn(/माझे पुढचे काम सुरू करा/), 2500, { pad: 8 }); await A.ripple(A.btn(/माझे पुढचे काम सुरू करा/)); } },
    { id: 'c3s5', run: async (A) => { await A.clear(); await A.scrollTo('माझा दिवस'); await A.hl('माझा दिवस', 0, { card: true }); } },
    { id: 'c3s6', run: async (A) => { await A.clear(); await A.scrollTo('नकाशावर माझे काम', 'start'); await A.scrollBy(-80, 600); await A.hl('नकाशावर माझे काम', 0, { card: true }); } },
    { id: 'c3s7', run: async (A) => { await A.clear(); await A.scrollTo('बाहेर काम करता?'); await A.hl('बाहेर काम करता?', 0, { card: true }); } },
    { id: 'c3s8', run: async (A, d) => { await A.clear(); await A.hlSel('nav.nav', 2200, 2);
        const items = await A.page.locator('nav.nav button').all();
        await A.spread(items, d, (l, ms) => A.hl(l, ms, { pad: 2 })); await A.clear(); } },
    { id: 'c3s9', run: async (A) => { await A.hlSel('#sosBtn', 0, 8); } },
    { id: 'c3s10', run: async (A) => { await A.clear(); await A.top(); } },
  ] },
];

main().catch(e => { console.error(e); process.exit(1); });
