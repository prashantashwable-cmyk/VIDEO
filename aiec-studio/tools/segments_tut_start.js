// Scenes for tutorial part 0 (start here, everyone), script/tut-start.json. Used by record_fs.js with SEGMENTS=this file.
// One take from a brand-new visit (firstLaunch: empty storage), so it starts on the app's own welcome steps in English:
//   welcome steps -> "What's New" -> start screen (English) -> मराठी -> demo-mode tabs and role cards -> technician:
//   header, bottom menu, "More" sheet and its search, settings -> log out -> customer: a different menu.
// The sign-in tab is only pointed at, never opened: real sign-in should be filmed after it is fixed (plan issue 1).
// The help desk is not shown: its SOS and helpline numbers are placeholders (plan issue 2).
const ok = p => p.catch(e => console.log('  miss:', e.message.split('\n')[0]));
const P = { pad: 6 };
const S = { card: true, minW: 280, minH: 40 };      // a row or a box inside a card
const R = { card: true, minW: 260, minH: 36 };      // one row of a list
const CARD = { card: true, minW: 260, minH: 50 };   // a role card on the start screen (the card button is ~274 px wide)

// run a mixed list over the scene: ['h', q, opts] highlight, ['t', q, after, opts] tap, ['f', q, text, opts] type, [fn] custom
const steps = (A, d, list) => A.spread(list, d, async ([k, q, o, o2]) => {
  if (k === 'h') return A.hl(q, 1, o || {});
  if (k === 't') { await A.clear(); return A.tap(q, o || 900, o2 || {}); }
  if (k === 'f') { await A.clear(); await A.hl(q, 1, { pad: 4, ...(o2 || {}) }); return A.fill(q, o, o2 || {}); }
  return k(A);
});

// tag parts of the app chrome that have no unique text, so they can be ringed or tapped as {sel:'[data-vh=name]'}
const tagChrome = A => A.page.evaluate(() => {
  document.querySelectorAll('[data-vh]').forEach(e => e.removeAttribute('data-vh'));
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const top = [...document.querySelectorAll('button')].filter(b => vis(b) && b.getBoundingClientRect().top < 60);
  // the log-out icon: right-most header button, tagged only when a role is open (on the start screen the top-right
  // button would be the sign-in tab, which must not be opened)
  const inRole = /\b[A-Z]+ MODE\b/.test([...document.querySelectorAll('header, div')].filter(e => vis(e) && e.getBoundingClientRect().top < 60 && e.getBoundingClientRect().height < 90).map(e => e.innerText || '').join(' '));
  const lo = inRole && top.filter(b => b.getBoundingClientRect().right > innerWidth - 60 && !(b.innerText || '').trim()).pop();
  if (lo) lo.dataset.vh = 'logout';
  const en = top.find(b => (b.innerText || '').trim() === 'EN');
  if (en) en.parentElement.dataset.vh = 'langs';
  const mode = [...document.querySelectorAll('div,span,p')].filter(e => vis(e) && e.getBoundingClientRect().top < 60 && /^AIEC Mobile\s+[A-Z]+ MODE$/i.test((e.innerText || '').trim()))
    .sort((a, b) => a.innerText.length - b.innerText.length || (a.contains(b) ? -1 : 1))[0];   // outermost of equal text: keeps the logo
  if (mode) mode.dataset.vh = 'brand';
  const nav = [...document.querySelectorAll('nav, div')].find(e => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return s.position === 'fixed' && r.bottom >= innerHeight - 2 && r.height < 90 && r.width > 300 && e.querySelectorAll('button').length >= 3; });
  if (nav) { nav.dataset.vh = 'nav'; [...nav.querySelectorAll('button')].forEach((b, i, all) => { b.dataset.vh = i === all.length - 1 ? 'more' : 'nav' + i; }); }
});
const tag = A => tagChrome(A);
const sel = n => ({ sel: `[data-vh=${n}]` });
// fixed header / bottom-menu parts: ring or tap them where they are (no scrolling of the page under them)
const FX = (pad = 4) => ({ pad, block: 'none' });
// the More sheet is a fixed bottom sheet: its parts are also ringed and tapped where they are
const SH = { rx: '^All Screens \\(\\d+\\)$' };
const toTop = A => A.page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

module.exports = () => [
  { id: 't0', firstLaunch: true, scenes: [
    // welcome step 1 (English: nothing is chosen yet)
    { id: 't0a', run: async (A, d) => { await A.sleep(1500);
      await steps(A, d, [['h', 'Step 1 of 3', P], ['h', { rx: '^1\\. On-site GPS Lead Capture$' }, P]]); } },
    { id: 't0b', run: async (A, d) => {
      await steps(A, d, [['h', 'AIEC Onboarding', P], ['h', { rx: '^Continue$' }, P]]); } },
    { id: 't0c', run: async (A, d) => {
      await steps(A, d, [['t', { rx: '^Continue$' }, 900], ['h', { rx: '^2\\. Premium Cabin Customizer$' }, P],
        ['t', { rx: '^Continue$' }, 900], ['h', { rx: '^3\\. Floor-by-Floor SOP' }, P], ['h', 'Get Started & Sign In', P], ['t', 'Get Started & Sign In', 1000]]); } },
    // "What's New" sheet over the start screen
    { id: 't0d', run: async (A, d) => {
      await steps(A, d, [['h', { rx: "^What's New in v" }, P], ['h', 'Premium Alabaster Theme', R], ['h', 'GPS Grounding & Auto-Verification', R], ['h', 'Acknowledge & Continue', P], ['t', 'Acknowledge & Continue', 1000]]); } },
    // start screen: language, then the two ways in
    { id: 't0e', run: async (A, d) => {
      await steps(A, d, [['h', { rx: '^Language / भाषा' }, S], ['t', { rx: '^मराठी$', sel: 'button' }, 1200], ['h', { rx: '^भाषा / ' }, S], ['h', 'ऑल इंडिया एलिव्हेटर्स', P]]); } },
    { id: 't0f', run: async (A, d) => {
      await steps(A, d, [['h', { rx: '^डेमो मोड$' }, P], ['h', { rx: '^सुरक्षित लॉगिन$' }, P], ['h', { rx: '^डेमो मोड$' }, P]]); } },
    { id: 't0g', run: async (A, d) => {
      await steps(A, d, [['h', 'मास्टर ॲडमिन', CARD], ['h', 'Amit Sharma', CARD], ['h', 'Rajesh Patel', CARD], ['h', 'Rohan Deshmukh', CARD], ['h', 'Sun Manufacturing', CARD]]); } },
    { id: 't0h', run: async (A, d) => {
      await steps(A, d, [['h', 'Demo Protection', S], ['h', 'Rajesh Patel', CARD], ['t', 'Rajesh Patel', 1500, CARD]]); } },
    // technician: header, bottom menu, More sheet, search, settings
    { id: 't0i', run: async (A, d) => { await tag(A); await A.sleep(600);
      await steps(A, d, [['h', sel('brand'), FX(6)], ['h', sel('langs'), FX()], ['h', sel('logout'), FX()]]); } },
    { id: 't0j', run: async (A, d) => { await tag(A);
      await steps(A, d, [['h', sel('nav'), FX(2)], ['t', sel('nav1'), 1400, FX()], [tag], ['h', sel('nav1'), FX(2)], ['t', sel('nav0'), 1300, FX()]]); } },
    { id: 't0k', run: async (A, d) => { await tag(A);
      await steps(A, d, [['h', sel('more'), FX(2)], ['t', sel('more'), 1000, FX()], ['h', SH, FX(6)], ['h', { rx: '^Site Check-In', sel: 'button' }, FX()]]); } },
    { id: 't0l', run: async (A, d) => {
      await steps(A, d, [['f', 'Search screens', 'Safety', FX()], ['h', { rx: '^Safety Compliance', sel: 'button' }, FX()], ['t', { rx: '^Safety Compliance', sel: 'button' }, 1500, FX()]]); } },
    // settings: open More and search it (also clears the search left from the last scene)
    { id: 't0m', run: async (A, d) => { await tag(A);
      await steps(A, d, [['t', sel('more'), 900, FX()], ['f', 'Search screens', 'नियंत्रण', FX()], ['t', { rx: '^नियंत्रण युनिट$', sel: 'button' }, 1300, FX()], ['h', { sel: 'button', text: '🇮🇳 मराठी' }, { pad: 4 }], ['t', { sel: 'button', text: 'Dark' }, 1100], ['t', { sel: 'button', text: 'Alabaster' }, 1000], ['h', 'Log Out / Exit Partner Hub', P]]); } },
    // log out, open the customer: same layout, different menu
    { id: 't0n', run: async (A, d) => { await tag(A);
      await steps(A, d, [['h', sel('logout'), FX()], ['t', sel('logout'), 1500, FX()], ['h', 'Rohan Deshmukh', CARD], ['t', 'Rohan Deshmukh', 1800, CARD],
        [A => toTop(A).then(() => tag(A))], ['h', sel('brand'), FX(6)], ['h', sel('nav'), FX(2)]]); } },
    { id: 't0o', run: async (A, d) => { await tag(A);
      await steps(A, d, [['t', sel('more'), 1000, FX()], ['h', SH, FX(6)], ['h', 'Search screens', FX()]]); } },
  ] },
];
