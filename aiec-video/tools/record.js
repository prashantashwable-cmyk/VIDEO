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
// FULL=1: native 1080x1920 capture (viewport 1080x1920 at 1x, app zoomed 2.25x = a 480 px wide phone, larger text);
// otherwise the original 430x932 phone viewport.
const FULL = !!process.env.FULL;
const VIEW = FULL ? { width: 1080, height: 1920, dsf: 1, zoom: 2.25, k: 1 } : { width: 430, height: 932, dsf: 2, zoom: null, k: 2 };
const CPS = 12.5;                                    // estimated Marathi narration speed (chars/sec)
const VOICE = process.env.DURATIONS ? JSON.parse(fs.readFileSync(process.env.DURATIONS, 'utf8')) : null; // seconds per scene
const estDur = id => VOICE && VOICE[id] ? VOICE[id] + 0.5 : Math.max(3.5, scenes[id].narration.length / CPS + 0.9);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- in-page helpers (ripple, highlight, card lookup) ----------
const HELPERS = () => {
  // privacy: the Head Quarter's personal name (shown only on their own Me page) is displayed as "HEAD QUARTER"
  // in recordings (Me page shows realName, or the app's built-in owner name). Read from the running app, never stored here.
  if (!window.__mask) {
    const fix = () => { try {
      const me = typeof App !== 'undefined' && App.me; if (!me || me.role !== 'owner') return;
      const real = me.realName || (typeof APP_OWNER !== 'undefined' ? APP_OWNER : '');
      if (!real || 'HEAD QUARTER'.includes(real) || real.length < 3) return;   // loop guard
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) if (n.nodeValue.includes(real)) n.nodeValue = n.nodeValue.split(real).join('HEAD QUARTER');
    } catch (e) {} };
    window.__mask = new MutationObserver(fix); window.__mask.observe(document.body, { childList: true, subtree: true, characterData: true }); fix();
  }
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
    const ctx = await browser.newContext({ viewport: { width: VIEW.width, height: VIEW.height }, deviceScaleFactor: VIEW.dsf, locale: 'mr-IN' });
    if (VIEW.zoom) await ctx.addInitScript(z => { const add = () => { if (document.getElementById('__z')) return; const st = document.createElement('style'); st.id = '__z';
      st.textContent = `html{zoom:${z} !important}`; (document.head || document.documentElement).appendChild(st); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add(); }, VIEW.zoom);
    const page = await ctx.newPage();
    page.on('dialog', d => d.accept().catch(() => {}));
    page.setDefaultTimeout(5000);
    const A = actions(page);
    A.t0 = Date.now() / 1000;
    await page.goto(APP, { waitUntil: 'networkidle', timeout: 60000 });
    await page.getByText('सराव मोड').first().waitFor({ timeout: 20000 }).catch(() => {}); // past the splash screen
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
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: FULL ? 1080 : 860, maxHeight: FULL ? 1920 : 1864, everyNthFrame: 1 });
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
    mark(r) { if (r && r.height > 0) A.focus.push({ t: Date.now() / 1000, top: r.top * VIEW.k, h: r.height * VIEW.k }); }, // frame px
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

// ---------- segments and scenes (module chosen by SEGMENTS env, default: training chapters 0–3) ----------
const SEGMENTS = require(path.resolve(process.env.SEGMENTS || path.join(__dirname, 'segments-ch00-03.js')))(APP, HELPERS);

main().catch(e => { console.error(e); process.exit(1); });
