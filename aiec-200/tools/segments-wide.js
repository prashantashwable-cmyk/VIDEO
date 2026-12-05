// Screen scenes for the detailed 16:9 guide (script/guide-wide.json), used by record.js with SEGMENTS=this file.
// Desk segments film the app's real desktop layout (1280x720 CSS px -> 1920x1080); phone segments the 480 px phone layout.
// Every highlight targets text that is really on the screen (Marathi UI). T('English label') looks up the Marathi label the app
// shows for it (tools/labels-mr.json, built from the app's own English and Marathi screens); a renamed label only skips that highlight.
const path = require('path');
const LABELS = require('./labels-mr.json');
const T = en => LABELS[en] || en;
const DOC = path.resolve(__dirname, '../assets/doc-sample.jpg');
const ok = p => p.catch(e => console.log(`  skip [${global.__scene || ''}]:`, e.message.split('\n')[0]));
const mr = A => A.page.evaluate(() => localStorage.setItem('aiec.language', 'mr'));
const reload = (A, p, after) => A.reload(p, after);
const nav = async (A, href, after = 1300) => { if (await A.navLink(href).count()) await ok(A.tap(A.navLink(href), after)); else await A.go(href, after); };
const upload = async (A, i = 0) => { const [fc] = await Promise.all([A.page.waitForEvent('filechooser', { timeout: 5000 }),
  A.page.getByRole('button', { name: 'अपलोड करा' }).nth(i).click()]); await fc.setFiles(DOC); await A.sleep(1200); };
const field = (A, i) => A.page.locator('input:visible, textarea:visible').nth(i);
const fill = async (A, i, text) => { const l = field(A, i); await A.tap(l, 150); await l.fill(''); await l.pressSequentially(text, { delay: 45 }); };
const next = A => A.tap(A.btn('पुढे'), 900);
const exact = (A, t) => A.page.getByText(t, { exact: true }).filter({ visible: true }).first();
// desk: text inside the page content (not the left menu)
const M = (A, t) => (typeof t === 'string' ? A.page.locator('main').getByText(t, { exact: true }) : A.page.locator('main').getByText(t)).filter({ visible: true }).first();
const role = (A, r, name) => A.page.getByRole(r, { name, exact: typeof name === 'string' }).filter({ visible: true }).first();
const sel = (A, i = 0) => A.page.locator('main select:visible, [role=dialog] select:visible').nth(i);
const card = (A, t, ms = 0, o = {}) => ok(A.hl(t, ms, { card: true, ...o }));
const ring = (A, t, ms = 0, pad = 6) => ok(A.hl(t, ms, { pad }));
const tile = (A, t, ms = 0) => ok(A.hl(t, ms, { card: true, minW: 140, minH: 60 }));
const as = (A, t) => (typeof t === 'string' ? exact(A, t) : (t instanceof RegExp ? A.page.getByText(t).filter({ visible: true }).first() : t));
// highlight several things one after another, sharing the scene's remaining time (cards / rings / desktop tiles)
const each = (A, d, list, reserve = 0.4) => A.spread(list, d, (t, ms) => A.hl(as(A, t), ms, { card: true }), reserve);
const eachR = (A, d, list, reserve = 0.4, pad = 5) => A.spread(list, d, (t, ms) => A.hl(as(A, t), ms, { pad }), reserve);
const eachT = (A, d, list, reserve = 0.4) => A.spread(list, d, (t, ms) => A.hl(typeof t === 'string' ? M(A, t) : as(A, t), ms, { card: true, minW: 140, minH: 60 }), reserve);
// close a dialog: Escape, then the dialog's own close button if it is still open
const close = async A => { await A.clear(); await A.esc(500);
  const dlg = A.page.locator('[role=dialog]:visible'); if (await dlg.count()) await dlg.first().locator('button').first().click({ timeout: 2000 }).catch(() => {}); await A.sleep(400); };
// desk: tap the left-menu entry (as a viewer would), then make sure the intended page is open
const side = async (A, label, href, after = 1300) => { await ok(A.tap(A.page.getByRole('link', { name: label, exact: true }).filter({ visible: true }).first(), 500));
  if (href && !A.page.url().endsWith(href)) await A.go(href, after); else await A.sleep(after); };
const admin = [A => A.demoAs('admin'), A => A.go('/admin')];
const surveyor = [A => A.demoAs('surveyor'), A => A.go('/surveyor')];

module.exports = () => [
  // ---------- chapter 0: meet AIEC (phone, public) ----------
  { id: 'W0', view: 'phone', start: '/login', setup: [mr], scenes: [
    { id: 'w0s1', run: async (A, d) => { await reload(A, '/', 300); await ring(A, 'प्रत्येक मजला, आमची जबाबदारी.', 2800, 10); await A.clear();
        for (let i = 0; i < 3 && A.remain(d) > 4; i++) { await A.sleep(Math.max(0, (A.remain(d) - 1) / (3 - i) - 900)); await ok(A.tap(A.btn('पुढे'), 900)); } } },
    { id: 'w0s2', run: async (A, d) => { await A.clear(); await A.go('/onboarding/role', 900); await each(A, d, ['सर्वेक्षक', 'तंत्रज्ञ', 'पुरवठादार', 'ग्राहक', 'प्रशासक']); } },
    { id: 'w0s3', run: async (A, d) => { await A.clear(); await each(A, d, ['प्रशासक', 'सर्वेक्षक', 'तंत्रज्ञ', 'ग्राहक']); } },
    { id: 'w0s4', run: async (A, d) => { await A.clear(); await A.go('/login', 900); await card(A, 'AIEC मध्ये साइन इन करा'); } },
  ] },

  // ---------- chapter 1: sign in and the demo (phone, public) ----------
  { id: 'W1', view: 'phone', start: '/login', setup: [mr, A => reload(A, '/login')], scenes: [
    { id: 'w1s1', run: async (A, d) => { await A.sleep(300); await card(A, 'AIEC मध्ये साइन इन करा', 3000); await A.clear();
        await ring(A, exact(A, 'लॉगिन'), 1800); await A.clear(); await ring(A, A.page.locator('button', { hasText: 'डेमो' }).first()); } },
    { id: 'w1s2', run: async (A, d) => { await A.clear(); await ring(A, exact(A, 'फोन'), 1600); await A.clear(); await ring(A, exact(A, '+91'), 2200); await A.clear();
        await ok(A.type(A.page.locator('input:visible').first(), '9822012345')); await ring(A, /६ अंकी कोड/, 0); } },
    { id: 'w1s3', run: async (A, d) => { await A.clear(); await ring(A, /या डिव्हाइसवर साइन इन ठेवा/, 5500); await A.clear(); await ring(A, A.btn('पुढे जा')); } },
    { id: 'w1s4', run: async (A, d) => { await A.clear(); await ok(A.tap(A.btn('पुढे जा'), 1200)); await ring(A, /अजून कोणतेही AIEC खाते/, 0, 8); } },
    { id: 'w1s5', run: async (A, d) => { await A.clear(); await ok(A.tap(exact(A, 'ईमेल'), 1000)); await ring(A, /ईमेल पत्ता/, 1800); await A.clear();
        await ring(A, A.page.locator('input[type=password]:visible').first(), 1600); await A.clear(); await ring(A, /Google ने पुढे जा/, 0, 8); } },
    { id: 'w1s6', run: async (A, d) => { await A.clear(); await ok(A.tap(exact(A, 'फोन'), 600)); await ok(A.scrollTo(/SMS पाठवला जात नाही/)); await ring(A, /SMS पाठवला जात नाही/, 0, 8); } },
    { id: 'w1s7', run: async (A, d) => { await A.clear(); await ok(A.tap(/पासवर्ड विसरलात/, 1200)); await card(A, 'पासवर्ड पुन्हा सेट करा', 2400); await A.clear();
        await ok(A.type(A.page.locator('input:visible').first(), '9822012345')); await ring(A, A.btn('रीसेट कोड पाठवा')); } },
    { id: 'w1s8', run: async (A, d) => { await A.clear(); await A.go('/login', 900); await ok(A.tap(A.page.locator('button', { hasText: 'डेमो' }).first(), 900));
        await each(A, d - 2.6, ['प्रशासक', 'सर्वेक्षक', 'तंत्रज्ञ', 'ग्राहक'], 0); await ring(A, /खरे पैसे/); } },
  ] },

  // ---------- chapter 2: desktop menu and settings (desk, admin demo) ----------
  { id: 'W2', view: 'desk', start: '/login', setup: admin, scenes: [
    { id: 'w2s1', run: async (A, d) => { await A.sleep(300); await ring(A, /डेमो मोड/, 4200, 8); await A.clear(); await ring(A, /डेमोमधून बाहेर/, 0, 8); } },
    { id: 'w2s2', run: async (A, d) => { await A.clear(); const L = n => A.page.getByRole('link', { name: n, exact: true }).filter({ visible: true }).first();
        await eachR(A, d - 2.6, ['होम', 'नकाशा', 'लीड', 'संवाद', 'कोटेशन', 'विश्लेषण', 'सूचना', 'सेटिंग'].map(L), 0, 4); await A.clear();
        await ring(A, A.page.getByRole('button', { name: 'साइन आउट करा' }).filter({ visible: true }).first()); } },
    { id: 'w2s3', run: async (A, d) => { await A.clear(); await side(A, 'सेटिंग', '/settings', 900); await card(A, 'भाषा', 1600); await A.clear();
        await ok(A.tap(A.btn('हिन्दी'), 1900)); await ok(A.tap(A.btn('English'), 1900)); await ok(A.tap(A.btn('मराठी'), 900)); await card(A, 'भाषा'); } },
    { id: 'w2s4', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('रंगरूप', 'start')); await card(A, 'रंगरूप', 2000); await A.clear();
        for (const t of [/^डार्क/, /ऑर्बिटल/, /लिथियम/, /प्युअर/]) await ok(A.tap(A.btn(t), 1500)); await ok(A.tap(A.btn(/अलाबास्टर/), 900)); await card(A, 'रंगरूप'); } },
    { id: 'w2s5', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('खाते', 'start')); await card(A, 'खाते', 3200); await A.clear();
        await ring(A, M(A, 'डेमो मोड'), 2200); await A.clear(); await ring(A, A.page.locator('main').getByRole('button', { name: 'साइन आउट करा' })); } },
  ] },

  // ---------- chapter 3: surveyor home and capturing a lead (phone) ----------
  { id: 'W3', view: 'phone', start: '/login', setup: surveyor, scenes: [
    { id: 'w3s1', run: async (A, d) => { await A.sleep(300); await ring(A, /^नमस्कार/, 3000, 8); await A.clear(); await ring(A, A.btn(/नवीन लीड नोंदवा/), 0, 6); } },
    { id: 'w3s2', run: async (A, d) => { await A.clear(); await each(A, d, ['आजचे लीड', 'पाठपुरावा बाकी', 'या आठवड्यात', 'तुमची क्रमवारी']); } },
    { id: 'w3s3', run: async (A, d) => { await A.clear(); await card(A, 'आजचा पाठपुरावा', 3200); await A.clear(); await card(A, 'Trinity Business Bay'); } },
    { id: 'w3s4', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('बाकी सर्व काही', 'start'));
        await each(A, d - 3, ['माझा मार्ग', 'माझे लीड', 'माझी कमाई', 'माझी कामगिरी'], 0); await A.clear(); await ok(A.scrollTo(/सिंक झाले/)); await ring(A, /सिंक झाले/); } },
    { id: 'w3s5', run: async (A, d) => { await A.clear(); await A.top(); await ok(A.tap(A.btn(/नवीन लीड नोंदवा/), 1400));
        await eachR(A, d - 3, ['ठिकाण', 'संपर्क', 'इमारत', 'तपासणी', 'निश्चिती'], 0, 4); await A.clear(); await ok(A.scrollTo('1 / 5')); await ring(A, exact(A, '1 / 5')); } },
    { id: 'w3s6', run: async (A, d) => { await A.clear(); await A.top(); await ring(A, A.page.locator('.leaflet-container').first(), 4200, 2); await A.clear();
        await ring(A, /हाताने पिन लावली/, 0); } },
    { id: 'w3s7', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('साइटचे फोटो', 'start')); await each(A, d, [/इमारतीचा पुढील भाग/, /^प्रवेशद्वार/, /सर्वात जवळची खूण/]); } },
    { id: 'w3s8', run: async (A, d) => { await A.clear(); for (let i = 0; i < 3; i++) await ok(upload(A, 0));
        await ring(A, /3 पैकी 3/, 2200); await A.clear(); await ring(A, /ताजा कॅमेरा फोटो/, 0); } },
    { id: 'w3s9', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(/प्रत्येक फोटोसोबत/)); await ring(A, /प्रत्येक फोटोसोबत/, 3200); await A.clear();
        await ok(A.type(A.page.locator('textarea:visible').first(), 'गेटवर सुरक्षा रक्षक आहे', 500)); await ring(A, A.btn('पुढे')); } },
    { id: 'w3s10', run: async (A, d) => { await A.clear(); await next(A); await card(A, 'बिझनेस कार्ड स्कॅन करा', 3800); await A.clear();
        await ring(A, T('This only fills in blank fields, and never overwrites anything you have already typed — check everything before continuing.'), 0); } },
    { id: 'w3s11', run: async (A, d) => { await A.clear(); await fill(A, 0, 'Rahul Kulkarni'); await fill(A, 1, '9822012345'); await A.sleep(500); await ring(A, /नवीन संपर्क/, 0); } },
    { id: 'w3s12', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(/फोन क्रमांक दिला नाही/)); await ring(A, /फोन क्रमांक दिला नाही/, 4500); await A.clear();
        await ok(A.scrollTo(/कंपनी \(असल्यास\)/)); await ring(A, /कंपनी \(असल्यास\)/, 1500); await A.clear();
        // the role is a dropdown: pick each role on camera, then back to the first
        const rs = A.page.locator('select:visible', { has: A.page.locator('option', { hasText: 'कंत्राटदार' }) }).first();
        await ok(A.scrollTo(rs)); await ring(A, rs, 0); const per = Math.max(700, (A.remain(d) - 0.3) * 250);
        for (const label of ['कंत्राटदार', 'आर्किटेक्ट', 'फॅसिलिटी मॅनेजर', 'मालक']) { await ok(rs.selectOption({ label })); await A.sleep(per); } } },
    { id: 'w3s13', run: async (A, d) => { await A.clear(); const cb = A.page.locator('[role=checkbox]:visible, input[type=checkbox]:visible').last();
        await ok(A.scrollTo(/संपर्क साधण्यास ते तयार/)); await ok(A.tap(cb, 600)); await card(A, /संपर्क साधण्यास ते तयार/); } },
    { id: 'w3s14', run: async (A, d) => { await A.clear(); await next(A); await ok(A.tap(exact(A, 'निवासी'), 900)); await ring(A, /मिश्र वापर/, 2600); await A.clear();
        await ok(A.type(field(A, 0), '9', 700)); await ring(A, /बेसमेंटचे स्तर/, 0); } },
    { id: 'w3s15', run: async (A, d) => { await A.clear(); await ok(A.select(A.page.locator('select:visible').first(), 2, 1200));
        await ok(A.scrollTo(T('This decides how soon we follow up — a foundation-stage site gets a later, gentler cadence than one that is ready now.'))); await ring(A, T('This decides how soon we follow up — a foundation-stage site gets a later, gentler cadence than one that is ready now.'), 0); } },
    { id: 'w3s16', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('सुचवलेली क्षमता (व्यक्ती)')); await card(A, /मजले आणि वापरावर आधारित/, 3200); await A.clear();
        await ring(A, /शाफ्टची रुंदी/, 2000); await A.clear(); await ring(A, /या टप्प्यावर शाफ्ट अजून दिसत नाही/, 2000); await A.clear();
        await ok(A.scrollTo(T('Floors and capacity are required — they are what the quotation engine needs to give a sensible starting price.'))); await ring(A, T('Floors and capacity are required — they are what the quotation engine needs to give a sensible starting price.'), 0); } },
    { id: 'w3s17', run: async (A, d) => { await A.clear(); await next(A); await card(A, 'एक छोटी तपासणी', 2600); await A.clear(); await ring(A, /150 मीटर/, 0); } },
    { id: 'w3s18', run: async (A, d) => { await A.clear(); await card(A, 'आधीच नोंदलेले', 3600); await A.clear(); await ring(A, A.btn(/त्याऐवजी तो लीड अद्ययावत करा/), 2400); await A.clear();
        await ok(A.scrollTo(/तीच साइट आहे/)); await ring(A, A.btn(/तीच साइट आहे/), 2400); await A.clear(); await ok(A.tap(A.btn(/वेगळी आहे/), 1200)); } },
    { id: 'w3s19', run: async (A, d) => { await A.clear(); await A.sleep(200); await card(A, 'तुम्ही काय नोंदवले', 4500); await A.clear(); await ring(A, exact(A, 'बदला')); } },
    { id: 'w3s20', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('यातून तुम्ही काय कमवू शकता')); await card(A, 'यातून तुम्ही काय कमवू शकता', 5000); await A.clear();
        await ring(A, exact(A, '₹13,500'), 0); } },
    { id: 'w3s21', run: async (A, d) => { await A.clear(); await ok(A.tap(A.btn(/लीड पाठवा/), 1500)); await card(A, 'लीड पाठवला', 2000); await A.clear(); await ring(A, /AIEC कोड/, 0, 8); } },
  ] },

  // ---------- chapter 4: surveyor leads, route, earnings, performance (phone) ----------
  { id: 'W4', view: 'phone', start: '/login', setup: surveyor, scenes: [
    { id: 'w4s1', run: async (A, d) => { await A.sleep(200); await nav(A, '/surveyor/leads'); await each(A, d - 3.5, ['नोंदवले', 'रूपांतरित', 'रूपांतर'], 0); await A.clear();
        await ring(A, /हेच सूत्र प्रशासक/, 0); } },
    { id: 'w4s2', run: async (A, d) => { await A.clear(); await eachR(A, d - 4, ['संपर्क झाला', 'साइट भेट', 'कोटेशन दिले', 'वाटाघाटी', 'मिळाले', 'गमावले'], 0, 4); await A.clear();
        await card(A, 'Tech Park Block C'); } },
    { id: 'w4s3', run: async (A, d) => { await A.clear(); await nav(A, '/surveyor/route'); await ring(A, /ही सूचना आहे/, 4000); await A.clear();
        await each(A, d, ['ठरले', 'झाले', 'वगळले', 'बाकी']); } },
    { id: 'w4s4', run: async (A, d) => { await A.clear(); await ring(A, A.page.locator('.leaflet-container').first(), 3000, 2); await A.clear();
        await ok(A.scrollTo(/एकूण .* किमी/)); await ring(A, /एकूण .* किमी/, 0, 8); } },
    { id: 'w4s5', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('Pinnacle Aurum')); await card(A, 'Pinnacle Aurum', 3000); await A.clear();
        await eachR(A, d, [A.btn('मार्ग दाखवा'), A.btn('मी पोहोचलो'), A.btn(/पूर्ण म्हणून/), A.btn('वगळा')]); } },
    { id: 'w4s6', run: async (A, d) => { await A.clear(); await nav(A, '/surveyor/earnings'); await eachR(A, 4, ['या आठवड्यात', 'गेल्या आठवड्यात', 'या महिन्यात', 'नेहमीपासून'], 0, 4);
        await ok(A.tap(exact(A, 'या महिन्यात'), 900)); await each(A, d, ['या कालावधीतील एकूण', 'भरले', 'पुढील पेमेंट']); } },
    { id: 'w4s7', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('तुम्हाला पैसे कसे मिळतात', 'start')); await card(A, 'तुम्हाला पैसे कसे मिळतात', 0); } },
    { id: 'w4s8', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('संपूर्ण लेजर', 'start')); await card(A, 'साइट भेट पडताळली', 2600); await A.clear();
        await ring(A, exact(A, 'अंदाजित'), 1800); await A.clear(); await ring(A, A.btn('काहीतरी चुकीचे वाटते'), 2200); await A.clear();
        await ok(A.scrollTo(T('This is the same ledger Admin sees for your payouts — nothing here is a separate copy that could disagree with it.')));
        await ring(A, T('This is the same ledger Admin sees for your payouts — nothing here is a separate copy that could disagree with it.'), 0); } },
    { id: 'w4s9', run: async (A, d) => { await A.clear(); await A.go('/surveyor/performance', 1200); await each(A, d - 6, ['नोंदवलेले लीड', 'रूपांतर दर', 'प्रभावित महसूल', 'साइट तपासणी अचूकता'], 0);
        await A.clear(); await ring(A, /सर्वेक्षकांपैकी/, 2400); await A.clear(); await ring(A, /भीती वाटावी/, 0); } },
    { id: 'w4s10', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('सध्याची स्पर्धा')); await card(A, 'सध्याची स्पर्धा', 2400); await A.clear();
        await ok(A.scrollTo('बॅज', 'start')); await each(A, d, ['पहिला लीड', 'जबरदस्त लय', 'स्वच्छ नोंद', 'सर्वोत्तम रूपांतरक']); } },
  ] },

  // ---------- chapter 5: admin home (desk) ----------
  { id: 'W5', view: 'desk', start: '/login', setup: admin, scenes: [
    { id: 'w5s1', run: async (A, d) => { await A.sleep(300); await ring(A, /हा आहे व्यवसाय/, 3600, 8); await A.clear();
        for (const t of ['आज', 'या आठवड्यात', 'या तिमाहीत', 'या महिन्यात']) await ok(A.tap(role(A, 'tab', t), 1300)); } },
    { id: 'w5s2', run: async (A, d) => { await A.clear(); await eachT(A, d, ['लीड', 'रूपांतर', 'नोंदलेला महसूल', 'सरासरी व्यवहार', 'चालू बसवणुका', 'थकीत पैसे']); } },
    { id: 'w5s3', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(/लहान नमुना/)); await ring(A, /लहान नमुना/, 4200); await A.clear();
        await ok(A.scrollTo(/महसूल, गेले/, 'start')); await card(A, /महसूल, गेले/, 2600); await A.clear(); await card(A, /दाट आहे/); } },
    { id: 'w5s4', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(/सध्या प्रत्येक टप्प्यावर/, 'start'));
        await eachT(A, d - 3.5, ['नोंदवले', 'संपर्क झाला', 'साइट भेट', 'कोटेशन दिले', 'वाटाघाटी', 'मिळाले'], 0); await A.clear(); await ring(A, /वरील प्रत्येक कार्ड/); } },
    { id: 'w5s5', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('अधिक खोलात जा', 'start'));
        await eachR(A, d - 3.5, ['थेट नकाशा', 'विक्री फनेल', 'रोख प्रवाह', 'स्वयंचलन आरोग्य'].map(t => M(A, t)), 0); await A.clear(); await A.top(); await ring(A, A.btn('सूचना उघडा')); } },
  ] },

  // ---------- chapter 6: admin map and people (desk) ----------
  { id: 'W6', view: 'desk', start: '/login', setup: admin, scenes: [
    { id: 'w6s1', run: async (A, d) => { await A.sleep(200); await side(A, 'नकाशा', '/admin/map', 1300); await ring(A, /आत्ता जे काही चालू आहे/, 2200); await A.clear();
        await eachT(A, d, ['कामावर', 'आजचे लीड', 'चालू कामे', 'लक्ष हवे', 'सिग्नल गेला']); } },
    { id: 'w6s2', run: async (A, d) => { await A.clear(); await eachR(A, d - 4.5, ['सर्वेक्षक', 'तंत्रज्ञ', 'लीड', 'बसवणुका', 'भाग', 'सूचना'].map(t => M(A, t)), 0, 4);
        await A.clear(); await ok(A.tap(M(A, 'लीड'), 2000)); await ok(A.tap(M(A, 'लीड'), 900)); } },
    { id: 'w6s3', run: async (A, d) => { await A.clear(); await ring(A, A.page.locator('.leaflet-container').first(), Math.max(2000, (d - 3) * 1000), 2); await A.clear();
        await ring(A, M(A, /^थेट$/), 0); } },
    { id: 'w6s4', run: async (A, d) => { await A.clear(); const note = T('This map is a schematic of the operating area, not a survey-grade basemap — use it to see who is where, not to measure distances.');
        await ok(A.scrollTo(note)); await ring(A, note, 5200); await A.clear(); await ring(A, A.btn('घडामोडींची यादी उघडा')); } },
    { id: 'w6s5', run: async (A, d) => { await A.clear(); await A.top(); await ok(A.tap(M(A, 'फिल्टर'), 1300)); await each(A, d, ['काय दाखवायचे', 'लीडचे टप्पे', 'सूचनेची पातळी']); } },
    { id: 'w6s6', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(T('How far back'))); await card(A, T('How far back'), 3200); await A.clear();
        await card(A, role(A, 'switch', 'फक्त सध्या कामावर असलेली माणसे'), 3000); await A.clear(); await ok(A.scrollTo(T('This selection would show')));
        await card(A, T('This selection would show'), 2600); await A.clear(); await ring(A, A.btn('पुन्हा सर्व दाखवा')); } },
    { id: 'w6s7', run: async (A, d) => { await A.clear(); await A.go('/admin/tracking/surveyor/u-srv-1', 1300); await ring(A, A.page.locator('main input[type=date]').first(), 2600); await A.clear();
        await eachT(A, d, ['अंतर', 'नोंदवलेले लीड', 'प्रत्येक साइटवर सरासरी', 'खूण केलेल्या भेटी', 'पूर्ण झालेले थांबे']); } },
    { id: 'w6s8', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('भेट दिलेल्या साइट', 'start')); await card(A, 'भेट दिलेल्या साइट', 4000); await A.clear();
        await eachR(A, 3.6, [A.btn('फोन'), A.btn('WhatsApp'), A.btn('संदेश')], 0); await A.clear();
        const ro = T('This view is read-only. You can review and flag what was logged, but never change a surveyor’s own record.'); await ok(A.scrollTo(ro)); await ring(A, ro, 0); } },
    { id: 'w6s9', run: async (A, d) => { await A.clear(); await A.go('/admin/tracking/technician/u-tech-1', 1300);
        await each(A, d - 2.4, [/सुरक्षा-टप्पा अजून खुला/, T('Checked in at a site with no visit scheduled for today. Either the schedule is wrong or someone is at the wrong address.'),
          T('A safety-critical step is waiting on photo proof. It cannot be signed off until evidence is attached.')], 0); await A.clear(); await ring(A, A.btn('हे वर कळवा')); } },
    { id: 'w6s10', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(T('SOP steps'))); await card(A, T('SOP steps'), 0, { minW: 700, minH: 120 }); } },
    { id: 'w6s11', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('बसवणुकीचे टप्पे', 'start')); await card(A, 'बसवणुकीचे टप्पे', Math.max(3000, (d - 4.5) * 1000)); await A.clear();
        await card(A, /सुरक्षा गिअरची चाचणी/); } },
    { id: 'w6s12', run: async (A, d) => { await A.clear(); const same = T('This is the same step record the technician is working from — not a copy. What you see here is what they see.');
        await ok(A.scrollTo(same)); await ring(A, same, 2600); await A.clear(); await ok(A.scrollTo(T('Everyone on this site'), 'start')); await card(A, T('Everyone on this site'), 3000); await A.clear();
        const ph = T('Thumbnails are placeholders — image storage is not connected in this build.'); await ok(A.scrollTo(ph)); await card(A, T('Evidence uploaded today'), 2200); await A.clear(); await ring(A, ph); } },
    { id: 'w6s13', run: async (A, d) => { await A.clear(); await A.go('/admin/heatmap', 1300);
        await eachR(A, 5, ['नोंदवलेले लीड', 'पूर्ण झालेले व्यवहार', 'गेले ७ दिवस', 'गेले ३० दिवस', 'गेले ९० दिवस'].map(t => role(A, 'tab', t)), 0, 4); await A.clear();
        await ok(A.tap(role(A, 'tab', 'पूर्ण झालेले व्यवहार'), 1600)); await ok(A.tap(role(A, 'tab', 'नोंदवलेले लीड'), 1000)); await ring(A, /उष्णता प्रति चौरस/); } },
    { id: 'w6s14', run: async (A, d) => { await A.clear(); const ins = T('These areas produce plenty of leads but convert poorly: Hinjawadi – Wakad, Pimpri – Chinchwad – Ravet. Worth checking who covers them and what is going wrong after the survey.');
        await ok(A.scrollTo(ins)); await ring(A, ins, Math.max(3000, (d - 4) * 1000)); await A.clear(); await ok(A.scrollTo(T('Areas ranked by density'), 'start')); await card(A, T('Areas ranked by density')); } },
    { id: 'w6s15', run: async (A, d) => { await A.clear(); await A.go('/admin/territories', 1300); await ring(A, A.page.locator('.leaflet-container').first(), 3200, 2); await A.clear();
        await ok(A.scrollTo('प्रत्येक भागाबाहेरचे लीड', 'start')); await card(A, 'प्रत्येक भागाबाहेरचे लीड', 4200); await A.clear(); await ring(A, /लीड सोपवण्याच्या प्रतीक्षेत/); } },
    { id: 'w6s16', run: async (A, d) => { await A.clear(); const B = t => A.page.getByRole('button', { name: new RegExp(t) }).filter({ visible: true }).first();
        await ok(A.scrollTo(B('Hinjawadi – Wakad'))); await eachR(A, 5, ['Hinjawadi – Wakad', 'Kharadi – Viman Nagar', 'Pimpri – Chinchwad – Ravet', 'Kothrud – Katraj'].map(B), 0, 4); await A.clear();
        await ok(A.tap(B('Hinjawadi – Wakad'), 900)); await eachT(A, d, ['या महिन्याचे लीड', 'एकूण लीड', 'रूपांतर', 'क्षेत्रफळ', 'प्रति चौ. किमी लीड']); } },
    { id: 'w6s17', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('सीमा बदला', 'start')); await card(A, 'सीमा बदला', 3200); await A.clear();
        await ok(A.tap(A.btn('उत्तरेकडची कड रुंद'), 1200)); await ok(A.tap(A.btn('उत्तरेकडची कड अरुंद'), 1000)); await ok(A.scrollTo(/आतापासून लागू होतो/));
        await ring(A, /आतापासून लागू होतो/, 3000); await A.clear(); await ring(A, A.btn('हा भाग जतन करा')); } },
    { id: 'w6s18', run: async (A, d) => { await A.clear(); await A.go('/admin/activity', 1300); await eachR(A, 4.5, ['विक्री', 'पैसे', 'बसवणूक', 'क्षेत्र', 'प्रणाली'].map(t => M(A, t)), 0, 4); await A.clear();
        await ok(A.tap(M(A, 'पैसे'), 1600)); await ok(A.tap(A.btn('फिल्टर काढा'), 1000)); await ok(A.select(sel(A, 0), 1, 1600)); await ok(A.select(sel(A, 0), 0, 600)); } },
    { id: 'w6s19', run: async (A, d) => { await A.clear(); await card(A, /ने लीड नोंदवला/, 3200); await A.clear(); await ring(A, M(A, T('Automated')), 2200); await A.clear();
        await ok(A.scrollTo(T('That is everything.'))); await ring(A, M(A, T('That is everything.'))); } },
  ] },

  // ---------- chapter 7: admin leads (desk) ----------
  { id: 'W7', view: 'desk', start: '/login', setup: admin, scenes: [
    { id: 'w7s1', run: async (A, d) => { await A.sleep(200); await side(A, 'लीड', '/admin/leads', 1300); await eachT(A, d, ['जुळणारे लीड', 'नेमणूक न झालेले', 'पाइपलाइन मूल्य']); } },
    { id: 'w7s2', run: async (A, d) => { await A.clear(); await ok(A.tap(M(A, 'वाटाघाटी'), 1800)); await tile(A, M(A, 'जुळणारे लीड'), 2600); await A.clear();
        await ring(A, A.btn('फिल्टर काढा'), 1400); await ok(A.tap(A.btn('फिल्टर काढा'), 600)); } },
    { id: 'w7s3', run: async (A, d) => { await A.clear(); await eachR(A, d - 4.5, ['फील्ड सर्वे', /^रेफरल/, /इनबाउंड — वेबसाइट/, /इनबाउंड — व्हॉट्सअ/, 'बल्क इम्पोर्ट'].map(t => M(A, t)), 0, 4);
        await A.clear(); await ring(A, M(A, T('All cities')), 2000); await A.clear(); await ring(A, M(A, 'केव्हाही')); } },
    { id: 'w7s4', run: async (A, d) => { await A.clear(); await ring(A, A.page.getByRole('button', { name: /Hadapsar Orchid/ }).filter({ visible: true }).first(), 4000, 4); await A.clear();
        await ok(A.scrollTo('Riverside Enclave')); await ring(A, A.page.locator('main').getByText('नेमणूक न झालेले', { exact: true }).filter({ visible: true }).last(), 2800); await A.clear();
        await ok(A.scrollTo(T('All leads loaded'))); await ring(A, M(A, T('All leads loaded'))); } },
    { id: 'w7s5', run: async (A, d) => { await A.clear(); await A.top(); await ok(A.tap(A.page.locator('main input[type=checkbox]:visible, main [role=checkbox]:visible').first(), 900));
        await ok(A.tap(A.page.locator('main input[type=checkbox]:visible, main [role=checkbox]:visible').nth(1), 900)); await card(A, /निवडले/, 4500); await A.clear();
        await ok(A.tap(A.btn('रिकामे करा'), 600)); } },
    { id: 'w7s6', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('अधिक खोलात जा', 'start'));
        await eachR(A, d - 0.5, ['Pipeline board', 'Lead assignment', 'Duplicate leads', 'Lead scoring', 'Follow-ups', 'Source attribution', 'Import / export'].map(t => M(A, T(t))), 0); } },
    { id: 'w7s7', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/l-1', 1300); await ring(A, M(A, 'AIEC-L-0101'), 2200); await A.clear();
        await eachT(A, d, ['मालक', 'स्रोत', 'अंदाजे मूल्य', 'सर्वेक्षक इन्सेंटिव्ह']); } },
    { id: 'w7s8', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(M(A, 'Rajesh Agarwal'))); await card(A, M(A, 'Rajesh Agarwal'), 2600); await A.clear();
        await ok(A.scrollTo('बिल्डिंग स्पेक', 'start')); await card(A, 'बिल्डिंग स्पेक', 4200); await A.clear(); await ok(A.scrollTo(M(A, T('Agreed price')))); await card(A, M(A, T('Agreed price'))); } },
    { id: 'w7s9', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(A.btn('स्टेज बदला'))); await ring(A, A.btn('स्टेज बदला'), 1400); await ok(A.tap(A.btn('स्टेज बदला'), 1200));
        await card(A, 'नवीन स्टेज', 3000); await A.clear(); await ring(A, A.btn('स्टेज बदलाची पुष्टी करा'), 2400); await close(A); } },
    { id: 'w7s10', run: async (A, d) => { await A.clear(); await ring(A, A.btn('नोंद जोडा'), 1600); await A.clear(); await ok(A.tap(A.btn('फॉलो-अप ठरवा'), 1200));
        await card(A, 'काय करायचे आहे', 2400); await A.clear(); await ring(A, 'कोणाला द्यायचे', 1600); await close(A);
        await ok(A.tap(A.btn('संदेश पाठवा'), 1200)); await ring(A, /या लीडच्या नोंदीत साठवले/, Math.max(1500, (A.remain(d) - 1.2) * 1000)); await close(A); } },
    { id: 'w7s11', run: async (A, d) => { await A.clear(); await ring(A, A.btn('गमावले म्हणून चिन्हांकित करा'), 3600); await A.clear();
        await ok(A.scrollTo(M(A, T('Timeline')), 'start')); await card(A, M(A, T('Timeline'))); } },
    { id: 'w7s12', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/pipeline', 1300); await ring(A, /कार्ड ओढा/, 2400); await A.clear();
        await card(A, M(A, 'नोंदवले'), 3000, { minW: 200, minH: 300 }); await A.clear(); await card(A, A.page.getByRole('button', { name: /Anand Residency/ }).first(), 3000, { minW: 150 }); await A.clear();
        await ring(A, M(A, T('Stalled'))); } },
    { id: 'w7s13', run: async (A, d) => { await A.clear(); await ok(A.tap(A.page.getByRole('button', { name: /Anand Residency/ }).first(), 1300)); await card(A, 'इथे हलवा', 3600); await A.clear();
        await ring(A, /आधी या लीडला एक कोटेशन/, 2400); await A.clear(); await ring(A, /आधी मान्य डील किंमत/, 2200); await A.clear(); await ring(A, /संपूर्ण लीड तपशील उघडा/, 1600); await close(A); } },
    { id: 'w7s14', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/follow-ups', 1300); await card(A, 'वेळ निघून गेली', 3200); await A.clear();
        await ring(A, M(A, T('Auto')), 2000); await A.clear(); await ring(A, M(A, T('Assignee unavailable')), 2400); await A.clear();
        await ok(A.scrollTo(M(A, T('This week')))); await eachR(A, d, [T('Today'), T('Tomorrow'), T('This week')].map(t => M(A, t)), 0); } },
    { id: 'w7s15', run: async (A, d) => { await A.clear(); await A.top(); await ring(A, A.btn('पूर्ण करा'), 1800); await A.clear(); await ring(A, A.btn('पुन्हा वेळ ठरवा'), 1800); await A.clear();
        const cb = i => A.page.locator('main input[type=checkbox]:visible, main [role=checkbox]:visible').nth(i);
        await ok(A.tap(cb(0), 600)); await ok(A.tap(cb(1), 800)); await card(A, /निवडले/, 2400); await A.clear(); await ok(A.tap(A.btn('रिकामे करा'), 500)); } },
    { id: 'w7s16', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/assignment', 1300); await card(A, 'Riverside Enclave', 3200); await A.clear();
        await ring(A, /सुचवलेले:/, 2600); await A.clear(); await ok(A.scrollTo('सर्वेक्षकाचे लीड पुन्हा वाटा')); await card(A, 'सर्वेक्षकाचे लीड पुन्हा वाटा', 2000);
        await ok(A.select(sel(A, 0), 1, 900)); } },
    { id: 'w7s17', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/scoring', 1300); await card(A, 'स्कोअरिंग वेट', 2400); await A.clear();
        const num = i => A.page.locator('main input[type=number]').nth(i);
        await eachR(A, d - 4, [0, 1, 2, 3].map(num), 0, 4); await A.clear(); await ring(A, T('Total: 100% — normalized automatically on save.'), 2000); await A.clear();
        await ring(A, A.btn('वेट जतन करा')); } },
    { id: 'w7s18', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(M(A, 'Shree Ram Heights'))); await card(A, M(A, 'Shree Ram Heights'), 2600); await A.clear();
        await ring(A, M(A, '92'), 1800); await A.clear(); const adj = T('Admin-adjustable — changes apply to the active pipeline going forward. Closed leads keep the score they were computed under, unchanged.');
        await ok(A.scrollTo(adj)); await ring(A, adj); } },
    { id: 'w7s19', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/duplicates', 1300); await ring(A, /मी अंतरावर/, 3400); await A.clear();
        await card(A, M(A, T('Commission impact')), 5200); await A.clear(); await eachR(A, d, [A.btn('हे ठेवा'), A.btn('विलीन करा'), A.btn('या खरोखर वेगळ्या साइट्स आहेत')]); } },
    { id: 'w7s20', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/attribution', 1300); await card(A, 'फील्ड सर्वे', 4200); await A.clear();
        await card(A, exact(A, 'प्रति रूपांतर खर्च'), 2200); await A.clear(); await ring(A, M(A, T('Low sample')), 2000); await A.clear();
        const once = T('Source is set once at capture and never changes afterward, however far a lead travels through the pipeline — these figures stay historically accurate.');
        await ok(A.scrollTo(once)); await ring(A, once); } },
    { id: 'w7s21', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/import-export', 1300); await card(A, 'स्प्रेडशीटमधून लीड इम्पोर्ट करा', 4600); await A.clear();
        await ring(A, A.btn('सर्व लीड एक्सपोर्ट करा'), 2400); await A.clear(); await card(A, M(A, T('Past imports'))); } },
    { id: 'w7s22', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/l-9/lost', 1300); await card(A, M(A, T('Quick recap')), 3000); await A.clear();
        await ok(A.select(sel(A, 0), 1, 1600)); await ring(A, A.page.locator('main textarea').first(), 1600); await A.clear(); await ok(A.select(sel(A, 1), 2, 1400));
        await ring(A, A.btn('पुष्टी करा — गमावले')); } },
  ] },

  // ---------- chapter 8: admin quotations (desk) ----------
  { id: 'W8', view: 'desk', start: '/login', setup: admin, scenes: [
    { id: 'w8s1', run: async (A, d) => { await A.sleep(200); await side(A, 'कोटेशन', '/admin/quotes', 1300); await ring(A, sel(A, 0), 1600); await ok(A.select(sel(A, 0), 1, 900));
        await A.clear(); await ring(A, A.btn('कोटेशन सुरू करा')); } },
    { id: 'w8s2', run: async (A, d) => { await A.clear(); await ok(A.tap(A.btn('कोटेशन सुरू करा'), 1600)); await ring(A, /सर्वेक्षकाच्या साइट कॅप्चरमधून/, 4000); await A.clear();
        await card(A, A.page.locator('select:visible', { has: A.page.locator('option', { hasText: 'MRL' }) }).first(), 0, { minW: 300, minH: 60 }); } },
    { id: 'w8s3', run: async (A, d) => { await A.clear(); await eachR(A, d - 2.2, [/^क्षमता \(व्यक्ती\)/, /^क्षमता \(किलो\)/, /केबिन फिनिश स्तर/, /थांब्यांची संख्या/, /प्रवास उंची/], 0);
        await A.clear(); await ring(A, A.btn('सर्वेक्षणातून पुन्हा सुचवा'), 1400); await close(A); } },
    { id: 'w8s4', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('सर्व कोटेशन्स', 'start')); await card(A, M(A, /AIEC-Q-1006/), 2600); await A.clear();
        await eachR(A, d, ['मसुदा', 'पाठवले', 'पाहिले', T('Superseded'), T('Expired')].map(t => M(A, t)), 0.2, 4); } },
    { id: 'w8s5', run: async (A, d) => { await A.clear(); await A.go('/admin/quotes/compare', 1300); await ok(A.select(sel(A, 0), 15, 700));
        await ok(A.tap(A.btn(/तुलना तयार करा/), 1600)); await each(A, d, ['बेसिक', 'प्रीमियम', 'लक्झरी']); } },
    { id: 'w8s6', run: async (A, d) => { await A.clear(); await eachR(A, d, [/केबिन फिनिश/, /वॉरंटी/, /AMC/]); } },   // the card's rows: cabin finish, warranty, AMC (yearly upkeep)
    { id: 'w8s7', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(/ARD/)); await ring(A, /ARD/, 0, 8); } },
    { id: 'w8s8', run: async (A, d) => { await A.clear(); await A.go('/admin/quotes/q-1/cost', 1300); await card(A, M(A, T('Final price')), 3200, { minW: 400, minH: 80 }); await A.clear();
        await ring(A, T('GST-inclusive — this is what the customer sees.')); } },
    { id: 'w8s9', run: async (A, d) => { await A.clear(); await card(A, 'तपशीलवार खर्च', 4200); await A.clear(); await ring(A, A.btn('समायोजित करा'), 2200); await A.clear();
        await ring(A, M(A, T('AIEC margin (20%)')), 2200); await A.clear(); await ring(A, M(A, T('GST (18%)'))); } },
    { id: 'w8s10', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(/प्रत्येक अतिरिक्त थांबा/)); await ring(A, /प्रत्येक अतिरिक्त थांबा/, 3000); await A.clear();
        await ok(A.scrollTo('मार्जिन', 'start')); await ring(A, /हे नेहमी सेल्सला/, 2600); await A.clear(); await ring(A, A.page.locator('main input[type=number]').first(), 1800); await A.clear();
        await ring(A, A.btn('मार्जिन जतन करा'), 1400); await A.clear(); await ring(A, A.btn('पूर्वावलोकनकडे सुरू ठेवा')); } },
    { id: 'w8s11', run: async (A, d) => { await A.clear(); await ok(A.tap(A.btn('पूर्वावलोकनकडे सुरू ठेवा'), 1400)); if (!A.page.url().endsWith('/preview')) await A.go('/admin/quotes/q-1/preview', 1200);
        await each(A, d - 2.6, ['एकूण किंमत', /व्यक्तींसाठी/, /पर्यंत वैध/], 0); await A.clear(); await ring(A, /उघडले/); } },
    { id: 'w8s12', run: async (A, d) => { await A.clear(); await eachR(A, d, [A.btn('कोटेशन स्वीकारा'), A.btn('बदल मागवा'), A.btn('डिलिव्हरी स्थिती पहा')]); } },
    { id: 'w8s13', run: async (A, d) => { await A.clear(); await ok(A.tap(A.btn('डिलिव्हरी स्थिती पहा'), 2600)); await ring(A, /सर्व निवडलेल्या चॅनेलवर/, 3000); await A.clear();
        await card(A, /ग्राहकाने .* पाहिले/); } },
    { id: 'w8s14', run: async (A, d) => { await A.clear(); await A.go('/admin/quotes/discounts', 1300); await card(A, M(A, T('Request a discount')), 2000, { minW: 500, minH: 200 }); await A.clear();
        await ok(A.select(sel(A, 0), 6, 700)); await ring(A, A.page.locator('main input[type=number]').first(), 1400); await A.clear();
        await ring(A, A.page.locator('main textarea').first(), 1400); await A.clear(); await ring(A, role(A, 'switch', /तातडीचे/), 1800); await A.clear();
        await ok(A.scrollTo(/सुरक्षित मर्यादेतील/)); await ring(A, /सुरक्षित मर्यादेतील/); } },
    { id: 'w8s15', run: async (A, d) => { await A.clear(); await eachR(A, 4, ['सर्व', 'प्रलंबित', 'मंजूर', 'नाकारले'].map(t => role(A, 'tab', t)), 0, 4); await A.clear();
        await ok(A.scrollTo(/मार्जिन 16.5%/)); await card(A, /मार्जिन 16.5%/, 3200, { minW: 600, minH: 120 }); await A.clear();
        await eachR(A, 3, [A.btn('मंजूर करा'), A.btn('नाकारा')], 0); await A.clear(); await ok(A.scrollTo(/मार्जिन 18%/)); await card(A, /मार्जिन 18%/, 0, { minW: 600, minH: 120 }); } },
    { id: 'w8s16', run: async (A, d) => { await A.clear(); await A.go('/admin/quotes/history', 1300); await ring(A, T('Every version of every quotation, oldest first — nothing is ever edited in place.'), 3000); await A.clear();
        await card(A, 'Skyline Corporate Park', 2600); await A.clear(); await A.go('/admin/quotes/templates', 1300);
        await eachR(A, d, [/Residential Standard/, /Premium \/ Luxury/, /Commercial Bulk/].map(r => A.page.getByRole('button', { name: r }).filter({ visible: true }).first()), 0.2, 4); } },
  ] },

  // ---------- chapter 9: admin communication (desk) ----------
  { id: 'W9', view: 'desk', start: '/login', setup: admin, scenes: [
    { id: 'w9s1', run: async (A, d) => { await A.sleep(200); await side(A, 'संवाद', '/admin/comm/inbox', 1300); await eachR(A, d - 3, ['सर्व', 'व्हॉट्सअ‍ॅप', 'SMS', 'चुकलेले कॉल'].map(t => M(A, t)), 0, 4);
        await ok(A.tap(M(A, 'चुकलेले कॉल'), 1400)); await ok(A.tap(M(A, 'सर्व'), 600)); } },
    { id: 'w9s2', run: async (A, d) => { await A.clear(); await card(A, M(A, 'Nirman Elite'), 2600, { minW: 600, minH: 80 }); await A.clear(); await ring(A, /प्रतिसाद मर्यादा/, 2200); await A.clear();
        await eachR(A, d, [A.btn('नियुक्त करा'), A.btn('हाताळले असे चिन्हांकित करा'), A.btn('परत कॉल करा')]); } },
    { id: 'w9s3', run: async (A, d) => { await A.clear(); await A.go('/admin/comm/whatsapp', 1300); await ring(A, A.page.getByRole('button', { name: /Tech Park Block C/ }).first(), 3000, 4); await A.clear();
        await ring(A, M(A, 'पुनरावलोकन आवश्यक'), 2600); await A.clear(); await ring(A, M(A, 'नेमणूक न झालेले')); } },
    { id: 'w9s4', run: async (A, d) => { await A.clear(); await ok(A.tap(A.page.getByRole('button', { name: /Tech Park Block C/ }).first(), 1600)); await ring(A, A.btn('घ्या'), 2600); await A.clear();
        await card(A, /Can we get 10 units/, 3000, { minW: 300, minH: 60 }); await A.clear(); await card(A, 'त्वरित उत्तरे', 2400); await A.clear();
        await ring(A, /इथे उत्तर दिल्याने/, Math.max(1500, (A.remain(d) - 1.2) * 1000)); await close(A); } },
    { id: 'w9s5', run: async (A, d) => { await A.clear(); await A.go('/admin/comm/calls', 1300); await ring(A, sel(A, 0), 1600); await ok(A.select(sel(A, 0), 14, 900));
        await ok(A.tap(A.btn('आत्ता कॉल करा'), 1600)); await A.clear(); await card(A, 'कॉल नोंदवला', 2400, { minW: 500, minH: 60 }); await A.clear(); await ring(A, A.btn('हाताने कॉल नोंदवा')); } },
    { id: 'w9s6', run: async (A, d) => { await A.clear(); const three = T('Three unanswered calls in a row — consider switching to WhatsApp first for this lead.');
        await ok(A.scrollTo(three)); await ring(A, three, 4200); await A.clear(); await ok(A.scrollTo(T('How did it go?'))); await card(A, T('How did it go?'), 0, { minW: 500, minH: 60 }); } },
    { id: 'w9s7', run: async (A, d) => { await A.clear(); await A.go('/admin/comm/broadcast', 1300); await eachT(A, 5, ['या महिन्यात पाठवले', 'डिलिव्हरी दर', 'या महिन्याचा खर्च'], 0); await A.clear();
        await card(A, M(A, 'Monsoon service reminder'), 2200, { minW: 600, minH: 80 }); await A.clear(); await ring(A, A.btn('प्रसारण रद्द करा'), 1600); await A.clear();
        await card(A, M(A, /New showroom opening/), 0, { minW: 600, minH: 120 }); } },
    { id: 'w9s8', run: async (A, d) => { await A.clear(); await A.top(); await ok(A.tap(A.btn('नवीन प्रसारण'), 1400)); await card(A, 'प्रसारणाचे नाव', 2600, { minW: 300, minH: 60 }); await A.clear();
        await ring(A, /160 अक्षरे/, 2400); await A.clear(); await card(A, 'कोणाला मिळेल', Math.max(1500, (A.remain(d) - 1.2) * 1000)); await close(A); } },
    { id: 'w9s9', run: async (A, d) => { await A.clear(); await A.go('/admin/comm/templates', 1300); await eachR(A, 4.5, ['व्हॉट्सअ‍ॅप', 'एसएमएस', 'कॉल'].map(t => M(A, t)), 0, 4); await A.clear();
        await ring(A, sel(A, 0), 1500); await A.clear(); await ring(A, A.page.locator('main input[type=text]').first(), 1500); await A.clear();
        await card(A, A.page.getByRole('button', { name: /Installation Update/ }).first(), 0, { minW: 500, minH: 50 }); } },
    { id: 'w9s10', run: async (A, d) => { await A.clear(); await ok(A.tap(A.page.getByRole('button', { name: /Installation Update/ }).first(), 1400));
        await eachR(A, 3.2, ['EN', 'HI', 'MR'], 0, 4); await A.clear(); await card(A, 'फील्ड जोडा', 3600, { minW: 300, minH: 60 }); await A.clear();
        await card(A, 'पूर्वावलोकन', 2600, { minW: 300, minH: 60 }); await A.clear(); await ok(A.scrollTo('आवृत्ती इतिहास')); await card(A, 'आवृत्ती इतिहास', 1600, { minW: 300, minH: 50 }); await close(A); } },
    { id: 'w9s11', run: async (A, d) => { await A.clear(); await A.go('/admin/comm/sequences', 1300); await eachR(A, d - 4.4, [/New Lead Nurture/, /Quote Nudge/, /Post-Win Payment Cadence/].map(r => M(A, r)), 0, 4);
        await A.clear(); await ring(A, role(A, 'switch', 'थांबवा'), 2000); await A.clear(); await ring(A, role(A, 'switch', 'पुन्हा सुरू करा')); } },
    { id: 'w9s12', run: async (A, d) => { await A.clear(); await ok(A.tap(A.btn('नवीन सिक्वेन्स'), 1400)); await eachR(A, 5, ['मूलभूत', 'टप्पे', 'टेस्ट पाठवा', 'पुनरावलोकन'], 0, 4); await A.clear();
        await card(A, /प्रति लीड कमाल नज/, 4000, { minW: 300, minH: 60 }); await A.clear(); await ring(A, /^प्राधान्य/, Math.max(1500, (A.remain(d) - 1.2) * 1000)); await close(A); } },
    { id: 'w9s13', run: async (A, d) => { await A.clear(); await A.go('/admin/comm/trigger-rules', 1300); await card(A, M(A, /Welcome new captures/), 3200, { minW: 600, minH: 60 }); await A.clear();
        await eachR(A, d - 2.6, [A.btn('प्राधान्यात वर करा'), A.btn('प्राधान्यात खाली करा'), role(A, 'switch', 'सक्षम')], 0); await A.clear(); await ring(A, M(A, T('Stacks'))); } },
    { id: 'w9s14', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(M(A, T('Simulator')), 'start')); await card(A, M(A, T('Simulator')), 2400, { minW: 500, minH: 100 }); await A.clear();
        await ok(A.select(sel(A, 0), 3, 1000)); await ok(A.tap(A.btn('सिम्युलेशन चालवा'), 1600)); await card(A, M(A, 'चालेल'), 0, { minW: 500, minH: 50 }); } },
    { id: 'w9s15', run: async (A, d) => { await A.clear(); await A.go('/admin/comm/bot', 1300); await eachT(A, 4.4, ['आपोआप सुटलेले', 'व्यक्तीकडे सोपवलेले'], 0); await A.clear();
        await ring(A, sel(A, 0), 2600); await A.clear(); await ok(A.scrollTo(M(A, T('Discount boundaries')), 'start')); await card(A, M(A, T('Discount boundaries')), 0, { minW: 500, minH: 120 }); } },
    { id: 'w9s16', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(A.page.locator('main input[type=range]').first()));
        await card(A, A.page.locator('main input[type=range]').first(), 3200, { minW: 500, minH: 90 }); await A.clear(); await ok(A.scrollTo(A.page.locator('main textarea').first()));
        await ok(A.type(A.page.locator('main textarea').first(), '20% सूट मिळेल का?', 400)); await ok(A.tap(A.btn('प्रतिसाद तपासा'), 1500));
        await card(A, /8% पर्यंत सूट/, 4200, { minW: 400, minH: 60 }); await A.clear(); await ring(A, A.btn('कॉन्फिगरेशन जतन करा')); } },
    { id: 'w9s17', run: async (A, d) => { await A.clear(); await A.go('/admin/comm/opt-outs', 1300); await ring(A, /अपवाद न ठेवता/, 3600); await A.clear();
        await eachR(A, 4.4, ['सर्व', 'DND', 'ऑप्ट-आउट', 'मोकळे'].map(t => M(A, t)), 0, 4); await A.clear(); await ring(A, A.page.locator('main input[type=text]').first(), 1500); await A.clear();
        await ring(A, A.btn('ऑडिट निर्यात करा'), 1500); await A.clear(); await card(A, M(A, 'Vikas Thorat'), 0, { minW: 600, minH: 60 }); } },
    { id: 'w9s18', run: async (A, d) => { await A.clear(); await ok(A.tap(A.btn('ऑप्ट-आउट किंवा ऑप्ट-इन जोडा'), 1400));
        await eachR(A, d - 4.6, [/संपर्काचे नाव/, /फोन नंबर/, 'चॅनेल', 'प्रकार', /^स्रोत$/, /कारण \(ऐच्छिक\)/], 0, 4); await A.clear(); await ring(A, /फक्त जाहिरातीचे संदेश/, 3200); await close(A); } },
    { id: 'w9s19', run: async (A, d) => { await A.clear(); await A.go('/admin/comm/analytics', 1300);
        await ring(A, T('WhatsApp API outage roughly 6 days ago, ~14:00–20:00 IST — a known technical gap, not a content problem, for WhatsApp numbers from that window.'), 5600); await A.clear();
        await eachT(A, 6, [T('Total sent'), T('Response rate'), T('SLA compliance'), T('Total cost')], 0); await A.clear();
        await ok(A.scrollTo(M(A, T('Template performance')), 'start')); await card(A, M(A, T('Template performance')), 0, { minW: 600, minH: 200 }); } },
  ] },

  // ---------- chapter 10: admin analytics and reports (desk) ----------
  { id: 'W10', view: 'desk', start: '/login', setup: admin, scenes: [
    { id: 'w10s1', run: async (A, d) => { await A.sleep(200); await side(A, 'विश्लेषण', '/admin/analytics/funnel', 1300);
        await eachR(A, d - 4.4, ['संपूर्ण व्यवसाय', 'सर्वेक्षकानुसार', 'भागानुसार', 'स्रोतानुसार'].map(t => role(A, 'tab', t)), 0, 4); await A.clear(); await ring(A, /सर्वात मोठी घट/); } },
    { id: 'w10s2', run: async (A, d) => { await A.clear(); await card(A, /सरासरी 0.6 दिवस/, 3000); await A.clear(); await card(A, /सरासरी 5 दिवस/, 3000); await A.clear();
        await ok(A.scrollTo(/लहान नमुना/)); await ring(A, A.page.getByText(/लहान नमुना/).filter({ visible: true }).first()); } },
    { id: 'w10s3', run: async (A, d) => { await A.clear(); const sk = T('A lead that skipped a stage (auto-quoted and closed the same day) is still counted correctly at every stage it actually passed through.');
        await ok(A.scrollTo(sk)); await ring(A, sk, 3200); await A.clear(); await ring(A, T('This is a current-state view — one lead counts once, at its stage right now.'), 2600); await A.clear();
        await ok(A.scrollTo(M(A, T('Why deals are lost')), 'start')); await card(A, M(A, T('Why deals are lost')), 0, { minW: 500, minH: 120 }); } },
    { id: 'w10s4', run: async (A, d) => { await A.clear(); await A.top(); await ok(A.tap(role(A, 'tab', 'सर्वेक्षकानुसार'), 1600)); await card(A, M(A, 'Ganesh Pawar'), 3000, { minW: 500, minH: 150 }); await A.clear();
        await ok(A.scrollTo(M(A, 'Sunita Deshmukh'))); await card(A, M(A, 'Sunita Deshmukh'), 0, { minW: 500, minH: 150 }); } },
    { id: 'w10s5', run: async (A, d) => { await A.clear(); await A.go('/admin/analytics/conversion', 1300); await ring(A, /उत्तम जोड्या/, 2600); await A.clear();
        await ring(A, A.page.locator('main table:visible').first(), 2000, 4); await A.clear(); await ok(A.tap(A.btn('रांगा-स्तंभ बदला'), 1800)); await ok(A.tap(A.btn('रांगा-स्तंभ बदला'), 900));
        await ring(A, sel(A, 0), 1400); await A.clear(); await ring(A, T('A blank cell means that surveyor has never had a lead in that region — not a 0% they earned.'), 3000); await A.clear();
        await ring(A, T('Cells with fewer than 5 leads are shown muted rather than strongly coloured — a high rate on 2 leads is not the same claim as a high rate on 200.')); } },
    { id: 'w10s6', run: async (A, d) => { await A.clear(); await A.go('/admin/analytics/revenue', 1300); await eachR(A, 3, ['7 दिवस', '30 दिवस', '90 दिवस'].map(t => role(A, 'tab', t)), 0, 4); await A.clear();
        await eachT(A, d - 4, ['नोंदलेला महसूल', 'मिळालेला महसूल'], 0); await A.clear();
        const bk = T('Booked counts the moment a contract is signed. Collected counts only what has actually cleared through the payment stages — the gap between them is money still owed, not money lost.');
        await ok(A.scrollTo(bk)); await ring(A, bk, 3600); await A.clear(); await eachT(A, d, ['पुरवठादार खर्च', T('Gross margin')]); } },
    { id: 'w10s7', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(M(A, T('Margin over time')), 'start')); await card(A, M(A, T('Margin over time')), 3600, { minW: 500, minH: 150 }); await A.clear();
        await ok(A.scrollTo(M(A, T('Won vs lost')), 'start')); await card(A, M(A, T('Won vs lost')), 3000, { minW: 500, minH: 100 }); await A.clear(); await A.top(); await ring(A, A.btn('एक्सपोर्ट')); } },
    { id: 'w10s8', run: async (A, d) => { await A.clear(); await A.go('/admin/analytics/finance', 1300); await eachT(A, d - 6, ['आलेले पैसे', T('Cash out'), T('Net position'), T('Total receivable')], 0); await A.clear();
        await ring(A, T('One large receivable is shaping this total more than the typical customer does.'), 2800); await A.clear(); await ring(A, /\(median\)|मधली|मध्य/); } },
    { id: 'w10s9', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(M(A, T('How overdue')), 'start')); await card(A, M(A, T('How overdue')), 4200, { minW: 500, minH: 150 }); await A.clear();
        await ok(A.scrollTo(M(A, T('Coming due')), 'start')); await card(A, M(A, T('Coming due')), 2600, { minW: 500, minH: 150 }); await ok(A.tap(role(A, 'tab', 'पुढील 30 दिवस'), 900)); } },
    { id: 'w10s10', run: async (A, d) => { await A.clear(); await A.go('/admin/analytics/leaderboard', 1300); await ring(A, /कोणाला मार्गदर्शन/, 2400); await A.clear();
        await eachR(A, 5, ['सर्वेक्षक', 'तंत्रज्ञ', 'या आठवड्यात', 'या महिन्यात', 'नेहमीपासून'].map(t => role(A, 'tab', t)), 0, 4); await A.clear();
        await ring(A, sel(A, 0), 1600); await A.clear(); await ring(A, /रेटिंग 4.9/, 1800); await A.clear(); await eachR(A, d, [A.btn('क्रमवारीतून वगळा'), A.btn('तपशील पहा')]); } },
    { id: 'w10s11', run: async (A, d) => { await A.clear(); await ok(A.tap(role(A, 'tab', 'उदयोन्मुख तारे'), 1600)); await card(A, /99% सुधारणा/, 0, { minW: 600, minH: 60 }); } },
    { id: 'w10s12', run: async (A, d) => { await A.clear(); await A.go('/admin/analytics/suppliers', 1300); await card(A, 'Vertex Elevator Components Pvt Ltd', 3000, { minW: 600, minH: 60 }); await A.clear();
        await card(A, M(A, T('Early data')), 2600, { minW: 600, minH: 80 }); await A.clear(); await ok(A.scrollTo(M(A, T('Awaiting KYC approval')))); await ring(A, M(A, T('Awaiting KYC approval')), 2200); await A.clear();
        await ring(A, A.btn('वॉचलिस्टमध्ये टाका')); } },
    { id: 'w10s13', run: async (A, d) => { await A.clear(); await A.top(); await ok(A.tap(A.btn('ऑर्डर इतिहास'), 1500)); await card(A, M(A, 'वेळेवर वितरण'), 3600, { minW: 500, minH: 120 }); await A.clear();
        await ok(A.tap(exact(A, 'वजन समायोजित करा'), 1000)); await eachR(A, d, ['वेळेवर वितरण', 'गुणवत्ता', 'किंमत', 'प्रतिसादक्षमता'], 0.2); } },
    { id: 'w10s14', run: async (A, d) => { await A.clear(); await A.go('/admin/analytics/automation', 1300); await card(A, M(A, T('Overall pipeline status')), 2600, { minW: 400, minH: 60 }); await A.clear();
        await card(A, M(A, /Welcome WhatsApp on lead capture/), 3200, { minW: 600, minH: 100 }); await A.clear(); await ok(A.scrollTo(M(A, /Payment reminder at T-3 days/)));
        await card(A, M(A, /Payment reminder at T-3 days/), 2600, { minW: 600, minH: 120 }); await A.clear(); await ring(A, A.btn('आत्ता पुन्हा प्रयत्न करा'), 1600); await A.clear();
        await ok(A.scrollTo(A.btn('पुन्हा सुरू करा'))); await ring(A, A.btn('पुन्हा सुरू करा')); } },
    { id: 'w10s15', run: async (A, d) => { await A.clear(); await A.go('/admin/reports', 1300); await eachR(A, 4.5, [0, 1, 2].map(i => sel(A, i)), 0, 4); await A.clear();
        await ok(A.select(sel(A, 1), 1, 1500)); await card(A, M(A, T('Preview')), 2400, { minW: 500, minH: 100 }); await A.clear(); await ring(A, A.btn('CSV एक्सपोर्ट करा'), 1500); await A.clear();
        await ring(A, T('A PDF export needs a rendering service this build does not have connected — CSV works fully today.'), 2400); await A.clear();
        await ring(A, A.page.locator('main input[type=text]').first(), 1200); await A.clear(); await ring(A, A.btn('अहवाल जतन करा')); } },
  ] },

  // ---------- chapter 11: alerts, emergencies, site checks (desk) ----------
  { id: 'W11', view: 'desk', start: '/login', setup: admin, scenes: [
    { id: 'w11s1', run: async (A, d) => { await A.sleep(200); await side(A, 'सूचना', '/admin/alerts', 1300);
        await eachR(A, 5, ['खुले', 'निकाली', 'कोणतेही वय', 'गेले 24 तास', 'गेले 7 दिवस'].map(t => role(A, 'tab', t)), 0, 4); await A.clear();
        await eachR(A, d, ['सुरक्षा', 'स्वयंचलन', 'पेमेंट', 'गुणवत्ता', 'SLA उल्लंघन', 'पुरवठादार', 'कर्मचारी'].map(t => M(A, t)), 0.2, 4); } },
    { id: 'w11s2', run: async (A, d) => { await A.clear(); await ring(A, /नेहमी तीव्रतेनुसार/, 3600); await A.clear(); await card(A, /सुरक्षा-टप्पा अडला/, 3000, { minW: 600, minH: 80 }); await A.clear();
        await eachR(A, d, [A.btn('उघडा'), A.btn('24 तास पुढे ढकला'), A.btn('सोपवा')]); } },
    { id: 'w11s3', run: async (A, d) => { await A.clear(); const cb = i => A.page.locator('main input[type=checkbox]:visible, main [role=checkbox]:visible').nth(i);
        await ok(A.tap(cb(0), 500)); await ok(A.tap(cb(1), 800)); await ring(A, A.btn(/निवडलेले पाहिले म्हणून नोंदवा/), 2800); await A.clear(); await ok(A.tap(cb(0), 300)); await ok(A.tap(cb(1), 500));
        const nc = T('Nothing here is a copy — resolving an exception in its own module (a payment, a lead, a job) clears it here too.'); await ok(A.scrollTo(nc)); await ring(A, nc); } },
    { id: 'w11s4', run: async (A, d) => { await A.clear(); await A.top(); await ok(A.tap(A.btn('उघडा'), 1500)); if (!A.page.url().endsWith('/escalations')) await A.go('/admin/escalations', 1200);
        await ring(A, /एका टॅपमध्ये/, 3000); await A.clear(); await ring(A, /10 सेकंद/, 4000); await A.clear(); await ring(A, /न वाचता/); } },
    { id: 'w11s5', run: async (A, d) => { await A.clear(); await card(A, /सुरक्षा घटना/, 2600, { minW: 600, minH: 60 }); await A.clear(); await ring(A, /बॅकअप SMS/, 2800); await A.clear();
        await eachR(A, 4, ['मिळाली', 'पाहिली', 'निकाली'].map(t => M(A, t)), 0, 4); await A.clear(); await eachR(A, d, [A.btn('आत्ता फोन करा'), A.btn('पाहिले')]); } },
    { id: 'w11s6', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(A.page.locator('main textarea').first())); await card(A, A.page.locator('main textarea').first(), 3000, { minW: 500, minH: 80 }); await A.clear();
        await ring(A, A.btn('निकाली म्हणून नोंदवा'), 1800); await A.clear(); await ok(A.scrollTo(M(A, T('Resolved incidents')), 'start')); await card(A, M(A, T('Resolved incidents')), 0, { minW: 500, minH: 100 }); } },
    { id: 'w11s7', run: async (A, d) => { await A.clear(); await A.go('/admin/site-visits', 1300); await ring(A, /सर्व जुळले की/, 4800); await A.clear();
        await eachR(A, 4.5, [/तुमची गरज/, /आपोआप निकाली \(/, 'सर्व काही'].map(t => role(A, 'tab', t)), 0, 4); await A.clear(); await ring(A, A.btn(/स्वच्छ भेटी मंजूर करा/)); } },
    { id: 'w11s8', run: async (A, d) => { await A.clear(); await ok(A.tap(role(A, 'tab', /आपोआप निकाली \(/), 1400));
        await eachT(A, d, [/ही साइटवरच घेतली/, 'किती दूर', 'GPS अचूकता', 'फोटो', 'साइटवर']); } },
  ] },

  // ---------- chapter 12: joining (phone, public) ----------
  { id: 'W12', view: 'phone', start: '/login', setup: [mr, A => reload(A, '/onboarding/role')], scenes: [
    { id: 'w12s1', run: async (A, d) => { await A.sleep(300); await card(A, 'तुम्ही AIEC कसे वापरणार?', 3400); await A.clear();
        await ok(A.tap(exact(A, 'सर्वेक्षक'), 900)); await ring(A, /प्रशासक नंतर बदलू शकतो/, 0); } },
    { id: 'w12s2', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(/प्रशासक अधिकार फक्त/)); await ring(A, /प्रशासक अधिकार फक्त/, 0, 8); } },
    { id: 'w12s3', run: async (A, d) => { await A.clear(); await A.go('/onboarding/surveyor', 1200); await card(A, /टप्पा 1 \/ 4/, 4200); await A.clear();
        await ring(A, /सोबतच जतन होते/, 2600); await A.clear(); await fill(A, 0, 'Ganesh Shinde'); await fill(A, 1, '9822000111'); await fill(A, 2, 'पुणे'); } },
    { id: 'w12s4', run: async (A, d) => { await A.clear(); await next(A); await ring(A, /आधार किंवा पॅन/, 3000); await A.clear();
        await ok(A.type(field(A, 0), '123412341234', 300)); await ring(A, /शेवटचे चार अंकच/, 2000); await A.clear(); await ring(A, /सपाट ठेवून/, 2400); await A.clear();
        await ok(upload(A, 0)); await ring(A, /वाचण्याइतके स्पष्ट/, 0); } },
    { id: 'w12s5', run: async (A, d) => { await A.clear(); await A.go('/onboarding/technician', 1200); await card(A, /टप्पा 1 \/ 4/, 3600); await A.clear();
        await fill(A, 0, 'Sachin Jadhav'); await fill(A, 1, '9822000123'); await fill(A, 2, 'पुणे'); await fill(A, 3, '6'); await ring(A, /किती वर्षांचा अनुभव/, 0); } },
    { id: 'w12s6', run: async (A, d) => { await A.clear(); await next(A); for (const s of ['यांत्रिक', 'विद्युत']) await ok(A.tap(A.page.getByRole('switch', { name: s }), 700));
        await card(A, /प्रमाणपत्राशिवाय/); } },
    { id: 'w12s7', run: async (A, d) => { await A.clear(); await next(A); await ok(upload(A, 0)); await ok(A.page.locator('input[type=date]:visible').first().fill('2027-08-31'));
        await card(A, /महिनाभर आधी/); } },
    { id: 'w12s8', run: async (A, d) => { await A.clear(); await next(A); await A.sleep(300);
        const boxes = A.page.locator('[role=checkbox]:visible, input[type=checkbox]:visible'); const n = await boxes.count();
        for (let i = 0; i < Math.min(n, 5); i++) await ok(A.tap(boxes.nth(i), Math.max(300, (A.remain(d) - 1.5) * 1000 / Math.max(1, Math.min(n, 5)) - 900))); } },
    { id: 'w12s9', run: async (A, d) => { await A.clear(); await A.go('/onboarding/supplier', 1200); await fill(A, 0, 'Sahyadri Lift Parts Pvt Ltd'); await fill(A, 1, '27ABCDE1234F1Z5');
        await ok(A.tap(A.btn('GSTIN पडताळा'), 2000)); await ring(A, /GSTIN पडताळले/, 2000, 8); await A.clear();
        const vals = ['Plot 14, MIDC Bhosari', 'पुणे', '411026', 'Anil Deshmukh', 'संचालक']; for (let i = 0; i < 5; i++) await field(A, 2 + i).fill(vals[i]).catch(() => {});
        await ring(A, /अधिकृत स्वाक्षरीकर्ता/); } },
    { id: 'w12s10', run: async (A, d) => { await A.clear(); await next(A); await next(A); await ok(A.scrollTo(/₹१ च्या चाचणी रकमेने/)); await ring(A, /₹१ च्या चाचणी रकमेने/, 0); } },
    { id: 'w12s11', run: async (A, d) => { await A.clear(); await A.go('/onboarding/permissions', 1200); await card(A, 'AIEC ला काही गोष्टींची गरज आहे', 3000); await A.clear();
        await card(A, /वारंवार पहावे लागू नये/, 4000); await A.clear(); await ring(A, /दिसतच राहील/, 0); } },
    { id: 'w12s12', run: async (A, d) => { await A.clear(); await A.go('/onboarding/role', 900); await each(A, d - 7, ['सर्वेक्षक', 'तंत्रज्ञ', 'पुरवठादार', 'ग्राहक'], 0);
        await A.clear(); await reload(A, '/', 400); await ring(A, 'प्रत्येक मजला, आमची जबाबदारी.', 0, 10); } },
  ] },
];
