// Scenes for the training chapters 0–3 (used by record.js).
module.exports = (APP, HELPERS) => [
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

