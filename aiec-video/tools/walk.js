// Task walker: does a role's real tasks in Practice mode, step by step, and logs every step's on-screen instruction.
// Usage: node walk.js <practiceName> <outDir> [maxTasks=8] [record=0] [durations.json]
//  record=0: log only (walk.json).  record=1: full-screen 1080x1920 screencast too, holding each step for its narration.
// Photos use Chrome's fake camera (Practice data only); GPS is set to Pune. Nothing real is sent from Practice mode.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const APP = 'https://prashantashwable-cmyk.github.io/UNLIT-GPT-HTML/AIEC-Elevator-OS.html';
const [who, outDir, maxArg, recArg, durPath] = process.argv.slice(2);
const MAX = +(maxArg || 8), REC = recArg === '1';
// GPS: Pune by default; GEO=lat,lng puts the phone at a practice site (e.g. Sai Hospital, Hadapsar for the technician's check-in)
const GEO = process.env.GEO ? (([a, b]) => ({ latitude: +a, longitude: +b }))(process.env.GEO.split(',')) : { latitude: 18.5204, longitude: 73.8567 };
const DUR = durPath && fs.existsSync(durPath) ? JSON.parse(fs.readFileSync(durPath, 'utf8')) : {};
fs.mkdirSync(path.join(outDir, 'frames'), { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
// RESUME=1: a long relay goes on from its last checkpoint (the machine restarted): the Practice data, the recording so far
// and what was already shown are saved after every logged task and every person's turn
const CK = path.join(outDir, 'ckpt.json'), KVF = path.join(outDir, 'kv.json');
const RES = process.env.RESUME && fs.existsSync(CK) && fs.existsSync(KVF) ? JSON.parse(fs.readFileSync(CK, 'utf8')) : null;
const writeAtomic = (f, s) => { fs.writeFileSync(f + '.tmp', s); fs.renameSync(f + '.tmp', f); };
const norm = s => (s || '').replace(/\s+/g, ' ').trim();
// an installation stage opened straight from the plan ("12 पैकी टप्पा 6") is the same task type as "इन्स्टॉलेशनच्या पायऱ्या करा"
const tkeyOf = t => (/पैकी टप्पा/.test(t) ? 'इन्स्टॉलेशनच्या पायऱ्या करा' : t).replace(/AIEC-P\d+|\b(Mr|Mrs|Ms)\.\s*\S+/g, ' ').replace(/[^\u0900-\u097FA-Za-z ]/g, ' ').replace(/माझी|माझे|माझ्यासाठी/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50);
const keyOf = s => norm(s).replace(/[0-9०-९]+/g, '#').slice(0, 120);

const UTIL = /मार्गदर्शन ऐका|पुन्हा|^AIEC-P\d+$|प्रकल्प उघडा|^🎤|^←|पुढे|फोटो घ्या|पुन्हा घ्या|आणखी घ्या|हा फोटो वापरा|^🔊|^❓|^🆘|^🚪|^📤|^म$|^EN$|^हि$|SOS\s*दाबा$|सर्व माहिती ऐका|^✕|^✖/;
const BAD = /❌|⛔|करता येत नाही|गहाळ|खराब|अडचण|नाकार|नाही,|रद्द|थांबवा|बंद करा|हटवा|काढून टाका|असुरक्षित|वाद नोंदवा|धोका|घटना|समस्या कळवा|होल्ड/;

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await browser.newContext({ viewport: REC ? { width: 1080, height: 1920 } : { width: 430, height: 932 }, locale: 'mr-IN',
    permissions: ['camera', 'geolocation', 'microphone'], geolocation: GEO });
  if (REC) await ctx.addInitScript(() => { const add = () => { if (document.getElementById('__z')) return; const st = document.createElement('style'); st.id = '__z';
    st.textContent = 'html{zoom:2.25 !important}'; (document.head || document.documentElement).appendChild(st); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add(); });
  const page = await ctx.newPage(); page.setDefaultTimeout(4000);
  page.on('dialog', d => d.accept().catch(() => {}));
  await page.goto(APP, { waitUntil: 'networkidle', timeout: 60000 });
  await page.getByText('सराव मोड').first().waitFor({ timeout: 20000 }); await sleep(900);
  // INITKV=kv.json: start from saved Practice data (e.g. where the part-2 relay ended, plus the part-3 situations)
  const INITKV = !RES && process.env.INITKV;
  if (RES || INITKV) {   // put the saved Practice data back, then open Practice mode as usual: it is not seeded again
    const kv = JSON.parse(fs.readFileSync(RES ? KVF : INITKV, 'utf8'));
    // the settings come back with the start screen's mode, so Practice mode is opened the usual way
    await page.evaluate(async kv => { for (const [k, v] of kv) await KV.set(k, k === 'settings' && v ? Object.assign({}, v, { mode: 'real' }) : v); }, kv);
    await page.reload({ waitUntil: 'networkidle', timeout: 60000 });
    await page.getByText('सराव मोड').first().waitFor({ timeout: 20000 }); await sleep(900);
    console.log(RES ? `resumed: round ${RES.r + 1}, person ${RES.k + 1}, ${RES.n} tasks so far, ${kv.length} saved keys` : `started from ${INITKV}: ${kv.length} saved keys`); }
  await page.getByText('सराव मोड').first().click(); await sleep(900);
  // relay: who="A|B|C" signs in as each person in turn (Practice data is seeded once, so every step one person does
  // moves the project on for the next); ROUNDS=n repeats the circle
  const people = who.split('|').map(x => x.trim()).filter(Boolean);
  const logout = async () => { await page.locator('[data-a=logoutAsk]').click({ timeout: 3000 }).catch(() => {}); await sleep(600);
    await page.locator('[data-a=logoutGo]').click({ timeout: 3000 }).catch(() => {}); await sleep(1500); };
  const atLogin = () => page.getByText('तुम्ही कोण?').first().isVisible().catch(() => false);
  const login = async name => {
    for (let k = 0; k < 3 && !(await atLogin()); k++) {   // still inside the app (a sheet open, a page left half-way): close it and log out again
      await page.keyboard.press('Escape').catch(() => {}); await page.locator('[data-a=closeSheet]:visible').first().click({ timeout: 800 }).catch(() => {});
      await page.locator('nav.nav button[data-v="home"]').click({ timeout: 1500 }).catch(() => {}); await sleep(600); await logout(); }
    const q = page.locator('input[type=search]:visible, input[placeholder*="शोधा"]:visible').first();
    if (await q.count()) { await q.fill(name).catch(() => {}); await sleep(500); }   // the list is long: search narrows it to this person
    await page.getByText(name).first().click(); await sleep(700);
    for (let i = 0; i < 4; i++) await page.getByRole('button', { name: '1', exact: true }).click();
    await sleep(1300);
    for (const n of [/मला मान्य आहे/, /वगळा/, /समजले/, /नको, धन्यवाद/]) await page.getByRole('button', { name: n }).first().click({ timeout: 900 }).catch(() => {}); };
  let loggedAs = people[RES ? Math.min(RES.k, people.length - 1) : 0]; await login(loggedAs);
  // privacy: show the owner's personal name as HEAD QUARTER (read from the app, never stored)
  await page.evaluate(() => { const fix = () => { try { const me = App.me; if (!me || me.role !== 'owner') return;
    const real = me.realName || (typeof APP_OWNER !== 'undefined' ? APP_OWNER : ''); if (!real || 'HEAD QUARTER'.includes(real) || real.length < 3) return;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.nodeValue.includes(real)) n.nodeValue = n.nodeValue.split(real).join('HEAD QUARTER'); } catch (e) {} };
    new MutationObserver(fix).observe(document.body, { childList: true, subtree: true, characterData: true }); fix(); });

  // recording
  const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(outDir, f), 'utf8')); } catch (e) { return d; } };
  const frames = RES ? readJ('frames.json', []) : [], marks = [], focus = RES ? readJ('focus.json', []) : [];
  let cdp = null;
  if (REC) {
    cdp = await ctx.newCDPSession(page);
    cdp.on('Page.screencastFrame', async f => { const file = `f${String(frames.length).padStart(5, '0')}.jpg`;
      fs.writeFileSync(path.join(outDir, 'frames', file), Buffer.from(f.data, 'base64')); frames.push({ file, t: f.metadata.timestamp });
      cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 1080, maxHeight: 1920 });
  }
  const mainText = () => page.evaluate(() => (document.querySelector('main') || document.body).innerText.replace(/\s+/g, ' ').trim()).catch(() => '');
  const stepNo = async () => { const m = /पायरी (\d+) \/ (\d+)/.exec(await mainText()); return m ? [+m[1], +m[2]] : null; };
  const vis = async loc => (await loc.count()) && (await loc.first().isVisible().catch(() => false));
  const click = async (loc, wait = 900) => { try { await loc.first().scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {});
      if (REC) { const b = await loc.first().boundingBox().catch(() => null); if (b) focus.push({ t: Date.now() / 1000, top: b.y, h: b.height }); // caption avoids it
        await loc.first().evaluate(e => { e.style.transition = 'box-shadow .15s'; e.style.boxShadow = '0 0 0 4px #c9a227, 0 0 0 9px rgba(201,162,39,.35)';
        setTimeout(() => { e.style.boxShadow = ''; }, 900); }).catch(() => {}); await sleep(450); }
      await loc.first().click({ timeout: 3000 }); await sleep(wait); return true; } catch (e) { if (process.env.DEBUG) console.log('click failed:', e.message.split('\n').slice(0, 14).join(' | ')); return false; } };
  // narration time estimate (SYSPIN Marathi speaks ~11 characters a second); only Devanagari, digits and kept acronyms are spoken
  const spoken = t => norm((t || '').replace(/[^\u0900-\u097F0-9A-Z,.!? ]/g, ' ')).length;
  const say = t => spoken(t) / 11;
  const ACT = { count: 'अधिक चिन्ह दाबून संख्या लिहा.', answers: 'प्रत्येक प्रश्नाचे उत्तर निवडा.', signpad: 'येथे सही करा दाबा, चौकटीत बोटाने सही करा, आणि झाले दाबा.', photo: 'फोटो घ्या दाबा, फोटो काढा, आणि हा फोटो वापरा दाबा.', gps: 'माझे ठिकाण घ्या दाबा.', fill: 'माहिती भरा.',
    tickall: 'प्रत्येक वस्तूवर टिक करा.', renew: 'नवीन परवान्यावरची वैध तारीख निवडा, आणि जतन करा.', yesall: 'प्रत्येक तपासणीला होय किंवा नाही असे उत्तर द्या.' };
  const actSecs = acts => say(acts.map(a => (a.startsWith('preset:') ? 'ॲपने आधीच ' + a.slice(7) + ' निवडले आहे. बरोबर असेल तर तसेच ठेवा.' : '') || (a === 'signdone' ? 'तुमची सही जतन झाली. आता तिन्ही सह्यांवर हिरवी खूण आहे, आणि हस्तांतरण पूर्ण झाले.' : '') || (a.startsWith('sign:') ? a.slice(5) + ' दाबा. इतरांच्या सह्या झाल्या आहेत; आता तुमची सही बाकी आहे.' : '') || (a === 'stagedone' ? 'ही पायरी पूर्ण झाली, तिला हिरवी खूण आली. पुढची पायरी आता उघडली आहे. प्रत्येक पायरी अशीच: फोटो, टीप आणि निरीक्षकाचे मुद्दे.' : '') || ACT[a] || (a.startsWith('open:') ? a.slice(5) + ', ही आत्ताची पायरी उघडा. पूर्ण झालेल्या पायऱ्यांवर हिरवी खूण असते, पुढच्या पायऱ्या कुलूपबंद असतात.' : a.startsWith('choose:') ? a.slice(7) + ', हे निवडा.' : a.startsWith('finish:') ? 'शेवटी ' + a.slice(7) + ' दाबा.' : a.startsWith('confirm:') ? 'ॲप पुन्हा विचारते. ' + a.slice(8) + ' दाबा.' : '')).join(' '));

  // the instruction a viewer should hear for this step: the app's own words, without buttons/boilerplate
  const instruction = async () => page.evaluate(() => {
    const m = document.querySelector('main'); if (!m) return '';
    const skip = /मार्गदर्शन ऐका|^\W*तुमचे काम या फोनवर आपोआप जतन होते\.?$|^पायरी \d|^पुढे|^←/;   // only the footer line: a lesson can say "आपोआप जतन होते" too
    const out = []; const seen = new Set();
    for (const el of m.querySelectorAll('h1,h2,h3,p,li,.q,.hint,.note,label,legend,.big,b,strong')) {
      if (el.closest('button') || el.offsetParent === null) continue;
      const t = el.innerText.replace(/\s+/g, ' ').trim();
      const amt = /^₹[\d,.]+$/.test(t);   // an amount repeated under another label (the total, and the price "so far") is kept
      if (!t || t.length < 4 || t.length > 220 || skip.test(t) || (!amt && seen.has(t))) continue;
      if (!amt && [...seen].some(s => s.includes(t))) continue;
      seen.add(t); out.push(t); if (out.join(' ').length > 360) break;
    }
    return out.map(t => /[.!?।:]$/.test(t) ? t : t + '.').join(' ');
  });

  async function photo() { // take every photo a step asks for (one per camera button), with the fake camera
    const cams = page.locator('main button[data-a=cam]:visible'); const n = await cams.count(); let took = false;
    for (let i = 0; i < n && i < 8; i++) {
      const btn = page.locator('main button[data-a=cam]:visible').nth(i);
      const slot = await btn.evaluate(e => { const c = e.closest('div,section,li'); return c ? c.innerText : ''; }).catch(() => '');
      const m = /📷\s*(\d+)\s*\/\s*(\d+)/.exec(slot); if (m && +m[1] >= +m[2]) continue;
      const need = m ? Math.min(4, +m[2] - +m[1]) : 1;
      for (let k = 0; k < need; k++) {
        await click(page.locator('main button[data-a=cam]:visible').nth(i), 1600); await click(page.locator('[data-x=shot]'), 1400);
        if (await click(page.locator('button').filter({ hasText: 'हा फोटो वापरा' }), 1000)) took = true;
        else { await click(page.locator('#ov button').filter({ hasText: '✖' }), 500); break; } }
    }
    return took;
  }
  async function signPad() { // "✍️ येथे सही करा" opens a pad: draw a signature with the finger (mouse) and press "✅ झाले"
    const open = page.locator('main button:visible').filter({ hasText: 'येथे सही करा' }); if (!(await vis(open))) return false;
    await click(open, 1000); const pad = page.locator('canvas.sig:visible').first(); const b = await pad.boundingBox().catch(() => null); if (!b) return false;
    const strokes = [[0.12, 0.62, 0.30, 0.25, 0.42], [0.36, 0.55, 0.88, 0.18, 0.7]];   // [x0, y, x1, amplitude, waves]
    for (const [x0, y, x1, amp, w] of strokes) {
      const pts = Array.from({ length: 28 }, (_, i) => { const f = i / 27; return [b.x + b.width * (x0 + (x1 - x0) * f), b.y + b.height * (y - amp * Math.sin(f * Math.PI * 2 * w * 2) * (1 - f * 0.4))]; });
      await page.mouse.move(...pts[0]); await page.mouse.down(); for (const p of pts.slice(1)) { await page.mouse.move(...p); await sleep(REC ? 25 : 5); } await page.mouse.up(); }
    await sleep(500); return click(page.locator('button:visible').filter({ hasText: '✅ झाले' }), 900);
  }
  async function answerGroups() { // every unanswered question group on the step (tiles side by side): pick the sensible answer
    const picked = [];
    for (let k = 0; k < 10; k++) {
      const found = await page.evaluate(([badSrc, first]) => {
        const BAD = new RegExp(badSrc); document.querySelectorAll('[data-walkpick]').forEach(e => e.removeAttribute('data-walkpick'));
        const btns = [...document.querySelectorAll('main button[aria-pressed]')].filter(b => b.offsetParent !== null);
        const groups = new Map(); for (const b of btns) { const p = b.parentElement; if (!groups.has(p)) groups.set(p, []); groups.get(p).push(b); }
        // one question on the step (a quiz, a single choice) is choose()'s job: it knows the lessons and the good/bad options.
        // Several questions (some already answered by "yes to every check") are all answered here, the last one too
        if (first && [...groups.values()].filter(bs => bs.length >= 2).length < 2) return false;
        for (const bs of groups.values()) { if (bs.length < 2 || bs.some(b => b.getAttribute('aria-pressed') === 'true')) continue;
          const pick = bs.find(b => /✅|होय|हो\b|मंजूर|बरोबर|स्वीकार/.test(b.innerText) && !BAD.test(b.innerText)) || bs.find(b => !BAD.test(b.innerText));
          if (pick) { pick.setAttribute('data-walkpick', '1'); return (pick.innerText.split('\n').map(l => l.trim()).filter(l => /[\u0900-\u097FA-Za-z]/.test(l))[0]) || 'ok'; } }
        return false; }, [BAD.source, k === 0]).catch(() => false);
      if (!found || !(await click(page.locator('[data-walkpick="1"]'), 500))) break; picked.push(found);
    }
    // a counter (− 0 +) such as "how many floors": count up a few
    const plus = page.locator('main button:visible').filter({ hasText: /^\s*\+\s*$/ });
    if (await vis(plus) && await vis(page.locator('main button:visible').filter({ hasText: /^\s*[−-]\s*$/ }))) { for (let k = 0; k < 4; k++) await click(plus, 250); picked.push('#count'); }
    return picked;
  }
  async function fill() {
    let did = false, nSer = 0;
    if (process.env.DEBUG) console.log('inputs', JSON.stringify(await page.locator('main input, main textarea').evaluateAll(es => es.map(e => [e.tagName, e.type, e.dataset.f || e.id, e.offsetParent !== null, e.disabled, e.readOnly]))));
    for (const el of await page.locator('main input:visible, main textarea:visible').all()) {
      const ty = (await el.getAttribute('type')) || 'text'; if (['file', 'checkbox', 'radio', 'range', 'hidden'].includes(ty)) continue;
      const cur = await el.inputValue().catch(() => 'x');
      if (process.env.DEBUG && cur) console.log('skip filled', JSON.stringify([ty, await el.evaluate(e => (e.dataset.f || e.id || '')).catch(() => ''), cur]));
      const renew = ty === 'date' && /expir|valid|मुदत/i.test(await el.evaluate(e => (e.id || '') + ' ' + (e.labels && e.labels[0] ? e.labels[0].innerText : '')).catch(() => '')) && cur && (new Date(cur) - Date.now()) < 90 * 864e5;
      if (renew) { const d = new Date(); d.setFullYear(d.getFullYear() + 2); await el.fill(d.toISOString().slice(0, 10)).catch(() => {}); did = renewed = true; continue; }   // renewal: the new expiry date
      if (cur && !/^\s*\+?91\s*$/.test(cur)) continue;   // a bare "+91" prefix still needs the number
      // values the app checks against each other: the supplier's dispatch (serials, challan, seal) and what the technician
      // reads off the parts at the site. The technician types exactly what was sent, so nothing is reported as mismatched.
      const dk = (await el.getAttribute('data-k').catch(() => null)) || '';
      const known = /^(sn\.|serialMap\.)|^(challan|seal|sealSeen|vehicle)$/.test(dk) ? await page.evaluate(([dk, i]) => { try {
        const m = ((document.querySelector('header.top') || {}).innerText || '').match(/AIEC-P\d+/), P = m && S.projects[m[0]], id3 = m ? m[0].slice(-3) : '000';
        if (dk.startsWith('sn.')) return P && P.dispatch && P.dispatch.serialMap ? P.dispatch.serialMap[dk.slice(3)] || null : null;
        if (dk.startsWith('serialMap.')) return dk.slice(10).slice(2, 5).toUpperCase() + '-' + id3 + '-' + (100 + i);   // m_machine -> MAC-005-100
        if (dk === 'challan') return 'DC/' + id3 + '/26'; if (dk === 'seal') return 'SEAL-' + id3; if (dk === 'vehicle') return 'MH12 AB 1234';
        if (dk === 'sealSeen') return P && P.dispatch ? P.dispatch.seal || null : null;
        return null; } catch (e) { return null; } }, [dk, nSer++]).catch(() => null) : null;
      if (known) { if (process.env.DEBUG) console.log('fill known', JSON.stringify([dk, known])); await el.fill(known).catch(() => {}); did = true; continue; }
      // a sensible number for measured values: inside the stated range ("मान्य 45% ते 50%"), just above a minimum, below a maximum
      // the hint line right under the field ("किमान 1500 mm") comes first: the wider box can hold every field's hint
      const ctxt = await el.evaluate(e => { let n = e; for (let i = 0; i < 3 && n; i++, n = n.parentElement) { const sib = n.nextElementSibling; if (!sib) continue; if (sib.matches('input,textarea,select,.field') || sib.querySelector('input,textarea,select')) break; if (sib.innerText && sib.innerText.length < 80 && /\d/.test(sib.innerText)) return sib.innerText; }
        let c = e.parentElement; for (let i = 0; i < 3 && c && c.innerText.length < 40; i++) c = c.parentElement; return c ? c.innerText : ''; }).catch(() => '');
      // the field's OWN label and key (the surrounding box can hold the name and the mobile labels together)
      const own = await el.evaluate(e => [(e.labels && e.labels[0] ? e.labels[0].innerText : ''), e.getAttribute('aria-label') || '', e.placeholder || '', e.dataset.f || '', e.id || ''].join(' ')).catch(() => '');
      const phone = ty === 'tel' || (await el.getAttribute('inputmode')) === 'tel' || /phone|mobile|mob\b|tel|whats|मोबाइल|फोन नंबर|WhatsApp नंबर/i.test(own);
      const isNum = ty === 'number' || ['decimal', 'numeric'].includes(await el.getAttribute('inputmode'));
      if (isNum && !phone && /वाढवा|कमी करा|सवलत|ऐच्छिक/.test(own + ' ' + ctxt.slice(0, 80))) continue;   // optional adjustments and discounts stay as the app proposes
      let num = '1000'; const rg = /(\d+(?:\.\d+)?)\s*%?\s*(?:ते|-|–)\s*(\d+(?:\.\d+)?)/.exec(ctxt), mn = /किमान\s*(\d+(?:\.\d+)?)/.exec(ctxt), mx = /(?:कमाल|जास्तीत जास्त)\s*(\d+(?:\.\d+)?)/.exec(ctxt);
      if (rg) num = String(Math.round((+rg[1] + +rg[2]) / 2)); else if (mn) num = String(Math.round(+mn[1] * 1.1)); else if (mx) num = String(Math.round(+mx[1] * 0.8));
      else if (/door_w|दाराची उघडी रुंदी/.test(own)) num = '900'; else if (/door_h|दाराची उघडी उंची/.test(own)) num = '2100';   // real-looking site sizes on screen
      else if (/f_floors|मजल्यांमधील/.test(own)) num = '3000';
      const val = phone ? '9822000099' : ty === 'number' || (await el.getAttribute('inputmode')) === 'decimal' || (await el.getAttribute('inputmode')) === 'numeric' ? num : ty === 'date' ? new Date().toISOString().slice(0, 10) : ty === 'email' ? 'demo@example.com' : 'नमुना माहिती';
      if (process.env.DEBUG) console.log('fill', JSON.stringify([ty, own.trim(), val]));
      await el.fill(val).catch(() => {}); did = true;
    }
    for (const el of await page.locator('main select:visible').all()) { const opts = await el.locator('option').count(); if (opts > 1) { await el.selectOption({ index: 1 }).catch(() => {}); did = true; } }
    for (const el of await page.locator('main input[type=checkbox]:visible').all()) { if (!(await el.isChecked().catch(() => true))) { await el.check().catch(() => {}); did = true; } }
    return did;
  }
  let renewed = false; // a pre-filled expiry date was replaced (licence renewal)
  let lessons = ''; // training: the lessons just shown; a quiz answer is the option that best matches them
  const words = t => (t.match(/[\u0900-\u097F]{3,}/g) || []);
  const PREFER = { send_quote: /व्हॉट्सॲप/, hold_request: /होय, होल्डवर ठेवा/, complete_handover: /हस्तांतरण पूर्ण करा/, rate_crew: /उत्तम/, rate_work: /उत्तम/,
    // a phone enquiry becomes a site visit (a new lead); a post nobody applied to is closed; the tile broke while our team unloaded
    new_enquiry: /साइटला भेट द्या/, post_nobody: /ही पोस्ट बंद करा/, decide_damage: /आमची टीम/ };
  // a task done on a page (no wizard) whose own button must be there: without it the task is not ready yet (the
  // handover is completed only once the lift licence is recorded), so it is tried again in a later round
  const REQUIRE = { complete_handover: /हस्तांतरण पूर्ण करा/ };
  // "answer the customer's question" opens the project chat (no wizard): tap Reply under the open question, write a
  // short answer, send. The practice question is in English, so the narration describes it instead of reading it.
  async function answerChat(task, HOLD) {
    const rb = page.locator('main button[data-a="chatReply"]:not([data-v=""]):visible').last();
    if (!(await vis(rb))) { task.result = 'stuck'; return; }
    const q = norm(await rb.evaluate(b => { const bub = b.closest('.bubble'); const d = bub && [...bub.children].find(c => c.tagName === 'DIV' && !c.classList.contains('small')); return d ? d.innerText : ''; }).catch(() => ''));
    const steps = [
      { text: (/[\u0900-\u097F]{3}/.test(q) ? `ग्राहकाचा प्रश्न: ${q}.` : 'ग्राहकाने चॅटमध्ये प्रश्न विचारला आहे.') + ' प्रश्नाखालचे उत्तर द्या बटण दाबा.', actions: [], go: async () => click(rb, 900) },
      { text: 'उत्तर सोप्या शब्दांत लिहा. ते ग्राहकाच्या ॲपमध्ये दिसेल आणि हे काम तुमच्या यादीतून जाईल.', actions: ['finish:📤 पाठवा'], go: async () => {
          await page.locator('main textarea[data-f="ctext"]').fill('नमस्कार! लिफ्ट तयार आहे. हस्तांतरणावर तुमची सही झाली की लिफ्ट वापरासाठी सुरू होईल. काही शंका असल्यास इथेच विचारा.').catch(() => {});
          await sleep(REC ? 1200 : 300); return click(page.locator('main button[data-a="chatSend"]'), 1500); } } ];
    for (const st of steps) { const step = { n: null, text: st.text, key: keyOf(st.text), actions: st.actions, t0: Date.now() / 1000 };
      if (HOLD) { await sleep(Math.max(2.5, say(st.text) + 0.4) * 1000); step.ta = Date.now() / 1000; }
      const ok = await st.go();
      if (HOLD) await sleep(Math.max(0.8, actSecs(st.actions) + 0.5 - (Date.now() / 1000 - step.ta)) * 1000);
      step.t1 = Date.now() / 1000; task.steps.push(step); if (!ok) { task.result = 'stuck'; return; } }
    task.result = 'done';
  }
  let curK = null;   // the app's key of the task being done (PICK)
  async function choose(avoid) { // pick the first sensible option on the step
    const btns = await page.locator('main button:visible').all(); let cands = [];
    for (const b of btns) { const t = norm(await b.innerText().catch(() => '')); if (!t || UTIL.test(t) || avoid.has(t) || /^[−+-]$/.test(t)) continue;   // a counter's − / + is not an answer
      // a finished or locked checklist row (a signature already given, a stage not open yet) is a status line, not an answer
      if (await b.evaluate(e => e.classList.contains('cl-item') && (e.classList.contains('done') || e.classList.contains('lock') || e.getAttribute('aria-disabled') === 'true')).catch(() => false)) continue;
      const on = await b.evaluate(e => e.classList.contains('on') || e.getAttribute('aria-pressed') === 'true' || e.classList.contains('sel')).catch(() => false);
      // the option's own name (first line with words), without its explanation line underneath
      const label = norm(((await b.innerText().catch(() => '')).split('\n').map(norm).filter(l => /[\u0900-\u097FA-Za-z]/.test(l))[0]) || t);
      if (avoid.has(label)) continue;
      // a button that opens another page (the quotation PDF, a project, a chat) leaves the task: used only when nothing else is on the step
      const leave = await b.evaluate(e => /^(open(Doc|DocP|DocV|Drawings|Project|ProjectTab|Chat)|print|waOpen)$/.test(e.dataset.a || '')).catch(() => false);
      cands.push({ b, t, label, on, leave, good: /✅|👍|हो\b|होय|मंजूर|मान्य|स्वीकार|पूर्ण|ठीक|बरोबर/.test(t), bad: BAD.test(t) }); }
    const pre = cands.find(c => c.on); if (pre) return 'preset:' + pre.label;
    // a decision whose right answer is plain from the case on screen, though its words look like a problem answer:
    // the customer asked to stop for a 3-day family function at the building, so the hold is approved
    const want = PREFER[curK] && cands.find(c => PREFER[curK].test(c.t)); if (want) { await click(want.b, 700); return want.label; }
    { const stay = cands.filter(c => !c.leave); if (stay.length) cands = stay; }
    if (lessons && cands.length >= 2 && cands.every(c => /^\W/.test(c.t))) { // quiz: most words shared with the lessons wins
      const L = new Set(words(lessons)); const sc = c => words(c.t).filter(w => L.has(w)).length / Math.sqrt(words(c.t).length || 1);
      const best = cands.filter(c => !UTIL.test(c.t)).sort((a, b) => sc(b) - sc(a))[0];
      if (best && sc(best) > 0) { await click(best.b, 700); return best.label; } }
    const goods = cands.filter(c => c.good && !c.bad).sort((a, b) => (/^✅/.test(b.t) - /^✅/.test(a.t)) || a.t.length - b.t.length);
    const pick = goods[0] || cands.find(c => !c.bad);
    if (!pick) return null; await click(pick.b, 700); return pick.label;
  }
  // a confirmation sheet opened by the choice ("Pick this company?" Stay / Pick): its main button confirms. A sheet with a
  // note box gets the note first. A main button that reports a problem is never pressed.
  let lastConfirm = '';
  async function confirmSheet() {
    await sleep(400); const btn = page.locator('#ov .sheet button.btn-p:visible').first();
    if (!(await vis(btn))) return false; const lb = norm(await btn.innerText().catch(() => '')); if (!lb || BAD.test(lb)) return false;
    for (const el of await page.locator('#ov .sheet textarea:visible, #ov .sheet input[type=text]:visible').all()) if (!(await el.inputValue().catch(() => 'x'))) await el.fill('नमुना माहिती').catch(() => {});
    lastConfirm = lb.replace(/^[^\u0900-\u097FA-Za-z0-9]+/, ''); return click(btn, 1500);
  }
  const nextBtn = () => page.locator('[data-a=wizNext]');
  const finishBtn = () => page.locator('main button:visible').filter({ hasText: /जतन करा|सेव्ह|पूर्ण करा|सबमिट|पाठवा|सही करा|मंजूर करा|नोंदवा$/ }).filter({ hasNotText: BAD });

  const log = { who, tasks: RES ? readJ('walk.json', { tasks: [] }).tasks.slice(0, RES.n) : [] };
  const seen = new Set(RES ? RES.seen : []);
  // a task type is covered when its key, or a covered key of 6+ letters inside it, was seen ("प्रोफाइल" covers "तुमची प्रोफाइल भरा")
  const covered = k => seen.has('T:' + k) || [...seen].some(x => x.startsWith('T:') && x.length >= 8 && x !== 'T:प्रशिक्षण' && k.includes(x.slice(2)));   // every training module is its own task
  // SEEN=titles.json: task types that already have a video are still done (the project must move on), quickly and unlogged
  if (process.env.SEEN && fs.existsSync(process.env.SEEN)) for (const t of JSON.parse(fs.readFileSync(process.env.SEEN, 'utf8'))) seen.add('T:' + tkeyOf(t));
  const goHome = async () => {
    if (await page.locator('#ov .sheet:visible').count().catch(() => 0)) {   // a sheet left open covers the whole screen
      await page.keyboard.press('Escape').catch(() => {}); await page.locator('[data-a=closeSheet]:visible').first().click({ timeout: 800 }).catch(() => {}); await sleep(400); }
    await page.locator('nav.nav button[data-v="home"]').click({ timeout: 2000 }).catch(async () => {
      await page.locator('button').filter({ hasText: '←' }).first().click({ timeout: 1500 }).catch(() => {}); await sleep(700);
      await page.locator('nav.nav button[data-v="home"]').click({ timeout: 2000 }).catch(() => {}); });
    await sleep(900); await page.evaluate(() => window.scrollTo(0, 0)); await sleep(300); };
  // every task in today's plan (rows like "09:00 ✅ …"), then whatever "Start my next task" opens
  const planRows = async () => page.locator('main button:visible').filter({ hasText: /^\s*\d{2}:\d{2}/ }).allInnerTexts().catch(() => []);
  // PICK=1: the task is chosen from the app's own task list for this person (App.tasks, the same list as the home screen's
  // task cards): a task type without a video first, then work that must still be done so the project moves on (done
  // quickly, unlogged). Each task (type + project) is tried once per turn, so a task that can't be finished never blocks the rest.
  const PICK = !!process.env.PICK;
  const appTasks = () => page.evaluate(() => (App.tasks || []).map((n, i) => ({ i, k: n.k, pid: n.pid || '', label: t('tk_' + n.k) }))).catch(() => []);
  // a task type is the app's own key (n.k): one screen title can carry another task's name (a "stuck work" follow-up is
  // titled after the stuck task), and one type can have two titles. The SEEN titles are turned into keys with the app's task names.
  const covK = new Set(), doneK = new Set(RES ? RES.doneK : []), stuckK = RES ? RES.stuckK : {};
  // checkpoint: the app's own data (flushed first), then the walker's; the checkpoint file is written last, so a restart
  // mid-save resumes from the one before
  let pos = { r: 0, k: 0, n0: 0, dry: 0 };
  const checkpoint = async over => {
    const kv = await page.evaluate(async () => { await saveAll(); const out = [];
      for (const k of await KV.keys('p:')) if (k !== 'p:snap') out.push([k, await KV.get(k)]);
      out.push(['settings', await KV.get('settings')]); return out; }).catch(() => null);   // the phone's own id and event counter: the same phone after a restart
    if (!kv) return;
    writeAtomic(KVF, JSON.stringify(kv)); writeAtomic(path.join(outDir, 'walk.json'), JSON.stringify(log, null, 1));
    if (REC) { writeAtomic(path.join(outDir, 'frames.json'), JSON.stringify(frames)); writeAtomic(path.join(outDir, 'focus.json'), JSON.stringify(focus)); }
    writeAtomic(CK, JSON.stringify(Object.assign({}, pos, over || {}, { n: log.tasks.length, seen: [...seen], doneK: [...doneK], stuckK }))); };
  if (PICK && process.env.SEEN && fs.existsSync(process.env.SEEN)) {
    const lab = await page.evaluate(() => Object.fromEntries(Object.keys(L).filter(k => k.startsWith('tk_')).map(k => [k.slice(3), t(k)]))).catch(() => ({}));
    for (const tt of JSON.parse(fs.readFileSync(process.env.SEEN, 'utf8'))) for (const [k, v] of Object.entries(lab)) if (v && tt.includes(v)) covK.add(k);
    for (const k of (process.env.COVK || '').split(',').filter(Boolean)) covK.add(k);   // keys whose part-1 title was not the task's name
    console.log('covered keys: ' + [...covK].join(' '));
  }
  // a training is one task key with several modules: its module (read after opening) decides, as before
  const isNewK = x => (x.k === 'training' && !process.env.NOTRAIN) || (!covK.has(x.k) && !doneK.has(x.k));   // NOTRAIN=1: the trainings already have videos
  // TOUR={"person":["Me item", ...]}: a guided look at the Me menu (no task): open each item, read its own explanation
  // aloud while the page scrolls slowly, go back. Items in the folded "ॲप" group are found by opening the fold first.
  const TOUR = process.env.TOUR ? JSON.parse(process.env.TOUR) : null;
  async function tourItem(person, label, said) {   // said: own words for a page whose text does not explain it
    await goHome();
    const nav = page.locator('nav.nav button:visible').filter({ hasText: label });
    const onNav = await vis(nav);
    const task = { title: '← ' + label, who: person, k: 'tour', steps: [], result: 'open' };
    const hold = async (text, go) => { const step = { n: null, text, key: keyOf(text), actions: [], t0: Date.now() / 1000 };
      if (REC) { await sleep(Math.max(2.5, say(text) + 0.4) * 1000); step.ta = Date.now() / 1000; }
      const ok = go ? await go() : true; step.t1 = Date.now() / 1000; task.steps.push(step); return ok; };
    let item = null;
    if (!onNav) { await page.locator('nav.nav button[data-v="me"]').click({ timeout: 2500 }).catch(() => {}); await sleep(900);
      item = page.locator('main button:visible, main a:visible').filter({ hasText: label }).first();
      if (!(await vis(item))) { const f = page.locator('main details.fold[data-fold="me_app"] summary'); if (await vis(f)) { await click(f, 700); }
        item = page.locator('main button:visible, main a:visible').filter({ hasText: label }).first(); }
      if (!(await vis(item))) { console.log('no Me item: ' + label); return null; } }
    const ok = await hold(onNav ? `खालच्या पट्टीत ${label} दाबा.` : `मी टॅब उघडा आणि ${label} दाबा.` + (onNav ? '' : (await item.evaluate(e => !!e.closest('details.fold')).catch(() => false)) ? ' हे बटण ॲप या गटात आहे; गट उघडला की दिसते.' : ''), () => click(onNav ? nav : item, 1400));
    if (!ok) { task.result = 'stuck'; return task; }
    // the page's own explanation: its note box, else its first lines
    const expl = norm(await page.evaluate(() => { const sh = [...document.querySelectorAll('#ov .sheet')].find(e => e.offsetParent); const m = sh || document.querySelector('main'); if (!m) return '';
      const n = [...m.querySelectorAll('.note, p, .hero')].find(e => e.innerText.trim().length > 30); const raw = (n && n.innerText.trim().length > 30 ? n.innerText : m.innerText);
      return raw.replace(/\{[a-z]+\}/g, ' ').replace(/[{}]/g, ' ').split('\n').map(x => x.trim()).filter(x => /[\u0900-\u097F]{3}/.test(x)).join('. ').slice(0, 330); }).catch(() => ''));
    const text = expl.replace(/\.[^.]*$/, (m) => expl.length >= 330 ? '.' : m);
    await hold(said || text || `${label} येथे दिसते.`, async () => { if (REC) for (let y = 0; y < 3; y++) { await page.mouse.wheel(0, 500); await sleep(900); } await page.evaluate(() => window.scrollTo(0, 0)); await sleep(500); return true; });
    // the short guide opens over the whole app: close it the way a person would
    await page.locator('[data-a=introSkip]:visible').first().click({ timeout: 900 }).catch(() => {}); await sleep(500);
    task.result = 'done'; return task; }
  async function runPerson(person) {
  if (TOUR) { for (const item of TOUR[person] || []) { const [label, said] = item.split('::'); const task = await tourItem(person, label, said); if (!task) continue;
      log.tasks.push(task); await checkpoint(); console.log(`task ${log.tasks.length}: ${person} · ${task.title} — ${task.steps.length} steps, ${task.result}`); }
    return; }
  let idle = 0, reps = 0, lastRep = ''; const extras = (process.env.EXTRA || '').split('|').filter(Boolean); const tried = new Set(), cnt = new Map();
  for (let ti = 0, tries = 0; ti < MAX && tries < MAX * 6; tries++) {
    await goHome();
    const more = page.locator('main button:visible').filter({ hasText: /नियोजनात आणखी/ }); if (await vis(more)) await click(more, 800);
    // EXTRA="label|label": home-screen flows that are a role's real work but never appear as a task (field staff's "add a new site")
    const extra = extras.shift();
    const rows = extra || PICK ? [] : (await planRows()).map(norm).filter(r => !seen.has(r.replace(/^\d{2}:\d{2}\s*/, '').slice(0, 50)));
    if (process.env.DEBUG) console.log('rows', JSON.stringify(await planRows()), '->', JSON.stringify(rows));
    let opener, pick = null;
    if (PICK && !extra) {
      const list = (await appTasks()).filter(x => !tried.has(x.k + '|' + x.pid));
      if (process.env.DEBUG) console.log('tasks', JSON.stringify(list.map(x => x.k + ' ' + x.pid)));
      pick = list.find(isNewK) || list[0];
      if (!pick) break;
      opener = page.locator(`main button[data-a="openTask"][data-v="${pick.i}"]:visible`).first();
      if (!(await vis(opener))) opener = null;   // not drawn as a card on this home screen: open it the way the card would
    } else
    if (extra) { opener = page.locator('main button:visible').filter({ hasText: extra }).first(); if (!(await vis(opener))) { console.log('no button: ' + extra); continue; } } else
    // match the task words only: in the page text the time and the icon touch ("09:00💰…"), so the time can't be part of the match
    if (rows.length) opener = page.locator('main button:visible').filter({ hasText: /^\s*\d{2}:\d{2}/ }).filter({ hasText: rows[0].replace(/^\d{2}:\d{2}\s*\S*\s*/, '').replace(/\s*~\s*\d+\s*min.*$|\s*▶.*$/, '').trim().slice(0, 24) }).first();
    else { opener = page.getByRole('button', { name: /माझे पुढचे काम सुरू करा/ }).first(); if (!(await vis(opener))) break; }
    const rowKey = rows.length ? rows[0].replace(/^\d{2}:\d{2}\s*/, '').slice(0, 50) : null;
    const before = await mainText(), ev0 = await page.evaluate(() => EVENTS.length).catch(() => -1);
    if (opener) await click(opener, 1600); else { await page.evaluate(i => ACT.openTask(String(i)), pick.i).catch(() => {}); await sleep(1600); }
    const title = norm(await page.locator('header.top').innerText().catch(() => '')).replace(/[📤🔊❓🔔🚪]|\b\d+\b|^म | म /g, ' ').trim();
    if (process.env.DEBUG) console.log('opened', JSON.stringify(rows[0] || 'next-task'), '->', title);
    // GPS steps happen at the project's own site (check-in, arrival); a new site (no project yet) stays where the phone is
    const pid = (/AIEC-P\d+/.exec(title) || [])[0];
    const sg = pid ? await page.evaluate(id => { try { const P = S.projects[id]; return P && P.site && P.site.gps ? { latitude: P.site.gps.lat, longitude: P.site.gps.lng } : null; } catch (e) { return null; } }, pid).catch(() => null) : null;
    await ctx.setGeolocation(sg || GEO).catch(() => {});
    curK = pick ? pick.k : null;
    // PICK: the task is named by the app's own task name (a screen header can be a person's or project's name); a
    // training keeps its header, as its module names it
    const task = { title: pick && pick.k !== 'training' && pick.label && pick.label !== 'tk_' + pick.k ? '← ' + pick.label + (pick.pid ? ' · ' + pick.pid : '') : title, who: person, k: curK, steps: [], result: 'open' }; lessons = ''; let HOLD = REC && (pick && pick.k !== 'training' ? isNewK(pick) : !covered(tkeyOf(title))); // a repeat is done quickly, never shown
    let lastSig = '', same = 0; const opened = new Set();
    if (pick && pick.k === 'answer') await answerChat(task, HOLD);
    for (let si = 0; si < 14 && !(pick && pick.k === 'answer'); si++) {
      const sn = await stepNo(); const text = await instruction();
      if (!sn && !task.steps.length && REQUIRE[curK] && !(await vis(page.locator('main button:visible').filter({ hasText: REQUIRE[curK] })))) { task.result = 'notready'; break; }
      if (/धडा \d+ \/ \d+/.test(text)) lessons += ' ' + text;
      // a shared page (the profile page opens for profile, training, licence): the wizard's "तुमचे काम: …" names the task
      const generic = tkeyOf(task.title) === 'प्रशिक्षण';   // "training": its module (the lesson header) is the real task
      if (sn && !task.renamed && (!pick || pick.k === 'training') && (generic || covered(tkeyOf(task.title)))) { const mt = await mainText();
        const ls = /धडा \d+ \/ \d+ · ([^.]+?)(?:\s💾|$)/.exec(mt);   // a lesson wizard is named by its lesson, whatever task opened it
        const m = ls ? [0, 'प्रशिक्षण: ' + ls[1].trim()] : /📋\s*तुमचे काम:\s*([^:.]+?)\s*:/.exec(mt);
        if (m && !covered(tkeyOf(m[1]))) { task.renamed = true; task.title = '← ' + m[1].trim(); task.steps = task.steps.filter(x => x.n); HOLD = REC; }
        else if (m && generic) { task.renamed = true; task.title = '← ' + m[1].trim(); HOLD = false; } }   // a module already shown: done quickly
      if (!sn && /झाले!/.test(await mainText())) { // the app's own outcome screen: "done, what happened, what happens next"
        const otext = await page.evaluate(() => (document.querySelector('main') || document.body).innerText).then(raw => { const out = [];
          for (const l of raw.split('\n').map(norm).filter(Boolean)) { if (/माझे पुढचे काम|प्रकल्प उघडा|^🏠|मुख्य$/.test(l)) break; out.push(/[.!?।:]$/.test(l) ? l : l + '.'); }
          return out.join(' '); }).catch(() => text);
        task.steps.push({ n: null, text: otext, key: keyOf(otext), actions: ['outcome'], t0: Date.now() / 1000, hold: REC ? Math.max(3, say(otext) + 0.8) : 0 });
        if (HOLD) await sleep(task.steps.at(-1).hold * 1000); task.steps.at(-1).t1 = Date.now() / 1000; task.result = 'done'; break; }
      // a wizard that finished back on an overview page (profile: no "झाले!" screen) is done; the overview's next item is another task
      if (!sn && task.steps.length && task.steps.at(-1).n && task.steps.at(-1).n[0] === task.steps.at(-1).n[1] && !opened.size && !(await vis(page.locator('main button:visible').filter({ hasText: /^\s*✍/ })))) { task.result = 'done'; break; }
      if (!sn) { // a list of signatures (handover): open the one still waiting for this person (✍️); its wizard follows
        const sg = page.locator('main button:visible').filter({ hasText: /^\s*✍️/ });
        if (!(await vis(sg)) && [...opened].some(k => k.startsWith('S:'))) { // back on the list after signing: every line now has its tick
          const st = { n: null, text: '', key: 'signdone', actions: ['signdone'], t0: Date.now() / 1000 };
          if (HOLD) await sleep(Math.max(3, actSecs(st.actions) + 0.6) * 1000); st.t1 = Date.now() / 1000; task.steps.push(st); task.result = 'done'; break; }
        if (await vis(sg)) { const label = norm(await sg.first().innerText()); if (opened.has('S:' + label)) { task.result = 'stuck'; break; } opened.add('S:' + label);
          const st = { n: null, text, key: keyOf(text), actions: ['sign:' + label.replace(/^[^\u0900-\u097FA-Za-z0-9]*/, '')], t0: Date.now() / 1000 };
          if (HOLD) await sleep(Math.max(2.5, say(text) + 0.4) * 1000);
          st.ta = Date.now() / 1000; await click(sg, 1500);
          if (HOLD) await sleep(Math.max(0.8, actSecs(st.actions) + 0.5 - (Date.now() / 1000 - st.ta)) * 1000);
          st.t1 = Date.now() / 1000; task.steps.push(st); continue; } }
      if (!sn) { // a list of stages (installation): open the current stage (▶️); its own steps follow in this task
        const cur = page.locator('main button:visible').filter({ hasText: /^\s*▶️\s*\d+\./ });
        if (await vis(cur)) { const label = norm(await cur.first().innerText()); if (opened.has(label)) { task.result = 'stuck'; break; }
          if (opened.size) { // one stage is shown in full; back on the list, that stage now has its tick and the next one is open
            const st = { n: null, text: '', key: 'stagedone', actions: ['stagedone'], t0: Date.now() / 1000 };
            if (HOLD) await sleep(Math.max(3, actSecs(st.actions) + 0.6) * 1000); st.t1 = Date.now() / 1000; task.steps.push(st); task.result = 'done'; break; }
          opened.add(label);
          const st = { n: null, text, key: keyOf(text), actions: ['open:' + label.replace(/^\W*/, '')], t0: Date.now() / 1000 };
          if (HOLD) await sleep(Math.max(2.5, say(text) + 0.4) * 1000);
          st.ta = Date.now() / 1000; await click(cur, 1500);
          if (HOLD) await sleep(Math.max(0.8, actSecs(st.actions) + 0.5 - (Date.now() / 1000 - st.ta)) * 1000);
          st.t1 = Date.now() / 1000; task.steps.push(st); continue; } }
      const sig = (sn ? sn.join('/') : '') + text.slice(0, 80);
      same = sig === lastSig ? same + 1 : 0; lastSig = sig;
      if (same >= 2) { task.result = 'stuck'; break; }
      const avoidSet = new Set(same === 1 && task.steps.length ? (task.steps.at(-1).actions.filter(a => a.startsWith('choose:')).map(a => a.slice(7))) : []);
      const step = { n: sn, text, key: keyOf(text), actions: [], t0: Date.now() / 1000 };
      step.buttons = (await page.locator('main button:visible').allInnerTexts().catch(() => [])).map(norm).slice(0, 30);
      if (HOLD) { step.pre = Math.max(2.5, say(`पायरी ${sn ? sn[0] : ''}. ${text}`) + 0.4); await sleep(step.pre * 1000); step.ta = Date.now() / 1000; }
      if (await photo()) step.actions.push('photo');
      if (await signPad()) step.actions.push('signpad');
      const loc = page.locator('main button').filter({ hasText: /माझे ठिकाण घ्या|ठिकाण घ्या|लोकेशन घ्या/ });
      if (await vis(loc)) { await click(loc, 1500); step.actions.push('gps'); }
      renewed = false; if (await fill()) step.actions.push(renewed ? 'renew' : 'fill');
      const boxes = page.locator('main button:visible').filter({ hasText: /^\s*⬜/ }); const nb = await boxes.count();
      for (let i = 0; i < nb && i < 20; i++) { await click(page.locator('main button:visible').filter({ hasText: /^\s*⬜/ }).first(), 350); }
      if (nb) step.actions.push('tickall');
      // several yes/no checks on one step: answer each with the positive option
      const yes = page.locator('main button:visible').filter({ hasText: /^\s*(✅|👍)\s*(होय|हो|ठीक|पास|बरोबर)\s*$/ }); const ny = await yes.count();
      if (ny > 1) { for (let i = 0; i < ny && i < 20; i++) await click(yes.nth(i), 300); step.actions.push('yesall'); }
      const pg = await answerGroups(); const ng = pg.filter(x => x !== '#count').length;
      if (ng > 1 && !step.actions.includes('yesall')) step.actions.push('answers'); else if (ng === 1) step.actions.push('choose:' + pg.find(x => x !== '#count'));
      if (pg.includes('#count')) step.actions.push('count');
      const ch = ng >= 1 ? null : await choose(avoidSet); // a pre-selected answer right after "answer every check" is that answer, not the app's choice
      if (ch && !(ch.startsWith('preset:') && step.actions.some(a => a === 'yesall' || a === 'tickall'))) step.actions.push(ch.startsWith('preset:') ? ch : 'choose:' + ch);
      if (await confirmSheet()) step.actions.push('confirm:' + lastConfirm);   // "Pick this company?" — the app asks once more
      if (HOLD) { const post = actSecs(step.actions) + (sn && sn[0] < sn[1] ? say(' मग पुढे दाबा.') : 0) + 0.5;
        const left = post - (Date.now() / 1000 - step.ta); await sleep(Math.max(0.8, left) * 1000); }
      step.t1 = Date.now() / 1000; task.steps.push(step);
      if (!sn && await stepNo()) continue;   // an overview button just opened a wizard: its step 1 is the next screen, not something to skip
      if (await vis(nextBtn())) { await click(nextBtn(), 1200); continue; }
      const fin = finishBtn();
      if (await vis(fin)) { const ft = norm(await fin.first().innerText()); await click(fin, 1600); step.actions.push('finish:' + ft); }
      const after = await mainText();
      if (!(await stepNo()) && after !== before) { task.result = 'done'; break; }
      if (!(await stepNo())) { task.result = 'done-or-left'; break; }
    }
    if (rowKey) seen.add(rowKey);
    // PICK: did the app record anything? Nothing recorded means the task was not really done (only a page or document
    // was opened). Something recorded: the same task may come back for the next part (site preparation items,
    // installation stages, the next training module), so it may be done again this turn, up to 12 times.
    if (pick) { const ev1 = await page.evaluate(() => EVENTS.length).catch(() => -1), key = pick.k + '|' + pick.pid;
      const progressed = ev0 >= 0 && ev1 > ev0; if (!progressed && !/^(stuck|notready)$/.test(task.result)) task.result = 'stuck';
      const c = (cnt.get(key) || 0) + 1; cnt.set(key, c); if (!progressed || c >= 12) tried.add(key); }
    // the task's last step cannot be taken yet (the handover before the lift licence): not a failure, so its type stays
    // open and it is tried again in a later turn, once the people before it have done their part
    if (task.result === 'notready') { console.log(`not ready yet: ${task.title.slice(0, 60)}`); await goHome(); continue; }
    const tkey = tkeyOf(task.title);
    const hkey = tkeyOf(title);   // the screen's own header: a project page or the home screen is not a task, whatever opened it
    if (!tkey || (!hkey && !(pick && pick.k === 'answer')) || /^(मुख्य|आज|लिफ्ट|कामे)$/.test(hkey)) { console.log('skip non-task: ' + title.slice(0, 40)); if (++idle >= 3 && !PICK) break; if (task.result === 'stuck' || task.steps.length) await goHome(); continue; }
    if (pick && pick.k !== 'training' ? !isNewK(pick) : covered(tkey)) { console.log(`skip repeat: ${tkey}${pick ? ' [' + pick.k + ']' : ''}`); reps = tkey === lastRep ? reps + 1 : 1; lastRep = tkey; if (reps >= 3 && !PICK) break; continue; }   // the same task keeps coming back: nothing new left
    reps = 0; lastRep = '';
    // a task that got stuck is logged (it is left out of the videos) but its type stays open: another project's copy may
    // finish; after two stuck tries the type is given up
    if (!(PICK && task.result === 'stuck') || (stuckK[pick.k] = (stuckK[pick.k] || 0) + 1) >= 2) { seen.add('T:' + tkey); if (pick) doneK.add(pick.k); }
    log.tasks.push(task); if (task.result !== 'stuck') ti++;
    await checkpoint();   // kept after every task: a long relay can be read while it runs, cut into videos if it is stopped, or resumed
    console.log(`task ${log.tasks.length}: ${people.length > 1 ? person + ' · ' : ''}${task.title.slice(0, 60)} — ${task.steps.length} steps, ${task.result}`);
    if (task.result === 'stuck') { await page.locator('button').filter({ hasText: '←' }).first().click({ timeout: 2000 }).catch(() => {}); await sleep(800); }
  }
  }
  const ROUNDS = +(process.env.ROUNDS || 1); let dry = RES ? RES.dry : 0, first = true;
  for (let r = RES ? RES.r : 0; r < ROUNDS; r++) {
    const n0 = RES && r === RES.r ? RES.n0 : log.tasks.length;
    for (let k = RES && r === RES.r ? RES.k : 0; k < people.length; k++) {
      if (!first || loggedAs !== people[k]) { await goHome(); await logout(); await login(people[k]); loggedAs = people[k]; } first = false;
      if (people.length > 1) console.log(`--- round ${r + 1}: ${people[k]}`);
      pos = { r, k, n0, dry };
      await runPerson(people[k]);
      await checkpoint({ k: k + 1 });   // this person's turn is over: a restart goes on with the next one
    }
    // a round with nothing new may still have moved projects on (PICK does the pending work): stop after two such rounds
    if (people.length > 1 && log.tasks.length === n0 && (!PICK || ++dry >= 2)) { console.log('nothing new in a whole round: done'); break; }
    if (log.tasks.length > n0) dry = 0;
  }
  if (REC) { await sleep(400); await cdp.send('Page.stopScreencast'); await sleep(300); fs.writeFileSync(path.join(outDir, 'frames.json'), JSON.stringify(frames)); fs.writeFileSync(path.join(outDir, 'focus.json'), JSON.stringify(focus)); }
  fs.writeFileSync(path.join(outDir, 'walk.json'), JSON.stringify(log, null, 1));
  await browser.close();
})();
