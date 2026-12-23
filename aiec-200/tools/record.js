// Record screen clips of the AIEC app (aiec-200-screen-build) for the Marathi videos.
// Usage: SEGMENTS=tools/segments-ads.js [DURATIONS=voice/durations.json] node record.js <script.json> <outDir> [segmentId ...]
// Each segment: fresh browser (phone or desk view), setup steps (not recorded: demo sign-in, language, start screen), then its scenes are
// recorded with the Chrome screencast at 1080x1920 device pixels (a 480 px wide phone at 2.25x), with a gold tap ripple
// and a highlight ring. Writes <outDir>/<segment>/frames/*.jpg, frames.json, markers.json (scene start/end), focus.json.
// The browser clock is set to a working morning in Pune (Asia/Kolkata), so the demo's "due at" times read like a real day.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const APP = process.env.APP || 'https://aiec-200-screen-build.vercel.app';
const [scriptPath, outDir, ...only] = process.argv.slice(2);
const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
const scenes = Object.fromEntries(script.chapters.flatMap(c => c.scenes.map(s => [s.id, s])));
// view 'desk': the app's desktop layout at 1280x720 CSS px x1.5 = 1920x1080 frames (landscape guide); 'phone': 480 px x2.25 = 1080x1920.
// A segment's own `view` wins, else VIEW=desk|phone from the environment (default phone). k = CSS px -> frame px.
const VIEWS = { desk: { width: 1280, height: 720, dsf: 1.5, k: 1.5, mobile: false }, phone: { width: 480, height: 853, dsf: 2.25, k: 2.25, mobile: true } };
let VIEW = VIEWS[process.env.VIEW] || VIEWS.phone;
const CLOCK = process.env.CLOCK || '2026-12-04T10:05:00+05:30';
const CPS = 12.5;
const VOICE = process.env.DURATIONS ? JSON.parse(fs.readFileSync(process.env.DURATIONS, 'utf8')) : null;
const estDur = id => VOICE && VOICE[id] ? VOICE[id] + 0.5 : Math.max(3.5, scenes[id].narration.length / CPS + 0.9);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- in-page helpers: tap ripple and highlight ring in the app's own gold ----------
const HELPERS = () => {
  if (window.__vh) return;
  const st = document.createElement('style');
  st.textContent = `
  .__rip{position:fixed;z-index:2147483647;pointer-events:none;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;
    background:rgba(184,135,61,.42);border:3px solid #b8873d;animation:__r .7s ease-out forwards}
  @keyframes __r{0%{transform:scale(.3);opacity:1}100%{transform:scale(1.6);opacity:0}}
  .__hl{position:fixed;z-index:2147483646;pointer-events:none;border:3px solid #b8873d;border-radius:16px;
    box-shadow:0 0 0 9999px rgba(20,24,20,.26),0 0 16px rgba(184,135,61,.85);transition:all .35s ease}
  .__hide-dev{display:none !important}`;
  document.head.appendChild(st);
  window.__vh = {
    ripple(x, y) { const d = document.createElement('div'); d.className = '__rip'; d.style.left = x + 'px'; d.style.top = y + 'px';
      document.body.appendChild(d); setTimeout(() => d.remove(), 800); },
    el() { let d = document.querySelector('.__hl'); if (!d) { d = document.createElement('div'); d.className = '__hl'; document.body.appendChild(d); } return d; },
    place(r, pad) { Object.assign(this.el().style, { left: (r.left - pad) + 'px', top: (r.top - pad) + 'px', width: (r.width + 2 * pad) + 'px', height: (r.height + 2 * pad) + 'px' }); },
    box(r, pad = 6) { this.target = null; this.place(r, pad); },
    track(t, pad = 6) { this.target = t; this.pad = pad; this.place(t.getBoundingClientRect(), pad);
      if (!this.loop) { const f = () => { if (this.target && document.querySelector('.__hl')) this.place(this.target.getBoundingClientRect(), this.pad); requestAnimationFrame(f); }; this.loop = true; requestAnimationFrame(f); } },
    clear() { this.target = null; document.querySelectorAll('.__hl').forEach(e => e.remove()); },
  };
};
// privacy: in the Admin demo the account holder's personal name is shown as "प्रशासक" and the account's phone number as
// "90000 00000" in every recording. Both are read from the running app's Settings page at sign-in, never stored in this code.
const MASK = names => {
  window.__maskNames = Object.assign(window.__maskNames || {}, names);
  const fix = n => { for (const [a, b] of Object.entries(window.__maskNames)) if (n.nodeValue && n.nodeValue.includes(a)) n.nodeValue = n.nodeValue.split(a).join(b); };
  const walk = root => { if (root.nodeType === 3) return fix(root); const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) fix(n); };
  const start = () => { walk(document.body); if (window.__maskObs) return;
    window.__maskObs = new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(walk); } });
    window.__maskObs.observe(document.body, { subtree: true, childList: true, characterData: true }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
};
// Settings → "Developer: simulate network failures" is a test switch: hidden in every recording.
const HIDE_DEV = () => { for (const h of document.querySelectorAll('section,div')) {
  const head = h.firstElementChild ? (h.firstElementChild.textContent || '') : '';
  if (/^(Developer|डेव्हलपर|डेवलपर)$/.test(head.trim()) && (h.textContent || '').length < 260) h.classList.add('__hide-dev'); } };

async function main() {
  // headless screencast frames come at CSS size unless the scale factor is forced at launch (then 1080x1920)
  const segs = SEGMENTS.filter(s => only.length === 0 || only.includes(s.id));
  for (const seg of segs) {
    VIEW = VIEWS[seg.view] || VIEWS[process.env.VIEW] || VIEWS.phone;   // one browser per segment: the scale factor is fixed at launch
    const browser = await chromium.launch({ args: [`--force-device-scale-factor=${VIEW.dsf}`, '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
      ...(process.env.CAMERA ? [`--use-file-for-fake-video-capture=${process.env.CAMERA}`] : [])] });
    const dir = path.join(outDir, seg.id); fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(path.join(dir, 'frames'), { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: VIEW.width, height: VIEW.height }, deviceScaleFactor: VIEW.dsf, isMobile: VIEW.mobile, hasTouch: VIEW.mobile,
      locale: 'mr-IN', timezoneId: 'Asia/Kolkata', geolocation: seg.geo || { latitude: 18.5913, longitude: 73.7389 }, permissions: ['geolocation', 'camera'] });
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date(CLOCK));
    page.on('dialog', d => d.accept().catch(() => {}));
    page.setDefaultTimeout(6000);
    const A = actions(page);
    A.t0 = Date.now() / 1000;
    await page.goto(APP + (seg.start || '/login'), { waitUntil: 'networkidle', timeout: 60000 });
    await sleep(1200);
    await page.evaluate(HELPERS);
    for (const step of seg.setup || []) await step(A);
    await page.evaluate(HELPERS); await page.evaluate(HIDE_DEV); await page.evaluate(() => window.__vh.clear());
    await sleep(700);

    const cdp = await ctx.newCDPSession(page);
    const frames = [];
    cdp.on('Page.screencastFrame', async f => {
      const n = frames.length; const file = `f${String(n).padStart(5, '0')}.jpg`;
      fs.writeFileSync(path.join(dir, 'frames', file), Buffer.from(f.data, 'base64'));
      frames.push({ file, t: f.metadata.timestamp });
      cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: Math.round(VIEW.width * VIEW.dsf), maxHeight: Math.round(VIEW.height * VIEW.dsf), everyNthFrame: 1 });
    await sleep(300);
    const markers = [];
    for (const sc of seg.scenes) {
      await page.evaluate(HELPERS);
      const t0 = Date.now() / 1000, dur = estDur(sc.id); A.t0 = t0; A.scene = global.__scene = sc.id;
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
    fs.writeFileSync(path.join(dir, 'view.json'), JSON.stringify({ view: VIEW === VIEWS.desk ? 'desk' : 'phone', w: Math.round(VIEW.width * VIEW.dsf), h: Math.round(VIEW.height * VIEW.dsf) }));
    console.log(`${seg.id}: ${frames.length} frames, ${markers.length} scenes, ${(markers.at(-1).end - markers[0].start).toFixed(1)}s`);
    await ctx.close();
    await browser.close();
  }
}

// ---------- action helpers (all coordinates in CSS px; focus marks stored in frame px) ----------
function actions(page) {
  const A = {
    page, sleep, focus: [],
    mark(r) { if (r && r.height > 0) A.focus.push({ t: Date.now() / 1000, top: r.top * VIEW.k, h: r.height * VIEW.k,
      left: (r.left ?? 0) * VIEW.k, w: (r.width ?? VIEW.width) * VIEW.k }); },
    loc(t, exact = false) { return typeof t === 'string' ? page.getByText(t, { exact }).filter({ visible: true }).first()
      : (t instanceof RegExp ? page.getByText(t).filter({ visible: true }).first() : t); },
    btn(name) { return page.getByRole('button', { name, exact: typeof name === 'string' }).filter({ visible: true }).first(); },
    navLink(href) { return page.locator(`a[href="${href}"]:visible`).last(); },
    async tap(t, after = 900) {
      const l = A.loc(t); await l.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {});
      const b = await l.boundingBox({ timeout: 4000 }); A.mark({ top: b.y, height: b.height, left: b.x, width: b.width });
      await page.evaluate(([x, y]) => window.__vh.ripple(x, y), [b.x + b.width / 2, b.y + b.height / 2]);
      await sleep(320); await l.click({ timeout: 4000 }); await sleep(after);
      await page.evaluate(HELPERS); await page.evaluate(HIDE_DEV);
    },
    async type(t, text, after = 400) { const l = A.loc(t); await A.tap(l, 200); await l.pressSequentially(text, { delay: 70 }); await sleep(after); },
    async select(t, index, after = 900) { const l = A.loc(t); await A.ripple(l); await l.selectOption({ index }); await sleep(after); },
    async ripple(t) { const b = await A.loc(t).boundingBox(); A.mark({ top: b.y, height: b.height, left: b.x, width: b.width }); await page.evaluate(([x, y]) => window.__vh.ripple(x, y), [b.x + b.width / 2, b.y + b.height / 2]); await sleep(600); },
    // highlight an element, or its card (nearest wide box) when card=true
    // (card: climb to the nearest box at least minW x minH CSS px: 300x44 by default; a desktop stat tile is about 150x60)
    async hl(t, ms = 1600, { card = false, pad = 6, minW = 300, minH = 44 } = {}) {
      const l = A.loc(t); await l.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {});
      await sleep(250);
      const r = await l.evaluate((el, [card, pad, minW, minH]) => {
        if (card) { let e = el; while (e.parentElement && (e.offsetWidth < minW || e.offsetHeight < minH) && e.parentElement.tagName !== 'MAIN') e = e.parentElement; el = e; }
        window.__vh.track(el, pad); const q = el.getBoundingClientRect(); return { top: q.top, height: q.height, left: q.left, width: q.width };
      }, [card, pad, minW, minH]);
      A.mark(r); await sleep(ms);
    },
    remain(d) { return d - (Date.now() / 1000 - A.t0); },
    async spread(items, d, fn, reserve = 0.4) { const each = Math.max(0.9, (A.remain(d) - reserve) / items.length); for (const it of items) await fn(it, each * 1000).catch(e => console.log(`  spread [${A.scene}] ${String(it)}:`, e.message.split('\n')[0])); },
    async clear() { await page.evaluate(() => window.__vh.clear()); },
    async esc(after = 700) { await page.keyboard.press('Escape'); await sleep(after); },
    async scrollTo(t, block = 'center') {
      await A.loc(t).evaluate((el, block) => el.scrollIntoView({ behavior: 'smooth', block }), block); await A.settle();
      A.mark(await A.loc(t).evaluate(el => { const q = el.getBoundingClientRect(); return { top: q.top, height: q.height, left: q.left, width: q.width }; }).catch(() => null));
    },
    async scrollBy(dy, ms = 1200) { await page.evaluate(dy => window.scrollBy({ top: dy, behavior: 'smooth' }), dy); await sleep(ms); },
    async settle() { let last = -1, same = 0; for (let i = 0; i < 40 && same < 3; i++) { await sleep(100); const y = await page.evaluate(() => window.scrollY); same = (y === last) ? same + 1 : 0; last = y; } },
    async top() { await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await sleep(800); A.mark({ top: 0, height: 120 }); },
    // client-side route change (keeps the session and the chosen language; a reload would reset the language)
    async go(p, after = 1400) { await page.evaluate(p => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }, p); await sleep(after);
      await page.evaluate(() => window.scrollTo(0, 0)); await page.evaluate(HELPERS); await page.evaluate(HIDE_DEV); },
    // setup only: demo sign-in as a role, then the Marathi language from Settings
    async demoAs(role) {
      await page.locator('button', { hasText: /Try Demo|डेमो/ }).first().click(); await sleep(700);
      const names = { admin: /^(Admin|प्रशासक)$/, surveyor: /^(Surveyor|सर्वेक्षक)$/, technician: /^(Technician|तंत्रज्ञ)$/, customer: /^(Customer|ग्राहक)$/ };
      await page.getByText(names[role]).first().click(); await sleep(2200);
      await A.go('/settings', 900);
      await page.getByRole('button', { name: 'मराठी', exact: true }).click(); await sleep(700);
      if (role === 'admin') {   // account name = the line after the "नाव" label on Settings
        const lines = (await page.locator('body').innerText()).split('\n').map(x => x.trim()).filter(Boolean);
        const name = lines[lines.indexOf('नाव') + 1];
        const names = {};
        if (name && lines.indexOf('नाव') >= 0) names[name] = 'प्रशासक';
        // the account's phone number (the line after "फोन") is shown as a neutral demo number
        const phone = lines.indexOf('फोन') >= 0 ? lines[lines.indexOf('फोन') + 1] : '';
        if (/^[+\d][\d\s-]{7,}$/.test(phone || '')) names[phone] = '90000 00000';
        if (Object.keys(names).length) { await page.addInitScript(MASK, names); await page.evaluate(MASK, names); }
      }
    },
    // full page load (e.g. to show the splash again); the in-page helpers are added back
    async reload(p, after = 900) { await page.goto(new URL(p, page.url()).href, { waitUntil: 'domcontentloaded' }); await page.evaluate(HELPERS).catch(() => {});
      await sleep(after); await page.evaluate(HELPERS); await page.evaluate(HIDE_DEV); },
    async lang(label) { await A.go('/settings', 900); await page.getByRole('button', { name: label, exact: true }).click(); await sleep(700); },
  };
  return A;
}

const SEGMENTS = require(path.resolve(process.env.SEGMENTS || path.join(__dirname, 'segments-ads.js')))(APP);
main().catch(e => { console.error(e); process.exit(1); });
