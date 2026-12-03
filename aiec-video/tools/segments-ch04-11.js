// Scenes for training chapters 4–11 (script/ch04-11.json), used by record.js with SEGMENTS=this file.
// Segments group scenes by role login; the assembler puts scenes back in script order.
const ok = p => p.catch(() => {});
const back = A => A.tap(A.bt('←'), 1200);
// go to a bottom-menu tab; sub-pages have no bottom menu, so step back first when it is hidden
const nav = async (A, v) => { const l = A.page.locator(`nav.nav button[data-v="${v}"]`);
  for (let i = 0; i < 2 && !(await l.isVisible().catch(() => false)); i++) await ok(back(A));
  await A.tap(l, 1300); };
const tidy = A => A.optional(/नको, धन्यवाद/);
const start = A => A.tap(A.btn(/माझे पुढचे काम सुरू करा/), 1600);
const appSection = async A => { // Me → 📱 ॲप (opens it if closed)
  if (!(await A.page.getByText('इतर फोनशी डेटा शेअर').filter({ visible: true }).count())) await ok(A.tap(A.page.locator('summary').filter({ hasText: '📱' }).first(), 900));
};
const plan = A => A.page.getByText(/नियोजन ·/).filter({ visible: true }).first();
const hlAll = (A, d, items, opts = { card: true }) => A.spread(items, d, (t, ms) => A.hl(t, ms, opts));
// tiles put the icon and label in separate spans with no space ("📱UPI"), so match the label span exactly
const tile = (A, label) => A.page.locator('button:visible').filter({ hasText: new RegExp('^(?:\\p{Extended_Pictographic}|\\uFE0F|\\u200D|\\s)*' + label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'u') }).first();
const steps = (A, re) => A.page.locator('button').filter({ hasText: re });

module.exports = (APP, HELPERS) => [
  // ---------- chapter 4: files and server (Head Quarter) ----------
  { id: 'c4a', setup: [A => A.loginAs('HEAD QUARTER'), A => nav(A, 'me'), appSection, A => A.scrollTo('इतर फोनशी डेटा शेअर')], scenes: [
    { id: 'c4s1', run: async (A, d) => { await A.sleep(500); await hlAll(A, d, ['इतर फोनशी डेटा शेअर', 'कंपनी सर्व्हर'], { pad: 6 }); } },
    { id: 'c4s2', run: async (A) => { await A.clear(); await A.tap('इतर फोनशी डेटा शेअर', 1400); await ok(A.hl('साठवण', 0, { card: true })); } },
    { id: 'c4s3', run: async (A) => { await A.clear(); await ok(A.hl('ऑफिसला देण्यासाठी फाइल पाठवा', 0, { card: true })); } },
    { id: 'c4s4', run: async (A) => { await A.clear(); await ok(A.scrollTo('सिंक स्थिती')); await ok(A.hl('सिंक स्थिती', 0, { card: true })); } },
    { id: 'c4s5', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('पूर्ण कंपनी फाइल जतन करा')); await hlAll(A, d, ['पूर्ण कंपनी फाइल जतन करा', 'एका व्यक्तीसाठी फाइल बनवा']); } },
    { id: 'c4s6', run: async (A) => { await A.clear(); await ok(A.scrollTo('दुसऱ्या फोनची फाइल लोड करा')); await ok(A.hl('दुसऱ्या फोनची फाइल लोड करा', 0, { card: true })); } },
    { id: 'c4s7', run: async (A) => { await A.clear(); await ok(back(A)); await appSection(A); await ok(A.tap('कंपनी सर्व्हर', 1400)); await ok(A.hl('सर्व्हर ते वाचू शकत नाही', 0, { card: true })); } },
    { id: 'c4s8', run: async (A, d) => { await A.clear(); await hlAll(A, d, ['सर्व्हरचा पत्ता', 'आपोआप सिंक सुरू करा'], { pad: 6 }); } },
    { id: 'c4s9', run: async (A) => { await A.clear(); await ok(A.scrollTo('नियम पूर्वीसारखे')); await ok(A.hl('नियम पूर्वीसारखे', 0, { card: true })); } },
  ] },
  { id: 'c4b', scenes: [
    { id: 'c4s10', run: async (A, d) => { await A.sleep(400); await A.tap('बॅकअपमधून कंपनी परत आणा', 1400); await hlAll(A, d, ['जुने हरवल्यावर', 'रिकव्हरी कोड'], { card: true }); } },
  ] },

  // ---------- chapter 5: set up the company ----------
  { id: 'c5a', scenes: [
    { id: 'c5s1', run: async (A, d) => { await A.sleep(400); await A.tap('नवीन कंपनी सुरू करा', 1400); await ok(A.tap('ब्राउझरमध्ये सुरू ठेवा', 1400));
        await hlAll(A, d, ['कंपनीचे नाव', 'तुमचे नाव', '4 अंकी PIN बनवा'], { pad: 8 }); } },
    { id: 'c5s2', run: async (A, d) => { await A.clear(); await hlAll(A, d, ['इतर सर्वांना तुम्ही', 'तुमचा PIN लक्षात ठेवा'], { card: true }); } },
  ] },
  { id: 'c5b', setup: [A => A.loginAs('HEAD QUARTER'), A => nav(A, 'me'), A => A.scrollTo('व्यवसाय नियम')], scenes: [
    { id: 'c5s3', run: async (A, d) => { await A.tap('व्यवसाय नियम', 1500); await ok(A.hl('किमती (नमुना आकडे)', A.remain(d) * 550, { card: true })); await A.clear(); await ok(A.hl(A.btn(/हा नियम मंजूर करा/), 0, { pad: 6 })); } },
    { id: 'c5s4', run: async (A) => { await A.clear(); await ok(back(A)); await ok(A.scrollTo('लोक आणि भूमिका')); await A.tap('लोक आणि भूमिका', 1500); await A.scrollBy(260, 1200); await ok(A.hl('Priya Kulkarni', 0, { card: true })); } },
    { id: 'c5s5', run: async (A, d) => { await A.clear(); await A.top(); await hlAll(A, d, ['व्यक्ती जोडा', 'जोडणी विनंत्या'], { card: true }); } },
    { id: 'c5s6', run: async (A) => { await A.clear(); await ok(A.hl('जोडणी लिंक / QR', 0, { card: true })); } },
    { id: 'c5s7', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('Ramesh Jadhav')); await ok(A.tap('Ramesh Jadhav', 1500));
        await hlAll(A, d, ['भूमिका बदला', 'नवीन PIN द्या', 'हे लॉगिन बंद करा'], { card: true }); } },
    { id: 'c5s8', run: async (A, d) => { await A.clear(); await ok(A.tap(A.bt('✖'), 900)); await nav(A, 'home'); await A.tap(A.page.locator('header.top button').filter({ hasText: '📤' }).first(), 1500); await hlAll(A, d, ['ग्राहकांना आमंत्रित करा', 'WhatsApp वर पाठवा', 'पोस्टर छापा', 'तुमच्या लिंकवरून आतापर्यंत']); } },
    { id: 'c5s9', run: async (A, d) => { await A.clear(); await nav(A, 'me'); await ok(A.tap(A.page.locator('summary').filter({ hasText: '⚙️' }).first(), 1000));
        await hlAll(A, d, ['🗣️ भाषा', 'स्क्रीनचा आकार', '🎨 रंग'], { card: true }); } },
  ] },

  // ---------- chapters 6–10: Head Quarter scenes ----------
  { id: 'hq', setup: [A => A.loginAs('HEAD QUARTER'), A => A.top()], scenes: [
    { id: 'c6s1', run: async (A) => { await nav(A, 'projects'); await ok(A.hl(A.page.locator('button').filter({ hasText: /^📍/ }).first(), 0, { card: true })); } },
    { id: 'c7s5', run: async (A) => { await A.clear(); await ok(A.tap(A.bt('🏗️ साइट तयार'), 1300)); await ok(A.hl(A.page.getByText(/^AIEC-P0/).filter({ visible: true }).first(), 0, { card: true })); } },
    { id: 'c8s3', run: async (A) => { await A.clear(); await ok(A.tap(A.bt('🚚 साहित्य'), 1300)); await ok(A.hl(A.page.getByText(/^AIEC-P0/).filter({ visible: true }).first(), 0, { card: true })); } },
    { id: 'c8s9', run: async (A, d) => { await A.clear(); await ok(A.tap(A.bt('📋 सर्व'), 1100)); await ok(A.tap('AIEC-P006', 1500)); await ok(A.scrollTo('धोका कळवा'));
        await hlAll(A, d, ['धोका कळवा (काम थांबवा)', 'घटना कळवा'], { pad: 6 }); } },
    { id: 'c9s3', run: async (A) => { await A.clear(); await ok(A.scrollTo('परवानगी, तपासणी आणि परवाना')); await ok(A.hl('कायदेशीर कागद नोंदवले', 0, { card: true })); } },
    { id: 'c8s1b', run: async (A, d) => { await A.clear(); await nav(A, 'me'); await ok(A.scrollTo('काम मार्केटप्लेस')); await A.tap('काम मार्केटप्लेस', 1500);
        await hlAll(A, d, ['खुल्या पोस्ट', 'काम कोणाला द्यायचे ते ठरवा'], { card: true }); } },
    { id: 'c9s4', run: async (A) => { await A.clear(); await ok(back(A)); await ok(A.scrollTo('लिफ्ट नोंदवही')); await A.tap('लिफ्ट नोंदवही', 1500); await ok(A.hl('AIEC-P001 ·', 0, { card: true })); } },
    { id: 'c9s6', run: async (A) => { await A.clear(); await ok(A.hl('लोड चाचणी', 0, { card: true })); } },
    { id: 'c10s3b', run: async (A) => { await A.clear(); await ok(back(A)); await ok(A.scrollTo('एस्कलेशन (वर पाठवलेले काम)')); await A.tap('एस्कलेशन (वर पाठवलेले काम)', 1500); await ok(A.hl('एस्कलेशन कसे होते', 0, { card: true })); } },
    { id: 'c10s4b', run: async (A) => { await A.clear(); await ok(back(A)); await ok(A.scrollTo('आपल्याला येणे असलेले पैसे')); await A.tap('आपल्याला येणे असलेले पैसे', 1500); await ok(A.hl('एकूण येणे', 0, { card: true })); } },
    { id: 'c10s6', run: async (A, d) => { await A.clear(); await ok(back(A)); await ok(A.scrollTo('पूर्ण इतिहास (ऑडिट)')); await hlAll(A, d, ['पूर्ण इतिहास (ऑडिट)', 'कोणी काय पाहिले'], { pad: 6 }); } },
    { id: 'c10s4', run: async (A) => { await A.clear(); await appSection(A); await ok(A.scrollTo('काम कुठे थांबते')); await A.tap('काम कुठे थांबते', 1500); await ok(A.hl('सर्वात संथ टप्पे', 0, { card: true })); } },
    { id: 'c9s7', run: async (A) => { await A.clear(); await nav(A, 'home'); await A.top(); await ok(A.scrollTo('60 दिवसांत AMC संपते')); await ok(A.hl('60 दिवसांत AMC संपते', 0, { card: true })); } },
    { id: 'c10s1', run: async (A) => { await A.clear(); await A.top(); await ok(A.hl('कालपासून', 0, { card: true })); } },
    { id: 'c10s2', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('मिळालेल्यापेक्षा जास्त खर्च'));
        await hlAll(A, d, ['मिळालेल्यापेक्षा जास्त खर्च', 'बिल्डर / सिव्हिल कामाची वाट', 'QC ची वाट', '60 दिवसांत AMC संपते']); } },
    { id: 'c10s3', run: async (A) => { await A.clear(); await ok(A.scrollTo('आणखींकडे लक्ष हवे')); await ok(A.hl('आणखींकडे लक्ष हवे', 0, { card: true })); } },
    { id: 'c6s9', run: async (A) => { await A.clear(); await A.top(); await start(A); await ok(A.hl('कोटेशन v1', 0, { card: true })); } },
    { id: 'c6s10', run: async (A) => { await A.clear(); await ok(A.scrollTo('यादी किंमत')); await ok(A.hl('यादी किंमत', 0, { card: true })); } },
    { id: 'c6s11', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('मंजूर')); await A.spread([A.btn(/✅ मंजूर/), A.btn(/❌ नाकारा/)], d, (l, ms) => A.hl(l, ms, { pad: 6 })); } },
  ] },

  // ---------- field worker ----------
  { id: 'field', setup: [A => A.loginAs('Ramesh Jadhav'), tidy, A => A.top()], scenes: [
    { id: 'c6s2', run: async (A) => { await A.tap('नवीन साइट जोडा', 1500); await ok(A.hl('सुरक्षित ठिकाणी थांबलात', 0, { card: true })); } },
    { id: 'c6s3', run: async (A, d) => { await A.clear(); await ok(A.tap(A.btn(/होय, मी सुरक्षित/), 1500)); await hlAll(A, d, ['संपूर्ण इमारतीचा फोटो घ्या', 'मार्गदर्शन ऐका'], { card: true }); } },
  ] },

  // ---------- customer door (no login) ----------
  { id: 'door', scenes: [
    { id: 'c6s4', run: async (A, d) => { await A.sleep(300); await A.tap('ग्राहक किंवा बिल्डर', 1300); await A.tap('नवीन चौकशी', 1400);
        await hlAll(A, d, ['तुमचे नाव', 'मोबाइल नंबर', 'साइटचा पत्ता', 'मजल्यांची संख्या', 'फायनान्स हवे आहे का'], { pad: 6 }); } },
    { id: 'c6s5', run: async (A) => { await A.clear(); await ok(back(A)); await A.tap('4 प्रश्नांत अंदाजे किंमत', 1300);
        await ok(A.page.locator('main input').first().fill('पुणे')); await A.sleep(400);
        for (const t of ['अपार्टमेंट / सोसायटी', '5', '6 लोक', 'स्टील (चकचकीत)']) await ok(A.tap(tile(A, t), 900));
        await ok(A.tap(A.btn(/अंदाजे किंमत दाखवा/), 1500)); await ok(A.hl('GST सह अंदाजे किंमत', 0, { card: true })); } },
  ] },

  // ---------- sales ----------
  { id: 'sales', setup: [A => A.loginAs('Priya Kulkarni'), tidy, A => A.top()], scenes: [
    { id: 'c6s6', run: async (A) => { await nav(A, 'projects'); await ok(A.tap('AIEC-P010', 1500)); await ok(A.scrollTo('लीड स्कोअर')); await ok(A.hl('लीड स्कोअर', 0, { card: true })); } },
    { id: 'c6s7', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('साइट पत्ता')); await hlAll(A, d, ['साइट पत्ता', 'संपर्क नाव'], { card: true }); } },
    { id: 'c6s8', run: async (A) => { await A.clear(); await nav(A, 'callnext'); await ok(A.hl('पुढचा फोन', 0, { card: true })); } },
    { id: 'c7s3', run: async (A, d) => { await A.clear(); await nav(A, 'home'); await A.top(); await start(A);
        await A.spread(['UPI', 'बँक ट्रान्सफर', 'धनादेश (चेक)', 'रोख'].map(t => tile(A, t)), d, (l, ms) => A.hl(l, ms, { pad: 6 })); } },
  ] },

  // ---------- customer ----------
  { id: 'cust', setup: [A => A.loginAs('Mrs. Kale'), A => A.top()], scenes: [
    { id: 'c7s1', run: async (A) => { await nav(A, 'docs'); await ok(A.hl('करार', 0, { card: true })); } },
    { id: 'c7s2', run: async (A) => { await A.clear(); await nav(A, 'mypay'); await ok(A.hl('आत्ता काही भरायचे नाही', 0, { card: true })); } },
    { id: 'c9s1', run: async (A, d) => { await A.clear(); await nav(A, 'home'); await A.top(); await start(A); await ok(A.hl('तीन लोकांनी सही करावी', A.remain(d) * 400, { card: true }));
        await A.clear(); await A.spread([A.page.locator('button').filter({ hasText: /^\W*ग्राहक/ }).first(), A.bt('Raju Pawar'), A.bt('Vijay Shinde')], d, (l, ms) => A.hl(l, ms, { pad: 4 })); } },
    { id: 'c9s2', run: async (A, d) => { await A.clear(); await ok(back(A)); await A.top(); await hlAll(A, d, ['ही लिफ्ट वापरू नका', 'सूचना छापा'], { card: true }); } },
    { id: 'c9s5', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('समस्या कळवा')); await ok(A.hl('समस्या कळवा', 2500, { card: true })); await A.clear(); await nav(A, 'chat');
        await A.spread(['प्रश्न', 'तक्रार', 'भेटीची वेळ', 'फोटो'].map(t => A.bt(t)), d, (l, ms) => A.hl(l, ms, { pad: 4 })); } },
    { id: 'c9s7b', run: async (A, d) => { await A.clear(); await nav(A, 'home'); await ok(A.scrollTo('मला रस आहे')); await ok(A.tap(A.btn(/मला रस आहे/), 1500));
        await hlAll(A, d, ['AIEC कर्ज, व्याजदर', 'मी सहमत आहे'], { card: true }); } },
  ] },

  // ---------- finance ----------
  { id: 'fin', setup: [A => A.loginAs('Meena Joshi'), tidy, A => A.top()], scenes: [
    { id: 'c7s4', run: async (A) => { await ok(A.hl(A.page.getByText(/बँकेत/).filter({ visible: true }).first(), 0, { card: true })); } },
    { id: 'c7s4b', run: async (A, d) => { await A.clear(); await nav(A, 'me'); await appSection(A); await ok(A.scrollTo('बँक स्टेटमेंट जुळवणी')); await A.tap('बँक स्टेटमेंट जुळवणी', 1500);
        await hlAll(A, d, ['बँक स्टेटमेंट CSV', 'बँक स्टेटमेंट लोड करा'], { card: true }); } },
  ] },

  // ---------- QC inspector ----------
  { id: 'qc', setup: [A => A.loginAs('Vijay Shinde'), tidy, A => A.top()], scenes: [
    { id: 'c8s10', run: async (A) => { await ok(A.hl('फोटोची अचानक तपासणी', 0, { card: true })); } },
    { id: 'c7s6', run: async (A, d) => { await A.clear(); await start(A); await hlAll(A, d, ['यासाठी तुम्हाला', 'तुमचे काम'], { card: true }); } },
    { id: 'c7s7', run: async (A, d) => { await A.clear(); await A.spread([A.bt('मार्ग'), A.bt('मार्गदर्शन ऐका')], d, (l, ms) => A.hl(l, ms, { pad: 6 })); } },
    { id: 'c7s8', run: async (A) => { await A.clear(); await ok(back(A)); await A.top(); await ok(A.hl(plan(A), 0, { card: true })); } },
  ] },

  // ---------- admin ----------
  { id: 'admin', setup: [A => A.loginAs('Sunita Patil'), tidy, A => A.top()], scenes: [
    { id: 'c8s1', run: async (A) => { await ok(A.hl('पुरवठादाराने ऑर्डरला उत्तर दिले नाही', 0, { card: true })); } },
    { id: 'c10s5', run: async (A, d) => { await A.clear(); await hlAll(A, d, ['तंत्रज्ञाचे पैसे मंजूर करा', 'कामातील अडथळा सोडवा'], { card: true }); } },
  ] },

  // ---------- supplier ----------
  { id: 'sup', setup: [A => A.loginAs('Kaveri Lift Supply'), tidy, A => A.top()], scenes: [
    { id: 'c8s2', run: async (A, d) => { await start(A); await ok(A.hl('खरेदी आदेश तपासा', A.remain(d) * 450, { card: true })); await A.clear();
        await A.spread([A.btn(/हो, मान्य आहे/), A.btn(/नाही, देऊ शकत नाही/)], d, (l, ms) => A.hl(l, ms, { pad: 6 })); } },
  ] },

  // ---------- technician ----------
  { id: 'tech', setup: [A => A.loginAs('Ganesh Kale'), tidy, A => A.top()], scenes: [
    { id: 'c8s4', run: async (A, d) => { await nav(A, 'stock'); await ok(A.hl('स्टोअर, प्रत्येक व्हॅन', A.remain(d) * 450, { card: true })); await A.clear();
        await nav(A, 'damage'); await ok(A.hl('तुटलेले किंवा कमी साहित्य', 0, { card: true })); } },
    { id: 'c8s5', run: async (A) => { await A.clear(); await nav(A, 'home'); await ok(A.scrollTo('माझा दिवस')); await ok(A.hl('माझा दिवस', 0, { card: true })); } },
    { id: 'c8s6', run: async (A, d) => { await A.clear(); await nav(A, 'steps'); await ok(A.tap('AIEC-P002', 1500));
        const first = await steps(A, /^✅ [1-8]\. /).all(); await A.spread(first, d, (l, ms) => A.hl(l, ms, { pad: 3 })); } },
    { id: 'c8s7', run: async (A, d) => { await A.clear(); const last = await steps(A, /^✅ (9|1[0-2])\. /).all(); await A.spread(last, d, (l, ms) => A.hl(l, ms, { pad: 3 })); } },
    { id: 'c8s8', run: async (A, d) => { await A.clear(); await A.top(); await hlAll(A, d, ['14 दिवसांच्या लक्ष्यातील', 'पायऱ्या नमुना आहेत'], { card: true }); } },
    { id: 'c11s1', run: async (A, d) => { await A.clear(); await nav(A, 'home'); await A.top(); await A.spread([A.page.locator('header.top button').filter({ hasText: '🔊' }).first(), A.page.locator('header.top button').filter({ hasText: '❓' }).first()], d, (l, ms) => A.hl(l, ms, { pad: 5 })); } },
    { id: 'c11s2', run: async (A, d) => { await A.clear(); await nav(A, 'me'); await hlAll(A, d, ['प्रशिक्षण', 'बिघाड मार्गदर्शक', 'मदत विचारा'], { pad: 5 }); } },
    { id: 'c11s3', run: async (A) => { await A.clear(); await nav(A, 'home'); await A.top(); await ok(A.hlSel('#sosBtn', 0, 8)); } },
  ] },
];
