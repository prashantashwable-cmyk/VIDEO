// Render the PNG layers for the explainer video (Chromium shapes Devanagari correctly).
// Usage: node overlays.js <script.json> <outDir>
// Writes: bg_<scene>.png (opaque), bezel.png (transparent), sub_<scene>_<k>.png (transparent),
//         card_<chapter>.png and card_title.png (opaque), and layers.json (subtitle chunks + layout).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [scriptPath, outDir] = process.argv.slice(2);
const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const FONTS = path.resolve(__dirname, '../assets/fonts');

// Layout (1920x1080). Phone screen keeps the recording's 860x1864 aspect.
const L = { W: 1920, H: 1080, screen: { x: 1300, y: 62, w: 440, h: 954 }, bezel: 16, subBox: { x: 110, y: 838, w: 1080, h: 190 } };

const LOGO = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" rx="14" fill="#23262f"/>
<rect x="19" y="12" width="26" height="40" rx="3" fill="none" stroke="#c9a227" stroke-width="4"/><path d="M32 12v40" stroke="#c9a227" stroke-width="3"/>
<path d="M24 26l4-5 4 5M32 38l4 5 4-5" fill="none" stroke="#fff" stroke-width="3"/></svg>`;

const CSS = `
@font-face{font-family:Mukta;src:url('file://${FONTS}/Mukta-Bold.ttf');font-weight:700}
@font-face{font-family:Mukta;src:url('file://${FONTS}/Mukta-SemiBold.ttf');font-weight:600}
@font-face{font-family:Mukta;src:url('file://${FONTS}/Mukta-Regular.ttf');font-weight:400}
@font-face{font-family:NotoDeva;src:url('file://${FONTS}/NotoSansDevanagari[wdth,wght].ttf')}
*{box-sizing:border-box;margin:0}
html,body{width:${L.W}px;height:${L.H}px;overflow:hidden;background:transparent}
.bg{position:absolute;inset:0;background:radial-gradient(1200px 800px at 75% 40%,#2e3240 0%,#1b1d25 60%,#15161c 100%)}
.stripe{position:absolute;left:0;top:0;bottom:0;width:10px;background:#c9a227}
.brand{position:absolute;left:110px;top:70px;display:flex;align-items:center;gap:20px;color:#fff}
.brand svg{width:78px;height:78px;border-radius:18px;box-shadow:0 0 0 2px #c9a22766}
.brand b{font:700 38px Mukta,sans-serif;letter-spacing:.01em;display:block}
.brand span{font:400 26px Mukta,sans-serif;color:#cfc9b8}
.chap{position:absolute;left:110px;top:250px;width:1080px}
.pill{display:inline-block;font:700 28px Mukta,sans-serif;color:#1b1d25;background:#c9a227;border-radius:999px;padding:4px 22px 2px}
.ctitle{font:600 46px/1.25 Mukta,sans-serif;color:#fff;margin-top:18px}
.key{position:absolute;left:110px;top:470px;width:1080px;font:700 78px/1.2 Mukta,sans-serif;color:#f2d36b}
.dots{position:absolute;left:112px;top:770px;display:flex;gap:12px}
.dots i{width:16px;height:16px;border-radius:50%;background:#4a4e5c}.dots i.on{background:#c9a227}.dots i.done{background:#8a7a45}
.phoneShadow{position:absolute;left:${L.screen.x - L.bezel}px;top:${L.screen.y - L.bezel}px;width:${L.screen.w + 2 * L.bezel}px;height:${L.screen.h + 2 * L.bezel}px;
  border-radius:64px;background:#0b0c10;box-shadow:0 30px 80px rgba(0,0,0,.55),0 0 0 2px #3a3d48}
.bezel{position:absolute;left:${L.screen.x - L.bezel}px;top:${L.screen.y - L.bezel}px;width:${L.screen.w + 2 * L.bezel}px;height:${L.screen.h + 2 * L.bezel}px;
  border-radius:64px;border:${L.bezel}px solid #0b0c10;box-shadow:0 0 0 2px #3a3d48}
.sub{position:absolute;left:${L.subBox.x}px;top:${L.subBox.y}px;width:${L.subBox.w}px;height:${L.subBox.h}px;display:flex;align-items:flex-end}
.sub div{font:500 40px/1.45 NotoDeva,sans-serif;color:#fff;background:rgba(10,11,15,.72);border-radius:16px;padding:14px 26px 12px;border-left:6px solid #c9a227}
.card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:22px}
.card svg{width:150px;height:150px;border-radius:32px;box-shadow:0 0 0 3px #c9a22788}
.card .n{font:700 44px Mukta,sans-serif;color:#c9a227;letter-spacing:.04em}
.card .t{font:700 96px/1.15 Mukta,sans-serif;color:#fff;max-width:1500px}
.card .e{font:400 34px Inter,sans-serif;color:#a9a493}
`;

const page_ = body => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;

// split narration into caption chunks of <= max chars, at sentence then comma boundaries
function chunks(text, max = 86) {
  const sents = text.match(/[^.!?।]+[.!?।]?/g).map(s => s.trim()).filter(Boolean);
  const out = [];
  for (const s of sents) {
    if (s.length <= max) { out.push(s); continue; }
    let cur = '';
    for (const part of s.split(/(?<=,)\s+/)) {
      if ((cur + ' ' + part).trim().length > max && cur) { out.push(cur.trim()); cur = part; } else cur = (cur + ' ' + part).trim();
    }
    if (cur) out.push(cur.trim());
  }
  // merge very short neighbours
  const merged = [];
  for (const c of out) { if (merged.length && (merged.at(-1) + ' ' + c).length <= max && (c.length < 28 || merged.at(-1).length < 28)) merged[merged.length - 1] += ' ' + c; else merged.push(c); }
  return merged;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: L.W, height: L.H }, deviceScaleFactor: 1 });
  const shot = async (html, file, transparent = false) => {
    await page.setContent(page_(html), { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(outDir, file), omitBackground: transparent });
  };
  const layers = { layout: L, scenes: {} };

  await shot(`<div class="bezel"></div>`, 'bezel.png', true);
  await shot(`<div class="bg"></div><div class="stripe"></div><div class="card">${LOGO}<div class="t">${script.title.split(' — ')[0]}</div>
    <div class="n">${script.title.split(' — ')[1] || ''}</div><div class="e">How to use the app · Marathi</div></div>`, 'card_title.png');

  for (const ch of script.chapters) {
    await shot(`<div class="bg"></div><div class="stripe"></div><div class="card">${LOGO}<div class="n">भाग ${ch.num}</div>
      <div class="t">${ch.title}</div><div class="e">Chapter ${ch.num} · ${ch.title_en}</div></div>`, `card_${ch.id}.png`);
    for (const [i, sc] of ch.scenes.entries()) {
      const dots = ch.scenes.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'on' : ''}"></i>`).join('');
      await shot(`<div class="bg"></div><div class="stripe"></div>
        <div class="brand">${LOGO}<div><b>AIEC एलिव्हेटर OS</b><span>ॲप कसे वापरावे</span></div></div>
        <div class="chap"><span class="pill">भाग ${ch.num}</span><div class="ctitle">${ch.title}</div></div>
        <div class="key">${sc.key}</div><div class="dots">${dots}</div><div class="phoneShadow"></div>`, `bg_${sc.id}.png`);
      const cs = chunks(sc.narration);
      layers.scenes[sc.id] = cs.map((text, k) => ({ file: `sub_${sc.id}_${k}.png`, text, weight: text.length }));
      for (const [k, text] of cs.entries()) await shot(`<div class="sub"><div>${text}</div></div>`, `sub_${sc.id}_${k}.png`, true);
    }
  }
  fs.writeFileSync(path.join(outDir, 'layers.json'), JSON.stringify(layers, null, 1));
  await browser.close();
  console.log('layers written to', outDir);
})();
