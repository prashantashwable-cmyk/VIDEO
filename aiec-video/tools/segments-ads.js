// Scenes for the role ads (script/ads-roles.json), used by record.js with SEGMENTS=this file.
// Each ad: one take as that role in Practice mode (benefit scenes), one take from the start screen (call to action).
const tidy = A => A.optional(/नको, धन्यवाद/);
const nav = (A, v) => A.tap(A.page.locator(`nav.nav button[data-v="${v}"]`), 1300);
const ok = p => p.catch(() => {});
const joinCta = (sid, role) => ({ id: `${sid.slice(0, 2)}b`, scenes: [{ id: sid, run: async (A, d) => {
  await A.sleep(400); await A.tap('आमच्यासोबत जोडा', 1300); await ok(A.hl(A.page.locator('button').filter({ hasText: role }).first(), 0, { pad: 6 })); } }] });

module.exports = (APP, HELPERS) => [
  // a1 — customer / builder
  { id: 'a1', setup: [A => A.loginAs('Mrs. Kale'), A => A.top()], scenes: [
    { id: 'a1s1', run: async (A) => { await A.sleep(500); await ok(A.hl('AIEC-P002', 0, { card: true })); } },
    { id: 'a1s2', run: async (A, d) => { await A.spread(['पुढे: तुम्ही', 'नकाशावर तुमची लिफ्ट'], d, (t, ms) => A.hl(t, ms, { card: true })); } },
    { id: 'a1s3', run: async (A, d) => { await A.clear(); await nav(A, 'mypay'); await ok(A.hl('आत्ता काही भरायचे नाही', 2600, { card: true }));
        await A.clear(); await nav(A, 'docs'); await ok(A.hl('कोटेशन', 0, { card: true })); } },
    { id: 'a1s4', run: async (A, d) => { await A.clear(); await nav(A, 'home'); await A.top();
        await A.spread(['ही लिफ्ट वापरू नका', 'समस्या कळवा'], d, (t, ms) => A.hl(t, ms, { card: true })); } },
  ] },
  { id: 'a1b', scenes: [{ id: 'a1s5', run: async (A, d) => { await A.sleep(400); await A.tap('ग्राहक किंवा बिल्डर', 1300);
      await ok(A.hl('4 प्रश्नांत अंदाजे किंमत', 2400, { card: true })); await A.clear(); await ok(A.tap('4 प्रश्नांत अंदाजे किंमत', 1200)); } }] },

  // a2 — technician
  { id: 'a2', setup: [A => A.loginAs('Ganesh Kale'), tidy, A => A.top()], scenes: [
    { id: 'a2s1', run: async (A) => { await A.sleep(400); await ok(A.hl('नमस्कार, Ganesh Kale', 0, { card: true })); } },
    { id: 'a2s2', run: async (A) => { await A.clear(); await nav(A, 'steps'); await ok(A.hl('12 पैकी 12', 0, { card: true })); } },
    { id: 'a2s3', run: async (A) => { await A.clear(); await nav(A, 'mywork'); await ok(A.hl('दर आठवड्याला मोजलेले', 2500, { card: true })); await A.clear(); await ok(A.hl('कामे मोजली', 0, { card: true })); } },
    { id: 'a2s4', run: async (A, d) => { await A.clear(); await nav(A, 'home'); await ok(A.scrollTo('माझा स्तर'));
        await ok(A.hl('माझा स्तर', A.remain(d) * 500, { card: true })); await A.clear(); await ok(A.hlSel('#sosBtn', 0, 8)); } },
  ] },
  joinCta('a2s5', 'तंत्रज्ञ / बसवणारे'),

  // a3 — licensed partner company
  { id: 'a3', setup: [A => A.loginAs('Om Elevator Services'), tidy, A => A.top()], scenes: [
    { id: 'a3s1', run: async (A) => { await A.sleep(400); await ok(A.hl('नमस्कार, Om Elevator Services', 0, { card: true })); } },
    { id: 'a3s2', run: async (A) => { await A.clear(); await ok(A.hl('आजचे नियोजन', 0, { card: true })); } },
    { id: 'a3s3', run: async (A, d) => { await A.clear(); await A.spread(['परवान्याचे नूतनीकरण', 'कामाची सुरुवात'], d, (t, ms) => A.hl(t, ms, { card: true })); } },
    { id: 'a3s4', run: async (A, d) => { await A.clear(); await nav(A, 'projects'); await A.scrollBy(240, 1500); await A.scrollBy(-240, 1200); } },
  ] },
  joinCta('a3s5', 'परवानाधारक भागीदार कंपनी'),

  // a4 — field worker
  { id: 'a4', setup: [A => A.loginAs('Ramesh Jadhav'), tidy, A => A.top()], scenes: [
    { id: 'a4s1', run: async (A) => { await A.sleep(400); await ok(A.hl('माझी शिफ्ट सुरू करा', 0, { card: true })); } },
    { id: 'a4s2', run: async (A, d) => { await A.clear(); await ok(A.hl('गाडी चालवताना फोन', 2600, { card: true })); await A.clear();
        await ok(A.tap('नवीन साइट जोडा', 1400)); await ok(A.hl('सुरक्षित', 0, { card: true })); } },
    { id: 'a4s3', run: async (A) => { await A.clear(); await ok(A.tap(A.bt('←'), 1100)); await nav(A, 'projects'); await A.scrollBy(260, 1600); } },
    { id: 'a4s4', run: async (A, d) => { await A.clear(); await nav(A, 'home');
        await A.spread(['आजचे नियोजन', 'नकाशावर माझे काम', 'या महिन्यातील माझे गुण'], d, (t, ms) => A.hl(t, ms, { card: true })); } },
  ] },
  joinCta('a4s5', 'फील्ड (साइट शोधणे)'),

  // a5 — sales
  { id: 'a5', setup: [A => A.loginAs('Priya Kulkarni'), tidy, A => A.top()], scenes: [
    { id: 'a5s1', run: async (A) => { await A.sleep(400); await ok(A.hl('आता लक्ष द्या', 0, { card: true })); } },
    { id: 'a5s2', run: async (A) => { await A.clear(); await nav(A, 'callnext'); await ok(A.hl('पुढचा फोन', 0, { card: true })); } },
    { id: 'a5s3', run: async (A, d) => { await A.clear(); await nav(A, 'projects'); await ok(A.hl(A.page.locator('button').filter({ hasText: /^📍/ }).first(), 2200, { pad: 4 }));
        await A.clear(); await A.scrollBy(300, 1800); await A.scrollBy(300, 1800); } },
    { id: 'a5s4', run: async (A) => { await A.clear(); await nav(A, 'home'); await ok(A.hl('ग्राहकाचे पेमेंट नोंदवा', 0, { card: true })); } },
  ] },
  joinCta('a5s5', 'विक्री'),

  // a6 — QC inspector
  { id: 'a6', setup: [A => A.loginAs('Vijay Shinde'), tidy, A => A.top()], scenes: [
    { id: 'a6s1', run: async (A) => { await A.sleep(400); await ok(A.hl('नमस्कार, Vijay Shinde', 0, { card: true })); } },
    { id: 'a6s2', run: async (A, d) => { await A.clear(); await A.spread(['फोटोची अचानक तपासणी', 'समस्या कोण दुरुस्त करेल'], d, (t, ms) => A.hl(t, ms, { card: true })); } },
    { id: 'a6s3', run: async (A, d) => { await A.clear(); await A.spread(['या महिन्यातील तपासण्या', 'पैसे मिळणारे काम'], d, (t, ms) => A.hl(t, ms, { card: true })); } },
    { id: 'a6s4', run: async (A, d) => { await A.clear(); await ok(A.scrollTo('माझा स्तर')); await ok(A.hl('माझा स्तर', 0, { card: true })); } },
  ] },
  joinCta('a6s5', 'QC निरीक्षक'),

  // a7 — supplier
  { id: 'a7', setup: [A => A.loginAs('Kaveri Lift Supply'), tidy, A => A.top()], scenes: [
    { id: 'a7s1', run: async (A) => { await A.sleep(400); await ok(A.hl('नमस्कार, Kaveri Lift Supply', 0, { card: true })); } },
    { id: 'a7s2', run: async (A) => { await A.clear(); await ok(A.scrollTo('खरेदी आदेश स्वीकारा')); await ok(A.hl('खरेदी आदेश स्वीकारा', 0, { card: true })); } },
    { id: 'a7s3', run: async (A) => { await A.clear(); await ok(A.scrollTo('नकाशावर माझे काम', 'start')); await A.scrollBy(-80, 600); await ok(A.hl('नकाशावर माझे काम', 0, { card: true })); } },
    { id: 'a7s4', run: async (A) => { await A.clear(); await nav(A, 'projects'); await ok(A.hl('AIEC-P005', 0, { card: true })); } },
  ] },
  joinCta('a7s5', 'पुरवठादार (साहित्य)'),
];
