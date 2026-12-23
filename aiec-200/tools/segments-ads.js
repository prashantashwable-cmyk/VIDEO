// Screen scenes for the six role ads (script/ads.json), used by record.js with SEGMENTS=this file.
// Segments are grouped by who is signed in; the assembler puts the scenes back in script order.
// Only screens that are really built are used: Admin and Surveyor demos, the joining flows, and sign-in.
const path = require('path');
const DOC = path.resolve(__dirname, '../assets/doc-sample.jpg');   // a plain test document for upload slots
const ok = p => p.catch(e => console.log('  skip:', e.message.split('\n')[0]));
const mr = A => A.page.evaluate(() => localStorage.setItem('aiec.language', 'mr'));
const reload = (A, p, after) => A.reload(p, after);
const tapNav = (A, href) => A.tap(A.navLink(href), 1300);
const upload = async (A, i = 0) => { const [fc] = await Promise.all([A.page.waitForEvent('filechooser'),
  A.page.getByRole('button', { name: 'अपलोड करा' }).nth(i).click()]); await fc.setFiles(DOC); await A.sleep(1200); };
const fill = async (A, i, text) => { const l = A.page.locator('input:visible, textarea:visible').nth(i); await A.tap(l, 150); await l.fill(''); await l.pressSequentially(text, { delay: 45 }); };
const next = A => A.tap(A.btn('पुढे'), 900);
const demoCard = (A, re) => A.hl(A.page.getByText(re).filter({ visible: true }).first(), 0, { card: true });
// technician joining form filled to the step a scene needs (setup or on camera)
const techStep1 = async A => { await fill(A, 0, 'Sachin Jadhav'); await fill(A, 1, '9822000123'); await fill(A, 2, 'पुणे'); await fill(A, 3, '6'); };

module.exports = () => [
  // ---------- b0 brand film ----------
  { id: 'b0a', start: '/login', setup: [mr], scenes: [
    { id: 'b0s1', run: async (A, d) => { await reload(A, '/', 300); await ok(A.hl('प्रत्येक मजला, आमची जबाबदारी.', 0, { pad: 10 })); } },
    { id: 'b0s2', run: async (A, d) => { await A.clear(); await A.go('/onboarding/role', 900);
        await A.spread(['सर्वेक्षक', 'तंत्रज्ञ', 'पुरवठादार', 'ग्राहक', 'प्रशासक'], d, (t, ms) => A.hl(A.page.getByText(t, { exact: true }).first(), ms, { card: true })); } },
  ] },
  { id: 'b0b', setup: [A => A.demoAs('admin'), A => A.go('/admin/map')], scenes: [
    { id: 'b0s3', run: async (A, d) => { await A.sleep(300); await ok(A.hl('कामावर', 1800, { card: true })); await A.clear();
        await ok(A.hl(A.page.locator('.leaflet-container').first(), 0, { pad: 2 })); } },
    { id: 'b0s4', run: async (A, d) => { await A.clear(); await A.go('/admin/tracking/technician/u-tech-1', 1200); await ok(A.scrollTo('बसवणुकीचे टप्पे', 'start'));
        await ok(A.hl(/सुरक्षा गिअरची चाचणी/, 0, { card: true })); } },
    { id: 'b0s5', run: async (A, d) => { await A.clear(); await A.go('/admin/quotes/q-1/preview', 1200); await ok(A.hl('एकूण किंमत', 0, { card: true })); } },
  ] },

  // ---------- a1 customer / builder ----------
  { id: 'a1', setup: [A => A.demoAs('admin'), A => A.go('/admin/quotes/compare')], scenes: [
    { id: 'a1s1', run: async (A, d) => { await A.sleep(300); await ok(A.hl('पॅकेज तुलना', 0, { card: true })); } },
    { id: 'a1s2', run: async (A, d) => { await A.clear(); await ok(A.select(A.page.locator('main select').first(), 15, 600));
        await ok(A.tap(A.btn('तुलना तयार करा'), 1500));
        await A.spread(['बेसिक', 'प्रीमियम', 'लक्झरी'], d, (t, ms) => A.hl(A.page.getByText(t, { exact: true }).filter({ visible: true }).last(), ms, { card: true })); } },
    { id: 'a1s3', run: async (A, d) => { await A.clear(); await ok(A.hl(/ARD/, 0, { card: true })); } },
    { id: 'a1s4', run: async (A, d) => { await A.clear(); await A.go('/admin/tracking/technician/u-tech-1', 1200); await ok(A.scrollTo('बसवणुकीचे टप्पे', 'start'));
        await A.spread([/आणि मोजले/, /सुरक्षा गिअरची चाचणी/], d, (t, ms) => A.hl(t, ms, { card: true })); } },
    { id: 'a1s5', run: async (A, d) => { await A.clear(); await A.go('/admin/quotes/q-1/preview', 1200);
        await A.spread(['एकूण किंमत', 'कोटेशन स्वीकारा'], d, (t, ms) => A.hl(t, ms, { card: true })); } },
  ] },

  // ---------- a2 surveyor ----------
  { id: 'a2', setup: [A => A.demoAs('surveyor'), A => A.go('/surveyor')], scenes: [
    { id: 'a2s1', run: async (A, d) => { await A.sleep(300); await ok(A.hl(/नमस्कार/, 1800, { card: true })); await A.clear(); await ok(A.hl('आजचा पाठपुरावा', 0, { card: true })); } },
    { id: 'a2s2', run: async (A, d) => { await A.clear(); await ok(A.tap('नवीन लीड नोंदवा', 1300));
        await A.spread([A.page.locator('.leaflet-container').first(), 'साइटचे फोटो'], d, (t, ms) => A.hl(t, ms, { card: true, pad: 4 })); } },
    { id: 'a2s3', run: async (A, d) => { await A.clear(); await A.go('/surveyor/capture/confirm', 1200); await ok(A.scrollTo('यातून तुम्ही काय कमवू शकता', 'start'));
        await A.spread(['हा लीड नोंदवण्यासाठी', 'हे विक्रीत बदलल्यास'], d, (t, ms) => A.hl(t, ms, { card: true })); } },
    { id: 'a2s4', run: async (A, d) => { await A.clear(); await tapNav(A, '/surveyor/earnings'); await ok(A.hl('या कालावधीतील एकूण', 1800, { card: true }));
        await A.clear(); await ok(A.hl('पुढील पेमेंट', 1500, { card: true })); await A.clear(); await tapNav(A, '/surveyor/route'); await ok(A.hl(A.page.locator('.leaflet-container').first(), 0, { pad: 2 })); } },
  ] },
  { id: 'a2b', start: '/login', setup: [mr, A => reload(A, '/login')], scenes: [
    { id: 'a2s5', run: async (A, d) => { await A.sleep(300); await ok(A.tap(A.page.locator('button', { hasText: 'डेमो' }).first(), 1000)); await ok(demoCard(A, /^सर्वेक्षक$/)); } },
  ] },

  // ---------- a3 technician (joining flow, public) ----------
  { id: 'a3', start: '/login', setup: [mr, A => reload(A, '/onboarding/technician')], scenes: [
    { id: 'a3s1', run: async (A, d) => { await A.sleep(300); await ok(A.hl('तंत्रज्ञ म्हणून सामील व्हा', 1600, { card: true })); await A.clear(); await techStep1(A); } },
    { id: 'a3s2', run: async (A, d) => { await A.clear(); await next(A);
        for (const s of ['यांत्रिक', 'विद्युत', 'MRL / गिअरलेस']) await ok(A.tap(A.page.getByRole('switch', { name: s }), 600));
        await ok(A.hl(/प्रमाणपत्राशिवाय/, 0, { card: true })); } },
    { id: 'a3s3', run: async (A, d) => { await A.clear(); await next(A); await ok(upload(A, 0));
        await ok(A.page.locator('input[type=date]:visible').first().fill('2027-08-31')); await ok(A.hl(/महिनाभर आधी/, 0, { card: true })); } },
    { id: 'a3s4', run: async (A, d) => { await A.clear(); await next(A); await A.sleep(300);
        const rows = await A.page.locator('[role=checkbox]:visible, input[type=checkbox]:visible').count();
        for (let i = 0; i < Math.min(rows, 5); i++) await ok(A.tap(A.page.locator('[role=checkbox]:visible, input[type=checkbox]:visible').nth(i), 350));
        if (!rows) for (const t of [/वीज वेगळी/, /हार्नेस/, /खरे फोटो/]) await ok(A.tap(t, 400)); } },
  ] },
  { id: 'a3b', start: '/login', setup: [mr, A => reload(A, '/onboarding/role')], scenes: [
    { id: 'a3s5', run: async (A, d) => { await A.sleep(300); await ok(A.tap(A.page.getByText('तंत्रज्ञ', { exact: true }).first(), 700)); await ok(demoCard(A, /^तंत्रज्ञ$/)); } },
  ] },

  // ---------- a4 supplier ----------
  { id: 'a4a', setup: [A => A.demoAs('admin'), A => A.go('/admin/analytics/suppliers')], scenes: [
    { id: 'a4s1', run: async (A, d) => { await A.sleep(300); await ok(A.hl('Vertex Elevator Components Pvt Ltd', 1800, { card: true })); await A.clear();
        await ok(A.tap('वजन समायोजित करा', 900)); await A.spread(['वेळेवर वितरण', 'गुणवत्ता'], d, (t, ms) => A.hl(A.page.getByText(t, { exact: true }).first(), ms, { card: false, pad: 8 })); } },
  ] },
  { id: 'a4b', start: '/login', setup: [mr, A => reload(A, '/onboarding/supplier')], scenes: [
    { id: 'a4s2', run: async (A, d) => { await A.sleep(300); await fill(A, 0, 'Sahyadri Lift Parts Pvt Ltd'); await fill(A, 1, '27ABCDE1234F1Z5');
        await ok(A.tap(A.btn('GSTIN पडताळा'), 2200)); await ok(A.hl(/GSTIN पडताळले/, 0, { card: false, pad: 8 })); } },
    { id: 'a4s3', run: async (A, d) => { await A.clear();
        const box = A.page.locator('textarea:visible'); if (await box.count()) { await A.tap(box.first(), 150); await box.first().fill('Plot 14, MIDC Bhosari'); }
        const ins = A.page.locator('input:visible'); const n = await ins.count();
        const vals = ['पुणे', '411026', 'Anil Deshmukh', 'संचालक']; for (let i = 0; i < 4 && 2 + i < n; i++) { await ins.nth(2 + i).fill(vals[i]); await A.sleep(150); }
        await next(A); await ok(A.hl('तुमचा कॅटलॉग सुरू करा', 2200, { card: true })); await A.clear();
        await next(A); await ok(A.hl(/वितरणाच्या टप्प्यांवर/, 0, { card: true })); } },
    { id: 'a4s4', run: async (A, d) => { await A.clear();
        const f = A.page.locator('input:visible, textarea:visible'); const bank = ['Sahyadri Lift Parts Pvt Ltd', '123456789012', 'SBIN0001234'];
        for (let i = 0; i < 3; i++) { await ok(A.tap(f.nth(i), 120)); await f.nth(i).fill(bank[i]); }
        await ok(upload(A, 0)); await ok(next(A)); await A.sleep(200);
        await ok(A.hl(/वितरण तारखा पाळल्या/, 0, { card: true })); } },
  ] },
  { id: 'a4c', start: '/login', setup: [mr, A => reload(A, '/onboarding/role')], scenes: [
    { id: 'a4s5', run: async (A, d) => { await A.sleep(300); await ok(A.tap(A.page.getByText('पुरवठादार', { exact: true }).first(), 700)); await ok(demoCard(A, /^पुरवठादार$/)); } },
  ] },

  // ---------- a5 office / admin ----------
  { id: 'a5', setup: [A => A.demoAs('admin'), A => A.go('/admin')], scenes: [
    { id: 'a5s1', run: async (A, d) => { await A.sleep(300); await A.spread(['लीड', 'थकीत पैसे', 'चालू बसवणुका'], d, (t, ms) => A.hl(A.page.getByText(t, { exact: true }).first(), ms, { card: true })); } },
    { id: 'a5s2', run: async (A, d) => { await A.clear(); await tapNav(A, '/admin/map'); await ok(A.hl('सिग्नल गेला', 1600, { card: true })); await A.clear();
        await ok(A.hl(A.page.locator('.leaflet-container').first(), 0, { pad: 2 })); } },
    { id: 'a5s3', run: async (A, d) => { await A.clear(); await tapNav(A, '/admin/alerts'); await ok(A.hl(/नेहमी तीव्रतेनुसार/, 1500, { card: false, pad: 6 })); await A.clear();
        await ok(A.hl(/सुरक्षा-टप्पा अडला/, 0, { card: true })); } },
    { id: 'a5s4', run: async (A, d) => { await A.clear(); await A.go('/admin/quotes/q-1/cost', 1200); await ok(A.hl('तपशीलवार खर्च', 1800, { card: true })); await A.clear();
        await ok(A.scrollTo('मार्जिन', 'center')); await ok(A.hl(/हे नेहमी सेल्सला/, 0, { card: true })); } },
  ] },
  { id: 'a5b', start: '/login', setup: [mr, A => reload(A, '/login')], scenes: [
    { id: 'a5s5', run: async (A, d) => { await A.sleep(300); await ok(A.tap(A.page.locator('button', { hasText: 'डेमो' }).first(), 1000)); await ok(demoCard(A, /^प्रशासक$/)); } },
  ] },
];
