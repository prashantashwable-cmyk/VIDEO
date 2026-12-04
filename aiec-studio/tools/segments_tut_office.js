// Scenes for the office series (Master Admin, desktop 16:9), script/tut-office-NN.json. Used by record_fs.js with FRAME=desk.
// Episode 1 (o1): start screen on a computer -> Master Admin -> sidebar menu, language, account -> KPI cockpit: period,
// six numbers, a ledger list, funnel-to-cash, bottleneck, captured leads -> Customer Portal (what the customer sees) ->
// Project Status Tracker (stages, photo proof, next stages) -> back to the dashboard.
// Left alone on purpose: the Gemini "Grounded Location Search" box (no AI features in the videos), the "+ लीड्स" button,
// "Call …" buttons and "Pay Now Online" (no calls or payments), and stage 1's "View Highlights" (its photo is a broken link).
const P = { pad: 6 };
const K = (minW = 120, minH = 100) => ({ card: true, minW, minH });   // a box (KPI card, insight card, stage card …)
const FX = (pad = 4) => ({ pad, block: 'none' });                       // fixed sidebar parts: ring them where they are
const sel = n => ({ sel: `[data-vh=${n}]` });
const side = t => ({ sel: 'aside button', text: t });                    // a page in the sidebar menu

// run a mixed list over the scene: ['h', q, opts] highlight, ['t', q, after, opts] tap, [fn] custom
const steps = (A, d, list) => A.spread(list, d, async ([k, q, o, o2]) => {
  if (k === 'h') return A.hl(q, 1, o || {});
  if (k === 't') { await A.clear(); return A.tap(q, o || 900, o2 || {}); }
  return k(A);
});

// tag parts of the desktop layout that have no unique text: sidebar menu (scrolls), language box, account, log out,
// the dashboard's refresh button, and an open side drawer (ledger list)
const tag = A => A.page.evaluate(() => {
  document.querySelectorAll('[data-vh]').forEach(e => e.removeAttribute('data-vh'));
  const a = document.querySelector('aside');
  if (a) {
    const sc = [...a.querySelectorAll('*')].find(x => /(auto|scroll)/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 4);
    if (sc) sc.dataset.vh = 'menu';
    const en = [...a.querySelectorAll('button')].find(b => (b.innerText || '').trim() === 'EN');
    if (en) { let box = en.parentElement; if (box.parentElement && /Language/.test(box.parentElement.innerText || '')) box = box.parentElement; box.dataset.vh = 'langs'; }
    const img = a.querySelector('img');   // the account row: portrait (shown as an AIEC icon) + name + role
    for (let x = img && img.parentElement; x && x !== a; x = x.parentElement) if (/ADMIN/.test(x.innerText || '') && x.offsetHeight < 120) { x.dataset.vh = 'acct'; break; }
    const lo = [...a.querySelectorAll('button')].find(b => /Log Out/i.test(b.innerText || '')); if (lo) lo.dataset.vh = 'logout';
  }
  const m = document.querySelector('main');
  if (m) { const r = [...m.querySelectorAll('button')].find(b => !(b.innerText || '').trim() && b.getBoundingClientRect().top < 200 && b.getBoundingClientRect().width > 0); if (r) r.dataset.vh = 'refresh'; }
  // a side drawer: a full-screen fixed overlay holding a narrower panel
  const ov = [...document.querySelectorAll('div')].filter(e => getComputedStyle(e).position === 'fixed' && /बंद करा/.test(e.innerText || '')).pop();
  if (ov) { const pn = [...ov.querySelectorAll('div')].find(x => { const w = x.getBoundingClientRect().width; return w > 200 && w < 800; }); (pn || ov).dataset.vh = 'drawer'; }
});
const toTop = A => A.page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
// scroll a panel slowly (eased) so viewers can read what passes by
const slow = (A, q, to, ms) => A.page.evaluate(([q, to, ms]) => new Promise(res => {
  const el = document.querySelector(q); if (!el) return res();
  const y0 = el.scrollTop, y1 = to === 'end' ? el.scrollHeight - el.clientHeight : to, t0 = performance.now();
  const f = now => { const k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; el.scrollTop = y0 + (y1 - y0) * e; if (k < 1) requestAnimationFrame(f); else res(); };
  requestAnimationFrame(f);
}), [q, to, ms]);
const page = (t, after = 1600) => [A => A.clear().then(() => A.tap(side(t), after)).then(() => toTop(A)).then(() => A.sleep(300)).then(() => tag(A))];
const IN = (rx, box = 'drawer') => ({ rx, sel: `[data-vh=${box}] *` });   // a text inside a tagged box only

module.exports = () => [
  { id: 'o1', scenes: [
    // start screen on a computer (Marathi already chosen)
    { id: 'o1a', run: async (A, d) => { await A.sleep(1200);
      await steps(A, d, [['h', 'ऑल इंडिया एलिव्हेटर्स', P], ['h', { rx: '^भाषा / Language' }, K(400, 60)], ['h', { rx: '^डेमो मोड$' }, P]]); } },
    { id: 'o1b', run: async (A, d) => {
      await steps(A, d, [['h', { rx: '^मराठी$', sel: 'button' }, P], ['h', { rx: '^एग्रीगेटर सँडबॉक्स' }, P], ['h', 'मास्टर ॲडमिन कंट्रोल', K(420, 50)],
        ['t', 'मास्टर ॲडमिन कंट्रोल', 1800, K(420, 50)], [A => toTop(A).then(() => tag(A))]]); } },
    // the sidebar: every office page, in work order
    { id: 'o1c', run: async (A, d) => { await tag(A);
      await A.hl(sel('menu'), 1500, FX(4));
      await slow(A, '[data-vh=menu]', 'end', Math.max(6000, (A.remain(d) - 4.5) * 1000));
      await A.sleep(700); await slow(A, '[data-vh=menu]', 0, 2200); } },
    { id: 'o1d', run: async (A, d) => { await tag(A);
      await steps(A, d, [['h', sel('langs'), FX(4)], ['h', { rx: '^मराठी$', sel: 'aside button' }, FX(3)], ['h', sel('acct'), FX(6)], ['h', sel('logout'), FX(4)]]); } },
    // KPI cockpit
    { id: 'o1e', run: async (A, d) => { await tag(A);
      await steps(A, d, [['h', { rx: '^कार्यकारी केपीआय' }, P], ['h', { rx: '^Refreshed:' }, P], ['h', sel('refresh'), P]]); } },
    { id: 'o1f', run: async (A, d) => {
      await steps(A, d, [['h', 'CONSOLIDATION PERIOD', K(700, 50)], ['t', { rx: '^आज$', sel: 'main button' }, 1400], ['h', 'लीड्स कॅप्चर केले', K()],
        ['t', { rx: '^या महिन्यात$', sel: 'main button' }, 1200]]); } },
    { id: 'o1g', run: async (A, d) => {
      await steps(A, d, ['लीड्स कॅप्चर केले', 'एसओपी यश दर', 'एकत्रित महसूल', 'एकूण नफा टक्केवारी', 'सक्रिय इन्स्टॉलेशन्स', 'थकीत देयके'].map(t => ['h', t, K()])); } },
    // a ledger: the list behind a number (a side drawer)
    { id: 'o1h', run: async (A, d) => {
      await steps(A, d, [['h', { rx: '^Ledger' }, P], ['t', { rx: '^Ledger' }, 1300], [tag],
        ['h', IN('^Rohan Deshmukh$'), K(300, 50)], ['h', IN('^Suresh Patil$'), K(300, 50)], ['h', IN('^Vikas Mehta$'), K(300, 50)],
        ['h', IN('^✕'), P], ['t', IN('^✕'), 900]]); } },   // the top close button (the bottom one is under the caption)
    // funnel to cash, bottleneck, captured leads
    { id: 'o1i', run: async (A, d) => {
      await steps(A, d, [['h', 'Funnel-to-Cash Enterprise Flow', P],
        ...['लीड्स नोंदवले', 'साइट सर्वेक्षण पूर्ण', 'कोटेशन पाठवले', 'करार स्वाक्षरित', 'ॲडव्हान्स जमा', 'साहित्य रवाना', 'इन्स्टॉलेशन सुरू', 'पूर्ण महसूल प्राप्त'].map(t => ['h', t, K(420, 40)])]); } },
    { id: 'o1j', run: async (A, d) => {
      await steps(A, d, [['h', 'CONVERSION INSIGHTS', P], ['h', { rx: '^सर्वात मोठा टप्पा' }, K(240, 90)], ['h', { rx: '^सर्वात अरुंद टप्पा' }, K(240, 90)], ['h', 'करार स्वाक्षरित', K(420, 40)]]); } },
    { id: 'o1k', run: async (A, d) => {
      await steps(A, d, [['h', { rx: '^लीड्स कॅप्चर केले \\(\\d+\\)' }, P], ['h', { rx: '^Rohan Deshmukh$' }, K(500, 50)], ['h', { rx: '^Quoted$' }, P],
        ['h', { rx: '^Suresh Patil$' }, K(500, 50)], ['h', { rx: '^Vikas Mehta$' }, K(500, 50)], ['h', { rx: '^Closed Won$' }, P]]); } },
    // Customer Portal: the customer's own screen, seen from the office
    { id: 'o1l', run: async (A, d) => {
      await steps(A, d, [['h', side('Customer Portal'), FX(3)], page('Customer Portal'), ['h', { rx: '^नमस्कार' }, P], ['h', 'Active Installation Project', K(600, 120)]]); } },
    { id: 'o1m', run: async (A, d) => {
      await steps(A, d, [['h', { rx: '^Current Stage:' }, K(600, 30)], ['h', { rx: '^Next Milestone:' }, P], ['h', 'UPCOMING MILESTONE', K(300, 120)], ['h', 'STAGE PAYMENT SCHEDULE', K(300, 120)]]); } },
    // Project Status Tracker
    { id: 'o1n', run: async (A, d) => {
      await steps(A, d, [page('Project Status Tracker'), ['h', 'Overall Project Completion', K(600, 40)], ['h', { rx: '^SOP Milestone Stages' }, P],
        ['h', 'Civil Shaft Inspection & Pit Readiness', K(600, 60)], ['h', 'Material Delivery & Unloading', K(600, 60)], ['h', 'Guide Rail Fastening & Bracket Alignment', K(600, 60)]]); } },
    { id: 'o1o', run: async (A, d) => {
      await steps(A, d, [['h', 'Car Frame & Cabin Assembly', K(600, 60)], ['h', { rx: '^Executed by Certified Lead' }, P], ['h', 'Stainless Steel Cabin Frame Assembly', K(200, 150)], ['h', { rx: '° N, .*° E' }, P]]); } },
    { id: 'o1p', run: async (A, d) => {
      await steps(A, d, [['h', 'Control Panel Wiring & Traveling Cable Drop', K(600, 60)], ['h', 'PWD Lift Inspector Safety Clearance', K(600, 60)], ['h', 'Final Customer Handover & Key Ceremony', K(600, 60)]]); } },
    // back to the dashboard
    { id: 'o1q', run: async (A, d) => {
      await steps(A, d, [page('मुख्य डॅशबोर्ड'), ['h', 'CONSOLIDATION PERIOD', K(700, 50)], ['h', 'थकीत देयके', K()], ['h', { rx: '^सर्वात अरुंद टप्पा' }, K(240, 90)], ['h', side('Customer Portal'), FX(3)], ['h', side('Project Status Tracker'), FX(3)]]); } },
  ] },
];
