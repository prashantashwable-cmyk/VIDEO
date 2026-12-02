// Render PNG layers for the vertical (1080x1920) version of the explainer.
// Usage: node overlays_vertical.js <script.json> <outDir>
// Writes bg_<scene>.png, frame.png (screen window border + corner masks), sub_<scene>_<k>.png,
// card_title.png, card_<chapter>.png and layers.json (caption chunks + layout).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [scriptPath, outDir] = process.argv.slice(2);
const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const FONTS = path.resolve(__dirname, '../assets/fonts');
const BG = '#1b1d25';

// Screen window shows the 860 px wide recording at 1000 px; the camera picks a 1032 px tall slice.
const L = { W: 1080, H: 1920, screen: { x: 40, y: 372, w: 1000, h: 1200 }, rec: { w: 860, h: 1864 }, sub: { x: 40, y: 1600, w: 1000, h: 290 } };
L.cropH = Math.round(L.screen.h * L.rec.w / L.screen.w);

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
.bg{position:absolute;inset:0;background:linear-gradient(180deg,#2b2f3c 0px,${BG} 360px,${BG} 100%)}
.bar{position:absolute;left:0;top:0;height:10px;background:#c9a227}
.barbg{position:absolute;left:0;right:0;top:0;height:10px;background:#3a3d48}
.brand{position:absolute;left:52px;top:42px;display:flex;align-items:center;gap:16px;color:#fff}
.brand svg{width:66px;height:66px;border-radius:15px;box-shadow:0 0 0 2px #c9a22766}
.brand b{font:700 34px Mukta,sans-serif;display:block;line-height:1.1}
.brand span{font:400 24px Mukta,sans-serif;color:#cfc9b8}
.chap{position:absolute;left:52px;top:132px;width:980px;display:flex;align-items:center;gap:14px}
.pill{font:700 26px Mukta,sans-serif;color:${BG};background:#c9a227;border-radius:999px;padding:3px 18px 1px;white-space:nowrap}
.ctitle{font:600 32px/1.2 Mukta,sans-serif;color:#fff}
.key{position:absolute;left:52px;top:196px;width:980px;height:160px;display:flex;align-items:center;font:700 62px/1.15 Mukta,sans-serif;color:#f2d36b}
.frame{position:absolute;left:${L.screen.x}px;top:${L.screen.y}px;width:${L.screen.w}px;height:${L.screen.h}px;border-radius:34px;
  border:3px solid #c9a227aa;box-shadow:0 0 0 40px ${BG}}
.sub{position:absolute;left:${L.sub.x}px;top:${L.sub.y}px;width:${L.sub.w}px;height:${L.sub.h}px;display:flex;align-items:flex-start;justify-content:center}
.sub div{font:500 46px/1.42 NotoDeva,sans-serif;color:#fff;background:rgba(10,11,15,.8);border-radius:18px;padding:16px 28px 14px;border-left:7px solid #c9a227;text-align:left}
.card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:28px;padding:0 70px}
.card svg{width:190px;height:190px;border-radius:40px;box-shadow:0 0 0 3px #c9a22788}
.card .n{font:700 52px Mukta,sans-serif;color:#c9a227;letter-spacing:.04em}
.card .t{font:700 92px/1.15 Mukta,sans-serif;color:#fff}
.card .e{font:400 34px Inter,sans-serif;color:#a9a493}
`;
const page_ = body => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;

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
  await shot(`<div class="frame"></div>`, 'frame.png', true);
  const [t1, t2] = script.title.split(' — ');
  await shot(`<div class="bg"></div><div class="card">${LOGO}<div class="t">${t1}</div><div class="n">${t2 || ''}</div><div class="e">How to use the app · Marathi</div></div>`, 'card_title.png');
  for (const ch of script.chapters) {
    await shot(`<div class="bg"></div><div class="card">${LOGO}<div class="n">भाग ${ch.num}</div><div class="t">${ch.title}</div>
      <div class="e">Chapter ${ch.num} · ${ch.title_en}</div></div>`, `card_${ch.id}.png`);
    for (const [i, sc] of ch.scenes.entries()) {
      const pct = ((i + 1) / ch.scenes.length * 100).toFixed(1);
      await shot(`<div class="bg"></div><div class="barbg"></div><div class="bar" style="width:${pct}%"></div>
        <div class="brand">${LOGO}<div><b>AIEC एलिव्हेटर OS</b><span>ॲप कसे वापरावे</span></div></div>
        <div class="chap"><span class="pill">भाग ${ch.num}</span><span class="ctitle">${ch.title}</span></div>
        <div class="key">${sc.key}</div>`, `bg_${sc.id}.png`);
      const cs = chunks(sc.narration);
      layers.scenes[sc.id] = cs.map((text, k) => ({ file: `sub_${sc.id}_${k}.png`, text, weight: text.length }));
      for (const [k, text] of cs.entries()) await shot(`<div class="sub"><div>${text}</div></div>`, `sub_${sc.id}_${k}.png`, true);
    }
  }
  fs.writeFileSync(path.join(outDir, 'layers.json'), JSON.stringify(layers, null, 1));
  await browser.close();
  console.log('vertical layers written to', outDir);
})();
