// Scenes for tutorial part 2 (field surveyor), script/tut-surveyor.json. Used by record_fs.js with SEGMENTS=this file.
// Record with FAKE_CAM=<sample.y4m> (tools/sample_photo.py): the lead form only takes live-camera photos.
// t2-start: start screen -> Demo mode -> surveyor card.
// t2-lead:  home, follow-ups, route, and the whole 5-step new-lead form. Nothing is transmitted or saved: the take ends on step 5.
//           (Closing the form asks to keep a draft, so the form is the last thing in this take.)
// t2-more:  a fresh login for the other tabs and the bottom-menu screens.
// The surveyor has no "More" sheet: screens are the home tabs and the four bottom-menu buttons.
const ok = p => p.catch(e => console.log('  miss:', e.message.split('\n')[0]));
const C = { card: true };
const S = { card: true, minW: 280, minH: 40 };      // smaller card (a row or a box inside a card)
const P = { pad: 6 };
const K = { card: true, minW: 140, minH: 60 };      // one tile of a two-column grid
const R = { card: true, minW: 200, minH: 40 };      // one row inside a card

// run a mixed list: ['h', q, opts] highlight, ['t', q, after] tap, ['f', q, text] type, [fn] custom step
// a tap clears the previous highlight first; typing rings the box being typed into
const steps = (A, d, list) => A.spread(list, d, async ([k, q, o]) => {
  if (k === 'h') return A.hl(q, 1, o || {});
  if (k === 't') { await A.clear(); return A.tap(q, o || 900); }
  if (k === 'f') { await A.clear(); await A.hl(q, 1, { pad: 4 }); return A.fill(q, o); }
  return k(A);
});

// pick a value in a native dropdown (q locates the select)
const choose = (q, label) => async A => {
  const b = await A.locate(q);
  await A.page.evaluate(([x, y]) => window.__vh.ripple(x, y), [b.left + b.width / 2, b.top + b.height / 2]);
  await A.sleep(350);
  await A.page.evaluate(label => { const s = window.__tgt; const o = [...s.options].find(o => o.text.includes(label));
    const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(s, o.value);
    s.dispatchEvent(new Event('change', { bubbles: true })); }, label);
  await A.sleep(300);
  await A.hl(q, 1, P);
};

// tick the client-consent box (the tap ripple lands on its sentence)
const consent = async A => {
  const b = await A.locate('explicit communication consent');
  await A.page.evaluate(([x, y]) => window.__vh.ripple(x, 26 + y), [b.left + 24, b.top]);
  await A.sleep(330);
  await A.page.evaluate(() => document.querySelectorAll('input[type=checkbox]').forEach(c => {
    const l = c.closest('label') || c.parentElement; if (/explicit communication consent/i.test((l && l.innerText) || '') && !c.checked) c.click(); }));
  await A.sleep(500);
  await A.hl('explicit communication consent', 1, S);
};

// draw a shaft outline on the sketch grid with a finger-like path
const sketch = async A => {
  await A.clear();
  const b = await A.locate({ sel: 'canvas' });
  const pts = [[0.32, 0.30], [0.66, 0.30], [0.66, 0.78], [0.32, 0.78], [0.32, 0.30]].map(([x, y]) => [b.left + b.width * x, b.top + b.height * y]);
  const m = A.page.mouse;
  await A.page.evaluate(([x, y]) => window.__vh.ripple(x, y), pts[0]);
  await m.move(...pts[0]); await m.down();
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    for (let k = 1; k <= 14; k++) { await m.move(x0 + (x1 - x0) * k / 14, y0 + (y1 - y0) * k / 14); await A.sleep(28); }
  }
  await m.up();
  await A.sleep(400);
  await A.hl({ sel: 'canvas' }, 1, P);
};

// take one live-camera photo: tap the next "LIVE SHUTTER" (unless the camera is already open), then "Capture Photo"
const shoot = async A => {
  await A.clear();
  const open = await A.page.evaluate(() => [...document.querySelectorAll('button')].some(b => b.innerText.trim() === 'Capture Photo' && b.getBoundingClientRect().width > 0));
  if (!open) await A.tap({ rx: '^LIVE SHUTTER$' }, 1600);
  await A.tap({ rx: '^Capture Photo$' }, 1300);
};

module.exports = () => [
  { id: 't2-start', scenes: [{ id: 't2a', run: async (A, d) => {
    await A.sleep(900);
    await ok(A.hl({ rx: 'भाषा' }, 3500, S));
    await ok(A.hl('डेमो मोड', 3500, P));
    await ok(A.hl('Amit Sharma', Math.max(2500, (A.remain(d) - 5.5) * 1000), { card: true, minW: 260, minH: 50 }));
    await A.clear(); await ok(A.tap('Amit Sharma', 150, { card: true, minW: 260, minH: 50 }));
    await A.page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await A.sleep(1350);
  } }] },

  { id: 't2-lead', setup: [A => { A.fast = true; }, A => A.login('Amit Sharma')], scenes: [
    { id: 't2b', run: async (A, d) => { await A.sleep(400);
      await steps(A, d, [['h', 'नमस्कार, Amit Sharma', C], ['h', { rx: '^आजचा मार्ग प्रगती' }, S], ['h', { rx: '^कमिशन लक्ष्य प्रगती' }, S]]); } },
    { id: 't2c', run: async (A, d) => {
      await steps(A, d, [['h', 'आज नोंदवलेले लीड्स', K], ['h', 'आजचे थकीत फॉलो-अप्स', K], ['h', 'मिळवलेले कमिशन', K], ['h', 'लीडरबोर्ड रँक', K]]); } },
    { id: 't2d', run: async (A, d) => {
      await steps(A, d, [['h', { rx: '^सोपवलेले फॉलो-अप्स' }, S], ['h', 'Physical shaft measurements', C], ['t', { rx: '^चेक इन आणि सत्यापित करा$' }, 1500],
        ['h', { rx: '^आजचा मार्ग प्रगती' }, S]]); } },
    { id: 't2e', run: async (A, d) => {
      await steps(A, d, [['t', { rx: '^माझा मार्ग' }, 1300], ['h', 'सर्वेक्षक दैनिक मार्ग नियोजन', C], ['h', 'नियोजित थांबे', S], ['h', 'संभाव्य कमिशन', S],
        ['h', "Today's Sequence Path", C]]); } },
    { id: 't2f', run: async (A, d) => {
      await steps(A, d, [['h', 'Plot 45, Deshmukh Arcade', C], ['t', { sel: 'button', text: 'वगळा', nth: 1 }, 1200], ['h', { rx: '^पुन्हा जोडा$' }, P], ['t', { rx: '^पुन्हा जोडा$' }, 1000],
        ['h', { rx: '^चेक इन आणि नोंदणी करा$' }, P]]); } },
    { id: 't2g', run: async (A, d) => {
      await steps(A, d, [['t', { rx: '^स्नॅपशॉट' }, 1200], ['h', 'Are you standing on-site?', C], ['t', { rx: '^\\+ नवीन लीड नोंदवा' }, 1500]]); } },
    { id: 't2h', run: async (A, d) => {
      await steps(A, d, [['h', { rx: '^CURRENT LEAD FORM PROGRESS' }, S], ['h', 'Instant AI Business Card Scan', C],
        ['f', { sel: 'input[placeholder^="e.g. Abhay"]' }, 'Sunil Joshi'], ['f', { sel: 'input[placeholder^="e.g. Mahajan Infra"]' }, 'Joshi Heights Society'],
        ['f', { sel: 'input[placeholder^="e.g. 9823"]' }, '9000000000']]); } },
    { id: 't2i', run: async (A, d) => {
      await steps(A, d, [[choose({ sel: 'select', text: 'Society Owner' }, 'Society Chairman')],
        ['f', { sel: 'textarea[placeholder^="e.g. Behind Balaji"]' }, 'Near Karve Road bus stop'], [consent]]); } },
    { id: 't2j', run: async (A, d) => {
      await steps(A, d, [['t', { rx: '^CONFIGURE SHAFT SPECS$' }, 1300], ['h', 'Total Shaft Floors', S], ['h', 'Property Usage Base', S], ['t', { rx: '^Structure-Up' }, 900],
        ['f', { sel: 'input[placeholder="e.g. 1500"]', nth: 0 }, '1600'], ['f', { sel: 'input[placeholder="e.g. 1500"]', nth: 1 }, '1800']]); } },
    { id: 't2k', run: async (A, d) => {
      await steps(A, d, [['h', 'SUGGESTED CAPACITY', C], ['t', { rx: '^\\+$' }, 700], [sketch]]); } },
    { id: 't2l', run: async (A, d) => {
      await steps(A, d, [['t', { rx: '^LOCK & GEOTAG LOCATION$' }, 1300], ['h', 'CALIBRATION NODE STATUS', S], ['t', { rx: '^Trigger Live GPS$' }, 3200],
        ['h', 'GPS Verified Location Anchored', S], ['h', 'Interactive Pune Blueprint Map Calibration', C]]); } },
    { id: 't2m', run: async (A, d) => {
      await steps(A, d, [['t', { rx: '^GO TO PHOTO CHECKLIST$' }, 1300], ['h', 'ANTI-FRAUD PROTECTION:', S], ['t', { rx: '^UPLOAD FILE$' }, 1000],
        ['h', 'Gallery Image Selection Blocked', { card: true, minH: 300 }], ['t', { rx: '^SWITCH TO LIVE SHUTTER$' }, 1500], [shoot]]); } },
    { id: 't2n', run: async (A, d) => {
      await steps(A, d, [['h', { rx: '^Stamp:' }, S], [shoot], [shoot], ['h', { rx: '/ 3 CAPTURED$' }, P]]); } },
    { id: 't2o', run: async (A, d) => {
      await steps(A, d, [['t', { rx: '^GO TO TRANSMISSION SUMMARY$' }, 1300], ['h', 'VERIFICATION BLUEPRINT SUMMARY', { card: true, minH: 300, block: 'start' }],
        ['h', 'GPS COORDINATES STAMP:', S], ['h', 'Watermarked Site Photographic Proofs', C]]); } },
    { id: 't2p', run: async (A, d) => {
      await steps(A, d, [['h', 'Incentive Allocation Preview', C], ['h', 'BASE NODE CAPTURE', R], ['h', 'SPEED-SURVEYOR BONUS', R], ['h', 'WEEKLY TARGET BONUS', R],
        ['h', { rx: '^TRANSMIT & LOCK LEAD NODE$' }, P], ['h', { rx: '^SAVE TO DRAFT$' }, P]]); } },
  ] },

  { id: 't2-more', setup: [A => { A.fast = true; }, A => A.login('Amit Sharma')], scenes: [
    { id: 't2q', run: async (A, d) => {
      await steps(A, d, [['t', { rx: '^लीड्स इतिहास' }, 1300], ['h', 'व्यक्तिगत रूपांतरण दर', C], ['h', 'सक्रिय पाइपलाईन', C], ['h', 'CRM टप्प्यानुसार फिल्टर', S],
        ['t', { rx: '^यशस्वी करार \\(1\\)$' }, 900], ['t', { rx: '^ALL \\(3\\)$' }, 900]]); } },
    { id: 't2r', run: async (A, d) => {
      await steps(A, d, [['h', 'Suresh Patil', C], ['h', 'Vikas Mehta', C], ['h', { rx: '^CALL$' }, P]]); } },
    { id: 't2s', run: async (A, d) => {
      await steps(A, d, [['t', { rx: '^माझे कमिशन' }, 1300], ['h', { rx: '^चालू कालावधी' }, K], ['h', 'AUDITING', K], ['h', 'NPCI CLEAN', K]]); } },
    { id: 't2t', run: async (A, d) => {
      await steps(A, d, [['h', 'बोनस आणि कमिशन इव्हेंट लेजर', C], ['h', { rx: '^CAPTURE BOUNTY$' }, C], ['h', { rx: '^DEAL CLOSER$' }, C], ['h', { rx: '^MILESTONE REWARD$' }, C],
        ['h', { rx: '^तक्रार नोंदवा$' }, P]]); } },
    { id: 't2u', run: async (A, d) => {
      await steps(A, d, [['t', { rx: '^कामगिरी आणि पुरस्कार' }, 1300], ['h', 'सरासरी भू-पडताळणी अचूकता', C], ['h', 'नोंदवलेले लीड्स (मासिक)', C], ['h', 'PHYSICAL INSPECTION YIELD', C]]); } },
    { id: 't2v', run: async (A, d) => {
      await steps(A, d, [['h', { rx: 'सक्रिय स्पर्धा: मान्सून' }, C], ['h', 'ZONE LEADERBOARD STANDINGS', C], ['h', 'Amit Sharma (You)', R], ['h', 'VERIFIED MERIT BADGES', C]]); } },
    { id: 't2w', run: async (A, d) => {
      await steps(A, d, [['t', { rx: '^फॉलो-अप नियोजक' }, 1500], ['h', { rx: 'फॉलो-अप कार्ये थकीत आहेत' }, S], ['h', 'प्रणाली नियम ट्रिगर', C],
        ['h', { rx: '^पूर्ण करा$' }, P], ['h', { rx: '^वेळ बदला$' }, P], ['h', { rx: '^पुनर्नियुक्त करा$' }, P], ['t', 'आठवडा व्ह्यू', 1000], ['t', 'अजेंडा व्ह्यू', 900]]); } },
    { id: 't2x', run: async (A, d) => {
      await steps(A, d, [['t', { rx: '^History$' }, 1500], ['h', 'COMMISSION PAYOUTS BLOCKED', C], ['h', 'Vikas Mehta', C]]); } },
    { id: 't2y', run: async (A, d) => {
      await steps(A, d, [['t', { rx: '^नियंत्रण युनिट$' }, 1400], ['h', { sel: 'button', text: '🇮🇳 मराठी' }, S], ['t', { sel: 'button', text: 'Dark' }, 900], ['t', { sel: 'button', text: 'Alabaster' }, 900]]); } },
    { id: 't2z', run: async (A, d) => {
      await steps(A, d, [['t', { rx: '^मुख्य डॅशबोर्ड$' }, 1500], ['h', 'नमस्कार, Amit Sharma', C], ['h', 'मिळवलेले कमिशन', K]]); } },
  ] },
];
