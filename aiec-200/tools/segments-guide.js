// Screen scenes for the long Marathi guide (script/guide.json), used by record.js with SEGMENTS=this file.
// Segments are grouped by who is signed in; the assembler puts the scenes back in script order.
// Every highlight targets text that is really on the screen (Marathi UI), so a renamed label only skips that highlight.
const path = require('path');
const DOC = path.resolve(__dirname, '../assets/doc-sample.jpg');   // a plain test document for upload slots
const ok = p => p.catch(e => console.log('  skip:', e.message.split('\n')[0]));
const mr = A => A.page.evaluate(() => localStorage.setItem('aiec.language', 'mr'));
const reload = (A, p, after) => A.reload(p, after);
// bottom-menu tap when the link is on screen, otherwise a client-side route change
const nav = async (A, href, after = 1300) => { if (await A.navLink(href).count()) await ok(A.tap(A.navLink(href), after)); else await A.go(href, after); };
const upload = async (A, i = 0) => { const [fc] = await Promise.all([A.page.waitForEvent('filechooser'),
  A.page.getByRole('button', { name: 'अपलोड करा' }).nth(i).click()]); await fc.setFiles(DOC); await A.sleep(1200); };
const field = (A, i) => A.page.locator('input:visible, textarea:visible').nth(i);
const fill = async (A, i, text) => { const l = field(A, i); await A.tap(l, 150); await l.fill(''); await l.pressSequentially(text, { delay: 45 }); };
const next = A => A.tap(A.btn('पुढे'), 900);
const card = (A, t, ms = 0) => ok(A.hl(t, ms, { card: true }));
const exact = (A, t) => A.page.getByText(t, { exact: true }).filter({ visible: true }).first();
// highlight several labels one after another, sharing the scene's remaining time
const each = (A, d, list, reserve = 0.4) => A.spread(list, d, (t, ms) => A.hl(typeof t === 'string' ? exact(A, t) : t, ms, { card: true }), reserve);

module.exports = () => [
  // ---------- chapter 0: public screens ----------
  { id: 'G0', start: '/login', setup: [mr], scenes: [
    { id: 'g0s1', run: async (A, d) => { await reload(A, '/', 300); await ok(A.hl('प्रत्येक मजला, आमची जबाबदारी.', 2600, { pad: 10 })); await A.clear();
        // after the splash the app shows its intro slides: step through them
        for (let i = 0; i < 3 && A.remain(d) > 4; i++) { await A.sleep(Math.max(0, (A.remain(d) - 1) / (3 - i) - 900)); await ok(A.tap(A.btn('पुढे'), 900)); } } },
    { id: 'g0s2', run: async (A, d) => { await A.clear(); await A.go('/onboarding/role', 900); await each(A, d, ['सर्वेक्षक', 'तंत्रज्ञ', 'पुरवठादार', 'ग्राहक', 'प्रशासक']); } },
    { id: 'g0s3', run: async (A, d) => { await A.clear(); await each(A, d, ['प्रशासक', 'सर्वेक्षक', 'तंत्रज्ञ', 'ग्राहक']); } },
    { id: 'g0s4', run: async (A, d) => { await A.clear(); await A.go('/login', 900); await ok(A.tap(A.page.locator('button', { hasText: 'डेमो' }).first(), 900));
        await each(A, d, ['प्रशासक', 'सर्वेक्षक', 'तंत्रज्ञ', 'ग्राहक']); } },
  ] },

  // ---------- chapter 1: sign in (public) ----------
  { id: 'G1a', start: '/login', setup: [mr, A => reload(A, '/login')], scenes: [
    { id: 'g1s1', run: async (A, d) => { await A.sleep(300); await card(A, 'AIEC मध्ये साइन इन करा', 1500); await A.clear();
        await ok(A.type(A.page.locator('input[type=tel]:visible, input:visible').first(), '9822012345')); await ok(A.hl(/६ अंकी कोड/, 1400, { pad: 6 })); await A.clear();
        await ok(A.tap(exact(A, 'ईमेल'), 1000)); await ok(A.hl(/Google ने पुढे जा/, 0, { card: false, pad: 8 })); } },
    { id: 'g1s2', run: async (A, d) => { await A.clear(); await ok(A.tap(exact(A, 'फोन'), 600)); await ok(A.scrollTo(/SMS पाठवला जात नाही/));
        await ok(A.hl(/SMS पाठवला जात नाही/, 0, { pad: 8 })); } },
    { id: 'g1s3', run: async (A, d) => { await A.clear(); await ok(A.tap(/पासवर्ड विसरलात/, 1200)); await card(A, 'पासवर्ड पुन्हा सेट करा', 1600); await A.clear();
        await ok(A.type(A.page.locator('input:visible').first(), '9822012345')); await ok(A.hl(A.btn('रीसेट कोड पाठवा'), 0, { pad: 6 })); } },
    { id: 'g1s4', run: async (A, d) => { await A.clear(); await A.go('/login', 900); await ok(A.tap(A.page.locator('button', { hasText: 'डेमो' }).first(), 900));
        await each(A, d - 2.2, ['प्रशासक', 'सर्वेक्षक', 'तंत्रज्ञ', 'ग्राहक'], 0); await ok(A.hl(/खरे पैसे/, 0, { pad: 6 })); } },
  ] },
  // ---------- chapter 1: demo bar and settings (admin demo) ----------
  { id: 'G1b', start: '/login', setup: [A => A.demoAs('admin'), A => A.go('/admin')], scenes: [
    { id: 'g1s5', run: async (A, d) => { await A.sleep(300); await ok(A.hl(/डेमो मोड/, 1800, { pad: 8 })); await A.clear(); await ok(A.hl(/डेमोमधून बाहेर/, 0, { pad: 8 })); } },
    { id: 'g1s6', run: async (A, d) => { await A.clear(); await nav(A, '/settings', 1000); await card(A, 'भाषा', 1200); await A.clear();
        await ok(A.tap(A.btn('हिन्दी'), 1500)); await ok(A.tap(A.btn('English'), 1500)); await ok(A.tap(A.btn('मराठी'), 900));
        await card(A, 'भाषा', 0); } },
    { id: 'g1s7', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('रंगरूप', 'start')); await card(A, 'रंगरूप', 1400); await A.clear();
        await ok(A.tap(A.btn(/^डार्क/), 1600)); await ok(A.tap(A.btn(/ऑर्बिटल/), 1500)); await ok(A.tap(A.btn(/अलाबास्टर/), 1200));
        await ok(A.scrollTo('खाते', 'start')); await card(A, 'खाते', 1600); await A.clear(); await ok(A.hl(A.btn('साइन आउट करा'), 0, { pad: 6 })); } },
  ] },

  // ---------- chapters 2-3: surveyor demo ----------
  { id: 'G2', start: '/login', setup: [A => A.demoAs('surveyor'), A => A.go('/surveyor')], scenes: [
    { id: 'g2s1', run: async (A, d) => { await A.sleep(300); await each(A, d - 2.4, ['आजचे लीड', 'पाठपुरावा बाकी', 'या आठवड्यात', 'तुमची क्रमवारी'], 0);
        await A.clear(); await card(A, 'आजचा पाठपुरावा'); } },
    { id: 'g2s2', run: async (A, d) => { await A.clear(); await ok(A.tap(A.btn(/नवीन लीड नोंदवा/), 1400)); await card(A, 'ठिकाण', 1800); await A.clear();
        await ok(A.hl(A.page.locator('.leaflet-container').first(), 1500, { pad: 2 })); await A.clear(); await ok(A.hl(/हाताने पिन लावली/, 0, { pad: 6 })); } },
    { id: 'g2s3', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('साइटचे फोटो', 'start')); await card(A, 'साइटचे फोटो', 1000); await A.clear();
        for (let i = 0; i < 3; i++) await ok(upload(A, 0));
        await ok(A.hl(/3 पैकी 3 फोटो/, 1600, { pad: 6 })); await A.clear(); await ok(A.hl(/ताजा कॅमेरा फोटो/, 0, { pad: 6 })); } },
    { id: 'g2s4', run: async (A, d) => { await A.clear(); await next(A); await card(A, 'बिझनेस कार्ड स्कॅन करा', 2000); await A.clear();
        await fill(A, 0, 'Rahul Kulkarni'); await fill(A, 1, '9822012345'); await A.sleep(500); await ok(A.hl(/नवीन संपर्क/, 0, { pad: 6 })); } },
    { id: 'g2s5', run: async (A, d) => { await A.clear(); const cb = A.page.locator('[role=checkbox]:visible, input[type=checkbox]:visible').last();
        await ok(A.scrollTo(/संपर्क साधण्यास ते तयार/)); await ok(A.tap(cb, 600)); await card(A, /संपर्क साधण्यास ते तयार/); } },
    { id: 'g2s6', run: async (A, d) => { await A.clear(); await next(A); await ok(A.tap(exact(A, 'निवासी'), 700));
        await ok(A.type(field(A, 0), '9', 600)); await ok(A.select(A.page.locator('select:visible').first(), 2, 900));
        await ok(A.scrollTo('सुचवलेली क्षमता (व्यक्ती)')); await card(A, /मजले आणि वापरावर आधारित/); } },
    { id: 'g2s7', run: async (A, d) => { await A.clear(); await next(A); await ok(A.hl(/150 मीटर/, 2600, { pad: 6 })); await A.clear();
        await card(A, 'आधीच नोंदलेले', 2600); await A.clear(); await ok(A.scrollTo(/वेगळी आहे/)); await ok(A.tap(A.btn(/वेगळी आहे/), 1200)); } },
    { id: 'g2s8', run: async (A, d) => { await A.clear(); await A.sleep(200); await card(A, 'तुम्ही काय नोंदवले', 2600); await A.clear();
        await ok(A.scrollTo('यातून तुम्ही काय कमवू शकता')); await card(A, 'यातून तुम्ही काय कमवू शकता'); } },
    { id: 'g2s9', run: async (A, d) => { await A.clear(); await ok(A.tap(A.btn(/लीड पाठवा/), 1500)); await card(A, 'लीड पाठवला', 1800); await A.clear();
        await ok(A.hl(/AIEC कोड/, 0, { pad: 8 })); } },
    { id: 'g3s1', run: async (A, d) => { await A.clear(); await nav(A, '/surveyor/leads'); await each(A, d - 3, ['नोंदवले', 'रूपांतरित', 'रूपांतर'], 0); await A.clear();
        await ok(A.hl(/हेच सूत्र प्रशासक/, 0, { pad: 6 })); } },
    { id: 'g3s2', run: async (A, d) => { await A.clear(); await nav(A, '/surveyor/route'); await ok(A.hl(/ही सूचना आहे/, 2600, { pad: 6 })); await A.clear();
        await ok(A.hl(A.page.locator('.leaflet-container').first(), 2200, { pad: 2 })); await A.clear(); await ok(A.scrollTo(/एकूण .* किमी/)); await ok(A.hl(/एकूण .* किमी/, 0, { pad: 8 })); } },
    { id: 'g3s3', run: async (A, d) => { await A.clear(); await nav(A, '/surveyor/earnings'); await ok(A.tap(exact(A, 'या महिन्यात'), 900));
        await each(A, d - 4, ['या कालावधीतील एकूण', 'भरले', 'पुढील पेमेंट'], 0); await A.clear(); await ok(A.scrollTo('संपूर्ण लेजर', 'start')); await card(A, 'संपूर्ण लेजर'); } },
    { id: 'g3s4', run: async (A, d) => { await A.clear(); await A.go('/surveyor/performance', 1200);
        await each(A, d - 2.6, ['नोंदवलेले लीड', 'रूपांतर दर', 'प्रभावित महसूल', 'साइट तपासणी अचूकता'], 0); await A.clear(); await ok(A.hl(/भीती वाटावी/, 0, { pad: 6 })); } },
  ] },

  // ---------- chapter 4: admin overview ----------
  { id: 'G4', start: '/login', setup: [A => A.demoAs('admin'), A => A.go('/admin')], scenes: [
    { id: 'g4s1', run: async (A, d) => { await A.sleep(300); await ok(A.tap(exact(A, 'या महिन्यात'), 900));
        await each(A, d, ['लीड', 'रूपांतर', 'सरासरी व्यवहार', 'चालू बसवणुका', 'थकीत पैसे']); } },
    { id: 'g4s2', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(/लहान नमुना/)); await ok(A.hl(/लहान नमुना/, 2400, { pad: 6 })); await A.clear();
        await ok(A.scrollTo(/महसूल, गेले/, 'start')); await card(A, /महसूल, गेले/, 2600); await A.clear();
        await ok(A.scrollTo(/सध्या प्रत्येक टप्प्यावर/, 'start')); await card(A, /सध्या प्रत्येक टप्प्यावर/); } },
    { id: 'g4s3', run: async (A, d) => { await A.clear(); await nav(A, '/admin/map'); await each(A, d - 2.4, ['कामावर', 'आजचे लीड', 'चालू कामे', 'लक्ष हवे', 'सिग्नल गेला'], 0);
        await A.clear(); await ok(A.hl(A.page.locator('.leaflet-container').first(), 0, { pad: 2 })); } },
    { id: 'g4s4', run: async (A, d) => { await A.clear(); await A.top(); await ok(A.tap(exact(A, 'फिल्टर'), 1300));
        await each(A, d - 2, ['काय दाखवायचे', 'लीडचे टप्पे', 'सूचनेची पातळी'], 0); } },
    { id: 'g4s5', run: async (A, d) => { await A.clear(); await A.go('/admin/tracking/surveyor/u-srv-1', 1300);
        await each(A, d - 3, ['अंतर', 'प्रत्येक साइटवर सरासरी', 'पूर्ण झालेले थांबे'], 0); await A.clear();
        await ok(A.scrollTo('भेट दिलेल्या साइट', 'start')); await card(A, 'भेट दिलेल्या साइट'); } },
    { id: 'g4s6', run: async (A, d) => { await A.clear(); await A.go('/admin/tracking/technician/u-tech-1', 1300); await ok(A.hl(/सुरक्षा-टप्पा अजून खुला/, 3500, { card: true }));
        await A.clear(); await ok(A.scrollTo('बसवणुकीचे टप्पे', 'start')); await card(A, /सुरक्षा गिअरची चाचणी/); } },
    { id: 'g4s7', run: async (A, d) => { await A.clear(); await A.go('/admin/heatmap', 1300); await ok(A.hl(A.page.locator('.leaflet-container').first(), 2400, { pad: 2 }));
        await A.clear(); await ok(A.hl(/उष्णता प्रति चौरस/, 2000, { pad: 6 })); await A.clear(); await A.go('/admin/territories', 1300);
        await ok(A.hl(A.page.locator('.leaflet-container').first(), 1800, { pad: 2 })); await A.clear();
        await ok(A.scrollTo('प्रत्येक भागाबाहेरचे लीड')); await card(A, 'प्रत्येक भागाबाहेरचे लीड'); } },
    { id: 'g4s8', run: async (A, d) => { await A.clear(); await A.go('/admin/activity', 1300); await each(A, d - 3, ['विक्री', 'पैसे', 'बसवणूक', 'क्षेत्र', 'प्रणाली'], 0);
        await A.clear(); await card(A, /ने लीड नोंदवला/); } },
  ] },

  // ---------- chapter 5: admin leads ----------
  { id: 'G5', start: '/login', setup: [A => A.demoAs('admin'), A => A.go('/admin')], scenes: [
    { id: 'g5s1', run: async (A, d) => { await A.sleep(200); await nav(A, '/admin/leads'); await each(A, d - 2.6, ['जुळणारे लीड', 'नेमणूक न झालेले', 'पाइपलाइन मूल्य'], 0);
        await A.clear(); await ok(A.hl(exact(A, 'फील्ड सर्वे'), 0, { pad: 8 })); } },
    { id: 'g5s2', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/l-1', 1300); await each(A, d - 3, ['मालक', 'स्रोत', 'अंदाजे मूल्य', 'सर्वेक्षक इन्सेंटिव्ह'], 0);
        await A.clear(); await ok(A.scrollTo('बिल्डिंग स्पेक', 'start')); await card(A, 'बिल्डिंग स्पेक'); } },
    { id: 'g5s3', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/pipeline', 1300); await ok(A.hl(/कार्ड ओढा/, 2600, { pad: 6 })); await A.clear();
        await card(A, 'Anand Residency', 2400); await A.clear(); await ok(A.hl(/स्टेजमध्ये/, 0, { pad: 6 })); } },
    { id: 'g5s4', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/follow-ups', 1300); await card(A, 'वेळ निघून गेली', 2600); await A.clear();
        await ok(A.hl(A.btn('पूर्ण करा'), 1400, { pad: 6 })); await A.clear(); await ok(A.hl(A.btn('पुन्हा वेळ ठरवा'), 0, { pad: 6 })); } },
    { id: 'g5s5', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/assignment', 1300); await card(A, 'Riverside Enclave', 2400); await A.clear();
        await ok(A.hl(/सुचवलेले:/, 2000, { pad: 6 })); await A.clear(); await ok(A.scrollTo('सर्वेक्षकाचे लीड पुन्हा वाटा')); await card(A, 'सर्वेक्षकाचे लीड पुन्हा वाटा'); } },
    { id: 'g5s6', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/scoring', 1300); await card(A, 'स्कोअरिंग वेट', 2200); await A.clear();
        await each(A, d - 3.5, ['इमारतीचा आकार', 'बांधकाम तयारी', 'संपर्क प्रतिसाद'], 0); } },
    { id: 'g5s7', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/duplicates', 1300); await ok(A.hl(/मी अंतरावर/, 2600, { pad: 6 })); await A.clear();
        await ok(A.hl(A.btn('हे ठेवा'), 0, { pad: 6 })); } },
    { id: 'g5s8', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/attribution', 1300); await card(A, 'फील्ड सर्वे', 3000); await A.clear();
        await ok(A.hl(exact(A, 'प्रति रूपांतर खर्च'), 0, { card: true })); } },
    { id: 'g5s9', run: async (A, d) => { await A.clear(); await A.go('/admin/leads/import-export', 1300); await card(A, 'स्प्रेडशीटमधून लीड इम्पोर्ट करा', 2600); await A.clear();
        await card(A, 'एक्सपोर्ट', 2200); await A.clear(); await A.go('/admin/leads/l-9/lost', 1300); await card(A, 'कारण'); } },
  ] },

  // ---------- chapter 6: admin quotations ----------
  { id: 'G6', start: '/login', setup: [A => A.demoAs('admin'), A => A.go('/admin')], scenes: [
    { id: 'g6s1', run: async (A, d) => { await A.sleep(200); await nav(A, '/admin/quotes'); await ok(A.select(A.page.locator('select:visible').first(), 15, 900));
        await ok(A.hl(A.page.locator('select:visible').first().locator('xpath=following::button[1]'), 2200, { pad: 6 })); await A.clear(); await card(A, 'सर्व कोटेशन्स', 0); } },
    { id: 'g6s2', run: async (A, d) => { await A.clear(); await A.go('/admin/quotes/compare', 1300); await ok(A.select(A.page.locator('select:visible').first(), 15, 600));
        await ok(A.tap(A.btn(/तुलना तयार करा/), 1500)); await each(A, d - 3, ['बेसिक', 'प्रीमियम', 'लक्झरी'], 0); } },
    { id: 'g6s3', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(/ARD/)); await ok(A.hl(/ARD/, 0, { pad: 8 })); } },
    { id: 'g6s4', run: async (A, d) => { await A.clear(); await A.go('/admin/quotes/q-1/cost', 1300); await card(A, 'तपशीलवार खर्च', 4500); await A.clear();
        await ok(A.scrollTo(/प्रत्येक अतिरिक्त थांबा/)); await ok(A.hl(/प्रत्येक अतिरिक्त थांबा/, 0, { pad: 6 })); } },
    { id: 'g6s5', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('मार्जिन', 'start')); await ok(A.hl(/हे नेहमी सेल्सला/, 2600, { pad: 6 })); await A.clear();
        await ok(A.hl(/किमान मर्यादा/, 0, { pad: 6 })); } },
    { id: 'g6s6', run: async (A, d) => { await A.clear(); await A.go('/admin/quotes/q-1/preview', 1300); await each(A, d - 2.4, ['एकूण किंमत', /व्यक्तींसाठी/, /पर्यंत वैध/], 0);
        await A.clear(); await ok(A.hl(A.btn('कोटेशन स्वीकारा'), 0, { pad: 6 })); } },
    { id: 'g6s7', run: async (A, d) => { await A.clear(); await A.go('/admin/quotes/q-1/send', 1300); await ok(A.hl(/सर्व निवडलेल्या चॅनेलवर/, 2400, { pad: 6 })); await A.clear();
        await card(A, /ग्राहकाने .* पाहिले/); } },
    { id: 'g6s8', run: async (A, d) => { await A.clear(); await A.go('/admin/quotes/discounts', 1300); await ok(A.scrollTo(/सुरक्षित मर्यादेतील/)); await ok(A.hl(/सुरक्षित मर्यादेतील/, 3600, { pad: 6 }));
        await A.clear(); await A.go('/admin/quotes/history', 1300); await card(A, 'Skyline Corporate Park', 3200); await A.clear();
        await A.go('/admin/quotes/templates', 1300); await card(A, 'Residential Standard'); } },
  ] },

  // ---------- chapter 7: admin communication ----------
  { id: 'G7', start: '/login', setup: [A => A.demoAs('admin'), A => A.go('/admin')], scenes: [
    { id: 'g7s1', run: async (A, d) => { await A.sleep(200); await A.go('/admin/comm/inbox', 1300); await each(A, d - 4, ['व्हॉट्सअ‍ॅप', 'SMS', 'चुकलेले कॉल'], 0); await A.clear();
        await card(A, 'Nirman Elite', 1800); await A.clear(); await ok(A.hl(/प्रतिसाद मर्यादा/, 0, { pad: 6 })); } },
    { id: 'g7s2', run: async (A, d) => { await A.clear(); await A.go('/admin/comm/whatsapp', 1300); await card(A, 'Tech Park Block C', 3000); await A.clear();
        await ok(A.hl(exact(A, 'पुनरावलोकन आवश्यक'), 0, { pad: 6 })); } },
    { id: 'g7s3', run: async (A, d) => { await A.clear(); await A.go('/admin/comm/calls', 1300); await card(A, 'लीडला कॉल करा', 2600); await A.clear();
        await ok(A.hl(/प्रत्येक निकाल/, 0, { pad: 6 })); } },
    { id: 'g7s4', run: async (A, d) => { await A.clear(); await A.go('/admin/comm/broadcast', 1300); await each(A, d - 2.6, ['या महिन्यात पाठवले', 'डिलिव्हरी दर', 'या महिन्याचा खर्च'], 0);
        await A.clear(); await card(A, 'Monsoon service reminder'); } },
    { id: 'g7s5', run: async (A, d) => { await A.clear(); await A.go('/admin/comm/templates', 1300); await card(A, 'Installation Update', 3200); await A.clear();
        await A.go('/admin/comm/sequences', 1300); await card(A, 'New Lead Nurture', 3600); await A.clear();
        await A.go('/admin/comm/trigger-rules', 1300); await card(A, 'Welcome new captures'); } },
    { id: 'g7s6', run: async (A, d) => { await A.clear(); await A.go('/admin/comm/bot', 1300); await each(A, d - 2.6, ['आपोआप सुटलेले', 'व्यक्तीकडे सोपवलेले'], 0); await A.clear();
        await ok(A.scrollTo('सूर')); await card(A, 'सूर'); } },
    { id: 'g7s7', run: async (A, d) => { await A.clear(); await A.go('/admin/comm/opt-outs', 1300); await ok(A.hl(/अपवाद न ठेवता/, 4000, { pad: 6 })); await A.clear();
        await A.go('/admin/comm/analytics', 1300); await ok(A.hl(/प्रत्येक चॅनेल आणि प्रत्येक टेम्पलेटवर/, 0, { pad: 6 })); } },
  ] },

  // ---------- chapter 8: admin analytics ----------
  { id: 'G8', start: '/login', setup: [A => A.demoAs('admin'), A => A.go('/admin')], scenes: [
    { id: 'g8s1', run: async (A, d) => { await A.sleep(200); await A.go('/admin/analytics/funnel', 1300); await ok(A.hl(/सर्वात मोठी घट/, 3200, { pad: 6 })); await A.clear();
        await card(A, /सरासरी 0.6 दिवस/, 2400); await A.clear(); await card(A, /सरासरी 5 दिवस/); } },
    { id: 'g8s2', run: async (A, d) => { await A.clear(); await A.go('/admin/analytics/conversion', 1300); await ok(A.hl(/उत्तम जोड्या/, 2600, { pad: 6 })); await A.clear();
        await ok(A.hl(A.page.locator('table:visible').first(), 0, { pad: 4 })); } },
    { id: 'g8s3', run: async (A, d) => { await A.clear(); await A.go('/admin/analytics/revenue', 1300); await each(A, 5.5, ['नोंदलेला महसूल', 'मिळालेला महसूल', 'पुरवठादार खर्च'], 0); await A.clear();
        await A.go('/admin/analytics/finance', 1300); await each(A, d - 7.5, ['आलेले पैसे', 'एकूण थकीत'], 0); } },
    { id: 'g8s4', run: async (A, d) => { await A.clear(); await A.go('/admin/analytics/leaderboard', 1300); await ok(A.hl(/कोणाला मार्गदर्शन/, 2600, { pad: 6 })); await A.clear();
        await ok(A.tap(exact(A, 'तंत्रज्ञ'), 1500)); await ok(A.tap(exact(A, 'सर्वेक्षक'), 1200)); await ok(A.tap(exact(A, 'या महिन्यात'), 900)); } },
    { id: 'g8s5', run: async (A, d) => { await A.clear(); await A.go('/admin/analytics/suppliers', 1300); await card(A, 'Vertex Elevator Components Pvt Ltd', 2400); await A.clear();
        await ok(A.tap(exact(A, 'वजन समायोजित करा'), 1000)); await each(A, d - 5, ['वेळेवर वितरण', 'गुणवत्ता', 'किंमत', 'प्रतिसादक्षमता'], 0); } },
    { id: 'g8s6', run: async (A, d) => { await A.clear(); await A.go('/admin/analytics/automation', 1300); await card(A, 'संपूर्ण साखळीची स्थिती', 3000); await A.clear();
        await card(A, /Welcome WhatsApp on lead capture/, 2400); await A.clear(); await A.go('/admin/reports', 1300);
        await each(A, d - 8.5, ['मेट्रिक', 'कशानुसार विभागा', 'तारीख श्रेणी'], 0); } },
  ] },

  // ---------- chapter 9: safety, alerts, emergencies ----------
  { id: 'G9', start: '/login', setup: [A => A.demoAs('admin'), A => A.go('/admin')], scenes: [
    { id: 'g9s1', run: async (A, d) => { await A.sleep(200); await nav(A, '/admin/alerts'); await each(A, 4.5, ['सुरक्षा', 'पेमेंट', 'गुणवत्ता', 'SLA उल्लंघन'], 0); await A.clear();
        await ok(A.hl(/नेहमी तीव्रतेनुसार/, 0, { pad: 6 })); } },
    { id: 'g9s2', run: async (A, d) => { await A.clear(); await ok(A.scrollTo(/सुरक्षा-टप्पा अडला/)); await card(A, /सुरक्षा-टप्पा अडला/); } },
    { id: 'g9s3', run: async (A, d) => { await A.clear(); await A.go('/admin/escalations', 1300); await ok(A.hl(/एका टॅपमध्ये/, 2400, { pad: 6 })); await A.clear();
        await ok(A.hl(/10 सेकंद/, 3200, { pad: 6 })); await A.clear(); await card(A, /सुरक्षा घटना/); } },
    { id: 'g9s4', run: async (A, d) => { await A.clear(); await A.go('/admin/site-visits', 1300); await ok(A.hl(/सर्व जुळले की/, 3600, { pad: 6 })); await A.clear();
        await ok(A.tap(/आपोआप निकाली \(/, 1200)); await ok(A.hl(/आपोआप निकाली \(/, 0, { pad: 6 })); } },
  ] },

  // ---------- chapter 10: joining (public) ----------
  { id: 'G10a', start: '/login', setup: [mr, A => reload(A, '/onboarding/role')], scenes: [
    { id: 'g10s1', run: async (A, d) => { await A.sleep(300); await card(A, 'तुम्ही AIEC कसे वापरणार?', 2000); await A.clear();
        await ok(A.tap(exact(A, 'सर्वेक्षक'), 900)); await ok(A.hl(/प्रशासक नंतर बदलू शकतो/, 0, { pad: 6 })); } },
    { id: 'g10s2', run: async (A, d) => { await A.clear(); await A.go('/onboarding/surveyor', 1200); await card(A, /टप्पा 1 \/ 4/, 3200); await A.clear();
        await ok(A.hl(/सोबतच जतन होते/, 2200, { pad: 6 })); await A.clear(); await fill(A, 0, 'Ganesh Shinde'); } },
    { id: 'g10s3', run: async (A, d) => { await A.clear(); await A.go('/onboarding/technician', 1200); await fill(A, 0, 'Sachin Jadhav'); await fill(A, 1, '9822000123');
        await fill(A, 2, 'पुणे'); await fill(A, 3, '6'); await next(A);
        for (const s of ['यांत्रिक', 'विद्युत']) await ok(A.tap(A.page.getByRole('switch', { name: s }), 500));
        await card(A, /प्रमाणपत्राशिवाय/); } },
    { id: 'g10s4', run: async (A, d) => { await A.clear(); await next(A); await ok(upload(A, 0)); await ok(A.page.locator('input[type=date]:visible').first().fill('2027-08-31'));
        await ok(A.hl(/महिनाभर आधी/, 1800, { card: true })); await A.clear(); await next(A); await A.sleep(300);
        const boxes = A.page.locator('[role=checkbox]:visible, input[type=checkbox]:visible'); const n = await boxes.count();
        for (let i = 0; i < Math.min(n, 5); i++) await ok(A.tap(boxes.nth(i), 300)); } },
    { id: 'g10s5', run: async (A, d) => { await A.clear(); await A.go('/onboarding/supplier', 1200); await fill(A, 0, 'Sahyadri Lift Parts Pvt Ltd'); await fill(A, 1, '27ABCDE1234F1Z5');
        await ok(A.tap(A.btn('GSTIN पडताळा'), 2000)); await ok(A.hl(/GSTIN पडताळले/, 1600, { pad: 8 })); await A.clear();
        const vals = ['Plot 14, MIDC Bhosari', 'पुणे', '411026', 'Anil Deshmukh', 'संचालक']; for (let i = 0; i < 5; i++) await field(A, 2 + i).fill(vals[i]).catch(() => {});
        await next(A); await next(A); await ok(A.scrollTo(/₹१ च्या चाचणी रकमेने/)); await ok(A.hl(/₹१ च्या चाचणी रकमेने/, 0, { pad: 6 })); } },
    { id: 'g10s6', run: async (A, d) => { await A.clear(); await A.go('/onboarding/permissions', 1200); await card(A, 'AIEC ला काही गोष्टींची गरज आहे', 2400); await A.clear();
        await card(A, /वारंवार पहावे लागू नये/, 2400); await A.clear(); await ok(A.hl(/दिसतच राहील/, 0, { pad: 6 })); } },
    { id: 'g10s7', run: async (A, d) => { await A.clear(); await A.go('/onboarding/role', 900); await each(A, d - 6.5, ['सर्वेक्षक', 'तंत्रज्ञ', 'पुरवठादार', 'ग्राहक'], 0);
        await A.clear(); await reload(A, '/', 400); await ok(A.hl('प्रत्येक मजला, आमची जबाबदारी.', 0, { pad: 10 })); } },
  ] },
];
