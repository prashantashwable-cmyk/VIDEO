// Full-screen recorder for the AIEC app on Google AI Studio (Demo mode only).
// Usage: [FRAME=desk] SEGMENTS=<segments.js> [DURATIONS=<voice durations.json>] node record_fs.js <script.json> <outDir> [segmentId ...]
// Phone viewport 360x640 CSS at 3x = exactly 1080x1920, so the app fills the whole vertical frame.
// FRAME=desk (office series): desktop viewport 1280x720 CSS at 1.5x = exactly 1920x1080 (16:9), no touch, and a mouse pointer
// that moves to each target before it clicks.
// Each segment: fresh browser context in Marathi UI, optional demo login (not recorded), then scenes recorded via the
// Chrome screencast with visible tap ripples and gold highlight rings.
// Writes <outDir>/<segment>/frames/*.jpg, frames.json (timestamps) and markers.json (scene start/end).
// Recording hygiene (see README): demo phone numbers and the owner's personal name are masked, and the app's developer test controls
// ("SIMULATE …", "PROMPT 004", simulator panels) are hidden so they do not appear in marketing videos.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const APP = 'https://all-india-elevators-company-aiec.ai.studio/';
const [scriptPath, outDir, ...only] = process.argv.slice(2);
const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
const scenes = Object.fromEntries(script.chapters.flatMap(c => c.scenes.map(s => [s.id, s])));
const CPS = 12.5;
const VOICE = process.env.DURATIONS ? JSON.parse(fs.readFileSync(process.env.DURATIONS, 'utf8')) : null;
const estDur = id => VOICE && VOICE[id] ? VOICE[id] + 0.45 : Math.max(3.5, scenes[id].narration.length / CPS + 0.9);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DESK = process.env.FRAME === 'desk';
const W = DESK ? 1280 : 360, H = DESK ? 720 : 640, DPR = DESK ? 1.5 : 3;
const CAPTOP = DESK ? 0.74 : 0.62;   // targets are placed above the caption band (phone: 64-78% of the height; desk: bottom ~20%)
const GOLD = '#B8873D';

// ---------- in-page helpers ----------
const HELPERS = (GOLD) => {
  if (!window.__clean) {
    const PHONE = /(\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g;
    const HIDE = /^(⚡\s*|⚠️\s*|🛠️\s*)?(SIMULATE|SIMULATOR)\b|^PROMPT \d+$|अनुकरण|सिम्युलेट|DEVELOPER OVERRIDE/i;
    const PANEL = /^(🛠️\s*)?सिम्युलेटर|^Toggle simulator|^Admin Logistics Controls|^PUNE CONCRETE URBAN CANYON SIMULATOR/i;
    // the owner's personal name appears in demo text as "Mr. First Last" or "Last Sir": shown as the role instead.
    // This general rule is used only until the exact name is learned (below); after that it would also hide customers ("Mr. Ramesh Patil").
    const OWNER = /\b(Mr|Mrs|Ms)\.?\s+[A-Z][a-z]+(\s+[A-Z][a-z]+){1,2}\b|\b[A-Z][a-z]+\s+Sir\b/g;
    // In Marathi and Hindi the name is spelled in Devanagari in several forms (full name, first + last, "…जी", "… सर").
    // Its words are learned at run time from the Master Admin card line "श्री. … (मालक आणि मॉनिटर)" and kept in
    // localStorage for the session, so the name itself is never written in this repository.
    const DEV_LINE = /श्री\.?\s*((?:[\u0900-\u097F]+\s+){1,2}[\u0900-\u097F]+)\s*\((?:मालक|स्व)/;
    let toks = JSON.parse(localStorage.getItem('__ownTok') || '[]'), DEV = null;
    const mkDev = () => {
      if (!toks.length) return null;
      const T = `(?:${toks.join('|')})`, ND = '(?![\\u0900-\\u097F])';
      return new RegExp(`(?<![\\u0900-\\u097F])(?:श्री\\.?\\s*)?${T}(?:जीं?|${ND})(?:\\s+${T}${ND})*(?:\\s*सर(?=ां|${ND}))?`, 'g');
    };
    DEV = mkDev();
    // The English form is learned the same way, from the signed-in account row of the office sidebar ("Mr. First Middle Last"),
    // so the bare forms in demo data are masked as well
    let etoks = JSON.parse(localStorage.getItem('__ownTokEn') || '[]'), ENG = null;
    // (full name, first + last with an optional "Jr."/"Sr.", "Mr." + first name, the first name or the surname alone)
    const mkEng = () => { if (etoks.length !== 2) return null; const [F, L] = etoks, T = '(?:(?:Mr|Mrs|Ms)\\.?\\s+)?';
      return new RegExp(`\\b${T}${F}(?:\\s+[A-Z](?:[a-z]+|\\.))?\\s+${L}\\b(?:\\s+(?:Jr|Sr)\\b\\.?)?|\\b${T}${F}\\b|\\b${L}\\b(?:\\s+Sir\\b)?`, 'g'); };
    ENG = mkEng();
    // On pages where the demo data uses the owner as a *customer* (communication pages), seg.ownerAs names that customer instead.
    // The customer form is "First Middle Last" with no title, plus the surname as a building name ("Last Arcade"); office forms
    // ("Mr. First", "First Last (Admin)", "Owner (Last)") stay "AIEC office". The sidebar account row is never touched here.
    const asCustomer = (n, s) => {
      if (!window.__ownerAs || etoks.length !== 2 || (n.parentElement && n.parentElement.closest('aside'))) return s;
      const [F, L] = etoks;
      return s.replace(new RegExp(`(?<!(?:Mr|Mrs|Ms)\\.?\\s{0,3})\\b${F}\\s+[A-Z][a-z]+\\s+${L}\\b(?!\\s*\\((?:Owner|Admin))`, 'g'), window.__ownerAs)
        .replace(new RegExp(`\\b${L}(?=\\s+(?:[A-Z][a-z]+\\s+)?(?:Arcade|Heights|Villa|Towers?|Residency|Plaza|Complex|Estate|Warehouse|Bung[a]?low|Apartments?|Park|Enclave|Society)\\b)`, 'g'), 'Demo');
    };
    // Either name used as a client firm or a site ("Last Realtors & Developers", "First Platinum Villa") is a customer, not the office:
    // it reads "Demo …" on every page (the sidebar account row is never touched here)
    const PLACE = '(?=\\s+(?:[A-Z][a-z]+\\s+)?(?:Arcade|Heights|Villa|Towers?|Residency|Plaza|Complex|Estates?|Warehouse|Bung[a]?low|Apartments?|Park|Enclave|Society|Realtors|Developers|Builders|Constructions?|Infra|Enterprises|Commercials?|Industries)\\b|\\s+&\\s+Sons?\\b|\\s+&\\s+Son’s\\b)';
    const asPlace = (n, s) => {
      if (etoks.length !== 2 || (n.parentElement && n.parentElement.closest('aside'))) return s;
      return s.replace(new RegExp(`(?<!(?:Mr|Mrs|Ms)\\.?\\s{0,3})\\b(?:${etoks[0]}|${etoks[1]})${PLACE}`, 'g'), 'Demo');
    };
    const learnEn = (n, v) => {
      if (etoks.length || !n.parentElement || !n.parentElement.closest('aside')) return;
      const m = v.trim().match(/^(?:Mr|Mrs|Ms)\.?\s+([A-Z][a-z]+)\s+[A-Z][a-z]+\s+([A-Z][a-z]+)$/);
      if (m) { etoks = [m[1], m[2]]; localStorage.setItem('__ownTokEn', JSON.stringify(etoks)); ENG = mkEng(); }
    };
    const learn = t => {
      const m = t && t.match(DEV_LINE); if (!m) return;
      const add = m[1].trim().split(/\s+/).flatMap(w => [w, w.replace(/ळ/g, 'ल')]);
      const nt = [...new Set([...toks, ...add])];
      if (nt.length !== toks.length) { toks = nt; localStorage.setItem('__ownTok', JSON.stringify(toks)); DEV = mkDev(); }
    };
    const maskText = n => {
      let v = n.nodeValue; if (!v || !v.trim()) return;
      learn(v); learnEn(n, v);
      let o = v.replace(PHONE, '+91 ••••• •••••');
      if (!window.__showOwner) { o = asCustomer(n, o); o = asPlace(n, o); if (!ENG) o = o.replace(OWNER, 'AIEC office'); if (ENG) o = o.replace(ENG, 'AIEC office'); if (DEV) o = o.replace(DEV, 'AIEC कार्यालय'); }
      if (o !== v) n.nodeValue = o;
    };
    const maskTree = root => {
      if (!root) return;
      if (root.nodeType === 3) return maskText(root);
      if (root.nodeType !== 1) return;
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) maskText(n);
    };
    window.__maskTree = maskTree;
    // text boxes: their values are not text nodes, so they are masked here (display only; the app's state is unchanged)
    const maskInputs = () => document.querySelectorAll('input, textarea').forEach(el => {
      if (!el.value || /^(range|checkbox|radio|number|hidden)$/.test(el.type)) return;
      const f = { nodeValue: el.value, parentElement: el }; maskText(f);
      // on ownerAs pages a text box holds customer data (e.g. a sandbox's mock client name pre-filled with the owner's name)
      if (window.__ownerAs && !el.closest('aside')) f.nodeValue = f.nodeValue.replace(/AIEC office(\s*\([^)]*\))?/g, window.__ownerAs);
      if (f.nodeValue !== el.value) el.value = f.nodeValue;
    });
    const fix = () => {
      maskTree(document.body); maskInputs();
      // seg.keep: a product feature whose heading happens to say "simulator" (e.g. a what-if preview of due dates) stays visible
      const KEEP = window.__keep ? new RegExp(window.__keep) : null;
      document.querySelectorAll('button, span, div, p').forEach(e => {
        if (e.dataset.__h) return;
        const t = (e.innerText || '').trim();
        if (KEEP && KEEP.test(t)) return;
        if (t && t.length < 90 && HIDE.test(t) && e.children.length <= 3) {
          // hide the control (or the small panel that only holds it)
          let tgt = e.closest('label') || e; const par = e.parentElement;
          if (par && /SIMULATOR SYSTEM PANEL/i.test(par.innerText || '') && par.offsetHeight < 400) tgt = par;
          tgt.style.setProperty('display', 'none', 'important'); e.dataset.__h = 1;
        }
      });
      document.querySelectorAll('div').forEach(e => {
        if (e.dataset.__h || e.offsetHeight > 500) return;
        const t = (e.innerText || '').trim();
        if (KEEP && KEEP.test(t)) return;
        if (/^🛠️ SIMULATOR SYSTEM PANEL/i.test(t)) { e.style.setProperty('display', 'none', 'important'); e.dataset.__h = 1; }
      });
      // small simulator panels (English or Marathi heading): hide the whole box, never anything taller than 320 px
      document.querySelectorAll('h1,h2,h3,h4,p,span,div').forEach(e => {
        if (e.dataset.__h || e.children.length > 2) return;
        const t = (e.innerText || '').trim();
        if (KEEP && KEEP.test(t)) return;
        if (!t || t.length > 140 || !PANEL.test(t)) return;
        let tgt = e;
        for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) {
          if (x.offsetHeight > 320 || (x.innerText || '').length > 600) break;
          // the GPS page's manual milestone row sits inside the shipment details card, which is short while it opens: stop below it
          if (/^Admin Logistics Controls/i.test(t) && /DELIVERY MILESTONES/i.test(x.innerText || '')) break;
          tgt = x;
        }
        tgt.style.setProperty('display', 'none', 'important'); tgt.dataset.__h = 1; e.dataset.__h = 1;
      });
    };
    // broken images (e.g. a stock photo that no longer exists) are hidden with their small card, not shown as black boxes
    const fixImg = () => document.querySelectorAll('img').forEach(i => {
      if (i.dataset.__h || !i.complete || i.naturalWidth > 0 || !/^http/.test(i.src)) return;
      // a small one (an avatar) leaves only an empty space; a photo goes with its card, never with a table row or more
      if (i.offsetWidth <= 72 && i.offsetHeight <= 72) { i.style.setProperty('visibility', 'hidden', 'important'); i.dataset.__h = 1; return; }
      let t = i; for (let x = i.parentElement; x && x !== document.body; x = x.parentElement) { if (x.offsetHeight > 320 || /^(TR|TBODY|TABLE)$/.test(x.tagName)) break; t = x; }
      // an uploaded-evidence card keeps its caption (GPS, time, note): only the dead photo goes
      if (/\buploaded\b/.test(t.innerText || '')) { i.style.setProperty('visibility', 'hidden', 'important'); i.dataset.__h = 1; return; }
      t.style.setProperty('display', 'none', 'important'); i.dataset.__h = 1;
    });
    document.addEventListener('error', e => { if (e.target && e.target.tagName === 'IMG') setTimeout(fixImg, 30); }, true);
    // the small portrait beside the owner's (masked) name gets a plain AIEC icon, so no face is tied to "AIEC office"
    const ICON = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="20" fill="#0E4B3D"/><path d="M13 29V11h10v18M23 16h4v13M11 29h18" stroke="#D9A957" stroke-width="2" fill="none" stroke-linejoin="round"/><path d="M16 15h4M16 19h4M16 23h4" stroke="#fff" stroke-width="1.6"/></svg>');
    const fixFace = () => { if (window.__showOwner) return; document.querySelectorAll('img').forEach(i => {
      if (i.dataset.__f || i.getBoundingClientRect().width > 72) return;
      for (let box = i.parentElement, k = 0; box && k < 3 && box.offsetHeight < 120; box = box.parentElement, k++)
        if (/AIEC office|AIEC कार्यालय/.test(box.innerText || '')) { i.dataset.__f = 1; i.srcset = ''; i.src = ICON; break; }
    }); };
    // text masks run at once on the changed nodes (before the browser paints); hiding controls runs 30 ms later
    window.__clean = new MutationObserver(recs => {
      for (const r of recs) { if (r.type === 'characterData') maskText(r.target); else r.addedNodes.forEach(maskTree); }
      clearTimeout(window.__ct); window.__ct = setTimeout(() => { fix(); fixImg(); fixFace(); }, 30);
    });
    window.__clean.observe(document.body, { childList: true, subtree: true, characterData: true }); fix(); fixFace();
  }
  if (window.__vh) { if (window.__desk) window.__vh.cursor(); return; }
  const st = document.createElement('style');
  st.textContent = `
  .__rip.d{width:36px;height:36px;margin:-18px 0 0 -18px;border-width:2px}
  .__cur{position:fixed;z-index:2147483647;pointer-events:none;width:24px;height:24px;margin:-2px 0 0 -3px;transition:left .55s cubic-bezier(.4,0,.2,1),top .55s cubic-bezier(.4,0,.2,1);filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
  .__rip{position:fixed;z-index:2147483647;pointer-events:none;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;
    background:rgba(184,135,61,.45);border:3px solid ${GOLD};animation:__r .7s ease-out forwards}
  @keyframes __r{0%{transform:scale(.3);opacity:1}100%{transform:scale(1.6);opacity:0}}
  .__hl{position:fixed;z-index:2147483646;pointer-events:none;border:3px solid ${GOLD};border-radius:14px;
    box-shadow:0 0 0 9999px rgba(10,20,16,.30),0 0 16px rgba(184,135,61,.95);transition:all .35s ease}
  ::-webkit-scrollbar{display:none}`;
  document.head.appendChild(st);
  window.__vh = {
    // desk: a mouse pointer that glides to where the next click happens
    cursor(x, y) { let c = document.querySelector('.__cur');
      if (!c) { c = document.createElement('div'); c.className = '__cur'; c.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M3 2l15 11-6.5 1.2L15.5 21l-3 1.4-3.6-6.7L3 20z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
        Object.assign(c.style, { left: (window.__curX ?? innerWidth * 0.6) + 'px', top: (window.__curY ?? innerHeight * 0.55) + 'px' }); document.body.appendChild(c); c.getBoundingClientRect(); }
      if (x != null) { window.__curX = x; window.__curY = y; c.style.left = x + 'px'; c.style.top = y + 'px'; } },
    ripple(x, y) { const d = document.createElement('div'); d.className = '__rip' + (window.__desk ? ' d' : ''); d.style.left = x + 'px'; d.style.top = y + 'px';
      document.body.appendChild(d); setTimeout(() => d.remove(), 800); },
    el() { let d = document.querySelector('.__hl'); if (!d) { d = document.createElement('div'); d.className = '__hl'; document.body.appendChild(d); } return d; },
    place(r, pad) { Object.assign(this.el().style, { left: (r.left - pad) + 'px', top: (r.top - pad) + 'px', width: (r.width + 2 * pad) + 'px', height: (r.height + 2 * pad) + 'px', opacity: r.height < 10 ? 0 : 1 }); },
    // the part of t that is really visible: cut by every scrolling or clipping parent (so a ring never covers a header)
    vis(t) {
      const r = t.getBoundingClientRect(); let L = r.left, T = r.top, R = r.right, B = r.bottom;
      for (let x = t.parentElement; x && x !== document.body; x = x.parentElement) {
        const s = getComputedStyle(x);
        if (s.overflowX !== 'visible' || s.overflowY !== 'visible') { const q = x.getBoundingClientRect(); L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); }
      }
      for (const h of this.hdrs || []) { const q = h.getBoundingClientRect(); if (q.top <= 2) T = Math.max(T, q.bottom); }   // app header stays on top
      return { left: L, top: T, width: Math.max(0, R - L), height: Math.max(0, B - T) };
    },
    track(t, pad = 5) { this.target = t; this.pad = pad;
      const cw = (document.querySelector('main') || document.body).getBoundingClientRect().width || innerWidth;
      this.hdrs = [...document.querySelectorAll('header, nav, div')].filter(x => { const s = getComputedStyle(x); if (s.position !== 'fixed' && s.position !== 'sticky') return false;
        const q = x.getBoundingClientRect(); return q.top <= 2 && q.bottom > 0 && q.bottom < innerHeight * 0.45 && q.width > cw * 0.8 && !x.contains(t); });
      this.place(this.vis(t), pad);
      if (!this.loop) { const f = () => { if (this.target && document.querySelector('.__hl')) this.place(this.vis(this.target), this.pad); requestAnimationFrame(f); }; this.loop = true; requestAnimationFrame(f); } },
    clear() { this.target = null; document.querySelectorAll('.__hl').forEach(e => e.remove()); },
    // find the smallest visible element whose text contains s (or matches regex source rx)
    find(s, rx, sel) {
      const test = t => rx ? new RegExp(s, 'i').test(t) : t.includes(s);
      const cands = [...document.querySelectorAll(sel || 'button,a,h1,h2,h3,h4,p,span,div,label,strong,input,select')]
        .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && test((e.innerText || e.placeholder || e.value || '').trim()); });
      // shortest text first; on a tie between nested elements (a wrapper div and its button), prefer the control, else the inner one
      const pri = e => /^(BUTTON|A|LABEL|INPUT|SELECT|TEXTAREA)$/.test(e.tagName) ? 0 : 1;
      cands.sort((a, b) => ((a.innerText || '').length - (b.innerText || '').length) ||
        ((a.contains(b) || b.contains(a)) ? (pri(a) - pri(b) || (a.contains(b) ? 1 : -1)) : 0));
      return cands[0] || null;
    },
    // nearest ancestor that looks like a card (border, shadow or background) and is big enough, never taller than 72% of the screen
    card(e, minW = 300, minH = 70) {
      let best = e;
      for (let x = e; x && x !== document.body; x = x.parentElement) {
        const r = x.getBoundingClientRect(), s = getComputedStyle(x);
        if (r.height > innerHeight * 0.72) break;
        best = x;
        const looks = (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none') || s.boxShadow !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor);
        if (r.width >= minW && r.height >= minH && looks) return x;
      }
      return best;
    },
  };
  if (window.__desk) window.__vh.cursor();
};

async function main() {
  // FAKE_CAM=<file.y4m>: Chromium's fake camera shows this (labelled sample photo) for live-camera screens
  const cam = process.env.FAKE_CAM;
  // --force-device-scale-factor: without it the headless screencast sends CSS-pixel frames (360x640 / 1280x720) that would have
  // to be upscaled; with it the frames are real device pixels (1080x1920 / 1920x1080), so text stays sharp
  const args = [`--force-device-scale-factor=${DPR}`];
  if (cam) args.push('--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + cam);
  const browser = await chromium.launch({ args });
  const segs = SEGMENTS.filter(s => only.length === 0 || only.includes(s.id));
  for (const seg of segs) {
    const dir = path.join(outDir, seg.id); fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(path.join(dir, 'frames'), { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, isMobile: !DESK, hasTouch: !DESK, locale: 'mr-IN',
      geolocation: { latitude: 18.5204, longitude: 73.8567 }, permissions: cam ? ['geolocation', 'camera'] : ['geolocation'] });
    // seg.firstLaunch: empty storage, so the take starts as a brand-new visitor sees it (welcome steps, "What's New", English)
    if (!seg.firstLaunch) await ctx.addInitScript(lang => { localStorage.setItem('aiec_first_launch_flag', 'false'); localStorage.setItem('aiec_app_version', '1.0.1'); localStorage.setItem('aiec_app_lang', lang); }, seg.lang || 'mr');
    // SHOW_OWNER=1 keeps the owner's name as the app shows it (the ads, until plan issue 11 is decided); default: masked
    if (process.env.SHOW_OWNER) await ctx.addInitScript(() => { window.__showOwner = true; });
    if (DESK) await ctx.addInitScript(() => { window.__desk = true; });
    if (seg.ownerAs) await ctx.addInitScript(c => { window.__ownerAs = c; }, seg.ownerAs);
    if (seg.keep) await ctx.addInitScript(k => { window.__keep = k; }, seg.keep);
    const page = await ctx.newPage();
    page.on('dialog', d => d.dismiss().catch(() => {}));
    page.setDefaultTimeout(6000);
    const A = actions(page);
    await page.goto(APP, { waitUntil: 'networkidle', timeout: 60000 });
    await sleep(3200);
    await page.evaluate(HELPERS, GOLD);
    for (const step of seg.setup || []) await step(A);
    await page.evaluate(HELPERS, GOLD); await A.clear();
    await sleep(900);

    const cdp = await ctx.newCDPSession(page);
    const frames = [];
    cdp.on('Page.screencastFrame', async f => {
      const n = frames.length; const file = `f${String(n).padStart(5, '0')}.jpg`;
      fs.writeFileSync(path.join(dir, 'frames', file), Buffer.from(f.data, 'base64'));
      frames.push({ file, t: f.metadata.timestamp });
      cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: W * DPR, maxHeight: H * DPR, everyNthFrame: 1 });
    await sleep(300);
    const markers = [];
    for (const sc of seg.scenes) {
      await page.evaluate(HELPERS, GOLD);
      const t0 = Date.now() / 1000, dur = estDur(sc.id); A.t0 = t0;
      try { await sc.run(A, dur); } catch (e) { console.log(`[${seg.id}/${sc.id}] action error: ${e.message.split('\n')[0]}`); }
      const left = dur - (Date.now() / 1000 - t0);
      if (left > 0) await sleep(left * 1000);
      const leak = process.env.SHOW_OWNER ? 0 : await page.evaluate(() => { const t = [...JSON.parse(localStorage.getItem('__ownTok') || '[]'), ...JSON.parse(localStorage.getItem('__ownTokEn') || '[]')]; const vals = [...document.querySelectorAll('input, textarea')].map(i => i.value).join(' '); return t.filter(w => document.body.innerText.includes(w) || vals.includes(w)).length; }).catch(() => 0);
      if (leak) console.log(`[${seg.id}/${sc.id}] WARNING: ${leak} owner-name word(s) still on screen`);
      markers.push({ id: sc.id, start: t0, end: Date.now() / 1000, est: dur });
    }
    await A.clear();
    await sleep(400);
    await cdp.send('Page.stopScreencast');
    await sleep(300);
    fs.writeFileSync(path.join(dir, 'frames.json'), JSON.stringify(frames));
    fs.writeFileSync(path.join(dir, 'markers.json'), JSON.stringify(markers, null, 1));
    console.log(`${seg.id}: ${frames.length} frames, ${markers.length} scenes, ${(markers.at(-1).end - markers[0].start).toFixed(1)}s`);
    await ctx.close();
  }
  await browser.close();
}

// ---------- action helpers ----------
function actions(page) {
  const A = {
    page, sleep,
    remain(d) { return d - (Date.now() / 1000 - A.t0); },
    async clear() { await page.evaluate(() => window.__vh && window.__vh.clear()); },
    // locate in-page: q = 'text' | {rx:'regex'} | {sel:'css', text?:'...'}; returns rect after scrolling into view
    async locate(q, { block = 'center', card = false, minW, minH } = {}) {
      const r = await page.evaluate(([q, block, card, minW, minH]) => {
        let e;
        if (typeof q === 'string') e = window.__vh.find(q, false);
        else if (q.rx) e = window.__vh.find(q.rx, true, q.sel);
        else if (q.sel) e = [...document.querySelectorAll(q.sel)].filter(x => x.getBoundingClientRect().width > 0 && (!q.text || (x.innerText || '').includes(q.text)))[q.nth || 0];
        if (!e) return null;
        window.__hit = e;                 // the matched element itself (a tap uses its button if the ring target is a plain container)
        if (card) e = window.__vh.card(e, minW || 300, minH || 70);
        window.__tgt = e;
        return true;
      }, [q, block, card, minW, minH]);
      if (!r) throw new Error('not found: ' + JSON.stringify(q));
      if (block === 'none') return page.evaluate(() => { const r = window.__tgt.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; });
      // place the target between the app header and the caption band (captions sit at ~64-78% of the height)
      // a target inside a scrolling panel (e.g. the lead-form dialog) is placed inside that panel's visible part, below its own header
      const zone = () => page.evaluate(([block, capTop]) => {
        const cw = (document.querySelector('main') || document.body).getBoundingClientRect().width || innerWidth;
        const hdr = Math.max(0, ...[...document.querySelectorAll('header, nav, div')].filter(x => { const s = getComputedStyle(x); if (s.position !== 'fixed' && s.position !== 'sticky') return false;
          const q = x.getBoundingClientRect(); return q.top <= 2 && q.bottom > 0 && q.bottom < innerHeight * 0.45 && q.width > cw * 0.8; }).map(x => x.getBoundingClientRect().bottom));
        let sc = window.__tgt.parentElement;
        for (; sc && sc !== document.body && sc !== document.documentElement; sc = sc.parentElement) {
          const s = getComputedStyle(sc); if (/(auto|scroll)/.test(s.overflowY) && sc.scrollHeight > sc.clientHeight + 4) break; }
        window.__sc = (sc && sc !== document.body && sc !== document.documentElement) ? sc : null;
        const cr = window.__sc ? window.__sc.getBoundingClientRect() : { top: 0, bottom: innerHeight };
        const capped = window.__desk && window.__tgt.closest('aside') ? 1 : capTop;
        const top = Math.max(hdr, cr.top) + 10, bot = Math.min(innerHeight * capped, cr.bottom - 10), r0 = window.__tgt.getBoundingClientRect();
        if (block !== 'start' && r0.height <= bot - top) return (r0.top < top || r0.bottom > bot) ? (r0.top + r0.height / 2) - (top + bot) / 2 : 0;
        return Math.abs(r0.top - top) > 4 ? r0.top - top : 0;
      }, [block, CAPTOP]);
      let delta = await zone();
      if (Math.abs(delta) > 2) { await page.evaluate(dy => (window.__sc || window).scrollBy({ top: dy, behavior: 'smooth' }), delta); await A.settle(); }
      delta = await zone();   // still off: e.g. a nested panel
      if (Math.abs(delta) > 24) { await page.evaluate(() => window.__tgt.scrollIntoView({ behavior: 'smooth', block: 'center' })); await A.settle(); await A.sleep(250); }
      return page.evaluate(() => { const r = window.__tgt.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; });
    },
    async point(b) { if (!DESK) return; await page.evaluate(([x, y]) => window.__vh.cursor(x, y), [b.left + b.width / 2, b.top + b.height / 2]); await sleep(620); },
    async tap(q, after = 1100, opts = {}) {
      const b = await A.locate(q, opts);
      await A.point(b);
      await page.evaluate(([x, y]) => window.__vh.ripple(x, y), [b.left + b.width / 2, b.top + b.height / 2]);
      await sleep(330);
      await page.evaluate(() => { const K = 'button,a,[role=button],label'; const e = window.__tgt; const c = e.closest(K) || (window.__hit && window.__hit.closest(K)) || e; c.click(); });
      await sleep(after);
      await page.evaluate(HELPERS, GOLD);
    },
    async hl(q, ms = 1600, opts = {}) {
      await A.locate(q, opts);
      await page.evaluate(pad => window.__vh.track(window.__tgt, pad), opts.pad ?? 5);
      await sleep(ms);
    },
    async spread(items, d, fn, reserve = 0.3) { const each = Math.max(1.0, (A.remain(d) - reserve) / items.length); for (const it of items) { const t = Date.now(); await fn(it, 1).catch(e => console.log('  spread miss', JSON.stringify(it), e.message.split('\n')[0])); const used = Date.now() - t; if (each * 1000 - used > 0) await sleep(each * 1000 - used); } },
    async settle() { let last = -1, same = 0; for (let i = 0; i < 40 && same < 3; i++) { await sleep(90); const y = await page.evaluate(() => `${window.scrollY}:${window.__sc ? window.__sc.scrollTop : 0}`); same = (y === last) ? same + 1 : 0; last = y; } },
    async top() { await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await A.settle(); },
    async scrollBy(dy, ms = 1100) { await page.evaluate(dy => window.scrollBy({ top: dy, behavior: 'smooth' }), dy); await sleep(ms); },
    // open a screen from the "More" sheet (bottom menu, last button) by its English label
    async go(label, after = 1400, show = !A.fast) {
      await A.clear();
      const more = await page.evaluate(() => {
        const navs = [...document.querySelectorAll('nav, div')].filter(e => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return s.position === 'fixed' && r.bottom >= innerHeight - 2 && r.height < 90 && r.width > 300 && e.querySelectorAll('button').length >= 3; });
        const nav = navs[0]; if (!nav) return null; const bs = [...nav.querySelectorAll('button')]; const b = bs[bs.length - 1]; window.__tgt = b; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      if (!more) throw new Error('no bottom menu');
      if (show) { await page.evaluate(([x, y]) => window.__vh.ripple(x, y), [more.x, more.y]); await sleep(300); }
      await page.evaluate(() => window.__tgt.click()); await sleep(show ? 700 : 450);
      const tile = await page.evaluate(label => {
        const labels = Array.isArray(label) ? label : [label];
        const bs = [...document.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); const t = (b.innerText || '').replace(/\s+/g, ' '); return r.width > 70 && r.width < 140 && r.height > 45 && labels.some(l => t.includes(l)); });
        const b = bs[bs.length - 1]; if (!b) return null; b.scrollIntoView({ block: 'center' }); window.__tgt = b; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }, label);
      if (!tile) throw new Error('no screen tile ' + label);
      await sleep(250);
      if (show) { await page.evaluate(([x, y]) => window.__vh.ripple(x, y), [tile.x, tile.y]); await sleep(350); }
      await page.evaluate(() => window.__tgt.click()); await sleep(250);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await sleep(Math.max(200, after - 250));
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.evaluate(HELPERS, GOLD);
    },
    // type into a text box like a person (q locates the input; Playwright typing works with React inputs)
    async fill(q, text, opts = {}) {
      const b = await A.locate(q, opts);
      await A.point(b);
      await page.evaluate(([x, y]) => window.__vh.ripple(x, y), [b.left + b.width / 2, b.top + b.height / 2]);
      await page.evaluate(() => { window.__tgt.focus(); });
      await page.keyboard.press('Control+A');           // replace any default value (e.g. a prefilled 1500)
      await page.keyboard.type(text, { delay: opts.delay || 55 });
      await sleep(300);
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
    },
    // hide buttons a role should not see (e.g. admin decisions on a technician screen); stays hidden on re-render
    async hide(rx) {
      await page.evaluate(src => { const r = new RegExp(src, 'i');
        const run = () => document.querySelectorAll('button').forEach(b => { if (r.test((b.innerText || '').trim())) b.style.setProperty('display', 'none', 'important'); });
        run(); (window.__hideObs = window.__hideObs || []).push(new MutationObserver(run)); window.__hideObs[window.__hideObs.length - 1].observe(document.body, { childList: true, subtree: true });
      }, rx);
    },
    // demo login (setup, not recorded)
    async login(persona) {
      await page.evaluate(p => { const b = [...document.querySelectorAll('button')].find(b => (b.innerText || '').includes(p)); b.click(); }, persona);
      await sleep(3200);
    },
    async dismiss() { await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /Acknowledge|Dismiss/i.test(b.innerText || '')); if (b) b.click(); }); await sleep(500); },
  };
  return A;
}

const SEGMENTS = require(path.resolve(process.env.SEGMENTS))(APP);
main().catch(e => { console.error(e); process.exit(1); });
