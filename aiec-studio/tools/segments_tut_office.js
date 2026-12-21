// Scenes for the office series (Master Admin, desktop 16:9), script/tut-office-NN.json. Used by record_fs.js with FRAME=desk.
// Episode 1 (o1): start screen on a computer -> Master Admin -> sidebar menu, language, account -> KPI cockpit: period,
// six numbers, a ledger list, funnel-to-cash, bottleneck, captured leads -> Customer Portal (what the customer sees) ->
// Project Status Tracker (stages, photo proof, next stages) -> back to the dashboard.
// Episode 2 (o2): the nine lead (CRM) pages; see the comment above its scenes.
// Left alone on purpose (episode 1): the Gemini "Grounded Location Search" box (no AI features in the videos), the "+ लीड्स" button,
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
const M = rx => ({ rx, sel: 'main *' });                                  // a text in the page itself (not the sidebar)
const MB = rx => ({ rx, sel: 'main button' });                            // a button in the page
// ring a whole row: the matched element's nearest ancestor at least w px wide (rows often have no border of their own)
const row = (q, w = 600, ms = 1300) => [async A => {
  await A.locate(q);
  await A.page.evaluate(w => { let e = window.__tgt; while (e.parentElement && e.getBoundingClientRect().width < w) e = e.parentElement; window.__tgt = e; window.__vh.track(e, 4); }, w);
  await A.sleep(ms);
}];
// choose an option in a <select>: pointer and ripple on the box, then the option (a native list is not drawn in the screencast)
const pick = (q, optRx) => [async A => {
  const b = await A.locate(q); await A.point(b);
  await A.page.evaluate(([x, y]) => window.__vh.ripple(x, y), [b.left + b.width / 2, b.top + b.height / 2]);
  await A.sleep(450);
  await A.page.evaluate(rx => { const s = window.__tgt, r = new RegExp(rx); const o = [...s.options].find(o => r.test(o.text.trim()));
    if (o) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); } }, optRx);
  await A.sleep(900);
}];

// hide a whole test/sandbox box by its heading (the recorder already hides the heading itself): climb while the parent stays
// within maxH x maxW, so a card is hidden but never the column or page around it; stays hidden on re-render
// keep maxH close to the box's real height: while a page is still mounting its parents can be short, and a loose limit
// climbs to the whole page (the SOS desk went blank with 800)
const hideBox = (rx, maxH = 400, maxW = 2000) => A => A.page.evaluate(([src, maxH, maxW]) => {
  const r = new RegExp(src, 'i');   // case-insensitive: a heading may be upper case only by its style
  const run = () => document.querySelectorAll('main h1, main h2, main h3, main h4, main p, main span, main div, main button').forEach(e => {
    if (e.dataset.__hb || e.children.length > 3) return;
    const t = (e.textContent || '').trim(); if (t.length > 140 || !r.test(t)) return;
    let tgt = e; for (let x = e.parentElement; x && x.tagName !== 'MAIN'; x = x.parentElement) { if (x.offsetHeight > maxH || x.offsetWidth > maxW) break; tgt = x; }
    tgt.style.setProperty('display', 'none', 'important'); e.dataset.__hb = 1;
  });
  run(); const o = new MutationObserver(run); o.observe(document.body, { childList: true, subtree: true }); (window.__hideObs = window.__hideObs || []).push(o);
}, [rx, maxH, maxW]);

const TD = rx => ({ rx, sel: 'main td' });                                // a table cell
// move a range slider step by step (the native setter, so React sees each value), with a ring on it; nothing is saved
const slide = (from, to, sel = 'main input[type=range]', ms = 300) => [async A => {
  await A.locate({ sel }); await A.page.evaluate(() => window.__vh.track(window.__tgt, 6));
  for (let v = from; v !== to + Math.sign(to - from); v += Math.sign(to - from)) {
    await A.page.evaluate(([sel, v]) => { const s = document.querySelector(sel); if (!s) return;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(s, v);
      s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); }, [sel, v]);
    await A.sleep(ms);
  }
  await A.sleep(700);
}];

// rewrite a text the app builds around the owner's name (a greeting, a footer) wherever it appears: the deepest element whose
// own text nodes match gets the replacement; stays rewritten on re-render
const retext = (src, to) => A => A.page.evaluate(([src, to]) => {
  const r = new RegExp(src), loose = new RegExp(src.replace(/^\^/, '').replace(/\$$/, ''));   // the page as a whole: no anchors
  const run = () => { const m = document.querySelector('main'); if (!m || !loose.test(m.textContent || '')) return;
    m.querySelectorAll('*').forEach(e => {
      if (!r.test(e.textContent || '') || [...e.children].some(c => r.test(c.textContent || ''))) return;
      const ts = [...e.childNodes].filter(n => n.nodeType === 3), all = ts.map(n => n.nodeValue).join('');
      if (r.test(all)) ts.forEach((n, i) => { n.nodeValue = i ? '' : all.replace(r, to); });
      else e.textContent = e.textContent.replace(r, to);    // the name is an element of its own: rewrite the whole text
    }); };
  let q = 0; const sch = () => { if (!q) { q = 1; requestAnimationFrame(() => { q = 0; run(); }); } };
  run(); const o = new MutationObserver(sch); o.observe(document.body, { childList: true, subtree: true, characterData: true }); (window.__hideObs = window.__hideObs || []).push(o);
}, [src, to]);

// tag every <select> of the page as sel0, sel1 … (they share one look, so a ring needs the index)
const sels = [A => A.page.evaluate(() => document.querySelectorAll('main select').forEach((s, i) => { s.dataset.vh = 'sel' + i; }))];
// choose an option in the n-th <select> of the page (tags it first: several selects share one look)
const pickN = (n, optRx) => [async A => {
  await A.page.evaluate(n => { const s = [...document.querySelectorAll('main select')][n]; if (s) s.dataset.vh = 'sel' + n; }, n);
  await pick(sel('sel' + n), optRx)[0](A);
}];
// tag the nth page button whose text matches (the same button repeats on each card), to ring the right card's copy
const tagN = (rx, n, name) => [A => A.page.evaluate(([rx, n, name]) => { const r = new RegExp(rx);
  const b = [...document.querySelectorAll('main button')].filter(x => r.test((x.innerText || '').trim()))[n]; if (b) b.dataset.vh = name; }, [rx, n, name])];
// mask long account numbers inside their own text node (keeps the neighbouring text where it is): "A/C: 50200039481102" -> "A/C: ••••••1102"
const maskAc = A => A.page.evaluate(() => {
  const run = () => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const v = n.nodeValue; if (/A\/C:\s*\d{6,}/.test(v)) n.nodeValue = v.replace(/(A\/C:\s*)\d*(\d{4})/g, '$1••••••$2');
      else if (/^\d{9,}$/.test(v.trim()) && n.previousSibling && n.previousSibling.nodeType === 3 && /A\/C:\s*$/.test(n.previousSibling.nodeValue)) n.nodeValue = '••••••' + v.trim().slice(-4); } };
  let q = 0; const sch = () => { if (!q) { q = 1; requestAnimationFrame(() => { q = 0; run(); }); } };
  run(); const o = new MutationObserver(sch); o.observe(document.body, { childList: true, subtree: true, characterData: true }); (window.__hideObs = window.__hideObs || []).push(o);
});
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
  // Episode 2 (o2): leads and CRM. The nine lead pages in menu order. Only looking, filtering and opening: no stage change,
  // no ownership transfer, no merge, no disqualification, no import (the practice sheet is cancelled at the preview), no download.
  // Hidden: the Kanban page's "sync conflict test" button (a developer test).
  { id: 'o2', setup: [A => A.login('मास्टर ॲडमिन कंट्रोल'), A => A.hide('^समक्रमण संघर्ष चाचणी$'), A => toTop(A), A => tag(A)], scenes: [
    { id: 'o2a', run: async (A, d) => { await tag(A);
      await steps(A, d, ['Lead Inbox', 'Lead Kanban', 'लीड वाटप', 'विलीनीकरण स्टुडिओ', 'लीड स्कोअरिंग', 'फॉलो-अप नियोजक', 'स्त्रोत व मोहीम', 'अयोग्य नियुक्त', 'थोक आयात/निर्यात']
        .map(t => ['h', side(t), { pad: 3 }])); } },
    // Lead Inbox
    { id: 'o2b', run: async (A, d) => {
      await steps(A, d, [page('Lead Inbox'), ['h', M('^लीड इनबॉक्स आणि'), P], row(M('^Vikas Mehta$'), 900, 900),
        ['h', M('^8 Floors$'), P], ['h', M('^Pune West'), P], ['h', M('^Amit Sharma$'), P], ['h', M('^करार मंजूर \\(विजय\\)'), P]]); } },
    { id: 'o2c', run: async (A, d) => {
      await steps(A, d, [['h', M('^158 दिवसांपासून प्रलंबित'), P], ['h', M('^151 दिवसांपासून प्रलंबित'), P], ['h', { sel: 'main select' }, P], row(M('^Vikas Mehta$'), 900, 900)]); } },
    { id: 'o2d', run: async (A, d) => {
      await steps(A, d, [['h', { sel: 'main input[type=text]' }, K(900, 100)],
        [A => A.clear().then(() => A.fill({ sel: 'main input[type=text]' }, 'Patil', { delay: 110 }))], row(M('^Suresh Patil$'), 900, 900),
        ['t', MB('फिल्टर्स रीसेट करा$'), 1000], ['h', M('^Rohan Deshmukh$'), P]]); } },
    { id: 'o2e', run: async (A, d) => {
      await steps(A, d, [['t', M('^Vikas Mehta$'), 1300], [tag], ['h', IN('^लिफ्ट प्रगती नोड'), P], ['h', IN('^करार मंजूर \\(विजय\\)'), P],
        ['h', IN('^संपर्क माहिती$'), P], ['h', IN('^नोंदणी स्रोत$'), K(300, 40)], ['h', IN('^कॉल करा$'), P], ['h', IN('^व्हॉट्सॲपवर पाठवा$'), P],
        ['h', IN('^✕$'), P], ['t', IN('^✕$'), 900]]); } },
    // Kanban
    { id: 'o2f', run: async (A, d) => {
      await steps(A, d, [page('Lead Kanban'), ['h', M('^सीआरएम पाईपलाईन'), P],
        ...['captured', 'assigned', 'contacted', 'survey_done', 'quoted', 'negotiating', 'closed_won'].map(t => ['h', M(`^${t}$`), K(200, 50)])]); } },
    { id: 'o2g', run: async (A, d) => {
      await steps(A, d, [['h', M('^एकूण प्रणाली उद्दिष्ट प्रगती'), K(800, 60)], ['h', M('^₹१२,५०,००० / ₹४३'), P],
        ['h', M('^Shanti Niwas Co-op Housing Society$'), K(200, 150)], ['h', M('^₹14.0L$'), P], ['h', M('^🏢 4 Floors$'), P], ['h', M('^RESIDENTIAL$'), P],
        ['h', M('150 दिवस प्रलंबित'), P], ['h', M('^मजला बदलण्यासाठी कार्ड ओढा'), P]]); } },
    // Lead Assignment
    { id: 'o2h', run: async (A, d) => {
      await steps(A, d, [page('लीड वाटप'), ['h', M('^लीड वाटप आणि नियुक्ती केंद्र'), P], ['h', M('^एकूण जागतिक लीड मालकी दर'), K(400, 80)],
        ['h', MB('^केवळ न सोपवलेले लीड्स$'), P], ['h', M('^या रांगेत कोणतेही लीड्स आढळले नाहीत'), K(600, 100)]]); } },
    { id: 'o2i', run: async (A, d) => {
      await steps(A, d, [['t', MB('^सर्व लीड्स दाखवा$'), 1100], ['h', M('^Plot 45$'), K(900, 80)], ['h', M('^CURRENT OWNER'), P], ['h', MB('^लीड मालकी हस्तांतरित करा$'), P],
        ['h', M('^वाटप विवाद लॉग'), P], ['h', M('^LEAD ID: lead_1'), K(600, 80)], ['h', M('^Reason:'), P]]); } },
    // Merge Studio
    { id: 'o2j', run: async (A, d) => {
      await steps(A, d, [page('विलीनीकरण स्टुडिओ'), ['h', M('^डुप्लिकेट लीड एकत्रीकरण केंद्र'), P], ['h', M('^फ्लॅग केलेली डुप्लिकेट रांग'), P],
        ['h', M('^Plot 104$'), K(300, 120)], ['h', M('^भौतिक अंतर: 12 मीटर'), P], ['h', M('^⍺ Amit Sharma'), P], ['h', M('^β Sanjay Deshmukh'), P]]); } },
    { id: 'o2k', run: async (A, d) => {
      await steps(A, d, [['t', M('^एकत्रीकरण अचूकता'), 1300], ['h', M('^शेजारी-शेजारी एकत्रीकरण स्टुडिओ'), P], ['h', M('^Stage Overwrite Warning'), K(500, 50)],
        ['h', M('^लीड रेकॉर्ड अल्फा'), K(250, 80)], ['h', M('^लीड रेकॉर्ड बीटा'), K(250, 80)], ['h', M('^Field-Level Reconciler Overrides'), P],
        row(M('^Contact Name$'), 600, 900), row(M('^Site Address$'), 600, 900), row(M('^Floor Count$'), 600, 900)]); } },
    { id: 'o2l', run: async (A, d) => {
      await steps(A, d, [['t', MB('कमिशन परिणाम मोजा'), 1200], ['h', M('^⚖️ Split Compensation'), K(200, 80)], ['h', M('^🥇 First Capture Wins'), K(200, 80)],
        ['h', M('^⚙️ Active Owner Wins'), K(200, 80)], ['h', M('^मी दोन्ही सर्वेक्षकांशी'), K(500, 50)], ['h', MB('अंतिम डेटाबेस एकत्रीकरण करा$'), P]]); } },
    // Lead Scoring
    { id: 'o2m', run: async (A, d) => {
      await steps(A, d, [page('लीड स्कोअरिंग'), ['h', M('^लीड प्राधान्य आणि स्कोअरिंग'), P], ['h', M('^66$'), P],
        ...['^इमारत मोजमाप', '^बांधकाम टप्पा सज्जता$', '^संपर्क प्रतिसाद इतिहास$', '^प्रादेशिक रूपांतरण यश$'].map(r => ['h', M(r), P]),
        ['h', M('^ॲडमिन वेटिंग आणि टाय-ब्रेकर'), P]]); } },
    { id: 'o2n', run: async (A, d) => {
      await steps(A, d, [['t', M('^Vikas Mehta$'), 1300], ['h', M('^प्राधान्य स्कोअर विश्लेषण सूत्र'), P], ['h', M('^Building Scale'), K(200, 40)],
        ['h', M('^Territory Conversion Success'), K(200, 40)], ['h', M('^सोप्या भाषेतील स्कोअर स्पष्टीकरण'), K(400, 60)]]); } },
    // Follow-ups
    { id: 'o2o', run: async (A, d) => {
      await steps(A, d, [page('फॉलो-अप नियोजक'), ['h', M('फॉलो-अप कार्ये थकीत आहेत'), K(800, 40)], ['h', M('^थकीत फॉलो-अप'), P],
        ['h', M('^Call client regarding elevator'), K(600, 250)], ['h', M('^ग्राहकाचे नाव'), P], ['h', M('^Amit Sharma$'), P],
        ['h', MB('^पूर्ण करा$'), P], ['h', MB('^वेळ बदला$'), P], ['h', MB('^पुनर्नियुक्त करा$'), P]]); } },
    { id: 'o2p', run: async (A, d) => {
      await steps(A, d, [['t', MB('^आठवडा व्ह्यू$'), 1100], ['h', M('^ROLLING WEEKLY SCHEDULER STRIP'), K(800, 100)],
        ['h', M('^फील्ड स्टाफ उपस्थिती'), K(250, 200)], ['h', MB('^रजेवर नोंदवा$'), P]]); } },
    // Source & campaigns
    { id: 'o2q', run: async (A, d) => {
      await steps(A, d, [page('स्त्रोत व मोहीम'), ['h', M('^लीड स्त्रोत आणि मोहीम'), P],
        ...['^संबंधित लीड्स$', '^TOTAL REVENUE ATTRIBUTED$', '^सरासरी प्रति लीड खर्च', '^मिश्रित चॅनेल परतावा'].map(r => ['h', M(r), K(150, 100)]),
        ...['^फील्ड सर्वेक्षक संपादन$', '^ग्राहक आणि एजंट रेफरल$', '^इनबाउंड वेबसाइट', '^पुन्हा येणारे ग्राहक'].map(r => ['h', M(r), K(200, 200)])]); } },
    { id: 'o2r', run: async (A, d) => {
      await steps(A, d, [['h', M('^सक्रिय मोहिमा आणि क्षेत्र प्रोत्साहन'), P], ['h', { sel: 'main tr', text: 'Google Search Elevators Pune' }, P],
        ['h', { sel: 'main tr', text: 'Field Survey Outrider' }, P], ['h', M('^332.3x ROI$'), P]]); } },
    // Disqualify
    { id: 'o2s', run: async (A, d) => {
      await steps(A, d, [page('अयोग्य नियुक्त'), ['h', M('^संधी बाद आणि बंद-तोटा'), P], pick({ sel: 'main select' }, 'Suresh Patil'), ['h', M('^मुख्य तोट्याचे कारण'), P],
        ...['^किंमत / बजेट जास्त आहे$', '^वेळापत्रक / ग्राहकाने', '^स्थानिक स्पर्धकाची', '^जागा तयार नाही', '^अप्रतिसादी'].map(r => ['h', MB(r), P])]); } },
    { id: 'o2t', run: async (A, d) => {
      await steps(A, d, [['h', M('^संधी सद्यस्थिती आणि ऐतिहासिक'), P], ['h', M('^CLOSED LOST'), P], ['h', M('^पुन्हा भेट देण्याचे स्वयंचलित'), K(500, 40)],
        ['h', MB('^संधी बाद करण्याचे निश्चित करा$'), P], ['h', M('^थोक पाइपलाइन स्वच्छता'), P], ['h', M('निष्क्रिय संधी आढळल्या'), K(500, 30)]]); } },
    // Bulk import / export (a practice sheet from the app, cancelled at the preview)
    { id: 'o2u', run: async (A, d) => {
      await steps(A, d, [page('थोक आयात/निर्यात'), ['h', M('^थोक लीड स्थलांतर'), P], ['h', M('^MIGRATION JOURNEY$'), K(200, 180)],
        ['h', M('^स्प्रेडशीट फाइल अपलोड करा'), P], ['h', MB('^शुद्ध एंटरप्राइझ सीआरएम शीट'), P], ['t', MB('^शुद्ध एंटरप्राइझ सीआरएम शीट'), 1300]]); } },
    { id: 'o2v', run: async (A, d) => {
      await steps(A, d, [['h', M('^कॉलम मॅपिंग कॉन्फिगरेशन'), P], row(M('^Contact Name$'), 600, 1000), pick({ sel: 'main select' }, '^Client$'),
        row(M('^Contact Phone$'), 600, 900), ['t', MB('^सत्यापन व पूर्वदृश्य$'), 1300]]); } },
    { id: 'o2w', run: async (A, d) => {
      await steps(A, d, [['h', M('^सत्यापन पूर्वदृश्य आणि डुप्लिकेट'), P], ['h', M('^आयातीसाठी तयार शुद्ध ओळी'), K(150, 60)], ['h', M('^बाद केलेल्या ओळी'), K(150, 60)],
        ['h', M('^डुप्लिकेट चेतावणी'), K(150, 60)], ['h', M('^Duplicate Resolution System Rule'), K(500, 60)], ['h', MB('^SKIP DUPLICATE ROWS$'), P],
        ['t', MB('^CANCEL AND START OVER$'), 1000]]); } },
    { id: 'o2x', run: async (A, d) => {
      await steps(A, d, [['t', MB('^फिल्टर केलेले सीआरएम लेजर निर्यात$'), 1100], ['h', M('^निर्यात फिल्टर आणि कॉन्फिगर'), P], ['h', M('^लीड टप्प्यानुसार फिल्टर'), P],
        ['h', M('^संवेदनशील संपर्क क्रमांक'), K(500, 50)], ['h', MB('^शुद्ध CSV लेजर डाउनलोड करा$'), P]]); } },
    { id: 'o2y', run: async (A, d) => {
      await steps(A, d, [page('Lead Inbox'), ['h', { sel: 'main select' }, P], ...['Lead Inbox', 'लीड वाटप', 'विलीनीकरण स्टुडिओ', 'फॉलो-अप नियोजक', 'अयोग्य नियुक्त'].map(t => ['h', side(t), { pad: 3 }])]); } },
  ] },
  // Episode 3 (o3): the ten communication pages. The demo data uses the owner as a customer here, so seg.ownerAs names that
  // customer "Demo Client" (office mentions stay "AIEC office"). Hidden: the test boxes (simulate a customer reply, the bot's
  // live test chat, the trigger simulator, "simulate missing data"), "Manual Bypass Log" and the dialer's "Switch Mode".
  // The SMS page's 9 pm - 9 am warning box appears only at certain hours, so o3r rings the send-time choice instead.
  // Never pressed: deploy/save/send, take over/release, start call, dispositions, broadcast, cancel broadcast, resolve,
  // assign, grant consent, opt-out, export, create/deactivate rule, Verify & Deploy, version restore.
  { id: 'o3', ownerAs: 'Demo Client',
    setup: [A => A.login('मास्टर ॲडमिन कंट्रोल'), A => A.hide('^समक्रमण संघर्ष चाचणी$|^Inbound 📲$|^Manual Bypass Log|^Switch Mode$'),
      hideBox('^ग्राहक प्रतिसादाचे अनुकरण करा', 320, 600), hideBox('^थेट संभाषण सिम्युलेटर', 1400, 600),
      hideBox('^लीड जीवनचक्र ट्रिगर सिम्युलेटर', 600, 600), hideBox('^अपूर्ण माहितीचे अनुकरण करा', 200, 700), A => toTop(A), A => tag(A)], scenes: [
    { id: 'o3a', run: async (A, d) => { await tag(A);
      await steps(A, d, ['संप्रेषण टेम्पलेट्स', 'संप्रेषण अनुक्रम', 'व्हॉट्सॲप कन्सोल', 'ऑटो-डायल व लॉग्स', 'एसएमएस ब्रॉडकास्ट', 'एआय बोट सेटिंग्स',
        'उत्तर इनबॉक्स', 'अनुपालन आणि डीएनडी', 'स्टेज ट्रिगर नियम', 'संप्रेषण विश्लेषण'].map(t => ['h', side(t), { pad: 3 }])); } },
    // Templates
    { id: 'o3b', run: async (A, d) => {
      await steps(A, d, [page('संप्रेषण टेम्पलेट्स'), ['h', M('^ओम्नी-चॅनेल संप्रेषण टेम्पलेट्स'), P],
        ['h', M('^New Lead Welcome Elevator Brochure$'), K(300, 120)], ['h', M('^Quotation Budget Summary'), K(300, 120)],
        ['h', M('^Material Dispatch Stage-2'), K(300, 120)], ['h', M('^Auto-IVR Call script'), K(300, 120)], ['h', { sel: 'main select' }, P]]); } },
    { id: 'o3c', run: async (A, d) => {
      await steps(A, d, [['h', M('^गव्हर्नन्स मर्ज टोकन्स'), P], ...['client_name', 'building_name', 'quote_amount', 'elevator_floors', 'surveyor_name'].map(t => ['h', MB(`\\{\\{${t}\\}\\}`), P]),
        ['h', { sel: 'main textarea' }, P]]); } },
    { id: 'o3d', run: async (A, d) => {
      await steps(A, d, [['h', MB('^EN$'), P], ['h', MB('^हिन्दी$'), P], ['h', MB('^मराठी$'), P], ['t', MB('^मराठी$'), 1000], ['h', { sel: 'main textarea' }, P]]); } },
    { id: 'o3e', run: async (A, d) => {
      await steps(A, d, [['h', M('^AIEC_Premium_Elevator_Brochure_2026.pdf$'), K(250, 40)], ['h', M('^Download Brochure'), P], ['h', M('^Talk to Engineer'), P],
        ['h', M('^फॉलबॅक रिझोल्यूशन धोरण'), P], ['h', { sel: 'main input[type=text]', nth: 1 }, P], ['h', { sel: 'main input[type=text]', nth: 2 }, P]]); } },
    { id: 'o3f', run: async (A, d) => {
      await steps(A, d, [['h', M('^रिअल-टाइम क्लायंट व्ह्यू रेंडरिंग'), P], ['h', M('^AIEC WhatsApp Gateway$'), P], ['h', M('^नमस्कार Demo Client'), K(300, 80)],
        ['h', M('^PDF Document$'), K(250, 40)]]); } },
    { id: 'o3g', run: async (A, d) => {
      await steps(A, d, [['h', M('^मसुदा आवृत्ती इतिहास'), P], ['h', M('^DRAFT #3$'), K(500, 60)], ['h', M('^Modified by:'), P], ['h', M('^DRAFT #2$'), K(500, 60)],
        ['h', MB('^या आवृत्तीवर जा$'), P]]); } },
    // Sequences (wizard steps 1-5, nothing deployed)
    { id: 'o3h', run: async (A, d) => {
      await steps(A, d, [page('संप्रेषण अनुक्रम'), ['h', M('^स्वयंचलित मोहीम अनुक्रम निर्माता'), P], ['h', M('^New Client Elevator Selection Welcome Sequence$'), K(250, 150)],
        ['h', M('^LIVE DISPATCH$'), P], ['h', M('^Quotation & Drawings Approval Sequence$'), K(250, 150)], ['h', M('^INACTIVE / PAUSED$'), P]]); } },
    { id: 'o3i', run: async (A, d) => {
      await steps(A, d, [['h', M('^१. ट्रिगर सेटिंग्स'), P], ['h', M('^५. पुनरावलोकन आणि तैनात'), P], ['h', { sel: 'main select' }, P], ['h', { sel: 'main select', nth: 1 }, P],
        ['h', M('^कमाल संदेश मर्यादा'), P], ['h', { sel: 'main input[type=number]' }, P]]); } },
    { id: 'o3j', run: async (A, d) => {
      await steps(A, d, [['t', MB('^Next Step'), 1100], ['h', M('^Design Communication Timeline'), P], ['h', M('^#1$'), K(500, 120)],
        ['h', M('^कृतीपूर्वी प्रतीक्षा कालावधी'), P], ['h', M('^गव्हर्नन्स संदेश टेम्पलेट'), P], ['h', M('^#2$'), K(500, 120)]]); } },
    { id: 'o3k', run: async (A, d) => {
      await steps(A, d, [['t', MB('^Next Step'), 1100], ['h', M('^प्रतिसाद वर्गीकरण शाखा'), P], ['h', M('^ग्राहक सकारात्मक प्रतिसाद दिल्यास'), P],
        ['h', M('^ग्राहक प्रतिसाद न दिल्यास'), P], ['t', MB('^Next Step'), 1100], ['h', M('^सिम्युलेशन इंजिन आणि सँडबॉक्स'), P],
        ['t', MB('^Next Step'), 1100], ['h', M('^Governance Audit'), P], ['h', MB('^Deploy Sequences'), P]]); } },
    // WhatsApp console
    { id: 'o3l', run: async (A, d) => {
      await steps(A, d, [page('व्हॉट्सॲप कन्सोल'), ['h', M('^व्हॉट्सॲप बिझनेस चॅट कन्सोल'), P], ['h', M('^आज पाठवलेली एकूण चॅट्स'), K(400, 60)],
        ['h', M('^सक्रिय ग्राहक प्रतिसाद एसएलए'), K(400, 60)], ['h', M('^Demo Client$'), K(250, 110)], ['h', M('^🏢 Pratik Heights, Kothrud$'), P],
        ['h', M('^Bot Active$'), P], ['h', M('^Bot Paused$'), P]]); } },
    { id: 'o3m', run: async (A, d) => {
      await steps(A, d, [['h', M('^स्वयंचलित बॉट$'), K(300, 60)], ['h', M('^संभाव्य ग्राहक$'), K(250, 50)], ['h', M('^स्टाफ एजंट$'), K(300, 80)],
        ['h', M('^AIEC_Standard_Shaft_Dimension'), K(250, 40)], ['h', MB('^ताबा सोडा$'), P]]); } },
    { id: 'o3n', run: async (A, d) => {
      await steps(A, d, [['t', M('^Nilesh Kakade$'), 1200], ['h', MB('^संभाषण ताब्यात घ्या$'), P], ['h', MB('AIEC_WELCOME'), P], ['h', MB('AIEC_SURVEY_SCHED'), P],
        ['h', MB('AIEC_QUOTE_FOLLOW'), P], ['h', { sel: 'main input[placeholder^="थेट व्हॉट्सॲप"]' }, P]]); } },
    // Auto-dialer
    { id: 'o3o', run: async (A, d) => {
      await steps(A, d, [page('ऑटो-डायल व लॉग्स'), ['h', M('^सीआरएम ऑटो-डायल आणि कॉल लॉग्स'), P], ['h', M('सर्व लीड कॉल्स'), P], ['h', M('नियोजित कॉल्स रांग'), P],
        ['h', M('पूर्ण झालेले कॉल्स$'), P], row(M('^Nilesh Kakade$'), 300, 1100), ['h', M('^Consent: ✓ Authorized$'), P], ['h', M('^Consent: ✕ Blocked$'), P]]); } },
    { id: 'o3p', run: async (A, d) => {
      await steps(A, d, [['h', M('^SCHEDULED QUEUE MEMBER$'), K(500, 90)], ['h', MB('^कॉल सुरू करा$'), P], ['h', M('^कॉल नंतरची प्रक्रिया'), P],
        ...['^कनेक्टेड - इच्छुक आहेत', '^कनेक्टेड - इच्छुक नाहीत', '^उत्तर नाही', '^चुकीचा नंबर'].map(r => ['h', MB(r), P]), ['h', { sel: 'main textarea' }, P]]); } },
    // SMS broadcast
    { id: 'o3q', run: async (A, d) => {
      await steps(A, d, [page('एसएमएस ब्रॉडकास्ट'), ['h', M('^एसएमएस ब्रॉडकास्ट आणि डिलिव्हरी इंजिन'), P], ['h', M('^इंटेलिजेंट सेगमेंट बिल्डर'), P],
        ['h', M('^CRM टप्प्यानुसार फिल्टर'), P], ['h', M('^प्रदेशानुसार फिल्टर'), P], ['h', M('^लीड स्त्रोतानुसार फिल्टर'), P], ['h', M('^अनुपालन राखण्यासाठी डीएनडी'), K(500, 30)]]); } },
    { id: 'o3r', run: async (A, d) => {
      await steps(A, d, [['h', M('^CAMPAIGN BROADCAST LABEL'), P], ['h', { sel: 'main textarea' }, P], ['h', M('वर्ण शिल्लक'), P], ['h', M('^Pre-flight Verification'), P],
        ['h', M('^पात्र संपर्क'), K(250, 60)], ['h', M('^अंदाजित खर्च'), K(250, 60)], ['h', M('^पाठवण्याची नियोजित वेळ'), P], ['h', M('^भविष्यासाठी'), P]]); } },
    { id: 'o3s', run: async (A, d) => {
      await steps(A, d, [['t', MB('ब्रॉडकास्ट लॉग आणि विश्लेषण'), 1100], ['h', M('^Ganesh Chaturthi Premium Lift Offer$'), K(600, 80)], ['h', M('^Target: 250 Contacts$'), P],
        ['h', M('^Monsoon Installation Safety'), K(600, 80)], ['h', M('^Pune Commercial Elevators Seminar Invite$'), K(600, 80)], ['h', M('^Scheduled - 12th July'), P],
        ['h', MB('^नियोजित ब्रॉडकास्ट रद्द करा$'), P]]); } },
    // AI bot settings (its live test chat is hidden)
    { id: 'o3t', run: async (A, d) => {
      await steps(A, d, [page('एआय बोट सेटिंग्स'), ['h', M('^कन्वर्सेशन एआय बोट कॉन्फिगरेशन'), P], ['h', M('^बोट व्यक्तिमत्त्व आणि टोन'), P],
        ...['^Warm & Helpful$', '^Firm & Assertive$', '^Highly Professional$', '^Dynamic & Selling$'].map(r => ['h', M(r), K(200, 60)]),
        ['h', M('^अधिकृत सवलत मर्यादा'), P], ['h', M('^10% Maximum$'), P]]); } },
    { id: 'o3u', run: async (A, d) => {
      await steps(A, d, [['h', M('^मानवी हस्तांतरण ट्रिगर्स'), P], ['h', M('^सुरक्षा आणि कायदेशीर तक्रारी'), K(400, 40)], ['h', M('^कायदेशीर वाद'), K(400, 40)],
        ['h', M('^उच्च मूल्याचे लिफ्ट कोटेशन'), K(400, 40)], ['h', M('^अतिशय रागावलेले'), K(400, 40)]]); } },
    { id: 'o3v', run: async (A, d) => {
      await steps(A, d, [['h', M('^बोट कामगिरी विश्लेषण'), P], ['h', M('^स्वयं निरसन दर'), K(200, 80)], ['h', M('^मानवी हस्तांतरण दर'), K(200, 80)],
        ['h', MB('^Verify & Deploy Rules$'), P]]); } },
    // Reply inbox
    { id: 'o3w', run: async (A, d) => {
      await steps(A, d, [page('उत्तर इनबॉक्स'), ['h', M('^एकीकृत ग्राहक उत्तर इनबॉक्स'), P], ['h', MB('^कृती आवश्यक'), P], ['h', MB('^बोट हाताळलेले'), P],
        ['h', MB('^निकाली काढलेले$'), P], ['h', MB('^व्हॉट्सॲप 💬$'), P], ['h', MB('^एसएमएस ✉️$'), P], ['h', MB('^मिस्ड कॉल्स'), P],
        ['h', M('^इनबॉक्स पूर्णपणे रिकामा आहे!'), K(300, 100)]]); } },
    { id: 'o3x', run: async (A, d) => {
      await steps(A, d, [['t', MB('^बोट हाताळलेले'), 1100], ['h', M('^Sanjay Shinde \\(Elite Heights\\)$'), K(300, 100)], ['h', M('^Negotiation Round 2$'), P],
        ['h', M('^₹18.5 Lakhs$'), P], ['h', { sel: 'main select' }, P], ['h', MB('^Standard Alabaster Specification PDF sent'), P], ['h', MB('^निकाली घोषित करा$'), P]]); } },
    // Compliance and DND
    { id: 'o3y', run: async (A, d) => {
      await steps(A, d, [page('अनुपालन आणि डीएनडी'), ['h', M('^संप्रेषण अनुपालन आणि ऑप्ट-आउट'), P], row(M('^Ganesh Gaikwad$'), 900, 1100),
        ['h', M('^Received STOP text reply'), P], ['h', M('^सर्व चॅनेल्स ब्लॉक$'), P], ['h', M('^फक्त कॉल ब्लॉक$'), P], ['h', M('^फक्त एसएमएस ब्लॉक$'), P],
        ['h', M('^नियामक सुरक्षा फरक'), K(800, 60)]]); } },
    // Stage trigger rules (the simulator box is hidden)
    { id: 'o3z', run: async (A, d) => {
      await steps(A, d, [page('स्टेज ट्रिगर नियम'), ['h', M('^फॉलो-अप स्टेज ट्रिगर नियम'), P], ['h', M('^Onboard New Inbound Lead'), K(500, 90)], ['h', M('^Delay: 0 Hours'), P],
        ['h', M('^Nudge Lead Following Quotation'), K(500, 90)], ['h', M('^Delay: 24 Hours'), P], ['h', M('^Follow-up Survey Booking'), K(500, 90)], ['h', M('^Delay: 2 Hours Before'), P]]); } },
    { id: 'o3za', run: async (A, d) => {
      await steps(A, d, [['h', M('^RULE ENABLED$'), P], ['h', M('^Unresponsive Negotiation Recovery'), K(500, 90)], ['h', M('^RULE DISABLED$'), P],
        ['h', MB('^नवीन ट्रिगर नियम तयार करा$'), P]]); } },
    // Communication analytics
    { id: 'o3zb', run: async (A, d) => {
      await steps(A, d, [page('संप्रेषण विश्लेषण'), ['h', M('^संप्रेषण विश्लेषण डॅशबोर्ड'), P],
        ...['^SLA प्रतिसाद अनुपालन', '^व्हॉट्सॲप बिझनेस COST', '^एसएमएस गेटवे VOLUME', '^आयव्हीआर ऑटो-डायल CONNECTS'].map(r => ['h', M(r), K(200, 100)]),
        ['t', MB('^7 Days$'), 1300], ['h', M('^संदेश प्रमाण कल'), K(600, 300)], ['h', M('^१० जुलै रोजी'), P]]); } },
    { id: 'o3zc', run: async (A, d) => {
      await steps(A, d, [['h', M('^चॅनेल खर्च आणि वितरण सारांश'), K(300, 300)], ['h', M('^TOTAL API BUDGET RECONCILED'), K(250, 60)], ['h', M('^सर्वोत्तम कामगिरी करणारे टेम्पलेट्स'), P],
        ['h', M('^Rule #3: Site Survey'), K(400, 50)], ['h', M('^पुनरावलोकनाची आवश्यकता'), P], ['h', M('^Legacy Promotional Discount'), K(400, 50)]]); } },
    { id: 'o3zd', run: async (A, d) => {
      await steps(A, d, [[toTop], ...['संप्रेषण टेम्पलेट्स', 'संप्रेषण अनुक्रम', 'स्टेज ट्रिगर नियम', 'एआय बोट सेटिंग्स', 'उत्तर इनबॉक्स'].map(t => ['h', side(t), { pad: 3 }])]); } },
  ] },
  // Episode 4 (o4): the ten quotation pages, in menu order. Only looked at, stepped through and filtered: the wizard's "Next"
  // (local), the margin slider (25 -> 20, not locked), the logo position, the preview's tabs, version 2, a tier toggle and the
  // analytics filter. Ringed, never pressed: save draft, lock price, save branding, approve / request changes, select package,
  // add revision, submit / approve / reject / counter a discount, send quotation, add AMC plan, Lock Pricing Rules.
  // Hidden as test tools: "Simulate Sales Revision Edit" (by the recorder), the package price playground, the discount page's
  // "Admin Offline Fallback" switch and the delivery page's "Failover & Fallback Diagnostics" box.
  { id: 'o4',
    setup: [A => A.login('मास्टर ॲडमिन कंट्रोल'), hideBox('^ADJUSTMENT PLAYGROUND$', 700, 600), hideBox('^Admin Offline Fallback$', 120, 420),
      hideBox('^Failover & Fallback Diagnostics$', 420, 800), A => toTop(A), A => tag(A)], scenes: [
    { id: 'o4a', run: async (A, d) => { await tag(A);
      await steps(A, d, ['कोटेशन तपशील', 'खर्च आणि नफा', 'कोट ब्रँडिंग', 'कोट पूर्वावलोकन', 'पॅकेज तुलना', 'आवृत्ती इतिहास', 'सवलत आणि मंजुरी',
        'ई-वितरण केंद्र', 'कोटेशन विश्लेषण', 'किंमत आणि नफा'].map(t => ['h', side(t), { pad: 3 }])); } },
    // Specification wizard (four steps; "Next" only changes the page, the draft is never saved)
    { id: 'o4b', run: async (A, d) => {
      await steps(A, d, [page('कोटेशन तपशील'), ['h', M('^कोटेशन तपशील निर्माता'), P], ...['^सर्व्हे लिंक$', '^लिफ्ट कॉन्फिगरेशन$', '^सुरक्षा/पॉवर$', '^तपशील पुनरावलोकन$'].map(r => ['h', M(r), P]),
        ['h', M("^Ramesh Patil's Royal Palace Complex$"), K(250, 150)], ['h', M('^5 stops$'), P], ['h', M('^1600mm x 1600mm$'), P], ['h', M('^15 m$'), P],
        ['h', M('^Structural Verification$'), K(250, 200)], ['h', M('^Geared / Compact MRL System$'), P]]); } },
    { id: 'o4c', run: async (A, d) => {
      await steps(A, d, [['t', MB('^Next$'), 1100], ['h', M('^टप्पा २:'), P], ['h', M('^ड्राइव्ह आणि मशीन प्रकार निवडा'), P],
        ...['^गिअर्ड ट्रॅक्शन', '^गिअरलेस ट्रॅक्शन', '^MRL - मशिन', '^हायड्रॉलिक सिस्टीम'].map(r => ['h', M(r), P]),
        ['h', M('^वजन क्षमता तपशील'), P], ['h', M('^केबिन अंतर्गत सौंदर्य डिझाईन'), P], ['h', M('^एकूण थांबे / मजले'), P]]); } },
    { id: 'o4d', run: async (A, d) => {
      await steps(A, d, [['t', MB('^Next$'), 1100], ['h', M('^टप्पा ३:'), P], ['h', M('^स्वयंचलित/मॅन्युअल दरवाजा यंत्रणा'), P], ['h', M('^विद्युत पुरवठा स्त्रोत'), P],
        ['h', M('^लिफ्टचा वेग \\(मीटर'), P], ['h', M('^आपत्कालीन स्वयंचलित बचाव यंत्रणा'), K(300, 50)], ['h', M('^फेज-II फायरमन'), K(300, 50)],
        ['t', MB('^Next$'), 1100], ['h', M('^टप्पा ४:'), P], ['h', M('^LINKED BUILDING LEAD$'), K(200, 60)], ['h', M('^DRIVE SYSTEM SELECTED$'), K(200, 60)],
        ['h', MB('^खर्च संकलित करा'), P]]); } },
    // Cost and margin (the slider moves, the price is never locked)
    { id: 'o4e', run: async (A, d) => {
      await steps(A, d, [page('खर्च आणि नफा'), ['h', M('^खर्च वर्गीकरण आणि नफा मार्गदर्शक'), P], ['h', M('^LOCKED SPECIFICATIONS$'), K(300, 50)],
        ...['^इक्विपमेंट आणि लिफ्ट पॅकेज$', '^अतिरिक्त मजला डेल्टा खर्च$', '^सिव्हिल खड्डा आणि शाफ्ट कार्य अंदाज$', '^प्रत्यक्ष जागेवरील इन्स्टॉलेशन कामगार खर्च$',
          '^जड वाहतूक आणि लॉजिस्टिक्स$', '^करपात्र निव्वळ उपएकूण$'].map(r => row(M(r), 520, 900)[0]).map(f => [f])]); } },
    { id: 'o4f', run: async (A, d) => {
      await steps(A, d, [['h', M('^PROPOSED TARGET MARGIN$'), P], slide(25, 20), ['h', M('^अंतिम ग्राहक कोटेशन किंमत$'), K(250, 70)],
        ['h', M('^18% Safe Floor Limit$'), P], ['h', M('^वस्तू आणि सेवा कर'), P], ['h', MB('^किंमत निश्चित करा आणि कोट लॉक करा$'), P]]); } },
    // Template and branding (only the logo position is changed, nothing is saved)
    { id: 'o4g', run: async (A, d) => {
      await steps(A, d, [page('कोट ब्रँडिंग'), ['h', M('^कोटेशन टेम्पलेट आणि ब्रँडिंग'), P],
        ...['^Residential Standard Layout$', '^Ascension Premium & Luxury Suite$', '^Commercial Bulk & Heavy Freight$'].map(r => ['h', M(r), K(220, 100)]),
        ['h', M('^COMPANY BRAND LOGO URL$'), P], ['h', M('^लोगो अलाइनमेंट$'), P], ['t', MB('^CENTER$'), 1000], ['h', M('^कंपनीचे घोषवाक्य'), P]]); } },
    { id: 'o4h', run: async (A, d) => {
      await steps(A, d, [['h', M('^कोटेशन मुदत मर्यादा'), P], ['h', M('^15 Days$'), P], ['h', M('^राष्ट्रीय नियम आणि अटी$'), P], ['h', M('^राज्य लिफ्ट नियमावली संदर्भ$'), P],
        ['h', M('^थेट ग्राहक कोटेशन पूर्वावलोकन$'), K(380, 300)], ['h', M('^Expires in: 15 Days$'), P], ['h', MB('^ब्रँडिंग कॉन्फिगरेशन जतन करा$'), P]]); } },
    // Customer view of the quotation
    { id: 'o4i', run: async (A, d) => {
      await steps(A, d, [page('कोट पूर्वावलोकन'), ['h', M('^कोटेशन पोर्टल • ग्राहक कक्ष'), P], ['h', M('^अधिकृत ग्राहक कोटेशन टर्मिनल'), P],
        ['h', M('^QT-2026-9042$'), P], ['h', M('^Version: v1$'), P], ['h', M('^CLIENT PARTY$'), K(200, 60)], ['h', M('^PROPOSAL EXPIRY$'), K(200, 60)]]); } },
    { id: 'o4j', run: async (A, d) => {
      await steps(A, d, [['h', MB('^मुख्य प्रस्ताव$'), P], ['t', MB('^तांत्रिक तपशील$'), 1000], ['t', MB('^अटी आणि शर्ती$'), 1000], ['h', M('^पेमेंट अटी आणि वॉरंटी$'), P],
        ['h', MB('^मंजूर करा आणि सौदा निश्चित करा$'), P], ['h', MB('^बदलांची विनंती करा$'), P], ['h', M('^ग्राहक ऑडिट क्रियाकलाप लॉग$'), K(280, 150)],
        ['h', M('^4 views$'), P], ['h', M('^2026-07-11 14:12$'), P]]); } },
    // Package comparison (a tier is hidden and shown again; no package is selected)
    { id: 'o4k', run: async (A, d) => {
      await steps(A, d, [page('पॅकेज तुलना'), ['h', M('^मल्टी-ऑप्शन पॅकेज तुलना'), P], ['h', M('^प्रमाणित मूलभूत लिफ्ट$'), K(280, 300)],
        ['h', M('^एसेंशन प्रीमियम सुईट$'), K(280, 300)], ['h', M('^सर्वात लोकप्रिय$'), P], ['h', M('^रॉयल व्हिस्टा प्रीमियम लक्झरी$'), K(280, 300)], ['h', MB('^हे पॅकेज निवडा$'), P]]); } },
    { id: 'o4l', run: async (A, d) => {
      await steps(A, d, [['h', M('^Feature-by-Feature Comparison Matrix$'), P],
        ...['^केबिन इंटीरियर डिझाईन$', '^डोअर ऑब्स्टॅकल सेन्सर$', '^लिफ्टचा वेग$', '^आणीबाणी बॅकअप सिस्टीम$', '^वारंटी कालावधी$', '^AMC मेंटेनन्स टियर$'].map(r => [row(TD(r), 500, 800)[0]]),
        ['h', M('^विक्री सादरीकरण टॉगल$'), K(250, 200)], ['t', M('^Show Luxury Tier$'), 1300], ['t', M('^Show Luxury Tier$'), 1000]]); } },
    // Version history (version 2 is opened, never made current)
    { id: 'o4m', run: async (A, d) => {
      await steps(A, d, [page('आवृत्ती इतिहास'), ['h', M('^कोटेशन आवृत्ती इतिहास आणि ऑडिट'), P], ['h', M('^Revision Chronology$'), P],
        ...['^VERSION 1$', '^VERSION 2$', '^VERSION 3$', '^VERSION 4$'].map(r => ['h', M(r), K(200, 70)]), ['h', M('^सक्रिय / पाठवले गेले$'), P],
        ['h', M('^Negotiation Summary$'), K(200, 80)]]); } },
    { id: 'o4n', run: async (A, d) => {
      await steps(A, d, [['h', M('^मागील आवृत्तीशी तुलना$'), P], ...['^Price \\(Inclusive GST\\)$', '^Warranty Duration$', '^Quotation Validity$'].map(r => [row(TD(r), 400, 900)[0]]),
        ['h', M('^फक्त अंतर्गत सेल्स कामासाठी नोंद'), K(400, 60)], ['t', M('^VERSION 2$'), 1300], ['h', M('^Quotation Version V2 Detailed Blueprint$'), P],
        ['h', M('^ग्राहकाने पाहिले आहे'), P], ['h', MB('^नवीन दुरुस्ती जोडा$'), P]]); } },
    // Discount approval (nothing submitted, approved, rejected or countered)
    { id: 'o4o', run: async (A, d) => {
      await steps(A, d, [page('सवलत आणि मंजुरी'), ['h', M('^सवलत आणि मंजुरी नियंत्रण कक्ष'), P], ['h', M('^सवलत मंजुरीसाठी नवीन अर्ज पाठवा$'), P], ['h', M('^५% मर्यादेपेक्षा'), P],
        ['h', M('^मागणी केलेली सवलत टक्केवारी$'), P], ['h', M('^EXCEEDS SALES LIMIT'), P], ['h', M('^सवलतीनंतर उरणारा नफा'), K(250, 60)], ['h', M('^सवलत देण्याचे ठोस कारण$'), P],
        ['h', MB('^मंजुरीसाठी सादर करा$'), P]]); } },
    { id: 'o4p', run: async (A, d) => {
      await steps(A, d, [['h', M('^प्रलंबित सवलत अर्ज$'), P], ['h', M('^Karan Malhotra \\(Penthouse\\)$'), P],
        ...['^BASELINE RATE$', '^DISCOUNT REQUESTED$', '^RESULTING MARGIN$'].map(r => ['h', M(r), K(110, 45)]), ['h', M('^SALES JUSTIFICATION REASON:$'), K(300, 50)],
        ['h', MB('^सवलत मंजूर करा$'), P], ['h', MB('^विनंती नाकारा$'), P], ['h', MB('^पर्यायी सवलत सुचवा$'), P],
        ['h', M('^CRITICAL HIGH-VALUE ESCALATION'), P], ['h', M('^चेतावनी:'), P]]); } },
    { id: 'o4q', run: async (A, d) => {
      await steps(A, d, [['h', M('^सवलत मंजुरीचा इतिहास आणि नोंदी$'), P], ['h', M('^Dr. Anurag Deshpande$'), P], ['h', M('^Requested discount: 4%'), P], ['h', M('^APPROVED$'), P],
        ['h', M('^Vikas Co-op Society$'), P], ['h', M('^Requested discount: 15%'), P], ['h', M('^REJECTED$'), P], ['h', M('^Rejection justification'), P]]); } },
    // E-delivery (nothing sent or scheduled)
    { id: 'o4r', run: async (A, d) => {
      await steps(A, d, [page('ई-वितरण केंद्र'), ['h', M('^कोटेशन पाठवा आणि ई-डिलिव्हरी'), P], ['h', M('^व्हॉट्सअ.?ॅप मेसेज प्रिव्ह्यू$'), K(280, 70)],
        ['h', M('^ब्रँडेड पीडीएफ डॉक्युमेंट ईमेल$'), K(280, 70)], ['h', M('^लक्षात ठेवा:'), P], ['h', M('^वैयक्तिक डिजिटल कव्हर संदेश$'), P], ['h', { sel: 'main textarea' }, P]]); } },
    { id: 'o4s', run: async (A, d) => {
      await steps(A, d, [['h', M('^वेळापत्रक नियंत्रण'), P], ['h', M('^त्वरित पाठवा$'), K(200, 50)], ['h', M('^भविष्यासाठी वेळ निश्चित करा$'), K(200, 50)],
        ['h', MB('^कोटेशन पाठवण्याची खात्री करा$'), P], ['h', M('^Scheduled Dispatch Queue$'), P], ['h', M('^जुने कोटेशन स्वयंचलितपणे रद्द$'), K(280, 60)],
        ['h', M('^वितरण इतिहास आणि ट्रॅकिंग नोंदी$'), P], ['h', M('^QUOTE VERSION 2$'), K(400, 50)], ['h', M('^Opened via Fallback Email'), P]]); } },
    // Quotation analytics (the filter is changed and set back)
    { id: 'o4t', run: async (A, d) => {
      await steps(A, d, [page('कोटेशन विश्लेषण'), ['h', M('^कोटेशन विश्लेषण आणि यश/अपयश बोर्ड'), P],
        ...['^एकूण पाठवलेले प्रस्ताव$', '^एकूण यश प्रमाण', '^सरासरी निर्णय कालावधी$', '^अपयशाचे मुख्य कारण$'].map(r => ['h', M(r), K(200, 100)]),
        ['t', MB('^व्यावसायिक लिफ्ट'), 1400], ['t', MB('^सर्व विभाग$'), 900]]); } },
    { id: 'o4u', run: async (A, d) => {
      await steps(A, d, [['h', M('^पॅकेज प्रकारानुसार यश प्रमाण$'), P], ['h', M('^Standard Package Tier$'), K(250, 50)], ['h', M('^कमी नमुन्याची चेतावणी$'), P],
        ['h', M('^भौगोलिक क्षेत्रानुसार यश प्रमाण$'), P], ['h', M('^Pune Central Region$'), K(250, 50)], ['h', M('^सविस्तर ऑडिट नोंदी$'), P],
        row(M('^Vikas Co-op Society$'), 800, 1100), ['h', M('^Competitor offered a longer'), P]]); } },
    // Pricing rules (nothing changed or locked)
    { id: 'o4v', run: async (A, d) => {
      await steps(A, d, [page('किंमत आणि नफा'), ['h', M('^किंमत नियम आणि नफा मार्जिन रचना'), P], ['h', M('^लिफ्ट प्रकारानुसार मूळ दर$'), P],
        ...['^VVVF Geared Traction$', '^VVVF Gearless Roomless \\(MRL\\)$', '^Hydraulic Compact Suite$'].map(r => ['h', M(r), K(250, 120)]),
        ['h', M('^प्रति जादा मजला वाढ दर'), P], ['h', M('^CONTRACT IMMUTABILITY POLICY ACTIVATED$'), K(400, 60)]]); } },
    { id: 'o4w', run: async (A, d) => {
      await steps(A, d, [['h', M('^नफ्याची अंतिम मर्यादा'), P], ['h', M('^Current Floor Limit$'), K(250, 70)], ['h', M('^PORTFOLIO SHIELDED SECURE$'), K(300, 50)],
        ['h', M('^वार्षिक देखभाल कंत्राट'), P], ['h', M('^Ascension Standard Shield$'), K(250, 120)], ['h', M('^Ascension Golden Armour$'), K(250, 120)],
        ['h', M('^सरकारी जीएसटी'), P], ['h', MB('^Lock Pricing Rules$'), P]]); } },
    { id: 'o4x', run: async (A, d) => {
      await steps(A, d, [[toTop], ...['कोटेशन तपशील', 'खर्च आणि नफा', 'पॅकेज तुलना', 'सवलत आणि मंजुरी', 'ई-वितरण केंद्र'].map(t => ['h', side(t), { pad: 3 }])]); } },
  ] },
  // Episode 5 (o5): the ten negotiation and closing pages, in menu order. Only looked at, filtered and switched: the bot's tone
  // and the counter-offer bundle (dropdowns, not saved), the staff / customer view of the deal terms, the contract's state, the
  // objection and filters. Ringed, never pressed: Save Bot Parameters, take over, approve / reject / new offer, verify terms,
  // accept and sign, add addendum, go to e-sign, verify OTP, request bypass, save feedback, approve commission.
  // Hidden as test tools: the live page's customer-reply simulator, the contract page's developer sandbox, and the OTP line that
  // says any four digits pass. The closed-won greeting and a footer of the counter page are built around the owner's name:
  // the greeting shows only "अभिनंदन!", the footer leaves the name out (plan issue 11).
  { id: 'o5',
    // the developer build-progress card at the top of each negotiation page ("… (Screen n of 10)", "Overall Platform Build Progress") is hidden
    setup: [A => A.login('मास्टर ॲडमिन कंट्रोल'), hideBox('^Overall Platform Build Progress', 160), hideBox('^ग्राहक प्रतिसाद सिम्युलेटर', 900, 700), hideBox('DEVELOPER TESTING SANDBOX', 360, 1000),
      hideBox('^\\*Enter any 4 digits', 40, 900), retext('^\\s*अभिनंदन,[^!]{1,40}!\\s*$', 'अभिनंदन!'),
      retext('सर्व निर्णय .{1,60}? यांच्या नेतृत्वाखाली ', 'सर्व निर्णय '), A => toTop(A), A => tag(A)], scenes: [
    { id: 'o5a', run: async (A, d) => { await tag(A);
      await steps(A, d, ['ऑटो-नेगोशिएशन बॉट', 'थेट संभाषण', 'काउंटर मंजुरी', 'करार निश्चिती', 'करारनामा निर्माता', 'ई-स्वाक्षरी रेकॉर्ड', 'सौदा समाप्ती घोषणा',
        'Objection Library', 'Competitor Battlecards', 'Win Celebration'].map(t => ['h', side(t), { pad: 3 }])); } },
    // Auto-negotiation bot
    { id: 'o5b', run: async (A, d) => {
      await steps(A, d, [page('ऑटो-नेगोशिएशन बॉट'), ['h', M('^ऑटो-नेगोशिएशन बॉट रचना'), P], ['h', M('^MARGIN GUARANTEES INTEGRITY LATCH$'), K(400, 50)],
        ['h', M('^नेगोशिएशन बॉट कंट्रोलर$'), P], ['h', M('^किमान नफा मर्यादा \\(Profit Floor'), K(300, 60)], ['h', M('^जास्तीत जास्त चर्चा फेऱ्या'), K(300, 60)]]); } },
    { id: 'o5c', run: async (A, d) => {
      await steps(A, d, [['h', M('^बॉटचे संभाषण कौशल्य आणि टोन$'), P], pick({ sel: 'main select' }, '^मूल्य-केंद्रित'), pick({ sel: 'main select' }, '^लवचिक'),
        pick({ sel: 'main select' }, '^आदरयुक्त'), ['h', M('^स्वयंचलित करार मंजुरी अधिकार$'), K(300, 60)], ['h', MB('^Save Bot Parameters$'), P]]); } },
    { id: 'o5d', run: async (A, d) => {
      await steps(A, d, [['h', M('^सध्या चालू असलेल्या चर्चा'), P], ['h', M('^Karan Malhotra \\(Penthouse\\)$'), K(300, 200)], ['h', M('^"If you can do'), P],
        ['h', M('^एआय बॉट चर्चेत$'), P], ['h', M('^Shree Krishna Developers$'), K(300, 200)], ['h', M('^मानवी मदतीची गरज$'), P],
        ['h', M('^Dr. Deshpande Clinic$'), K(300, 200)], ['h', M('^सौदा निश्चित झाला!$'), P], ['h', M('^शंका आणि उत्तर संच'), P]]); } },
    // Live negotiation thread (the customer-reply simulator is hidden)
    { id: 'o5e', run: async (A, d) => {
      await steps(A, d, [page('थेट संभाषण'), ['h', M('^थेट नेगोशिएशन टर्मिनल'), P], ['h', M('^मूळ आधार किंमत$'), K(150, 50)], ['h', M('^सध्याची बोलणी किंमत$'), K(150, 50)],
        ['h', M('^किमान नफा मर्यादा \\(FLOOR\\)$'), K(150, 50)], ['h', M('^\\(केवळ अंतर्गत कर्मचाऱ्यांनाच दिसते\\)$'), P]]); } },
    { id: 'o5f', run: async (A, d) => {
      await steps(A, d, [['h', M('^Hello, our society has reviewed'), K(300, 50)], ['h', M('^Hello Karan\\.'), K(300, 50)], ['h', M('^LOCK VERSION: AIEC-QT-1092-V2'), P],
        ['h', M('^That is better'), K(300, 50)], ['h', M('^LOCK VERSION: AIEC-QT-1092-V3'), P], ['h', MB('^ताबा घ्या \\(बॉट थांबवा\\)$'), P], ['h', MB('^💡 We can include'), P]]); } },
    // Counter-offer approval (the bundle dropdown is changed, nothing is approved, rejected or sent)
    { id: 'o5g', run: async (A, d) => {
      await steps(A, d, [page('काउंटर मंजुरी'), ['h', M('^काऊंटर-ऑफर मंजुरी कक्ष'), P], ['h', M('^Karan Malhotra \\(Penthouse\\)$'), K(250, 110)], ['h', M('^36m SLA$'), P],
        ['h', M('^मानक आधारभूत किंमत$'), K(110, 40)], ['h', M('^ग्राहकाची काउंटर-ऑफर$'), K(110, 40)], ['t', MB('^सवलत बंडलसह$'), 1300], ['t', MB('^सर्व काउंटर-ऑफर$'), 900]]); } },
    { id: 'o5h', run: async (A, d) => {
      await steps(A, d, [['h', M('^प्रकल्प नफा \\(MARGIN\\) परिणाम$'), K(140, 60)], ['h', M('^🚨 Borderline Margin Limit$'), P], ['h', M('^SECURITY MARGIN STANDARD'), K(400, 60)],
        pick({ sel: 'main select' }, '^१-वर्ष प्रीमियम AMC'), ['h', MB('^किंमत मंजूर करा$'), P], ['h', MB('^प्रस्ताव फेटाळा$'), P], ['h', MB('^नवीन ऑफर पाठवा$'), P]]); } },
    // Deal terms
    { id: 'o5i', run: async (A, d) => {
      await steps(A, d, [page('करार निश्चिती'), ['h', M('^करार अटी निश्चिती'), P], ['h', M('^TOTAL CONTRACT VALUE$'), K(200, 60)], ['h', M('^निश्चित लिफ्ट तपशील'), P],
        ['h', M('^पेमेंट टप्पे वेळापत्रक$'), P], ...['^बुकिंग आगाऊ रक्कम', '^उत्पादन सुरू करणे', '^साइटवर लिफ्ट साहित्य', '^यांत्रिक उभारणी', '^परवाना आणि हस्तांतरण'].map(r => [row(M(r), 500, 800)[0]])]); } },
    { id: 'o5j', run: async (A, d) => {
      await steps(A, d, [['h', M('^टप्पा १: प्रशासक'), K(300, 60)], ['h', MB('^तांत्रिक अटींच्या अचूकतेची खात्री करा$'), P], ['h', M('^टप्पा २: ग्राहकाची स्वाक्षरी'), K(300, 60)],
        ['h', MB('^करार अटी मान्य करा आणि स्वाक्षरी करा$'), P], ['h', MB('^स्टाफ$'), P], ['t', MB('^ग्राहक$'), 1300], ['t', MB('^स्टाफ$'), 900]]); } },
    // Contract builder (the state is switched and set back; the sandbox is hidden)
    { id: 'o5k', run: async (A, d) => {
      await steps(A, d, [page('करारनामा निर्माता'), ['h', M('^डिजिटल करारनामा निर्माता'), P], ['h', M('^अंतिम स्वाक्षरी रक्कम$'), K(200, 60)], ['h', M('^ग्राहकाचे राज्य$'), P],
        ['h', MB('^Maharashtra'), P], ['t', MB('^Karnataka'), 1200], ['h', MB('^Delhi'), P], ['h', MB('^Other \\(Goa\\)'), P],
        ['h', M('^We apply the specific laws of Karnataka'), P], ['t', MB('^Maharashtra'), 900]]); } },
    { id: 'o5l', run: async (A, d) => {
      await steps(A, d, [['h', M('^सोप्या भाषेतील ग्राहक सुरक्षा मार्गदर्शक$'), P],
        ...['^COMMERCIAL PRICING GUARANTEE$', '^LOCAL SAFETY LAW COMPLIANCE$', '^THE THREE-PARTY RESPONSIBILITY MODEL$'].map(r => ['h', M(r), K(250, 90)]),
        ['h', M('^जबाबदारी व व्यावसायिक दायित्व विभागणी$'), P], ...['^AIEC Supervision & Design$', '^Technician & Erector Site Security$', '^Client Civil Preparedness$'].map(r => ['h', M(r), K(200, 80)])]); } },
    { id: 'o5m', run: async (A, d) => {
      await steps(A, d, [['h', M('^अधिकृत कायदेशीर करारनामा मजकूर$'), P], ['h', M('^ALL INDIA ELEVATORS CONTRACT AGREEMENT'), P], ['h', M('^\\*Contract was cryptographically'), P],
        ['h', M('^विशेष प्रशासकीय पुरवणी पत्र'), P], ['h', MB('^पुरवणी पत्र जोडा$'), P], ['h', MB('^थेट ई-स्वाक्षरी प्रक्रियेकडे जा$'), P]]); } },
    // E-sign (nothing verified or requested; the "any four digits" line is hidden)
    { id: 'o5n', run: async (A, d) => {
      await steps(A, d, [page('ई-स्वाक्षरी रेकॉर्ड'), ['h', M('^ई-स्वाक्षरी केंद्र'), P], ['h', M('^E-Sign Execution Sequence$'), K(300, 150)],
        ['h', M('^२. स्वाक्षरी प्रक्रिया$'), P], ['h', M('^३. AIEC प्रति-स्वाक्षरी'), P], ['h', M('^\\+91'), P], ['h', { sel: 'main input[type=text]' }, P],
        ['h', MB('^ओटीपी पडताळणी करा$'), P], ['h', M('^TECHNICAL ASSISTANCE & ALTERNATIVES$'), K(300, 80)], ['h', MB('^REQUEST BYPASS$'), P]]); } },
    // Deal closed
    { id: 'o5o', run: async (A, d) => {
      await steps(A, d, [page('सौदा समाप्ती घोषणा'), ['h', M('^सौदा यशस्वीरीत्या पूर्ण'), P], ['h', M('^अभिनंदन!$'), P], ['h', M('^तुमचा लाइव्ह प्रगती प्रवास$'), P],
        ['h', M('^Pune Factory Order Transmitted'), K(300, 50)], ['h', M('^Shaft Site-Preparation Visit'), K(300, 50)], ['h', M('^तुमचे नियुक्त केलेले प्रोजेक्ट लीड$'), K(300, 120)],
        ['h', M('^श्री. रमेश गायकवाड$'), P]]); } },
    { id: 'o5p', run: async (A, d) => {
      await steps(A, d, [['h', M('^विक्री आणि कमिशन वाटप लेजर$'), P], ['h', M('^सर्वेक्षक कमिशन'), K(200, 50)], ['h', M('^विक्री प्रतिनिधी कमिशन'), K(200, 50)],
        ['h', M('^DISPATCHED TO FINANCE SYSTEM'), P], ['h', M('^ऑटोमेशन आणि लॉजिस्टिक्स ट्रॅकर$'), P], ['h', M('^पेमेंट शेड्युल यशस्वीरीत्या'), P],
        ['h', M('^सप्लायर मॅन्युफॅक्चरिंग ऑर्डर'), P], ['h', M("^CRM स्टेज 'Closed Won'"), P]]); } },
    // Objection library (a filter is changed and set back)
    { id: 'o5q', run: async (A, d) => {
      await steps(A, d, [page('Objection Library'), ['h', M('^ग्राहक आक्षेप निवारण स्क्रिप्ट$'), P], ['h', M('^Brand Safety & Lesser Known Brand$'), K(400, 200)], ['h', M('^94% Success$'), P],
        ...['^Installation Civil Disruption$', '^Fear of Infinite Project Delays$', '^Comparison to Unorganized Local Assemblers$'].map(r => ['h', M(r), K(400, 200)])]); } },
    { id: 'o5r', run: async (A, d) => {
      await steps(A, d, [['h', M('^क्षेत्रीय यश आणि परिणामकारकता$'), K(300, 80)], ['h', M('^Pune West$'), P], ['h', M('^Mumbai South$'), P], ['h', M('^Nagpur Central$'), P],
        ['h', MB('^सुरक्षा आणि कायदेशीर नियम$'), P], ['h', MB('^वेळ आणि विलंब$'), P], ['t', MB('^किंमत आणि मूल्य$'), 1300], ['t', MB('^ALL CATEGORIES$'), 900],
        ['h', MB('^नवीन स्क्रिप्ट सुचवा$'), P]]); } },
    // Competitor battlecards
    { id: 'o5s', run: async (A, d) => {
      await steps(A, d, [page('Competitor Battlecards'), ['h', M('^⚠️ केवळ अंतर्गत माहिती'), P], ['h', M('^स्पर्धक तुलना बॅटलकार्ड्स$'), P],
        ...['^Otis India / Schindler$', '^Regional Unorganized Fabricators$', '^Elite Custom Boutique Designers$'].map(r => ['h', M(r), K(380, 300)]),
        ['h', M('^किंमत श्रेणी: Premium Global'), P], ['h', M('^अंदाजित मार्केट शेअर$'), K(150, 50)]]); } },
    { id: 'o5t', run: async (A, d) => {
      await steps(A, d, [['h', M('^स्पर्धकांचे बलस्थान$'), P], ['h', M('^स्पर्धकांचे उणिवा$'), P], ['h', M('^AIEC चे मुख्य फायदे आणि मूल्य$'), P], ['h', M('^अंतिम पडताळणी: 2026-06-10$'), P],
        ['h', M('^बदलाव आवश्यक$'), P], ['h', MB('^माहिती अद्ययावत करा$'), P]]); } },
    // Win celebration (no feedback saved, no commission approved)
    { id: 'o5u', run: async (A, d) => {
      await steps(A, d, [page('Win Celebration'), ['h', M('^⚠️ केवळ अंतर्गत वापरासाठी'), P], ['h', M('^सदा सेवा! सौदा पूर्ण झाला!$'), P], ['h', M('^सहभागी कर्मचारी कमिशन आणि बक्षिसे$'), P],
        ...['^Sanjay Deshmukh$', '^Anand Shinde$', '^Ramesh Gaikwad$'].map(r => ['h', M(r), K(300, 150)]), ['h', M('^BONUS: \\+₹3,000$'), P], ['h', M('^CONTEST: \\+250 pts$'), P]]); } },
    { id: 'o5v', run: async (A, d) => {
      await steps(A, d, [['h', M('^सौदा पूर्वलक्ष्यी आढावा$'), P], ['h', { sel: 'main textarea' }, P], ['h', MB('^अभिप्राय जतन करा$'), P], ['h', M('^चालू सेल्स स्पर्धा लीडरबोर्ड$'), K(300, 120)],
        ['h', M('^1,850 / 2,000 pts$'), P], ['h', MB('^सप्लायर मॅन्युफॅक्चरिंग PO पहा$'), P], ['h', MB('^पेमेंट शेड्युल तपासा$'), P], ['h', MB('^कमिशन मंजूर करा$'), P]]); } },
    { id: 'o5w', run: async (A, d) => {
      await steps(A, d, [[toTop], ...['ऑटो-नेगोशिएशन बॉट', 'काउंटर मंजुरी', 'करारनामा निर्माता', 'ई-स्वाक्षरी रेकॉर्ड', 'सौदा समाप्ती घोषणा'].map(t => ['h', side(t), { pad: 3 }])]); } },
  ] },
  // Episode 6 (o6): the ten payment pages. Only looked at, switched and filtered: presets, the dispatch-delay preview, the preview
  // tab, filters, payment-method tabs, the loan tenure and step 2, the new-invoice tab and the dispute form (closed with Cancel).
  // Never pressed: save, activate, pay, mark paid, remind, escalate, dispute, pause, resume, verify, call, generate, download,
  // notice, hold or settle. The "milestone shift" what-if box is a product feature, so seg.keep stops the recorder hiding it.
  { id: 'o6', keep: 'मायलस्टोन शिफ्ट',
    setup: [A => A.login('मास्टर ॲडमिन कंट्रोल'), A => toTop(A), A => tag(A)], scenes: [
    { id: 'o6a', run: async (A, d) => { await tag(A);
      await steps(A, d, ['Payment Schedule', 'Payment Collection', 'Reminder Rules', 'Digital Checkout', 'Loan & EMI Application', 'Loan Desk & Reconciliation',
        'Invoices & Credit Notes', 'Payment Ledger & Receipts', 'Overdue Escalations', 'Disputes & Refunds'].map(t => ['h', side(t), { pad: 3 }])); } },
    // Payment schedule (a preset is tried and set back; nothing saved or activated)
    { id: 'o6b', run: async (A, d) => {
      await steps(A, d, [page('Payment Schedule'), ['h', M('^पेमेंट टप्पे वेळापत्रक सेटअप$'), P], ['h', M('^सक्रिय करार संदर्भ$'), K(300, 60)], ['h', M('^एकूण मान्य करार मूल्य$'), K(150, 60)],
        ['h', M('^CLIENT / SITE$'), K(200, 50)], ['h', M('^ELEVATOR TYPE$'), K(160, 50)], ['h', M('^मानक वेळापत्रक प्रीसेट$'), P],
        ['h', MB('^४-टप्पा मानक'), P], ['t', MB('^३-टप्पा एक्सप्रेस'), 1100], ['h', MB('^५-टप्पा हाय-राइज'), P], ['h', MB('^बँक गॅरंटी \\(BG/LC\\)'), P], ['t', MB('^४-टप्पा मानक'), 900]]); } },
    { id: 'o6c', run: async (A, d) => {
      await steps(A, d, [['h', M('^Stage Breakdowns & Trigger Setup$'), P], ['h', M('^भार \\(%\\)$'), K(150, 60)], ['h', M('^रक्कम \\(₹\\)$'), K(150, 60)],
        ['h', M('^मायलस्टोन ट्रिगर$'), K(150, 60)], ['h', { sel: 'main select', rx: 'करार स्वाक्षरीवर' }, P], ['h', M('^अंदाजित देय तारीख$'), K(120, 60)],
        ['h', M('^STAGE #4$'), K(600, 100)], ['h', M('^Sum: 100.0%'), P]]); } },
    { id: 'o6d', run: async (A, d) => {
      await steps(A, d, [['h', M('^मायलस्टोन शिफ्ट सिम्युलेटर$'), K(400, 80)], ['t', MB('^Delayed \\(\\+7d\\)$'), 1300], ['h', M('^Simulating \\+7 days'), P],
        ['h', M('^\\+7d$'), P], ['h', M('^अंदाजित देय तारीख$'), K(120, 60)], ['t', MB('^On-Time \\(\\+0d\\)$'), 900]]); } },
    { id: 'o6e', run: async (A, d) => {
      await steps(A, d, [[toTop], ['t', MB('^ग्राहक पोर्टल पूर्वावलोकन$'), 1500], ['h', M('^CUSTOMER PORTAL VIEW'), P], ['h', M('^Total Investment Schedule$'), K(500, 80)],
        ['h', M('^PAID & RECEIPTED$'), K(500, 80)], ['h', M('^Pending Milestone$'), K(500, 80)], ['h', M('^Target Due Date: 2026-08-25$'), P],
        ['h', MB('^मसुदा जतन करा$'), P], ['h', MB('^सक्रिय आणि सिंक करा$'), P]]); } },
    // Payment collection (a status filter is used and set back; no payment marked, no reminder, escalation, dispute or pause)
    { id: 'o6f', run: async (A, d) => {
      await steps(A, d, [page('Payment Collection'), ['h', M('^पेमेंट संकलन डॅशबोर्ड$'), P], ['h', M('^एकूण जमा$'), K(250, 70)], ['h', M('^एकूण उर्वरित थकबाकी$'), K(250, 70)],
        ['h', M('^एकूण थकीत धोका$'), K(250, 70)], sels, pickN(0, '^थकीत$'), ['h', sel('sel1'), P], ['h', sel('sel2'), P], pickN(0, '^स्थिती: सर्व स्थिती$')]); } },
    { id: 'o6g', run: async (A, d) => {
      await steps(A, d, [['h', M('^PAYMENT STAGE$'), K(300, 120)], ['h', M('^TOTAL AMOUNT DUE$'), K(140, 50)], ['h', M('^SALES OWNER$'), K(140, 50)],
        ['h', M('^प्राप्त रक्कम$'), K(120, 50)], ['h', M('^उर्वरित शिल्लक$'), K(120, 50)],
        ...['^भरले म्हणून नोंदवा$', '^रिमाइंडर पाठवा$', '^वरिष्ठांकडे पाठवा$'].map(r => ['h', MB(r), P]), ['h', M('^वाद नोंदवा$'), P], ['h', M('^थंबवा$'), P]]); } },
    { id: 'o6h', run: async (A, d) => {
      await steps(A, d, [['h', M('^Dispute Logged:'), K(400, 50)], ['h', M('^Mehta Heights$'), K(450, 300)], ['h', M('^Nudges Paused:'), K(400, 60)], ['h', M('^पुन्हा सुरू करा$'), P]]); } },
    // Reminder rules (no rule added or edited, the test run is not started, no reminder resumed)
    { id: 'o6i', run: async (A, d) => {
      await steps(A, d, [page('Reminder Rules'), ['h', M('^स्वयंचलित भरणा रिमाइंडर नियम संरचना$'), P], ['h', M('^सक्रिय एस्केलेशन रिमाइंडर नियम$'), P],
        ...['^Pre-Due Upcoming Courtesy Nudge$', '^Due Date Official Digital Invoice$', '^Post-Due First Grace Nudge$', '^Post-Due Escalated Notice & Admin Task$', '^Severe Overdue Direct Call Task$']
          .map(r => ['h', M(r), K(700, 70)])]); } },
    { id: 'o6j', run: async (A, d) => {
      await steps(A, d, [[toTop], ['h', M('^ऑप्ट-आउट पालन आणि डीएनडी संरक्षण$'), K(600, 60)], ['h', M('^नमूना टप्प्यासाठी प्रत्यक्ष टाइमलाइन सिमुलेशन$'), P],
        ['h', M('^22 Aug 2026 \\(-3 days pre-due\\)$'), K(600, 70)], ['h', M('^25 Aug 2026 \\(Due Date\\)$'), K(600, 70)], ['h', M('^Trigger Offset: 15 days$'), K(600, 70)],
        ['h', M('^Shanti Niwas Co-op'), K(350, 150)], ['h', MB('^रिमायंडर पुन्हा सुरू करा$'), P]]); } },
    // Digital checkout (payment methods switched; nothing paid)
    { id: 'o6k', run: async (A, d) => {
      await steps(A, d, [page('Digital Checkout'), ['h', M('^एआयईसी डिजिटल चेकआउट$'), P], ['h', M('^SSL 256-BIT ENCRYPTED$'), P], ['h', M('^भरण्यासाठी टप्पा निवडा$'), P],
        ['h', { sel: 'main select' }, P], ['h', M('^प्रमाणित टप्पा देय रक्कम$'), K(600, 80)], ['h', M('^Site: Kothrud'), P]]); } },
    { id: 'o6l', run: async (A, d) => {
      await steps(A, d, [['h', M('^पसंतीची पेमेंट पद्धत निवडा$'), P], ['h', MB('^यूपीआय पेमेंट'), P], ['t', MB('^क्रेडिट / डेबिट कार्ड'), 1200], ['t', MB('^नेट बँकिंग'), 1200],
        ['t', MB('^यूपीआय पेमेंट'), 900], ['h', MB('^आता सुरक्षित पेमेंट करा'), P], ['h', M('^१००% सुरक्षित आणि जीएसटी सुसंगत'), P],
        ['h', M('^हप्त्यांची सोय हवी आहे का\\?$'), K(600, 60)], ['h', MB('^कर्ज / ईएमआय साठी अर्ज करा$'), P]]); } },
    // Loan and EMI application (tenure chosen, step 2 opened; nothing applied for)
    { id: 'o6m', run: async (A, d) => {
      await steps(A, d, [page('Loan & EMI Application'), ['h', M('^एआयईसी लिफ्ट कर्ज आणि ईएमआय पोर्टल$'), P], ['h', M('^1\\. पात्रता व रक्कम$'), K(800, 30)],
        ['h', M('^लिफ्ट प्रकल्प डील निवडा$'), K(300, 60)], ['h', M('^मासिक व्यवसाय / कौटुंबिक उत्पन्न$'), K(300, 60)], ['h', M('^कर्ज रक्कम \\(₹\\)$'), K(700, 60)],
        ['h', M('^कालावधी \\(महिने\\)$'), K(700, 60)], ['t', MB('^24 Months$'), 1100], ['h', M('^पात्रता प्री-चेक पास!$'), K(600, 60)]]); } },
    { id: 'o6n', run: async (A, d) => {
      await steps(A, d, [['t', MB('^2\\. पार्टनर व ईएमआय प्लॅन$'), 1500], ['h', M('^फायनान्सिंग पार्टनर निवडा$'), P],
        ...['^Bajaj Finserv Commercial EMI$', '^HDFC Bank Infra Equipment Finance$', '^Tata Capital Equipment Loan$'].map(r => ['h', { rx: r, sel: 'main button *, main button' }, K(220, 80)]),
        ['h', M('^रोख विरुद्ध ईएमआय पारदर्शकता तुलना$'), P], ['h', M('^एआयईसी थेट रोख किंमत$'), K(200, 80)], ['h', M('^मासिक ईएमआय रक्कम$'), K(200, 80)],
        ['h', M('^एकूण ईएमआय परतफेड रक्कम$'), K(200, 80)], ['h', M('^तुमचा ईएमआय अर्ज ट्रॅकर$'), P]]); } },
    // Loan desk (a status filter is used and set back; nothing verified, escalated, reverted or called)
    { id: 'o6o', run: async (A, d) => {
      await steps(A, d, [page('Loan Desk & Reconciliation'), ['h', M('^कर्ज पार्टनर एकत्रीकरण व सलोखा डेस्क$'), P],
        ...['^एकूण वितरित रक्कम$', '^सरासरी वितरण वेळ$', '^एकूण मंजूर दर$', '^प्रक्रियेतील कर्जे$'].map(r => ['h', M(r), K(200, 80)]),
        ['h', TD('^loan_app_101'), P], ['h', TD('^Bajaj Finserv Commercial EMI'), P], ['h', TD('^₹ 4,50,000'), P]]); } },
    { id: 'o6p', run: async (A, d) => {
      await steps(A, d, [['t', MB('^विंलबित / जोखीम$'), 1200], ['h', M('^DELAYED \\(> 3 DAYS\\)$'), P], ['h', MB('^वितरण पावतीची खात्री करा$'), P], ['h', MB('^Escalate Desk$'), P],
        ['t', MB('^सर्व स्थिती$'), 900], ['h', M('^UTR: BAJAJ-DISB-99812$'), P], ['h', M('^थेट नोडल संपर्क$'), P], ['h', M('^Nodal Officer: Rajesh'), K(250, 150)]]); } },
    // Invoices (a type filter is used and set back; the new-invoice form is only looked at)
    { id: 'o6q', run: async (A, d) => {
      await steps(A, d, [page('Invoices & Credit Notes'), ['h', M('^Tax Invoice & Credit Note Generator$'), P], ['h', M('^INV-2026-001$'), K(450, 200)], ['h', M('^GSTIN: 27AABCD'), P],
        ['h', M('^Taxable Value:$'), K(400, 30)], ['h', M('^GST \\(18%\\): ₹22,882$'), P], pickN(0, '^Stage Invoices$'), ['h', sel('sel0'), P], pickN(0, '^All Invoice Types$')]); } },
    { id: 'o6r', run: async (A, d) => {
      await steps(A, d, [['t', MB('^Issue New GST Invoice$'), 1300], ['h', M('^Auto-Generate GST Tax Invoice$'), P], ['h', M('^Invoice amounts are derived strictly'), P],
        ['h', M('^Select Customer Deal \\*$'), K(500, 60)], ['h', M('^Select Payment Stage Record \\*$'), K(500, 60)],
        ['h', MB('^Generate GST Compliant Invoice$'), P], ['t', MB('^Invoices Ledger$'), 900]]); } },
    // Payment ledger and the customer's instalment view (a method filter is used and set back; nothing exported or downloaded)
    { id: 'o6s', run: async (A, d) => {
      await steps(A, d, [page('Payment Ledger & Receipts'), ['h', M('^Payment Receipts & Account History$'), P],
        ...['^TOTAL AGREED PROJECT VALUE$', '^TOTAL AMOUNT PAID TO DATE$', '^RUNNING BALANCE REMAINING$'].map(r => ['h', M(r), K(250, 90)]),
        pickN(0, '^UPI'), pickN(0, '^All Payment Methods$'), ['h', M('^RCP-pay_1$'), K(700, 150)], ['h', M('^Reference / Bank UTR Number:$'), K(300, 50)],
        ['h', M('^Linked Tax Invoice:$'), K(300, 50)], ['h', MB('^View Official Receipt$'), P]]); } },
    { id: 'o6t', run: async (A, d) => {
      await steps(A, d, [['h', M('^हप्ते आणि देयके$'), K(700, 50)], ['h', M('^Installment Payment Progress$'), K(700, 50)], ['h', M('^Stage 3 Installment Action Required'), K(700, 60)],
        ['h', M('^STAGE_01$'), K(700, 120)], ['h', MB('^Download Receipt$'), P], ['h', M('^Eligible for 0% EMI Loan Financing$'), P]]); } },
    // Overdue escalations (a tier filter is used and set back; no call logged, notice sent or hold flagged)
    { id: 'o6u', run: async (A, d) => {
      await steps(A, d, [page('Overdue Escalations'), ['h', M('^Overdue Payment Escalation Desk$'), P], ['h', M('^Human judgment review'), P], sels, ['h', sel('sel0'), P],
        pickN(0, '^Tier 1'), pickN(0, '^Tier 3'), pickN(0, '^All Escalation Tiers$'), ['h', M('^TIER 3: CONSIDER INSTALLATION HOLD$'), P]]); } },
    { id: 'o6v', run: async (A, d) => {
      await steps(A, d, [['h', M('^OVERDUE AMOUNT & DELAY$'), K(160, 60)], ['h', M('^⚠️ 14 Days Past Due$'), P], ['h', M('^Account Context & Relationship Profile$'), K(700, 60)],
        ['h', M('^Last Call Logged Outcome:$'), K(600, 70)], ['h', M('^📅 Promised Clearance Date'), P],
        ...['^Log Call Disposition$', '^Send Formal Notice Template$', '^Flag to Pause Installation Progress$'].map(r => ['h', MB(r), P])]); } },
    // Disputes and refunds (the resolution form is opened and closed with Cancel; nothing settled)
    { id: 'o6w', run: async (A, d) => {
      await steps(A, d, [page('Disputes & Refunds'), ['h', M('^Refund & Dispute Management Desk$'), P], ['h', M('^DISP-9901$'), K(800, 250)], ['h', M('^DISPUTED AMOUNT$'), K(120, 60)],
        ['h', M('^CUSTOMER DISPUTE REASON & EVIDENCE:$'), K(800, 80)], ['h', M('^Evidence Attached:'), P], ['h', M('^SLA: 24h Review Window$'), P],
        ['h', M('^Downstream Financial Ripple Awareness:$'), K(800, 50)]]); } },
    { id: 'o6x', run: async (A, d) => {
      await steps(A, d, [['t', MB('^Investigate & Finalize Dispute Resolution$'), 1300], ['h', M('^Finalize Dispute Resolution Workflow$'), P],
        ...['^Full Refund$', '^Partial Refund$', '^Rejected$'].map(r => ['h', MB(r), P]), ['h', M('^Resolution Explanation & Audit Notes \\*$'), K(400, 60)],
        ['h', MB('^Execute Settlement$'), P], ['t', MB('^Cancel$'), 900], ['h', MB('^View Credit Notes Ledger$'), P]]); } },
    { id: 'o6y', run: async (A, d) => {
      await steps(A, d, [[toTop], ...['Payment Schedule', 'Reminder Rules', 'Digital Checkout', 'Loan & EMI Application', 'Invoices & Credit Notes', 'Payment Ledger & Receipts']
        .map(t => ['h', side(t), { pad: 3 }])]); } },
  ] },
  // Episode 7 (o7): the nine field-operation pages. Only looked at, switched and filtered: a map layer, the job filter, the feed's
  // module filter, a site's details, the technician's evidence tab, the territory tabs, the heatmap timeframe, the visit filter.
  // Never pressed: assign, broadcast, call, acknowledge, escalate, flag, distress ping, create, next, bulk approve or reset.
  // Hidden as test tools: the GPS drift / link-drop triggers, the "vector sandbox" map mode button, the routing collision switch,
  // the SOS dispatch simulator, the build-progress card of the audit pages, the routing tie-breaker test box and "Reset Data".
  // The SOS alert cannot be closed without acknowledging it: after it is shown, it is set aside (and the narration says so).
  { id: 'o7',
    setup: [A => A.login('मास्टर ॲडमिन कंट्रोल'), hideBox('^SIMULATION TRIGGERS$', 120, 420), hideBox('VECTOR SANDBOX$', 44, 200),
      hideBox('^Simulate Admin Collision', 60, 260), hideBox('^Field SOS Dispatch Simulator', 200), hideBox('^PROJECT PROGRESS MONITOR$', 120),
      hideBox('Geo-Routing Tie-Breaker Simulator', 320), hideBox('^Reset Data$', 50, 160), A => toTop(A), A => tag(A)], scenes: [
    { id: 'o7a', run: async (A, d) => { await tag(A);
      await steps(A, d, ['थेट ऑपरेशन्स', 'मार्ग जुळणी', 'तात्काळ डेस्क', 'थेट फीड', 'सर्वेक्षक ऑडिट', 'तंत्रज्ञ ऑडिट', 'प्रदेश नियंत्रण', 'लीड हीटमॅप', 'भू-पडताळणी']
        .map(t => ['h', side(t), { pad: 3 }])); } },
    // Live operations map
    { id: 'o7b', run: async (A, d) => {
      await steps(A, d, [page('थेट ऑपरेशन्स', 2600), ...['^STAFF ON-DUTY$', '^LEADS TODAY$', '^JOBS IN-PROGRESS$', '^ALERTS \\(OFFLINE\\)$'].map(r => ['h', M(r), K(200, 60)]),
        ['h', MB('^LIVE STREET MAP$'), P], ['h', M('^Amit$'), P], ['h', M('^Kiran$'), P], ['h', M('^SOP HUB$'), P], ['h', M('^LEAD$'), P]]); } },
    { id: 'o7c', run: async (A, d) => {
      await steps(A, d, [['h', M('^Map Layers$'), K(250, 60)], ...['^Field Surveyors$', '^Installation Techs$', '^Active Lead Pins$', '^Install SOP Hubs$', '^Territory Zones$'].map(r => ['h', M(r), P]),
        ['t', M('^Demand Heatmap$'), 1300], ['h', M('^Geofences Lock$'), P], ['t', M('^Demand Heatmap$'), 800], ['h', M('^LIVE SECURITY TELEMETRY FEED$'), K(250, 60)]]); } },
    // Route matching (the job filter is used and set back; nobody is assigned)
    { id: 'o7d', run: async (A, d) => {
      await steps(A, d, [page('मार्ग जुळणी', 2400), ['h', M('^Current Dispatch Index$'), K(400, 70)], ['h', M('^Total Fleet Load Balancing Index$'), K(400, 70)],
        ['h', M('^Dispatch Pending Desk$'), P], ['t', MB('^Installs$'), 1200], ['t', MB('^All \\(6\\)$'), 900],
        ['h', M('^Site Survey: COMMERCIAL Elevator Shaft$'), K(260, 150)], ['h', M('^Client: Rohan Deshmukh$'), P], ['h', M('^5 Floors$'), P]]); } },
    { id: 'o7e', run: async (A, d) => {
      await steps(A, d, [['h', M('^Matching Recommendation for Task'), K(500, 60)], ['h', M('^OPTIMIZED PICK$'), P], ['h', M('^Amit Sharma$'), K(550, 70)],
        ['h', M('^1.9 km away$'), P], ['h', M('^9 mins ETA$'), P], ['h', M('^1 open tasks$'), P], ['h', M('^91%$'), P],
        ['h', M('^Leave & Capacity Exclusions:'), K(500, 50)], ['h', MB('^Assign'), P]]); } },
    // SOS desk: the alert, then set aside to show the desk (nothing acknowledged, called or broadcast)
    { id: 'o7f', run: async (A, d) => {
      await steps(A, d, [page('तात्काळ डेस्क', 1800), ['h', M('^CRITICAL: ACTIVE DISTRESS SOS FIRED!$'), P], ['h', M('^This emergency bypass'), P],
        ['h', M('^Distress Site:$'), K(380, 30)], ['h', M('^Staff Phone:$'), K(380, 30)], ['h', M('^Dispatched:$'), K(380, 30)],
        ['h', M('^Call Agent'), P], ['h', MB('^Acknowledge Distress$'), P]]); } },
    { id: 'o7g', run: async (A, d) => {
      await steps(A, d, [['h', { rx: 'Backup Escalation', sel: 'body *' }, P], ['h', M('^CRITICAL: ACTIVE DISTRESS SOS FIRED!$'), K(400, 200)],
        [hideBox('^CRITICAL: ACTIVE DISTRESS SOS FIRED!$', 800)], [A => A.sleep(900)], ['h', M('^Current Dispatch & Acknowledge Index$'), K(400, 70)]]); } },
    { id: 'o7h', run: async (A, d) => {
      await steps(A, d, [['h', M('^CRITICAL HAZARD: Multi-SOS Proximity Cluster'), K(700, 60)], ['h', MB('^All Alerts \\(3\\)$'), P], ['h', MB('^Unacknowledged \\(1\\)$'), P],
        ['h', M('^SITE ACCIDENT$'), K(380, 120)], ['h', M('^AGGRESSIVE CUSTOMER$'), K(380, 120)], ['h', M('^VEHICLE BREAKDOWN$'), K(380, 120)],
        ['h', M('^Distress Fired \\(Pending Admin Ack\\)$'), P], ['h', M('^Response Forces Mobilized$'), P], ['h', M('^SOP Audit Resolved$'), P]]); } },
    // Live feed (a module filter is used and set back; the "simulate client action" button is hidden by the recorder)
    { id: 'o7i', run: async (A, d) => {
      await steps(A, d, [page('थेट फीड'), ['h', M('^System Activity Timeline$'), P],
        ...['^New Inbound Lead Captured$', '^Auto-Quotation Dispatched$', '^Site Survey Assigned to Partner$', '^Advance Payment Received$', '^Guide Rail Alignment Approved$',
          '^Custom Cabin & Motors Dispatched$'].map(r => ['h', M(r), K(600, 70)])]); } },
    { id: 'o7j', run: async (A, d) => {
      await steps(A, d, [[toTop], ['h', M('^MODULE:$'), P], ['t', MB('^Payments$'), 1300], ['t', MB('^Installation$'), 1300], ['t', MB('^All$'), 900],
        ['h', { sel: 'main select' }, P], ['h', M('^\\(System\\)$'), P], ['h', M('^\\(Supplier\\)$'), P]]); } },
    // Surveyor audit (a site's details are opened; no call, chat, distress ping or flag)
    { id: 'o7k', run: async (A, d) => {
      await steps(A, d, [page('सर्वेक्षक ऑडिट'), ['h', M('^Anil Kamble$'), K(400, 80)], ...['^ODOMETER TRACE$', '^AUDITS LOGGED$', '^MEAN AUDIT SLA$', '^DUPLICITY HOLDS$'].map(r => ['h', M(r), K(150, 80)]),
        ['h', { sel: 'main select' }, P], ['h', { sel: 'main input[type=date]' }, P]]); } },
    { id: 'o7l', run: async (A, d) => {
      await steps(A, d, [['h', M('^Site Audits Completed$'), P], ['t', M('^Aditya Horizon Complex$'), 1200], ['h', M('^Excessive Site Duration'), P], ['h', M('^Possible Duplicate Ping'), P],
        ['h', M('^TRANSIT TRACE TERMINATED'), K(400, 80)], ['h', M('^Geomapped Polyline Path Traveled$'), K(500, 60)], ['h', M('^Device Died Mid-Day$'), P],
        ['h', { rx: '^Call Auditor', sel: 'main button, main a' }, P], ['h', MB('^Signal Distress Ping$'), P]]); } },
    // Technician audit (the evidence tab is opened; nothing escalated, called or approved)
    { id: 'o7m', run: async (A, d) => {
      await steps(A, d, [page('तंत्रज्ञ ऑडिट'), ['h', M('^INSTALLATION JOB RECORD$'), K(400, 60)], ['h', M('^DEPLOYED SHIFT AUDITS$'), P], ['h', M('^Check-in: 08:45 AM$'), P],
        ['h', M('^GPS SITE OFFSET$'), K(140, 50)], ['h', M('^CHECK-IN ACCURACY$'), K(140, 50)], ['h', M('^GPS Verified within 30m Site Perimeter$'), P]]); } },
    { id: 'o7n', run: async (A, d) => {
      await steps(A, d, [['h', M('^SAFETY VIOLATION ALERT$'), K(400, 100)], ['h', MB('^Trigger Emergency Escalation Protocol'), P], ['h', M('^Completed: 3/5 Steps$'), P],
        ['h', M('^Traction Motor Rigging & Overhead Pulley Anchored$'), K(600, 70)], ['h', M('^Verified at 01:45 PM by Rajesh Patel$'), P],
        ['h', M('^Over-speed Governor & Brake Pad Integration$'), K(600, 70)], ['h', M('^Incomplete Checkout Alert Active$'), K(500, 60)]]); } },
    { id: 'o7o', run: async (A, d) => {
      await steps(A, d, [['t', MB('^Evidence Files \\(2\\)$'), 1300], ['h', M('^Uploaded Evidence Audits$'), P], ['h', M('^Guide Rails Level Laser Verification$'), K(500, 60)],
        ['h', M('^Traction Drive Rigging Point$'), K(500, 60)], ['h', M('^Real-time Device Telemetry Trace$'), K(600, 60)], ['h', M('^GPS Precision Alert'), P], ['t', MB('^SOP Steps Audit$'), 800]]); } },
    // Territory control (the draw and handover tabs are opened; nothing created or handed over)
    { id: 'o7p', run: async (A, d) => {
      await steps(A, d, [page('प्रदेश नियंत्रण', 2400), ...['^TOTAL GEOFENCES$', '^COVERAGE RATE$', '^MONTHLY TARGET$', '^UNASSIGNED LEADS$'].map(r => ['h', M(r), K(200, 60)]),
        ['h', M('^Pune North \\(Chakan\\)$'), K(350, 150)], ['h', M('^TARGET LEADS$'), K(100, 50)], ['h', M('^CONV. RATE$'), K(100, 50)], ['h', M('^ASSIGNED SURVEYOR\\(S\\)$'), P],
        ['h', M('^Mid-Route Protection Active:'), K(350, 60)]]); } },
    { id: 'o7q', run: async (A, d) => {
      await steps(A, d, [['t', MB('^Draw Geofence$'), 1300], ['h', M('^PINCODE CLUSTERS / PREDEFINED PRESETS$'), P], ['h', MB('^PCMC Chakan$'), P], ['h', MB('^CREATE POLYGON GEOFENCE$'), P],
        ['t', MB('^Split/Handover$'), 1300], ['h', M('^Territory & Surveyor Handover$'), P], ['h', M('^1. OUTGOING/OVERLOADED SURVEYOR$'), K(350, 60)], ['h', M('^2. INCOMING/BACKUP SURVEYOR$'), K(350, 60)],
        ['t', MB('^List & Stats$'), 800]]); } },
    // Lead heatmap (the timeframe is switched to five years)
    { id: 'o7r', run: async (A, d) => {
      await steps(A, d, [page('लीड हीटमॅप', 2400), ['h', M('^Lead Density & Demand Heatmap$'), P], ['h', MB('^Leads Captured$'), P], ['h', MB('^Deals Closed$'), P],
        ['t', MB('^5-Year \\(Historic\\)$'), 1500], ['h', M('^NORMALIZED DENSITY$'), K(200, 120)], ['h', M('^ACTIVE TRACKED ZONE$'), K(350, 120)], ['h', M('^DENSITY RATIO$'), K(120, 50)],
        ['h', M('^Drill Down: Pune Leads$'), K(350, 60)]]); } },
    // Geo-verification (the visit filter is used and set back; nothing approved)
    { id: 'o7s', run: async (A, d) => {
      await steps(A, d, [page('भू-पडताळणी'), ['h', M('^Site Visit Geo-Verification$'), P], ['h', M('^MIN GEO-MATCH CONFIDENCE$'), K(300, 60)], ['h', M('^MAX ACCEPTABLE DEVICE GPS RADIUS$'), K(300, 60)],
        ['h', M('^Rules:'), P], ['h', M('^VERIFIED MATCH$'), K(250, 350)], ['h', M('^98% Match$'), P], ['h', M('^Gps Accuracy: ±8m$'), P]]); } },
    { id: 'o7t', run: async (A, d) => {
      await steps(A, d, [['t', MB('^Flagged'), 1300], ['h', M('^FLAGGED MISMATCH$'), K(250, 350)], ['h', M('^11% Match$'), P], ['t', MB('^All Submissions'), 1000],
        ['h', M('^PENDING VERIFICATION$'), K(250, 350)], ['h', M('^89% Match$'), P], ['h', MB('^Bulk Approve'), P]]); } },
    { id: 'o7u', run: async (A, d) => {
      await steps(A, d, [[toTop], ...['थेट ऑपरेशन्स', 'मार्ग जुळणी', 'तात्काळ डेस्क', 'तंत्रज्ञ ऑडिट', 'भू-पडताळणी'].map(t => ['h', side(t), { pad: 3 }])]); } },
  ] },
  // Episode 8 (o8): six report pages (Custom Report Builder and Supplier SLA do not open in the app today, plan issue 6).
  // Only looked at, switched and filtered: the funnel filter, a lost-reason list, the revenue period, the outlier switch, the
  // aging filter, an exception's details, the leaderboard tabs and weights panel, the matrix swap and sort; all set back.
  // Never pressed: refresh, sync, snooze, resolve, escalate, reason edit, refund, CSV or report download, reset demo seeds.
  // The funnel and the conversion matrix make new demo figures on every load, so the narration names none of theirs.
  // The revenue page writes the owner's name into two sentences; they are rewritten without it (plan issue 11).
  { id: 'o8',
    setup: [A => A.login('मास्टर ॲडमिन कंट्रोल'), hideBox('^पूर्वलक्षी आंशिक परतावा सिम्युलेटर$', 260), hideBox('^डेमो सीड्स रीसेट करा$', 50, 220),
      hideBox('^.{0,4}NANO BANANA POWERED$', 40, 220), retext('संचालक श्री\\.?\\s.{1,40}? यांच्यासाठी ', 'संचालकांसाठी '), retext('संचालक .{1,40}? यांनी सेट', 'संचालकांनी सेट'),
      A => toTop(A), A => tag(A)], scenes: [
    { id: 'o8a', run: async (A, d) => { await tag(A);
      await steps(A, d, ['विक्री फनेल', 'महसूल आणि नफा', 'रोख प्रवाह आणि थकीत', 'अलर्ट आणि अपवाद', 'कामगिरी रँकिंग', 'प्रदेश रूपांतरण']
        .map(t => ['h', side(t), { pad: 3 }])); } },
    // Sales funnel (the surveyor filter is tried and set back; a lost-reason list is opened and closed)
    { id: 'o8b', run: async (A, d) => {
      await steps(A, d, [page('विक्री फनेल', 2000), ['h', M('^सेल्स फनेल ॲनालिटिक्स$'), P], ...['^एकूण फिल्टर लीड्स$', '^एकूण फनेल यश दर$', '^सर्वात मोठा अडथळा टप्पा$'].map(r => ['h', M(r), K(250, 120)]),
        ['t', MB('^सर्व्हेयर$'), 1000], pickN(0, '^Amit Sharma'), ['t', MB('^प्रदेश$'), 1000], ['t', MB('^लीड स्त्रोत$'), 900], ['t', MB('^सर्व लीड्स$'), 900]]); } },
    { id: 'o8c', run: async (A, d) => {
      await steps(A, d, [['h', M('^फनेल प्रगती रेल्वे$'), K(500, 60)], ...['^नोंदणीकृत ग्राहक$', '^पात्र ग्राहक$', '^कोटेशन सादर$', '^वाटाघाटी सुरू$', '^यशस्वी विक्री$'].map(r => ['h', M(r), K(480, 90)]),
        ['h', M('^अडकलेला टप्पा$'), P]]); } },
    { id: 'o8d', run: async (A, d) => {
      await steps(A, d, [['h', M('^सरासरी दिवस विश्लेषण$'), K(500, 200)], ['h', M('Primary Stall Point$'), P], ['h', M('^नाकारलेले ग्राहक विश्लेषण$'), K(350, 60)],
        [A => A.page.evaluate(() => { const c = [...document.querySelectorAll('main *')].find(e => e.children.length === 0 && /^[1-9]\d* लीड$/.test((e.textContent || '').trim()));
          let x = c; while (x && !/तपशील पाहण्यासाठी|यादी उघडी/.test(x.innerText || '')) x = x.parentElement; if (x) x.dataset.vh = 'rsn'; })],
        ['t', sel('rsn'), 1500], ['h', { rx: 'Surveyor ID:', sel: 'main *' }, K(330, 90)], ['t', sel('rsn'), 900]]); } },
    // Revenue and profit (Q1 is tried and set back; the GST switch and the target sliders are only pointed at)
    { id: 'o8e', run: async (A, d) => {
      await steps(A, d, [page('महसूल आणि नफा', 2000), ['h', M('^महसूल आणि नफा विश्लेषण$'), P], ['t', MB('^Q१ \\(एप्रिल-जून\\)$'), 1300], ['t', MB('^पूर्ण FY'), 1100],
        ['h', M('^बुक केलेला महसूल$'), K(200, 100)], ['h', M('^एकत्रित महसूल$'), K(200, 100)], ['h', M('^आपूर्तिकर्ता खर्च \\(COGS\\)$'), K(200, 100)], ['h', M('^सकल नफा मार्जिन$'), K(200, 100)],
        ['h', M('^कर दर बदल ध्वज$'), K(300, 40)]]); } },
    { id: 'o8f', run: async (A, d) => {
      await steps(A, d, [['h', M('^सकल नफा मार्जिन आणि लक्ष्य श्रेणी$'), K(500, 60)], ['h', M('^अपेक्षित मार्जिन$'), K(250, 50)], ['h', M('^सहिष्णुता श्रेणी$'), K(250, 50)],
        ['h', M('^नफ्याचे प्रमाण गोळा केलेल्या'), P], ['h', M('^नफा ध्येय प्रगती मार्ग$'), K(250, 300)], ['h', M('ध्येय गाठले$'), P]]); } },
    { id: 'o8g', run: async (A, d) => {
      await steps(A, d, [['h', M('^उत्पादन / लिफ्ट प्रकारानुसार नफा$'), K(400, 60)], ...['^Gearless Traction$', '^Hydraulic Lift$', '^Machine-Room-Less \\(MRL\\)$'].map(r => ['h', M(r), K(380, 80)]),
        ['h', M('^प्रादेशिक नफा गुणोत्तर आणि सतर्कता$'), K(400, 60)], ['h', M('^Nashik$'), K(380, 110)], ['h', M('^💡?\\s*कमी डेटा पातळी'), P], ['h', M('^वित्तीय विवरण निर्यात करा$'), K(500, 60)]]); } },
    // Cash flow and aging (the outlier switch and the 60-90 day filter are tried and set back)
    { id: 'o8h', run: async (A, d) => {
      await steps(A, d, [page('रोख प्रवाह आणि थकीत', 2000), ['h', M('^वित्तीय रोख प्रवाह आणि येणे बाकी$'), P], ['h', M('^चालू महिन्यातील वसुली प्रगती'), K(400, 50)], ['h', M('^एकूण वार्षिक वसुली लक्ष्य प्रगती'), K(400, 50)],
        ...['^एकूण येणे बाकी$', '^DISPUTED & AUDITED$', '^एकूण जमा रक्कम \\(जाने-जून\\)$', '^सरासरी प्रलंबित रक्कम'].map(r => ['h', M(r), K(200, 100)])]); } },
    { id: 'o8i', run: async (A, d) => {
      await steps(A, d, [['h', MB('^सिद्धार्थ एनआरआई विला वगळून'), P], ['t', MB('^सिद्धार्थ एनआरआई विला वगळून'), 1400], ['h', M('^एकूण येणे बाकी$'), K(200, 100)],
        ['t', MB('^सर्व थकीत बुकिंग समाविष्ट$'), 1100], ['h', M('^NRI परकीय चलन सामान्यीकरण$'), K(700, 50)], ['h', M('^RBI CUSTOM RATE'), P]]); } },
    { id: 'o8j', run: async (A, d) => {
      await steps(A, d, [['h', M('^मासिक\\s+आवक\\s+आणि\\s+जावक'), K(800, 250)], ['h', M('^NET LIQUID RUNWAY$'), K(110, 50)], ['h', M('^RECOVERY SPEED$'), K(110, 50)],
        ['h', M('^थकीत\\s+येणे\\s+रकमेचे'), P], ...['^सध्याचे \\(०-३० दिवस\\)$', '^३०-६० दिवस$', '^६०-९० दिवस$', '^९०\\+ दिवस$'].map(r => ['h', M(r), K(200, 80)]),
        ['t', MB('^60-90d$'), 1300], ['t', MB('^All Invoices$'), 900]]); } },
    { id: 'o8k', run: async (A, d) => {
      await steps(A, d, [['h', M('^REC-901$'), K(500, 90)], ['h', M('^SOP Stage:'), P], ['h', M('^14 Days Overdue$'), P], ['h', M('^REC-903$'), K(500, 90)],
        ['h', M('^आगामी\\s+नियोजित\\s+देणी'), K(350, 60)], ...['^SUPPLIER$', '^TECHNICIAN$', '^REGULATORY FEE$'].map(r => ['h', M(r), K(330, 70)]), ['h', M('^एकूण नियोजित खर्च:?$'), K(330, 30)]]); } },
    // Exceptions and alerts (the category filter is tried and set back; one exception's details are opened and closed)
    { id: 'o8l', run: async (A, d) => {
      await steps(A, d, [page('अलर्ट आणि अपवाद', 2000), ['h', M('^अलर्ट आणि अपवाद नियंत्रण फलक$'), P], ['h', M('^आज सोडवलेले सक्रिय अपवाद'), K(400, 50)], ['h', M('^एकूण मासिक SLA यश दर'), K(400, 50)],
        ...['^थकीत अपवाद$', '^गंभीर सुरक्षा / SOS$', '^सरासरी निवारण वेळ$', '^स्वयंचलित दूरस्थ निवारण$'].map(r => ['h', M(r), K(200, 80)])]); } },
    { id: 'o8m', run: async (A, d) => {
      await steps(A, d, [sels, ['h', sel('sel0'), P], pickN(0, '^विक्रेता वाद$'), pickN(0, '^सर्व श्रेणी$'), ['h', sel('sel1'), P],
        ['h', M('^Technician Emergency SOS$'), K(500, 150)], ['h', M('^Record: TECH-702'), P], ['h', M('^वय: 0.2'), P], ['h', M('^Unassigned$'), P], ['h', M('^Duplicate CRM Lead flagged$'), K(500, 150)]]); } },
    { id: 'o8n', run: async (A, d) => {
      await steps(A, d, [['t', M('^EXC-102$'), 1500], ['h', M('^DETAILED EXCEPTION OVERVIEW$'), K(350, 80)], ['h', M('^RELATED SYSTEM RECORD$'), K(350, 60)], ['h', M('^SLA TIMELINE'), K(350, 120)],
        ['h', MB('^टीम प्रमुखाकडे वर्ग करा$'), P], ['h', MB('^Snooze$'), P], ['t', MB('^तपशील लपवा$'), 900]]); } },
    // Worker leaderboard (tabs and the weights panel are opened and set back; nothing changed or saved)
    { id: 'o8o', run: async (A, d) => {
      await steps(A, d, [page('कामगिरी रँकिंग', 2000), ['h', M('^कामगार कामगिरी लीडरबोर्ड$'), P], ['h', MB('^क्षेत्र सर्वेक्षक'), P], ['h', MB('^इन्स्टॉलेशन तंत्रज्ञ'), P],
        ['h', MB('^या आठवड्यात$'), P], ['h', MB('^या महिन्यात$'), P], ['h', MB('^सर्व-वेळ$'), P], ['h', M('^Priya Patil$'), K(800, 70)], ['h', M('^लीड्स कॅप्चर केले$'), P],
        ['h', M('^Nitin Kamble$'), K(800, 70)], ['h', M('^पुणे मान्सून धमाका'), K(180, 50)]]); } },
    { id: 'o8p', run: async (A, d) => {
      await steps(A, d, [['t', MB('^बदला$'), 1300], ...['^कृतींचे प्रमाण \\(Volume\\)$', '^गुणवत्ता आणि अचूकता$', '^वेग आणि कार्यक्षमता$'].map(r => ['h', M(r), K(250, 70)]),
        ['h', M('^WPI गुण सूत्र'), P], ['h', M('^समान गुण असल्यास'), P], ['t', MB('^लपवा$'), 900], ['t', MB('^इन्स्टॉलेशन तंत्रज्ञ'), 1300], ['h', M('^काम पूर्ण केले$'), P],
        ['t', MB('उगवते तारे'), 1300], ['t', MB('सर्वोत्तम कामगिरी'), 900], ['t', MB('^क्षेत्र सर्वेक्षक'), 900]]); } },
    // Region conversions (swapped and swapped back, sorted and set back; the threshold slider is only pointed at)
    { id: 'o8q', run: async (A, d) => {
      await steps(A, d, [page('प्रदेश रूपांतरण', 2000), ['h', M('^सर्वेक्षक आणि प्रादेशिक रूपांतरण मॅट्रिक्स$'), P], ['h', { sel: 'main table' }, P], ['h', M('^Amit Sharma$'), P],
        ['h', M('^>= 70% \\(HIGH CONVERSION\\)$'), P], ['h', M('^40% - 69% \\(HEALTHY MID\\)$'), P], ['h', M('^< 40% \\(NEEDS IMPROVEMENT\\)$'), P]]); } },
    { id: 'o8r', run: async (A, d) => {
      await steps(A, d, [['h', { sel: 'main input[type=range]' }, P], ['h', M('^अपुऱ्या लीड्स असलेल्या'), P], ['h', M('^🍌 अप्रकाशित'), P],
        ['t', MB('^पंक्ती आणि स्तंभ अदलाबदल करा$'), 1500], ['t', MB('^पंक्ती आणि स्तंभ अदलाबदल करा$'), 1100], ['h', { sel: 'main select' }, P],
        ['t', MB('^रूपांतरण$'), 1300], ['t', MB('^नाम'), 900]]); } },
    { id: 'o8s', run: async (A, d) => {
      await steps(A, d, [[toTop], ...['विक्री फनेल', 'महसूल आणि नफा', 'रोख प्रवाह आणि थकीत', 'अलर्ट आणि अपवाद', 'कामगिरी रँकिंग'].map(t => ['h', side(t), { pad: 3 }])]); } },
  ] },
  // Episode 9 (o9): the ten supplier and purchase-order pages (their labels are English in the app). Looked at, filtered and set back only:
  // no supplier onboarded, merged, suspended or reactivated, no price approved or rejected, no PO drafted, transmitted, edited or split,
  // no rule saved or simulation run, no status or stage updated, no agreement extended or amended, no thread message, no override added.
  { id: 'o9',
    setup: [A => A.login('मास्टर ॲडमिन कंट्रोल'), hideBox('^Prompt \\d+ Implementation$', 30, 200), A => toTop(A), A => tag(A)], scenes: [
    { id: 'o9a', run: async (A, d) => { await tag(A);
      await steps(A, d, ['Supplier Directory', 'Supplier Catalog', 'PO Generator', 'Auto-PO Rules', 'PO Tracking', 'Production Status', 'Supplier Scorecards',
        'Contract & SLA', 'Supplier Threads', 'Payment Terms Config'].map(t => ['h', side(t), { pad: 3 }])); } },
    // Supplier directory (the KYC filter is set to suspended and back)
    { id: 'o9b', run: async (A, d) => {
      await steps(A, d, [page('Supplier Directory', 2000), ['h', M('^Supplier Directory & Onboarding$'), P], ['h', M('^KYC: VERIFIED$'), P], ['h', M('Rajesh Varma'), P],
        ['h', M('^•?\\s*GST:'), P], ['h', M('^PERFORMANCE SCORE$'), K(110, 60)], row(M('^SPECIALTIES:$'), 600, 1300), ['h', M('^Region Served:'), P],
        ['h', M('^Component Catalog \\(4 items\\)$'), K(600, 100)]]); } },
    { id: 'o9c', run: async (A, d) => {
      await steps(A, d, [sels, ['h', { sel: 'main input[type=text]' }, P], ['h', sel('sel0'), P], ['h', sel('sel1'), P], ['h', sel('sel2'), P],
        ['h', MB('^Onboard New Supplier$'), P], ['h', MB('^Merge Duplicates$'), P], pickN(2, '^Suspended$')]); } },
    { id: 'o9d', run: async (A, d) => {
      await steps(A, d, [['h', M('^KYC: SUSPENDED$'), P], ['h', M('^NO NEW POS ALLOWED$'), P], ['h', M('^SUSPENSION ORDER LOG:$'), K(600, 50)],
        ['h', M('^Orders: 12 Delivered'), P], ['h', MB('^Reactivate & Restore KYC$'), P], pickN(2, '^All KYC Statuses$')]); } },
    // Supplier catalog (another supplier is chosen to show a pending price rise, and set back; nothing approved or rejected)
    { id: 'o9e', run: async (A, d) => {
      await steps(A, d, [page('Supplier Catalog', 2000), ['h', M('^Supplier Catalog & Parts Pricing Engine$'), P], sels, ['h', sel('sel0'), P],
        ['h', M('^TOTAL ACTIVE MODELS$'), K(200, 80)], ['h', M('^Traction Machine \\(Gearless 1m/s, 400kg\\)'), K(800, 80)], ['h', M('^SPEC:'), P],
        ['h', M('^Lead Time$'), P], ['h', M('^Published Unit Price$'), P], ['h', M('^DISCONTINUED / LEGACY$'), K(200, 80)], ['h', M('^Show Discontinued Items$'), P]]); } },
    { id: 'o9f', run: async (A, d) => {
      await steps(A, d, [pickN(0, '^Apex Cabin'), ['h', M('^PENDING PRICE REVIEWS$'), K(200, 80)], ['h', M('^Price Approval Pending$'), P],
        ['h', M('^Heavy Duty Hydraulic Power Pack Unit'), K(800, 120)], ['h', M('^Requested:'), P], ['h', M('^Supplier Reason:'), P], ['h', M('^Delta:'), P],
        ['h', MB('^Approve$'), P], ['h', MB('^Reject$'), P], pickN(0, '^Sun Elevators')]); } },
    // PO generator (the status filter is set to draft and back; nothing drafted, transmitted, edited or split)
    { id: 'o9g', run: async (A, d) => {
      await steps(A, d, [page('PO Generator', 2000), ['h', M('^Purchase Order Generator & Desk$'), P], ['h', MB('^Auto-Draft PO from Closed Deal$'), P],
        ['h', M('^PO-2026-SUN-101$'), P], ['h', M('^STATUS: ACKNOWLEDGED$'), P], ['h', M('^Supplier: Sun Elevators'), P], ['h', M('^Originating Deal:'), P],
        ['h', M('^PO TOTAL AMOUNT'), K(200, 60)], ['h', M('Expected Delivery:'), P]]); } },
    { id: 'o9h', run: async (A, d) => {
      await steps(A, d, [['h', M('^Line Items \\(3\\)$'), K(600, 120)], ['h', M('^Catalog ₹2,50,000$'), P], ['h', M('^Agreed ₹2,50,000$'), P],
        ['h', M('^Price Discrepancy Flag$'), P], ['h', M('^QUOTATION MARGIN DISCREPANCY NOTICE:$'), K(600, 50)], ['h', M('^Agreed ₹98,000$'), P],
        ['h', M('^Communication Thread Attached: TH-SUP-APEX-102$'), K(600, 30)]]); } },
    { id: 'o9i', run: async (A, d) => {
      await steps(A, d, [pickN(0, '^Draft$'), ['h', M('^STATUS: DRAFT$'), P], ['h', M('^Originating Deal:'), P], ['h', MB('^Transmit PO to Supplier$'), P],
        ['h', MB('^Edit Quantities & Prices$'), P], ['h', MB('^Split into Multiple POs$'), P], pickN(0, '^All PO Statuses$')]); } },
    // Auto-PO rules (only pointed at: no option changed, nothing saved, the simulation not run)
    { id: 'o9j', run: async (A, d) => {
      await steps(A, d, [page('Auto-PO Rules', 2000), ['h', M('^Auto-PO Trigger & Routing Rules$'), P], sels, ['h', sel('sel0'), P],
        ['h', M('^1\\. Deal Closure Trigger Conditions$'), P], ...['^Immediate Countersign$', '^Post Payment Clear$', '^Site Readiness Cleared$'].map(r => ['h', M(r), K(250, 80)])]); } },
    { id: 'o9k', run: async (A, d) => {
      await steps(A, d, [['h', M('^2\\. Supplier Auto-Routing Preference Weights$'), P],
        ...['^Unit Catalog Price Weight$', '^Delivery Speed / Lead Time Weight$', '^Past SLA & Quality Score Weight$', '^Regional Logistics Proximity$'].map(r => ['h', M(r), K(300, 80)]),
        ['h', M('^Total Weight:'), P], ['h', M('^Mandatory Admin Approval Financial Threshold'), K(300, 70)], ['h', M('^Require Approval on Price Discrepancies$'), K(300, 60)]]); } },
    { id: 'o9l', run: async (A, d) => {
      await steps(A, d, [['h', M('^4\\. Supplier Auto-Routing Simulation Tool$'), P], ['h', sel('sel1'), P], ['h', M('^Simulated Selected Sourcing Partner:$'), K(600, 100)],
        ['h', M('^Composite Score:'), P], ['h', M('^Runner-Up Vendor:$'), P], ['h', M('^Concentration Risk Alert:$'), K(500, 40)], ['h', MB('^Save Rule Settings$'), P]]); } },
    // PO tracking board (only pointed at: no status updated)
    { id: 'o9m', run: async (A, d) => {
      await steps(A, d, [page('PO Tracking', 2000), ['h', M('^Supplier Order Status Tracking Board$'), P],
        ...['^Sent to Vendor$', '^Acknowledged$', '^In Production$', '^Ready to Ship$', '^In Transit$', '^Delivered at Site$'].map(r => ['h', M(r), K(100, 50)]),
        ['h', M('^Delay Risk$'), P], ['h', M('^Deshmukh Arcade$'), K(180, 250)], ['h', M('^Expected Date$'), P], ['h', MB('^Update Status$'), P]]); } },
    // Production status (the stalled-only box is ticked and cleared; no stage or evidence updated)
    { id: 'o9n', run: async (A, d) => {
      await steps(A, d, [page('Production Status', 2000), ['h', M('^Manufacturer Production Status$'), P],
        ...['^Active Production Runs$', '^Avg Completion$', '^Stalled / Escalated$', '^Shared Batches$'].map(r => ['h', M(r), K(200, 70)]),
        ['h', M('^Batch: BATCH-2026-08-A$'), P], ['h', M('^Fabrication Completion$'), P], ['h', M('^FABRICATION ASCENSION LINE STAGES:$'), K(300, 150)],
        ['h', M('^MILESTONE QUALITY DOCUMENTS \\(2\\):$'), K(300, 80)]]); } },
    { id: 'o9o', run: async (A, d) => {
      await steps(A, d, [['h', M('^Stalled \\(3d\\)$'), P], ['h', M('^Production Exception / Exception Flagged:$'), K(300, 60)],
        ['t', M('^Stalled Only \\(1\\)$'), 1300], ['t', M('^Stalled Only \\(1\\)$'), 1000], ['h', MB('^Update Stage & Evidence$'), P]]); } },
    // Supplier scorecards (only looked at: the note not edited)
    { id: 'o9p', run: async (A, d) => {
      await steps(A, d, [page('Supplier Scorecards', 2000), ['h', M('^Supplier Rating & Quality Scorecard$'), P], ['h', { sel: 'main select' }, P],
        ['h', M('^Composite Performance Score$'), K(150, 60)], ['h', M('^Improving Trend$'), P],
        ...['^Delivery SLA Timeliness$', '^Material Quality & Defect Rate$', '^Commercial Price Lock$', '^Communication Speed$'].map(r => ['h', M(r), K(150, 70)]),
        ['h', M('^OPERATIONAL CONTEXT NOTE'), K(600, 50)]]); } },
    { id: 'o9q', run: async (A, d) => {
      await steps(A, d, [['h', M('^Historical Order Ratings & Quality Audit Trail$'), P], ['h', M('^PO-2026-0840$'), K(600, 90)],
        ...['^Timeliness Variance:$', '^Quality / Defect Report:$', '^Attributed Liability:$'].map(r => ['h', M(r), K(200, 40)]),
        ['h', M('^Dispute Upheld \\(Corrected\\)$'), P], ['h', M('^Supplier Dispute Claim:$'), K(600, 40)], ['h', M('^Admin Review Decision:$'), K(600, 30)]]); } },
    // Contract and SLA (the second supplier's agreement is opened and set back; nothing extended, amended or created)
    { id: 'o9r', run: async (A, d) => {
      await steps(A, d, [page('Contract & SLA', 2000), ['h', M('^Supplier Contract & SLA Management$'), P], ['h', M('^Master Traction Drive OEM Supply & SLA Agreement 2026$'), P],
        ...['^Delivery SLA Window$', '^Payment Terms Credit$', '^Agreement Validity$'].map(r => ['h', M(r), K(200, 70)]),
        ['h', M('^BINDING COMMERCIAL PAYMENT TERMS:$'), K(600, 50)], ['h', M('^MANDATORY TECHNICAL & QUALITY STANDARDS EXPECTED:$'), K(600, 80)],
        ['h', M('^AIEC NO-LIABILITY OEM WARRANTY CLAUSE:$'), K(600, 50)]]); } },
    { id: 'o9s', run: async (A, d) => {
      await steps(A, d, [['h', M('^Contract Amendment & Renegotiation Audit Log$'), P], ['h', M('^Lead Time Reduction Amendment'), K(600, 60)], ['h', M('^Logged by:'), P],
        pickN(0, '^Apex Cabin'), ['h', M('^Renewal Due Soon$'), P], ['h', M('^Agreement Validity$'), K(200, 70)], ['h', MB('^Extend Agreement \\(\\+1 Year\\)$'), P],
        pickN(0, '^Sun Elevators')]); } },
    // Supplier threads (the second thread is opened; nothing typed, logged, tagged or resolved)
    { id: 'o9t', run: async (A, d) => {
      await steps(A, d, [page('Supplier Threads', 2000), ['h', M('^Supplier Communication Threads$'), P], ['h', M('^THREADS \\(2\\)$'), K(300, 300)],
        ['h', M('^Please confirm dispatch readiness'), K(300, 60)], ['h', M('^System Note:'), K(300, 40)],
        ['h', M('^Raw material mill test certificate uploaded\\. Laser alignment of stator frame completed today\\. Proceeding'), K(300, 60)],
        ['h', M('^Stator_Laser_Alignment_Report_Aug11\\.pdf$'), P], ['h', MB('^Log Call / Email$'), P]]); } },
    { id: 'o9u', run: async (A, d) => {
      await steps(A, d, [['t', M('^PO-2026-0892 Replacement Glass Mirror Panel Exception$'), 1400], ['h', M('^SLA Response Stalled \\(>24h\\)$'), P],
        ['h', M('^Apex team: Please update'), K(300, 50)], ['h', M('Unresponsive Flag Triggered'), K(300, 50)], ['h', MB('^Scorecard Exception$'), P], ['h', MB('^Mark Resolved$'), P]]); } },
    // Payment terms (the overrides tab is opened and set back; nothing edited or added)
    { id: 'o9v', run: async (A, d) => {
      await steps(A, d, [page('Payment Terms Config', 2000), ['h', M('^Supplier Payment Terms Configuration$'), P], ['h', M('^Tier 1 Preferred$'), P],
        ['h', M('^Standard preferred tier terms'), P], ['h', M('^Net 30 Term Policy$'), P], ['h', M('^Advance Payment Mandate$'), P],
        ['h', M('^Tier 2 Approved$'), K(250, 350)], ['h', M('^Tier 3 Probationary$'), K(250, 350)], ['h', M('^Required Upfront$'), P]]); } },
    { id: 'o9w', run: async (A, d) => {
      await steps(A, d, [...['^Milestone Split \\(Adv / Dispatch / Ret\\)$', '^QC Installation Retention Hold$', '^Auto-Release Retention$', '^Max Open Credit Limit$',
        '^Graduation Score Threshold$'].map(r => ['h', M(r), P]), ['t', MB('^Custom Supplier Overrides'), 1400], ['h', { sel: 'main table' }, P],
        ['t', MB('^System Tier Defaults'), 900]]); } },
    { id: 'o9x', run: async (A, d) => {
      await steps(A, d, [[toTop], ...['Supplier Directory', 'Supplier Catalog', 'PO Generator', 'PO Tracking', 'Production Status', 'Supplier Scorecards', 'Contract & SLA',
        'Payment Terms Config'].map(t => ['h', side(t), { pad: 3 }])]); } },
  ] },
  // Episode 10 (o10): the ten material-delivery pages (their labels are English in the app). Looked at, filtered, switched and set back only:
  // no date locked, technician dispatched, delivery rescheduled or marked failed, no checklist count, condition or photo changed, nothing signed
  // or checked out, no driver called, no milestone set, no customer notified or broadcast, nothing escalated, resolved, rerouted or published,
  // no payment held, no claim approved, no partner onboarded and no delivery leg booked.
  { id: 'o10',
    setup: [A => A.login('मास्टर ॲडमिन कंट्रोल'), A => toTop(A), A => tag(A)], scenes: [
    { id: 'o10a', run: async (A, d) => { await tag(A);
      await steps(A, d, ['Delivery Scheduling', 'Shipment GPS Tracking', 'Delivery Checklist', 'Material Receipt Sign-off', 'Delivery Delay Alerts', 'Stock in Transit',
        'Delivery SOP Config', 'Damaged/Missing Parts', 'Delivery Partners', 'Delivery Analytics'].map(t => ['h', side(t), { pad: 3 }])); } },
    // Delivery scheduling (the status filter is set to unready sites and back, the week calendar opened and back to the agenda)
    { id: 'o10b', run: async (A, d) => {
      await steps(A, d, [page('Delivery Scheduling', 2000), ['h', M('^Delivery Scheduling & Site Readiness$'), P], ['h', M('^PO-2026-0891$'), K(800, 200)],
        ['h', M('^PO-2026-0891: Gearless Traction Motor'), P], ['h', M('^Plot 42, Karve Road'), P], ['h', M('^Assigned Tech: Sanjay Kumar'), P],
        ['h', M('^2026-08-15$'), P], ['h', M('^Site Ready Cleared$'), P], ['h', M('^TECHNICIAN ASSIGNED$'), P], ['h', M('^IN TRANSIT$'), P]]); } },
    { id: 'o10c', run: async (A, d) => {
      await steps(A, d, [tagN('^Lock Date & Dispatch Tech$', 1, 'lock2'), tagN('^Reschedule Date$', 1, 'resch2'), tagN('^Attempt Failed$', 1, 'fail2'),
        ['h', M('^PO-2026-0892$'), K(800, 200)], ['h', M('^Checklist Unconfirmed$'), P], ['h', M('^PENDING SITE READINESS$'), P], ['h', MB('^Confirm Site Checklist Gate$'), P],
        ['h', M('^Prereq PO: PO-2026-0891'), P], ['h', sel('lock2'), P], ['h', sel('resch2'), P], ['h', sel('fail2'), P]]); } },
    { id: 'o10d', run: async (A, d) => {
      await steps(A, d, [['h', M('^Reschedule Log \\(1\\):'), K(500, 40)], ['h', M('^Shifted from 2026-08-13 to 2026-08-14'), P], ['h', M('^FILTER STATUS:$'), P],
        ['t', MB('Site Unready Gate$'), 1300], ['h', M('^PO-2026-0892$'), K(800, 200)], ['t', MB('^All Deliveries$'), 900], ['t', MB('^Week Calendar$'), 1500],
        ['h', M('^Weekly Logistics Dispatch Board$'), P], ['h', M('^PO-2026-0870: Delta$'), P], ['h', M('^PO-2026-0891: Sun$'), P], ['h', M('^PO-2026-0892: Apex$'), P],
        ['t', MB('^Agenda View$'), 900]]); } },
    // Shipment GPS (the details card is folded to show the map and opened again; the second leg is shown and back; no driver called)
    { id: 'o10e', run: async (A, d) => {
      await steps(A, d, [page('Shipment GPS Tracking', 2500), ['h', M('^LIVE VEHICLE DISPATCH GPS$'), P], ['t', M('^Collapse Details$'), 1500],
        ['h', M('^MH \\(42 km/h\\)$'), P], ['h', M('^Site Gate: Pratibha$'), P], ['h', M('^MH 12 QX 4821'), P], ['h', M('^ESTIMATED ARRIVAL$'), K(200, 50)],
        ['h', M('^DISTANCE LEFT$'), K(80, 50)], ['t', M('^Expand Details$'), 1200],
        ...['^Dispatched$', '^In Transit$', '^Nearby \\(2km\\)$', '^Arrived$'].map(r => ['h', M(r), P])]); } },
    { id: 'o10f', run: async (A, d) => {
      await steps(A, d, [['h', M('^Ramesh Pawar$'), K(300, 50)], ['h', MB('Call Driver$'), P], ['h', M('^AUTOMATED SENT$'), P],
        ['h', M('^Automated Customer Communication Log \\(WhatsApp\\):$'), K(800, 60)], ['t', MB('^Leg 2'), 1500], ['h', M('^MILESTONE-ONLY CARRIER TELEMATICS$'), P],
        ['h', M('^Regional supplier logistics vehicle'), P], ['h', M('^MH 14 HG 1102'), P], ['t', MB('^Leg 1'), 1000]]); } },
    // Delivery checklist (only looked at: no count, condition, photo or officer detail changed, nothing saved or filed)
    { id: 'o10g', run: async (A, d) => {
      await steps(A, d, [page('Delivery Checklist', 2000), ['h', M('^Site Delivery Inspection Checklist$'), P], sels, ['h', sel('sel0'), P], ['h', MB('^Full Shipment$'), P],
        ['h', MB('^Partial Delivery$'), P], ['h', M('^Customer Site & Location$'), K(250, 60)], ['h', M('^On-Site Receiving Officer$'), K(250, 60)],
        ['h', M('^Inspection Progress'), K(600, 50)], ['h', M('^Discrepancies Detected on Site:'), K(600, 40)]]); } },
    { id: 'o10h', run: async (A, d) => {
      await steps(A, d, [['h', M('^Line Item Physical Inspection$'), P], ['h', M('^Gearless PMSM Traction Motor \\(8KW\\)$'), K(800, 150)], ['h', M('^\\[SE-MOT-800\\]$'), P],
        ['h', M('^MANDATORY QC$'), P], ['h', M('^High-Tensile Steel Guide Rails & Bracket Hardware$'), K(800, 150)], ['h', M('^9 / 10 units$'), P],
        ['h', M('^Receiving Officer Verification Details$'), K(600, 100)], ['h', MB('^Save Progress Draft$'), P], ['h', MB('^File Discrepancy & Proceed to Signatures$'), P]]); } },
    // Material receipt sign-off (only looked at: the attendance switch not changed, nothing signed, no receipt opened, no checkout)
    { id: 'o10i', run: async (A, d) => {
      await steps(A, d, [page('Material Receipt Sign-off', 2000), ['h', M('^Material Received Confirmation \\(MDR\\)$'), P],
        ['h', M('^OFFICIAL RECEIPT REF: AIEC-MDR-2026-870$'), P], ['h', M('^LOCKED & TIMESTAMPED$'), P], ['h', M('^Inspected Items Count$'), K(150, 50)],
        ['h', M('^Discrepancy Status$'), K(150, 50)], ['h', M('^Linked Discrepancy Note \\(Transparent Record\\)$'), K(600, 60)], ['h', M('^Resolution Status:'), P]]); } },
    { id: 'o10j', run: async (A, d) => {
      await steps(A, d, [['h', M('^PAYMENT STAGE TRIGGER$'), K(600, 60)], ['h', M('^₹3,45,000$'), P], ['h', M('^Customer On-Site Attendance$'), K(400, 60)],
        ['h', MB('^Tech-Only \\(Absent\\)$'), P], ['h', M('^AIEC Lead Technician Sign-Off$'), K(250, 60)], ['h', M('^Customer / Site Rep Sign-Off$'), K(250, 60)],
        ['h', M('^Signatories & Audit Trail$'), K(600, 100)], ['h', MB('View Full PDF Receipt$'), P], ['h', MB('Proceed to Digital Checkout'), P]]); } },
    // Delay alerts (the severity filter is set to critical and back; nobody contacted, notified or escalated, nothing resolved or broadcast)
    { id: 'o10k', run: async (A, d) => {
      await steps(A, d, [page('Delivery Delay Alerts', 2000), ['h', M('^Delivery Delay Alerts & Escalation Queue$'), P],
        ...['^Critical Installation Risks$', '^Customer Proactively Notified$', '^Average Transit Gap$'].map(r => ['h', M(r), K(200, 80)]),
        ['h', MB('^Batch Proactive Broadcast$'), P], sels, ['h', sel('sel0'), P], ['h', sel('sel1'), P], pickN(0, '^Critical$')]); } },
    { id: 'o10l', run: async (A, d) => {
      await steps(A, d, [['h', M('^CRITICAL SEVERITY$'), P], ['h', M('^Timeline Gap Analysis$'), K(300, 80)], ['h', M('^Committed Install: 2026-08-20$'), P],
        ['h', M('^\\+6 Days Gap$'), P], ['h', M('^Root Cause Attribution$'), K(200, 50)], pickN(0, '^All Severities$'), ['h', M('^PO-2026-0872$'), P],
        ['h', M('^\\* External Factor'), P], ['h', M('^Proactive Notification History:$'), K(600, 50)]]); } },
    // Stock in transit (the status filter is set to delayed and back; nothing rerouted)
    { id: 'o10m', run: async (A, d) => {
      await steps(A, d, [page('Stock in Transit', 2000), ['h', M('^Inventory / Stock-in-Transit Dashboard$'), P], ['h', M('^TOTAL IN-TRANSIT CAPITAL$'), K(200, 70)],
        ['h', M('^Macro Pattern Alert:'), P], ['h', M('^Active Shipments$'), K(150, 70)], ['h', M('^Upcoming Installation Slot Capacity'), K(400, 80)]]); } },
    { id: 'o10n', run: async (A, d) => {
      await steps(A, d, [['h', M('^10HP Gearless PMSM Traction Motor & Drive Assembly$'), K(800, 150)], ['h', M('^₹4,85,000$'), P], ['h', M('^AWB: TCI-8849-2026$'), P],
        ['h', M('^Aug 15 - Aug 17, 2026$'), P], ['h', M('^Orphaned Shipment Alert'), K(600, 50)], ['h', M('^Ex-Green Valley Project \\(Cancelled\\)$'), K(800, 150)],
        ['h', MB('^Reroute Shipment$'), P], sels, ['h', sel('sel0'), P], ['h', sel('sel1'), P], pickN(1, '^Delayed$'),
        ['h', M('^32-Bit Microprocessor VVVF Control Panel & Cabinet$'), K(800, 150)], pickN(1, '^All Statuses$')]); } },
    // Delivery SOP config (the motor tab is opened and back to cabins; no step added, no version released or published)
    { id: 'o10o', run: async (A, d) => {
      await steps(A, d, [page('Delivery SOP Config', 2000), ['h', M('^Master Delivery SOP Checklist Configuration$'), P],
        ...['^Cabin Panels & SS Shells$', '^Traction Motors & Drives$', '^Microprocessor Control Panels$', '^Guide Rails & Brackets$', '^Auto Door Headers$'].map(r => ['h', MB(r), P]),
        ['h', M('^Outer Wooden Crate Seal & Tag Audit$'), K(600, 60)], ['h', M('^FRAGILE$'), P], ['h', M('^SAFETY CRITICAL$'), P], ['h', M('^Mandatory Step$'), P],
        ['h', M('^Photo Evidence Required$'), P]]); } },
    { id: 'o10p', run: async (A, d) => {
      await steps(A, d, [['h', M('^ACTIVE v2\\.4$'), P], ['h', M('^Effective: 2026-07-01$'), P], ['h', M('^SOP Version Audit History$'), K(600, 100)],
        ['h', M('^Added mandatory surface photo requirement'), P], ['t', MB('^Traction Motors & Drives$'), 1500], ['h', M('^Mandated encoder seal photo check'), P],
        ['h', MB('^Publish Updated Version to Field Techs$'), P], ['t', MB('^Cabin Panels & SS Shells$'), 1000]]); } },
    // Damaged or missing parts (only looked at: no payment held, no claim approved, no report filed)
    { id: 'o10q', run: async (A, d) => {
      await steps(A, d, [page('Damaged/Missing Parts', 2000), ['h', M('^Damaged / Missing Parts Report$'), P], ['h', M('^PO-2026-0870$'), P],
        ['h', M('^High-Tensile Steel Guide Rails T89/B$'), K(600, 100)], ['h', M('^MISSING$'), P],
        ...['^Fault Attribution$', '^Est\\. Project Delay Impact$', '^Reported By Technician$'].map(r => ['h', M(r), K(150, 40)]),
        ['h', M('^routed_to_supplier_thread$'), P], ['h', MB('Hold Payment Milestone$'), P], ['h', MB('Approve Replacement Claim$'), P]]); } },
    // Delivery partners (one rate card opens at a time: a second one is opened and closed; no partner onboarded, no leg booked)
    { id: 'o10r', run: async (A, d) => {
      await steps(A, d, [page('Delivery Partners', 2000), ['h', M('^Delivery Partner Management$'), P],
        ...['^Active Freight Partners$', '^Average On-Time Transit$', '^Live GPS Telemetry$'].map(r => ['h', M(r), K(200, 80)]),
        ['h', MB('Onboard Freight Partner$'), P], ['h', M('^VRL Logistics Ltd$'), K(800, 200)],
        ...['^On-Time Rate$', '^Damaged Trip Rate$', '^Average Delay$', '^Completed Trips$'].map(r => ['h', M(r), K(100, 50)]), ['h', M('^Service Coverage:$'), K(400, 30)]]); } },
    { id: 'o10s', run: async (A, d) => {
      await steps(A, d, [['h', M('^Standard Delivery Lane Rate Card$'), K(600, 120)], ['h', M('^Mumbai -> Pune Corridor$'), K(500, 40)], ['h', MB('^Book Delivery Leg for PO$'), P],
        ['t', MB('^View Rate Card \\(2 Lanes\\)$'), 1300], tagN('^Hide Rate Card Lanes$', 0, 'hide2'), ['t', sel('hide2'), 900],
        ['h', M('^GPS Degraded • Milestone Fallback$'), P], ['h', M('^Carrier GPS API currently undergoing maintenance'), P], ['h', M('^UNPROVEN NEW PARTNER$'), P],
        ['h', M('^100\\.0%$'), P]]); } },
    // Delivery analytics (the tabs are opened in turn and back to the first)
    { id: 'o10t', run: async (A, d) => {
      await steps(A, d, [page('Delivery Analytics', 2000), ['h', M('^Delivery Analytics & Risk Intelligence$'), P], sels, ['h', sel('sel0'), P],
        ...['^On-Time Delivery SLA$', '^Avg Regional Transit$', '^Damage / Discrepancy Rate$', '^Logistics Issue Cost$'].map(r => ['h', M(r), K(200, 80)]),
        ['h', M('^Regional Transit Time Matrix$'), P], ['h', M('^Pune Metro & PCMC Hub$'), K(600, 60)], ['h', M('^Recommended Quote Buffer$'), P],
        ['h', M('^EMERGING LANE \\(Low Sample Size\\)$'), P]]); } },
    { id: 'o10u', run: async (A, d) => {
      await steps(A, d, [['t', MB('^Supplier vs Partner SLA$'), 1500], ['h', M('^COMPONENT SUPPLIERS FACTORY SLA$'), K(400, 150)], ['h', M('^3RD-PARTY FREIGHT COURIERS SLA$'), K(400, 150)],
        ['t', MB('^Cost of Issues Impact$'), 1300], ...['^Transit Damage Part Replacements$', '^Rush Expedited Courier Charges$', '^Site Tech Idle Compensation$'].map(r => ['h', M(r), K(400, 50)]),
        ['h', M('^Supplier Retention Offset Coverage$'), K(400, 40)], ['t', MB('^Macro Force Majeure'), 1300], ['h', M('^Heavy Monsoon Flooding'), K(600, 80)],
        ['h', M('^\\+2\\.5 Days SLA Waiver$'), P], ['t', MB('^Regional Sales Benchmarks'), 900]]); } },
    { id: 'o10v', run: async (A, d) => {
      await steps(A, d, [[toTop], ...['Delivery Scheduling', 'Shipment GPS Tracking', 'Delivery Checklist', 'Material Receipt Sign-off', 'Delivery Delay Alerts',
        'Damaged/Missing Parts', 'Delivery Analytics'].map(t => ['h', side(t), { pad: 3 }])]); } },
  ] },
  // Episode 11 (o11): the ten supplier-payment and GST pages (their labels are English in the app). Looked at, switched and set back only:
  // no transfer approved, held or undone, no retention held or released, no invoice uploaded, no ledger exported or voucher downloaded,
  // no WhatsApp notice sent, no GST summary handed over, no dispute decided or reopened, no data refreshed and no reconciliation run or marked.
  // The demo bank account numbers are shown with their last four digits only.
  { id: 'o11',
    setup: [A => A.login('मास्टर ॲडमिन कंट्रोल'), maskAc, A => toTop(A), A => tag(A)], scenes: [
    { id: 'o11a', run: async (A, d) => { await tag(A);
      await steps(A, d, ['Supplier Payment Queue', 'Milestone Release Chain', '3-Way Invoice Matching', 'Outflow Payment Schedule', 'Supplier Payment Ledger',
        'Tax/GST Reconciliation', 'Supplier Dispute Desk', 'Advances & Retentions', 'Payment Analytics', 'Bank Auto-Reconciliation'].map(t => ['h', side(t), { pad: 3 }])); } },
    // Payment approval queue (the on-hold tab is opened and back to the ready queue; nothing approved or held)
    { id: 'o11b', run: async (A, d) => {
      await steps(A, d, [page('Supplier Payment Queue', 2000), ['h', M('^Supplier Payment Approval Queue$'), P],
        ...['^Ready for Approval$', '^Discrepancy / Admin Holds$', '^Approved / Pending Bank Transfer$'].map(r => ['h', M(r), K(250, 70)]), ['h', M('^15-Min Undo Active$'), P]]); } },
    { id: 'o11c', run: async (A, d) => {
      await steps(A, d, [['h', M('^PO-2026-8801$'), K(800, 200)], ['h', M('A/C:'), P], ['h', M('^Milestone Release Amount$'), K(150, 60)], ['h', M('^of Total ₹8,50,000 PO$'), P],
        ['h', M('^Triggering Milestone:'), P], ['h', M('^Trigger Evidence:'), K(600, 40)], ['h', M('^Verified SOP$'), P], ['h', MB('^Place Hold$'), P], ['h', MB('Approve Transfer$'), P]]); } },
    { id: 'o11d', run: async (A, d) => {
      await steps(A, d, [['t', MB('^On Hold \\(1\\)$'), 1300], ['h', M('^PO-2026-8802$'), K(800, 200)], ['h', M('^Payment Held$'), P],
        ['h', M('^Open Discrepancy / Quality Risk Flag$'), K(600, 50)], ['h', M('^Active Hold Note:'), K(600, 40)], ['t', MB('^Ready Queue \\(3\\)$'), 900]]); } },
    // Milestone release chain (only looked at: no retention held, no step edited)
    { id: 'o11e', run: async (A, d) => {
      await steps(A, d, [page('Milestone Release Chain', 2000), ['h', M('^Milestone Release Detail: Sun Elevators Mfg Co$'), P], ['h', M('^Total PO Value$'), K(120, 50)],
        ['h', M('^PO Issued & Order Confirmed \\(50% Advance\\)$'), K(800, 80)], ['h', M('^Released$'), P], ['h', M('^Site Delivery Sign-off \\(40% Split\\)$'), K(800, 80)],
        ['h', M('^Milestone Fired \\(Due Now\\)$'), P], ['h', M('^Installation QC & Handover'), K(800, 80)], ['h', M('14-Day Auto Timer After Site Handover'), P]]); } },
    { id: 'o11f', run: async (A, d) => {
      await steps(A, d, [['h', M('PO Counter-Signed by Sun Elevators'), P], ['h', M('PO-2026-8801-SIGNED\\.pdf'), P], ['h', M('Technician Ramesh Sign-off & 6 QC Photos Verified'), P],
        ['h', MB('^Hold Retention Portion Specifically \\(10%\\)$'), P], ['h', M('^Admin Exception & Override Log$'), K(600, 60)], ['h', M('^No manual overrides'), P]]); } },
    // 3-way invoice matching (the mismatched and the missing invoice are opened, then the first one again; nothing uploaded)
    { id: 'o11g', run: async (A, d) => {
      await steps(A, d, [page('3-Way Invoice Matching', 2000), ['h', M('^Supplier Invoice Matching Screen$'), P],
        ...['^Verified 3-Way Matches$', '^Flagged Discrepancies$', '^Missing Invoices$'].map(r => ['h', M(r), K(250, 70)]), ['h', MB('^Upload Tax Invoice$'), P],
        ['h', M('^INVOICES QUEUE \\(4\\)$'), P]]); } },
    { id: 'o11h', run: async (A, d) => {
      await steps(A, d, [['h', M('^INV-SUN-2026-901$'), K(300, 80)], ...['^1\\. Purchase Order$', '^2\\. Site Delivery Sign-off$', '^3\\. Submitted Invoice$'].map(r => ['h', M(r), K(200, 100)]),
        ['h', M('^GST Tax Portion:$'), P], ['h', M('^Line Item Price & Quantity Comparison$'), K(600, 80)], ['h', M('^Matching Audit Summary:'), K(600, 40)]]); } },
    { id: 'o11i', run: async (A, d) => {
      await steps(A, d, [['t', M('^INV-DELTA-2026-044$'), 1500], ['h', M('^Agreed PO Total:$'), K(150, 30)], ['h', M('^Invoiced Amount:$'), K(150, 30)], ['h', M('^\\+₹16,950 Variance$'), P],
        ['h', M('^Matching Audit Summary:'), K(600, 40)], ['t', M('^MISSING_INVOICE_PENDING$'), 1500], ['h', M('^Supplier Invoice Missing Documentation$'), K(600, 60)],
        ['t', M('^INV-SUN-2026-901$'), 900]]); } },
    // Outflow schedule (the calendar is opened and back to the agenda; its week button shows the same month calendar)
    { id: 'o11j', run: async (A, d) => {
      await steps(A, d, [page('Outflow Payment Schedule', 2000), ['h', M('^Supplier Payment Schedule Screen$'), P],
        ...['^Total Forward Commitment$', '^7-Day Outflow Target$', '^Risk Concentration Alert$'].map(r => ['h', M(r), K(250, 70)]), sels, ['h', sel('sel0'), P], ['h', sel('sel1'), P]]); } },
    { id: 'o11k', run: async (A, d) => {
      await steps(A, d, [['h', M('^2026-08-12$'), K(800, 100)], ['h', M('Greenfield Heights Villa Lift Installation'), P], ['h', M('^Scheduled Commitment$'), K(120, 50)],
        ['h', M('^Heavy Outflow Week Concentration$'), P], ['h', M('^Trajectory Delayed$'), P], ['h', M('^Transit Delay Impact:'), K(600, 30)],
        ['t', MB('^Month Calendar$'), 1300], ['h', M('^August 2026 Outflow Calendar$'), K(400, 250)], ['h', M('^Date Inspector$'), K(250, 100)],
        ['t', MB('^Agenda List$'), 900]]); } },
    // Payment ledger (a second payment is opened and back to the first; nothing exported or downloaded)
    { id: 'o11l', run: async (A, d) => {
      await steps(A, d, [page('Supplier Payment Ledger', 2000), ['h', M('^Supplier Payment History Screen$'), P],
        ...['^Total Historical Payouts$', '^Bank Transfers Executed$', '^Primary Payment Methods$'].map(r => ['h', M(r), K(250, 70)]), ['h', M('^COMPLETED PAYMENTS \\(4\\)$'), P],
        ['h', M('^UTR: HDFCR5202608010928301$'), P], ['h', M('^RTGS$'), P], ['h', M('^Invoice: INV-SUN-2026-901$'), P], ['h', MB('Export Ledger \\(CSV\\)$'), P]]); } },
    { id: 'o11m', run: async (A, d) => {
      await steps(A, d, [['t', M('^Delta Control Systems$'), 1300], ['h', M('^PAYMENT RECEIPT VOUCHER$'), K(400, 300)], ['h', M('^Transferred Amount$'), K(300, 60)],
        ...['^Bank UTR Reference Number:$', '^Milestone Stage:$', '^Reconciliation Audit Status:$'].map(r => ['h', M(r), K(300, 30)]), ['h', MB('Download Bank Transfer Voucher'), P],
        ['t', M('^Sun Elevators Mfg Co$'), 900]]); } },
    // Tax and GST (the at-risk filter is tried and back to all vendors; no notice sent, nothing handed over, nothing refreshed)
    { id: 'o11n', run: async (A, d) => {
      await steps(A, d, [page('Tax/GST Reconciliation', 2000), ['h', M('^Tax & GST Compliance Reconciliation$'), P],
        ...['^AVAILABLE INPUT CREDIT \\(ITC\\)$', '^OUTPUT GST CHARGED$', '^NET TAX LIABILITY$'].map(r => ['h', M(r), K(200, 100)])]); } },
    { id: 'o11o', run: async (A, d) => {
      await steps(A, d, [['h', M('^Vendor Compliance Risk:'), K(800, 60)], ['h', M('^SUPPLIER GSTIN HEALTH$'), K(200, 100)], ['t', MB('^At-Risk \\(1\\)$'), 1300],
        ['h', M('^GSTIN: 27AAACD4029K1ZA$'), P], ['h', M('^Lapsed Filing$'), P], ['h', M('^Last Return: GSTR-3B Jun 2026'), P], ['h', M('^JEOPARDIZED ITC$'), K(120, 50)],
        ['h', MB('^Send WhatsApp Notice$'), P], ['t', MB('^All Vendors \\(4\\)$'), 900]]); } },
    { id: 'o11p', run: async (A, d) => {
      await steps(A, d, [['h', M('^State: Maharashtra'), P], ['h', M('^State: Gujarat'), P], ['h', M('^Statutory Audit Rules & Tax Treatment Note$'), K(600, 100)],
        ['h', M('^1\\. Intra-State Purchases'), K(400, 60)], ['h', M('^2\\. Inter-State Purchases'), K(400, 60)], ['h', MB('Handover GST Summary to Accountant'), P]]); } },
    // Dispute desk (the resolved dispute is opened; no decision taken, nothing reopened)
    { id: 'o11q', run: async (A, d) => {
      await steps(A, d, [page('Supplier Dispute Desk', 2000), ['h', M('^Supplier Dispute Resolution Desk$'), P], ['h', M('^High Relationship Risk'), P], ['h', M('^DISPUTE #DISP_101$'), P],
        ['h', M('^Invoiced Price Variance ₹20,000 & Damaged Microprocessor Board Holdback$'), P],
        ...['^Disputed Value$', '^Performance Scorecard$', '^SLA Resolution Due$'].map(r => ['h', M(r), K(150, 50)])]); } },
    { id: 'o11r', run: async (A, d) => {
      await steps(A, d, [['h', M("^SUPPLIER'S STATED POSITION$"), K(350, 120)], ['h', M('^AIEC EVIDENCE & SOP CLAUSE$'), K(350, 120)], ['h', M('^Admin Resolution Decision Desk$'), K(600, 80)],
        ['h', MB('^Adjust in Supplier Favor'), P], ['h', MB('^Uphold AIEC Original Position$'), P], ['h', MB('^Partial Adjustment$'), P], ['h', M('^IMMUTABLE AUDIT LOG \\(2\\)$'), K(600, 80)],
        ['t', M('^Disputed 14-Day Retention Release Countdown Start Date$'), 1500], ['h', M('^Dispute Resolved$'), K(400, 60)]]); } },
    // Advances and retentions (the advances tab is opened and back; nothing released or selected)
    { id: 'o11s', run: async (A, d) => {
      await steps(A, d, [page('Advances & Retentions', 2000), ['h', M('^Advances & Retentions Risk Exposure$'), P],
        ...['^TOTAL OUTSTANDING ADVANCES$', '^TOTAL HELD RETENTION RESERVE$', '^QC-PASSED READY TO RELEASE$'].map(r => ['h', M(r), K(250, 90)])]); } },
    { id: 'o11t', run: async (A, d) => {
      await steps(A, d, [['h', M('^Quality & Handover Linked Retentions$'), K(600, 50)], ['h', M('^Expected Release: 2026-08-15$'), P], ['h', MB('^Release Hold$'), P],
        ['h', M('^QC Failed / Rework$'), P], ['h', M('Retention On Hold: Open Supplier Dispute'), P], ['t', MB('^Advance Capital Exposures'), 1300],
        ['h', M('^Overdue \\(35 Days Exposure\\)$'), P], ['h', M('^Expected Site Delivery: 2026-07-28$'), P], ['t', MB('^10% Retention Reserves'), 900]]); } },
    // Payment analytics (only looked at: the context note not dismissed, nothing refreshed or exported)
    { id: 'o11u', run: async (A, d) => {
      await steps(A, d, [page('Payment Analytics', 2000), ['h', M('^Outflow & Vendor Intelligence$'), P], ['h', M('^TOTAL SUPPLIER OUTFLOW$'), K(250, 90)],
        ['h', M('^Spend Spike Context:'), K(800, 50)], ...['^AVG DAYS TO PAY$', '^RETENTION CAPITAL HELD$', '^VENDOR DISPUTE RATE$'].map(r => ['h', M(r), K(250, 90)])]); } },
    { id: 'o11v', run: async (A, d) => {
      await steps(A, d, [['h', M('^Supplier Spend & Dispute Performance$'), P], ['h', M('^Bharat Traction Motors Ltd$'), K(600, 80)], ['h', M('^Delta Control Systems$'), K(600, 80)],
        ['h', M('^Operational Guidance:'), K(600, 40)], ['h', M('^Retention Fund Dynamics \\(6 Month Trend\\)$'), K(600, 100)], ['h', M('^Category Spend Breakdown$'), K(300, 100)]]); } },
    // Bank reconciliation (the previous day's run is opened and back; nothing refreshed, run or marked)
    { id: 'o11w', run: async (A, d) => {
      await steps(A, d, [page('Bank Auto-Reconciliation', 2000), ['h', M('^Automated Daily Bank Reconciliation$'), P],
        ...['^RECONCILIATION RUN STATUS$', '^BANK TRANSACTIONS CHECKED$', '^UNMATCHED EXCEPTIONS$'].map(r => ['h', M(r), K(200, 80)]), ['h', M('^Reconciliation Log$'), K(250, 150)],
        ['t', MB('^REC_2026_0811'), 1500], ['h', M('^100% Financial Reconciliation Verified$'), K(500, 60)], ['t', MB('^REC_2026_0812'), 900]]); } },
    { id: 'o11x', run: async (A, d) => {
      await steps(A, d, [['h', M('^Unmatched Bank Statement Entries \\(3\\)$'), P], ['h', M('^AMOUNT VARIANCE$'), P], ['h', M('Recorded as ₹1,80,000'), P], ['h', M('^UNRECORDED BANK FEE$'), P],
        ['h', M('^Duplicate Risk Alert$'), P], ['h', M('^DUPLICATE PAYOUT RISK$'), P], ['h', MB('^View Payment Ledger$'), P], ['h', MB('^Mark Manually Reconciled$'), P]]); } },
    { id: 'o11y', run: async (A, d) => {
      await steps(A, d, [[toTop], ...['Supplier Payment Queue', 'Milestone Release Chain', '3-Way Invoice Matching', 'Tax/GST Reconciliation', 'Supplier Dispute Desk',
        'Bank Auto-Reconciliation'].map(t => ['h', side(t), { pad: 3 }])]); } },
  ] },  // Episode 12 (o12): the eight installation pages (view only: no job started, nothing signed, no photo, check-in or test result, nothing submitted)
  { id: 'o12',
    setup: [A => A.login('मास्टर ॲडमिन कंट्रोल'), A => toTop(A), A => tag(A)], scenes: [
    { id: 'o12a', run: async (A, d) => { await tag(A);
      await steps(A, d, ['Technician Jobs Hub', 'Job Site Specs', 'Installation SOP Checklist', 'Media Evidence Gallery', 'Technician Site GPS Check-In',
        'Safety Compliance Checklist', 'Issue & Blocker Reports', 'Material Usage Logging'].map(t => ['h', side(t), { pad: 3 }])); } },
    { id: 'o12b', run: async (A, d) => {
      await steps(A, d, [page('Technician Jobs Hub', 2000), ['h', M('^Installation Schedule'), P], ['h', M('^COMPLETED \\(AUG\\)$'), K(200, 80)], ['h', M('^QUALITY SCORE$'), K(200, 80)],
        ['h', M('^PENDING PAYOUT$'), K(200, 80)]]); } },
    { id: 'o12c', run: async (A, d) => {
      await steps(A, d, [['h', M('^PO-2026-8801$'), K(800, 200)], ['h', M('^Lead Technician$'), P], ['h', M('^Est\\. Payout$'), K(100, 40)],
        ['h', M('^Current SOP Installation Stage:'), K(600, 40)], ['h', M('^35% Complete$'), P]]); } },
    { id: 'o12d', run: async (A, d) => {
      await steps(A, d, [['h', M('^PO-2026-8815$'), K(800, 200)], ['h', M('^10% Complete$'), P], ['h', M('^Scheduled Later This Week'), K(600, 60)], ['h', MB('^View Site Specs$'), P],
        ['h', MB('Start / Continue Job SOP'), P], ['h', M('^Call Site'), P]]); } },
    { id: 'o12e', run: async (A, d) => {
      await steps(A, d, [page('Job Site Specs', 2000), ['h', M('JOB_2026_101'), P], ['h', M('^Shri Vikramaditya Housing Society$'), P], ['h', M('Launch GPS Navigation'), P],
        ['h', M('^Installation Progression:'), K(500, 40)], ['h', M('^Est\\. Time: 40 Hours$'), P]]); } },
    { id: 'o12f', run: async (A, d) => {
      await steps(A, d, [['h', M('^Contract Engineering Specifications$'), P], ['h', M('QUO-2026-9912'), P], ['h', M('^Capacity & Passengers:$'), K(200, 60)], ['h', M('^Stops & Speed:$'), K(200, 60)],
        ['h', M('^Pit Depth:$'), K(200, 60)], ['h', M('^Overhead Height:$'), K(200, 60)], ['h', MB('^Verify Fresh Spec$'), P]]); } },
    { id: 'o12g', run: async (A, d) => {
      await steps(A, d, [['t', MB('^Site Materials'), 1300], ['h', M('^Site Materials & Verification Checklist$'), P], ['h', M('^5 of 5 Delivered$'), P], ['h', M('^Traction Machine$'), K(500, 60)],
        ['h', M('^Safety Gear$'), K(500, 60)], ['h', M('^Confirmed On Site$'), P]]); } },
    { id: 'o12h', run: async (A, d) => {
      await steps(A, d, [['t', MB('^Assigned Team'), 1300], ['h', M('^Assigned Installation Crew$'), P], ['h', M('^LEAD$'), P], ['h', M('^Suresh Deshmukh$'), K(500, 50)],
        ['t', MB('^Survey & Sales'), 1300], ['h', M('^Pre-Installation Site Notes$'), P], ['h', M('Narrow entry gate'), K(500, 50)], ['h', M('Customer requested quiet'), K(500, 50)]]); } },
    { id: 'o12i', run: async (A, d) => {
      await steps(A, d, [page('Installation SOP Checklist', 2000), ['h', M('^22% SOP DONE$'), P], ['h', M('^Completed Steps$'), K(150, 60)], ['h', M('^22% Verified$'), P],
        ['h', M('^5 Safety-Critical Steps'), K(600, 30)]]); } },
    { id: 'o12j', run: async (A, d) => {
      await steps(A, d, [['h', MB('^All Phases \\(9\\)$'), P], ['h', MB('^Site & Shaft Prep$'), P], ['h', MB('^Guide Rails & Brackets$'), P], ['h', MB('^Car Frame & Cabin$'), P],
        ['h', MB('^Wiring & Control Panel$'), P], ['h', MB('^Safety Devices'), P], ['h', MB('^Final Adjustment & Testing$'), P],
        ['t', MB('^Safety Devices'), 1500], ['h', M('^7\\. Overspeed Governor'), K(800, 50)], ['t', MB('^All Phases'), 1000]]); } },
    { id: 'o12k', run: async (A, d) => {
      await steps(A, d, [['h', M('^2\\. Mechanical Guiderail Alignment'), K(800, 50)], ['h', M('^Safety Critical$'), P], ['h', M('^Photo Required$'), P],
        ['h', M('^3\\. Counterweight Frame'), K(800, 50)], ['h', MB('^Capture Photo / Video$'), P], ['h', MB('^Mark N/A$'), P], ['h', MB('^Sign-off Step$'), P]]); } },
    { id: 'o12l', run: async (A, d) => {
      await steps(A, d, [page('Media Evidence Gallery', 2000), ['h', M('^Photo & Video Evidence Capture$'), P], ['h', M('^Auto-tagged with GPS'), P], sels, ['h', sel('sel0'), P],
        ['h', M('^Job Evidence Gallery \\(2\\)$'), P], ['h', M('Laser vertical plumb line'), K(250, 200)], ['h', M('T75 guide rail brackets torque'), K(250, 200)]]); } },
    { id: 'o12m', run: async (A, d) => {
      await steps(A, d, [page('Technician Site GPS Check-In', 2000), ['h', M('^GPS GEO-VERIFIED$'), P], ['h', M('^Verified GPS Position:'), P], ['h', MB('CONFIRM & CHECK-IN'), P],
        ['h', M('^Site Time Log History'), P], ['h', M('^Ramesh Patil$'), K(500, 50)], ['h', M('^Active Now$'), P]]); } },
    { id: 'o12n', run: async (A, d) => {
      await steps(A, d, [page('Safety Compliance Checklist', 2000), ['h', M('^IS 14665 & STATE'), P], ['h', M('^Safety Audit Status$'), K(150, 50)], ['h', M('^33% Clear$'), P],
        ['h', MB('^Add State Rule$'), P], ['h', MB('^Lift License Summary$'), P]]); } },
    { id: 'o12o', run: async (A, d) => {
      await steps(A, d, [['h', M('^1\\. Centrifugal Governor'), K(800, 100)], ['h', M('^PASSED$'), P], ['h', M('^3\\. Automatic Rescue Device'), K(800, 100)], ['h', MB('^Pass$'), P], ['h', MB('^Fail$'), P],
        ['h', M('^6\\. State Lift Inspectorate'), K(800, 100)]]); } },
    { id: 'o12p', run: async (A, d) => {
      await steps(A, d, [page('Issue & Blocker Reports', 2000), ['h', M('^Issue & Blocker Reporting$'), P], ['h', M('^Log New Field Issue or Delay$'), P], sels, ['h', sel('sel0'), P],
        ['h', M('^Detailed Field Description:'), P], ['h', MB('^\\+ Add Photo$'), P], ['h', MB('SUBMIT ISSUE REPORT'), P]]); } },
    { id: 'o12q', run: async (A, d) => {
      await steps(A, d, [['h', M('^Minor Issue$'), K(150, 50)], ['h', M('^Blocking Problem$'), K(150, 50)], ['h', M('^Critical Safety Hazard$'), K(150, 50)],
        ['h', M('^Recorded Job Issues \\(1\\)$'), P], ['h', M('^Shaft Wall Concrete Honeycombing'), K(600, 100)], ['h', M('^RESOLVED & RESUMED$'), P], ['h', M('^Resolution Note:'), K(600, 40)]]); } },
    { id: 'o12r', run: async (A, d) => {
      await steps(A, d, [page('Material Usage Logging', 2000), ['h', M('^Material Usage Logging & Reconciliation$'), P], ['h', M('^BOM Deviations$'), K(150, 50)], ['h', M('Serial/Batch:'), P],
        ['h', M('^T75/B Machined Guide Rails'), K(800, 100)]]); } },
    { id: 'o12s', run: async (A, d) => {
      await steps(A, d, [['h', M('^BOM Quantity Deviation:'), K(500, 40)], ['h', M('site custom bracket added'), P], ['h', M('NOT_LEGIBLE'), P], ['h', M('Returned to Tech Stock'), P],
        ['h', MB('^Sign-Off Installed Material BOM$'), P]]); } },
    { id: 'o12y', run: async (A, d) => { await steps(A, d, [['h', side('Technician Jobs Hub'), { pad: 3 }]]); } },
  ] },  // Episode 13 (o13): the nine automation pages (view only: no rule built, saved or activated, nothing paused, retried, reprocessed, tested, exported or overridden)
  { id: 'o13',
    setup: [A => A.login('मास्टर ॲडमिन कंट्रोल'), A => toTop(A), A => tag(A)], scenes: [
    { id: 'o13a', run: async (A, d) => { await tag(A);
      await steps(A, d, ['स्वयंचलित प्रणाली', 'Master Automation Rules', 'Workflow Trigger Builder', 'Notification Channels', 'Escalation Matrix', 'SLA Timers & Breaches',
        'System Health & Bots', 'Automation Audit Log', 'Manual Override Console'].map(t => ['h', side(t), { pad: 3 }])); } },
    { id: 'o13b', run: async (A, d) => {
      await steps(A, d, [page('स्वयंचलित प्रणाली', 2000), ['h', M('^एकूण प्रणाली आरोग्य निर्देशांक$'), K(250, 100)], ['h', M('^यशस्वी लक्ष्यांची प्रगती'), K(250, 80)],
        ['h', M('^पुणे कनेक्टिव्हिटी समस्या$'), K(400, 60)]]); } },
    { id: 'o13c', run: async (A, d) => {
      await steps(A, d, [['h', M('^सक्रिय सिस्टम पाइपलाइन्स$'), P], ['h', M('^स्वयंचलित कोटेशन इंजिन$'), K(300, 150)], ['h', M('^एआई चर्चा रोबोट$'), K(300, 150)],
        ['h', M('^व्हाट्सएप/एसएमएस प्रसार शृंखला$'), K(300, 150)], ['h', M('^अंशत: खंडित$'), P], ['h', M('^स्वयंचलित पेमेंट स्मरणपत्र$'), K(300, 150)],
        ['h', M('^स्वयंचलित वेतन आणि पेआउट इंजिन$'), K(300, 150)]]); } },
    { id: 'o13d', run: async (A, d) => {
      await steps(A, d, [['h', M('^कार्रवाई आवश्यक आणि अपवाद लॉग$'), P], ['h', M('^FL-2026-904$'), K(600, 100)], ['h', M('^FL-2026-905$'), K(600, 100)], ['h', M('^FL-2026-906$'), K(600, 100)],
        ['h', MB('^API पुन्हा प्रयत्न करा$'), P], ['h', MB('^मॅन्युअल प्रक्रिया चालवा$'), P], ['h', M('^प्रशासकीय ओव्हरराइड ऑडिट लॉग$'), P]]); } },
    { id: 'o13e', run: async (A, d) => {
      await steps(A, d, [page('Master Automation Rules', 2000), ['h', M('^SYSTEM AUTOMATION HEALTH$'), K(200, 80)], ['h', M('^ACTIVE TRIGGER RULES$'), K(200, 80)], ['h', M('^EXECUTIONS TODAY$'), K(200, 80)],
        ['h', M('^GLOBAL SAFETY OVERRIDES$'), K(200, 80)]]); } },
    { id: 'o13f', run: async (A, d) => {
      await steps(A, d, [['h', M('^Cross-Module Automation Health & Emergency Pause Controls$'), P], ...['^Communication Sequences$', '^Payment Reminders & Escalations$', '^Auto-PO & Procurement Triggers$',
        '^Training & Refresher SOPs$', '^Sales Contest & Leaderboards$', '^Custom Workflow Triggers$'].map(r => ['h', M(r), K(300, 150)]), ['h', MB('^Emergency Pause Category$'), P]]); } },
    { id: 'o13g', run: async (A, d) => {
      await steps(A, d, [['h', M('^Module 19 Sub-Systems & Governance Tools$'), P], ['h', MB('^SCREEN 2'), P], ['h', M('^Recent System Automation Activity Log$'), P], ['h', MB('^All Logs$'), P],
        ['h', M('^10-Day Stale High-Value Lead Alert$'), K(600, 60)]]); } },
    { id: 'o13h', run: async (A, d) => {
      await steps(A, d, [page('Workflow Trigger Builder', 2000), ['h', M('Rule Identity & Trigger Event'), P], sels, ['h', sel('sel0'), P], ['h', M('IF Conditions \\(Filter Scenarios\\)'), P],
        ['h', sel('sel1'), P], ['h', M('THEN Automated Actions'), P], ['h', sel('sel3'), P]]); } },
    { id: 'o13i', run: async (A, d) => {
      await steps(A, d, [['h', M('^Rule Simulation & Dry-Run Verification$'), K(600, 60)], ['h', MB('^Run Dry Simulation$'), P], ['h', MB('^Save as Draft$'), P], ['h', MB('^Activate Rule System-Wide$'), P],
        ['t', MB('^Rule Library'), 1400], ['h', M('^10-Day Stale High-Value Lead Alert$'), K(600, 80)], ['h', MB('^Pause Rule$'), P], ['h', M('^Executions: 42 times$'), P]]); } },
    { id: 'o13j', run: async (A, d) => {
      await steps(A, d, [page('Notification Channels', 2000), ['h', M('^Strict Governance Boundary$'), K(600, 60)], ['h', M('^Category Filter:'), P], ['h', MB('^SOS ALERT$'), P],
        ['h', M('^Technician Emergency SOS Alert$'), K(800, 150)], ['h', M('^\\[CRITICAL SOS\\]'), P]]); } },
    { id: 'o13k', run: async (A, d) => {
      await steps(A, d, [['h', M('^Dispatched Via:$'), K(500, 40)], ['h', MB('^WhatsApp$'), P], ['h', M('^Trigger Frequency:'), P], ['h', M('^Automated Commission Payout Disbursement Failure$'), K(800, 150)],
        ['h', M('^Supplier Material Shipment Delay Warning$'), K(800, 150)], ['h', M('^High-Value Enterprise Lead Inflow$'), K(800, 150)], ['h', MB('^Test Send$'), P]]); } },
    { id: 'o13l', run: async (A, d) => {
      await steps(A, d, [page('Escalation Matrix', 2000), ['h', M('^Multi-Tier Emergency Fallback Architecture$'), K(600, 60)], ['h', M('^Unacknowledged Safety SOS Emergency$'), P], ['h', M('^Drill Status: PASSED$'), P],
        ['h', M('^Tier 1: Primary Admin'), K(700, 50)], ['h', M('^Tier 2: Field Safety Operations Manager$'), K(700, 50)], ['h', M('^Tier 3: Regional MD Backup Hotline'), K(700, 50)], ['h', M('^Emergency Fallback Backup:'), K(700, 50)]]); } },
    { id: 'o13m', run: async (A, d) => {
      await steps(A, d, [['h', M('^Unresolved Critical Exception & Quality Failure$'), P], ['h', M('^Tier 1: Lead Installation Inspector$'), K(700, 50)], ['h', M('^Unresolved Partner Payout Dispute$'), P],
        ['h', M('^Drill Status: FAILED_GAP_DETECTED$'), P], ['h', MB('^Run Drill Test$'), P], ['h', MB('^Edit Chain$'), P]]); } },
    { id: 'o13n', run: async (A, d) => {
      await steps(A, d, [page('SLA Timers & Breaches', 2000), ['h', M('^OVERALL SLA COMPLIANCE$'), K(200, 80)], ['h', M('^ACTIVE BREACHES$'), K(200, 80)], ['h', M('^BREACH RISK WARNINGS$'), K(200, 80)],
        ['h', M('^FAIRLY PAUSED SLA CLOCKS$'), K(200, 80)], ['h', MB('^Sync Timers$'), P]]); } },
    { id: 'o13o', run: async (A, d) => {
      await steps(A, d, [['h', M('^Live SLA Process Timers \\(5\\)$'), P], ['h', M('^Customer Inquiry Response Time$'), K(800, 100)], ['h', M('^Supplier Dispatch Acknowledgment$'), K(800, 100)],
        ['h', M('^Fair Pause:'), P], ['t', MB('^BREACHED$'), 1500], ['t', MB('^All Timers$'), 1000]]); } },
    { id: 'o13p', run: async (A, d) => {
      await steps(A, d, [['h', M('^Category-Wise SLA Compliance Trends \\(30 Days\\)$'), P], ['h', M('^94\\.2% Pass$'), K(220, 50)], ['h', M('^88\\.5% Pass$'), K(220, 50)], ['h', M('^82\\.1% Pass$'), K(220, 50)]]); } },
    { id: 'o13q', run: async (A, d) => {
      await steps(A, d, [page('System Health & Bots', 2000), ['h', M('^SYSTEM API UPTIME$'), K(200, 80)], ['h', M('^INTEGRATIONS OPERATIONAL$'), K(200, 80)], ['h', M('^MEAN API LATENCY$'), K(200, 80)],
        ['h', M('^ACTIVE INCIDENTS$'), K(200, 80)], ['h', MB('^Ping APIs$'), P]]); } },
    { id: 'o13r', run: async (A, d) => {
      await steps(A, d, [['h', M('^Razorpay / HDFC Payment Gateway$'), K(500, 100)], ['h', M('^WhatsApp Business API'), K(600, 120)], ['h', M('^Observed Error Discrepancy!$'), P],
        ['h', M('^Recent Technical Incident Logs & Queue Recovery$'), P], ['h', MB('^Reprocess Queued Items$'), P]]); } },
    { id: 'o13s', run: async (A, d) => {
      await steps(A, d, [page('Automation Audit Log', 2000), ['h', M('^Append-Only Ledger Active$'), P], ['h', M('^Auto-Draft Shaft Material PO$'), K(800, 150)], ['h', M('^Send AMC Renewal Notice on WhatsApp$'), K(800, 150)],
        ['h', M('^Manual Force Payout Override$'), K(800, 150)], ['h', MB('^View Payload JSON$'), P], ['h', MB('^Export Audit Ledger$'), P],
        ['t', MB('^MANUAL OVERRIDE$'), 1500], ['t', MB('^All Log Entries$'), 1000]]); } },
    { id: 'o13t', run: async (A, d) => {
      await steps(A, d, [page('Manual Override Console', 2000), ['h', M('^High-Risk Action Protocol'), K(600, 60)], sels, ['h', sel('sel0'), P], ['h', M('^Mandatory Overriding Justification'), P],
        ['h', MB('^Review & Execute Override$'), P], ['h', M('^Recent Manual Override History \\(2\\)$'), P], ['h', M('^Override ID: ovr_902'), K(800, 100)], ['h', M('^Executed by:'), P]]); } },
    { id: 'o13y', run: async (A, d) => { await steps(A, d, [['h', side('स्वयंचलित प्रणाली'), { pad: 3 }]]); } },
  ] },  // Episode 14 (o14): the ten settings pages (view only: nothing saved, committed, revoked, cleared, retried, exported, paid, submitted or sent)
  { id: 'o14',
    setup: [A => A.login('मास्टर ॲडमिन कंट्रोल'), A => toTop(A), A => tag(A)], scenes: [
    { id: 'o14a', run: async (A, d) => { await tag(A);
      await steps(A, d, ['Company Profile & Branding', 'User Roles & Permissions', 'Single-Person Monitor', 'Data Privacy & Consent', 'Security & Active Sessions', 'Backup & Data Export',
        'SaaS Ops & Billing', 'Legal Templates Repository', 'Help & Support Desk', 'App Version & Changelog'].map(t => ['h', side(t), { pad: 3 }])); } },
    { id: 'o14b', run: async (A, d) => {
      await steps(A, d, [page('Company Profile & Branding', 2000), ['h', M('Legal Compliance & Document Immutability Standard'), K(600, 60)], ['h', MB('Save & Commit'), P]]); } },
    { id: 'o14c', run: async (A, d) => {
      await steps(A, d, [['h', M('^Core Identity & Legal Details$'), P], ['h', M('^Company Registered Name$'), P], ['h', M('^Founder / Owner Name$'), P], ['h', M('^GSTIN Number$'), P],
        ['h', M('^Registered MIDC Factory / Office Address$'), P], ['h', M('^Support Phone$'), P], ['h', M('^Logo Asset URL$'), P], ['h', M('^Change Reason / Audit Note$'), P]]); } },
    { id: 'o14d', run: async (A, d) => {
      await steps(A, d, [['h', M('^Touchpoint Live Preview$'), P], ['t', MB('^Quotation$'), 1200], ['t', MB('^Portal$'), 1200], ['t', MB('^Tax Invoice$'), 1000],
        ['h', M('^Brand Asset & GSTIN Version Ledger$'), P], ['h', M('^v1\\.0\\.0'), K(300, 50)]]); } },
    { id: 'o14e', run: async (A, d) => {
      await steps(A, d, [page('User Roles & Permissions', 2000), ['h', MB('^System Admin'), P], ['h', MB('^Site Surveyor'), P], ['h', MB('^Field Elevator Technician'), P], ['h', MB('^QC Safety Inspector'), P],
        ['h', MB('^Elevator Owner'), P], ['h', M('^PROTECTED$'), P]]); } },
    { id: 'o14f', run: async (A, d) => {
      await steps(A, d, [['t', MB('^Field Elevator Technician'), 1500], ['h', M('^MODULE$'), P], ['h', M('^OVERRIDE$'), P], ['h', M('^Settings & Security Governance$'), K(500, 40)],
        ['t', MB('^System Admin'), 1300], ['h', M('Self-Lockout Protection Guard active'), P]]); } },
    { id: 'o14g', run: async (A, d) => {
      await steps(A, d, [['t', MB('^Account Overrides'), 1400], ['h', M('^ACTIVE EXCEPTION$'), P], ['h', M('Mandatory Justification'), K(600, 50)], ['h', MB('^Revoke Override$'), P], ['h', M('^Expires:'), P],
        ['t', MB('^Security Change Ledger'), 1400], ['h', M('^Prev: canApprove = false'), P], ['h', M('^New: canApprove = true'), P], ['t', MB('^Role Access Matrix'), 900]]); } },
    { id: 'o14h', run: async (A, d) => {
      await steps(A, d, [page('Single-Person Monitor', 2000), ['h', M('^SYSTEM OPERATIONAL WITH MONITORED WARNINGS$'), P], ['h', M('^3 Healthy$'), P], ['h', M('^2 Warning$'), P], ['h', M('^0 Critical$'), P],
        ...['Active High-Priority Pipeline Deals', 'Automated Bot Execution Health', 'Customer Payment Collection Runway', 'Field Safety & QC Compliance', 'Supplier Shaft Material SLA Delays'].map(t => ['h', M('^' + t + '$'), K(250, 150)])]); } },
    { id: 'o14i', run: async (A, d) => {
      await steps(A, d, [['h', M('^Daily Master Check Acknowledgment$'), K(600, 60)], ['h', MB('^Log All Clear$'), P], ['h', M('^Historical All-Clear Check Logs$'), P],
        ['t', MB('^Configure Active Signals'), 1400], ['h', M('^Configure Monitored Signals'), P], ['t', MB('^Emergency Backup Monitor'), 1400], ['h', M('^Emergency Backup Monitor Delegation$'), P],
        ['h', MB('^Grant Emergency View$'), P]]); } },
    { id: 'o14j', run: async (A, d) => {
      await steps(A, d, [page('Data Privacy & Consent', 2000), ['h', M('^DATA ERASURE DELETION$'), P], ['h', M('^Requesting full deletion'), K(600, 50)], ['h', M('^Received: 2026-08-10'), P],
        ['h', M('^SLA Due: 2026-09-09$'), P], ['h', M('^DATA ACCESS$'), P], ['h', M('^Requested copy of stored'), K(600, 50)], ['h', MB('^Process Request'), P]]); } },
    { id: 'o14k', run: async (A, d) => {
      await steps(A, d, [['t', MB('^Consent Registry'), 1400], ['h', M('^Centralized Data Subject Consent Registry$'), P], ['t', MB('^Data Retention Rules'), 1400], ['h', M('^Tax Invoices & Financial Transactions$'), K(700, 80)],
        ['h', M('^Technician GPS Tracking Trails$'), K(700, 80)], ['h', M('^Auto-Purge Enabled$'), P], ['t', MB('^Privacy Policy Versions'), 1400], ['h', M('^DPDP 2023 Compliant v2\\.1$'), K(600, 80)]]); } },
    { id: 'o14l', run: async (A, d) => {
      await steps(A, d, [page('Security & Active Sessions', 2000), ['h', MB('^Active Sessions'), P], ['h', M('^This Device$'), P], ['h', M('^Vikram Salunkhe$'), K(700, 80)], ['h', M('^Amit Kulkarni$'), K(700, 80)],
        ['h', M('^Flagged: Foreign VPN'), P], ['h', MB('^Revoke$'), P]]); } },
    { id: 'o14m', run: async (A, d) => {
      await steps(A, d, [['t', MB('^2FA Policy'), 1400], ['h', M('^Two-Factor Authentication Enforcement Rules$'), P], ['h', M('Enforcement: MANDATORY'), P], ['h', M('Enforcement: OPTIONAL'), P],
        ['t', MB('^Security Threat Events'), 1400], ['h', M('Login attempt from suspicious foreign IP'), K(600, 50)], ['h', MB('^Mark Investigated & Cleared$'), P],
        ['t', MB('^Password Rules'), 1400], ['h', M('^Password Complexity & Lockout Rules$'), P], ['h', MB('^Save Password Policy$'), P]]); } },
    { id: 'o14n', run: async (A, d) => {
      await steps(A, d, [page('Backup & Data Export', 2000), ['h', M('^DISASTER RECOVERY READY$'), P], ['h', M('Latest Viable|शेवटचा सुरक्षित रिस्टोर पॉइंट'), K(600, 60)], ['h', M('^15 Mins$'), K(150, 60)],
        ['h', M('^45 Mins$'), K(150, 60)], ['h', M('Daily at 03:00 IST'), K(150, 60)], ['h', M('^2026-07-15 IST$'), K(150, 60)], ['h', MB('Trigger Immediate|त्वरित मॅन्युअल स्नॅपशॉट'), P]]); } },
    { id: 'o14o', run: async (A, d) => {
      await steps(A, d, [['h', M('^Backup Exception Detected$'), K(600, 60)], ['h', MB('^Retry Backup Now$'), P], ['h', M('^bk_20260812_1830$'), K(800, 100)], ['h', M('^bk_20260814_0300$'), K(800, 100)],
        ['h', M('^Retained Backups: 90 Days$'), P], ['h', MB('एक्सपोर्ट डाउनलोड्स'), P]]); } },
    { id: 'o14p', run: async (A, d) => {
      await steps(A, d, [page('SaaS Ops & Billing', 2000), ['h', M('^₹72,600 / mo$'), K(250, 100)], ['h', M('^5 Services Active$'), K(250, 100)], ['h', M('^94% Efficient$'), K(250, 100)],
        ['h', M('महत्त्वाची बिलिंग सूचना|Critical Billing Alert'), K(700, 60)], ['h', MB('पेमेंट पद्धत अपडेट करा|Update Payment Method'), P]]); } },
    { id: 'o14q', run: async (A, d) => {
      await steps(A, d, [['h', M('^Google Cloud Run & Firestore DB$'), K(800, 150)], ['t', MB('^Messaging & OTP'), 1300], ['h', M('^WhatsApp Business API'), K(800, 150)], ['h', M('^SMS OTP & Safety Alert Gateway'), K(800, 150)],
        ['t', MB('^All Billed Services'), 1000], ['h', M('^Razorpay Payment Gateway'), K(800, 150)], ['h', M('^Google AI Studio & Gemini'), K(800, 150)]]); } },
    { id: 'o14r', run: async (A, d) => {
      await steps(A, d, [page('Legal Templates Repository', 2000), sels, ['h', sel('sel0'), P], ['h', sel('sel1'), P], ['h', M('^Customer Elevator Supply & Installation Agreement$'), K(800, 150)],
        ['h', M('^Comprehensive & Non-Comprehensive AMC Service Contract$'), K(800, 150)], ['h', M('^Supplier Parts Quality & Delivery SLA'), K(800, 150)], ['h', M('^Partner Technician Onboarding & Safety'), K(800, 150)]]); } },
    { id: 'o14s', run: async (A, d) => {
      await steps(A, d, [['t', MB('राज्य लिफ्ट कायदा कलमे'), 1500], ['h', M('^State Lift Act Mandates & Inspection Rules$'), P], ['h', M('^Maharashtra Lift Act 1939'), K(700, 100)],
        ['t', MB('वकील ऑडिट लॉग'), 1500], ['h', M('^Legal Counsel Review & Compliance Audit Trail$'), P], ['h', M('^Approved Unconditional$'), P], ['t', MB('मुख्य कायदेशीर टेम्पलेट्स'), 900]]); } },
    { id: 'o14t', run: async (A, d) => {
      await steps(A, d, [page('Help & Support Desk', 2000), ['h', M('^SOS Hotline'), P], ['h', M('^Filter Content by Role$'), P], sels, ['h', sel('sel0'), P], ['h', sel('sel1'), P],
        ['h', M('^How do Surveyors capture elevator dimensions'), K(700, 80)], ['h', M('^Was this article helpful\\?$'), P], ['h', MB('^Escalate Emergency Ticket$'), P]]); } },
    { id: 'o14u', run: async (A, d) => {
      await steps(A, d, [page('App Version & Changelog', 2000), ['h', M('^v20\\.0\\.0-final$'), P], ['h', M('^SCREENS BUILT & VERIFIED$'), K(200, 80)], ['h', MB('^Check for System Updates$'), P],
        ['h', M('^v20\\.0\\.0$'), P], ['h', M('^v19\\.2\\.0$'), P], ['t', MB('^Product Feedback'), 1500], ['h', M('^Submit Product Idea or Feedback$'), P], ['h', M('^Community Feedback Log'), P]]); } },
    { id: 'o14y', run: async (A, d) => { await steps(A, d, [['h', side('Company Profile & Branding'), { pad: 3 }]]); } },
  ] },
];
