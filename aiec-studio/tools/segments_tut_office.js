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
];
