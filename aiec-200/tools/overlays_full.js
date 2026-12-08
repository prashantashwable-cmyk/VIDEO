// Layers for the FULL-SCREEN Marathi guide (the app fills the whole 1080x1920 frame), in the app's own brand:
// deep green, gold, alabaster; Martel headlines and Hind text (the app's Devanagari pair).
// Usage: node overlays_full.js <guide.json> <outDir>
// Writes card_title.png, card_<chapter>.png (full-frame cards) and panel_<scene>_<k>.png: a compact caption panel
// (chapter pill + key phrase + Marathi caption chunk), cut tight so the assembler can place it at the top or bottom.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [scriptPath, outDir] = process.argv.slice(2);
const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const FONTS = path.resolve(__dirname, '../assets/fonts');
const C = { green: '#0E4B3D', green2: '#0a3a2f', gold: '#B8873D', goldL: '#E6C68C', bg: '#F8F6F1' };
const LOGO = `<svg viewBox="0 0 192 192" xmlns="http://www.w3.org/2000/svg"><rect width="192" height="192" rx="42" fill="${C.bg}"/>
<rect x="60" y="34" width="72" height="124" rx="10" fill="none" stroke="${C.green}" stroke-width="6"/>
<rect x="78" y="52" width="36" height="8" rx="4" fill="${C.gold}"/><rect x="78" y="74" width="36" height="8" rx="4" fill="${C.gold}"/>
<rect x="78" y="96" width="36" height="8" rx="4" fill="${C.gold}"/><rect x="78" y="118" width="36" height="8" rx="4" fill="${C.green}" opacity=".25"/>
<rect x="78" y="140" width="36" height="8" rx="4" fill="${C.green}" opacity=".25"/></svg>`;
const CSS = `
@font-face{font-family:Martel;src:url('file://${FONTS}/Martel-ExtraBold.ttf');font-weight:800}
@font-face{font-family:Martel;src:url('file://${FONTS}/Martel-Bold.ttf');font-weight:700}
@font-face{font-family:Hind;src:url('file://${FONTS}/Hind-SemiBold.ttf');font-weight:600}
@font-face{font-family:Hind;src:url('file://${FONTS}/Hind-Medium.ttf');font-weight:500}
@font-face{font-family:Hind;src:url('file://${FONTS}/Hind-Bold.ttf');font-weight:700}
@font-face{font-family:Fraunces;src:url('file://${FONTS}/Fraunces.ttf')}
*{box-sizing:border-box;margin:0}html,body{width:1080px;height:1920px;overflow:hidden;background:transparent}
.bg{position:absolute;inset:0;background:linear-gradient(180deg,#125a49 0px,${C.green} 640px,${C.green2} 1920px)}
.card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:30px;padding:0 80px}
.card svg{width:200px;height:200px;border-radius:44px;box-shadow:0 14px 50px rgba(0,0,0,.35)}
.card .n{font:700 46px Hind,sans-serif;color:${C.goldL};letter-spacing:.06em}
.card .t{font:800 88px/1.3 Martel,serif;color:#fff;text-wrap:balance}
.card .e{font:500 34px Hind,sans-serif;color:#cfe0d9}
.card .floors{display:flex;flex-direction:column;gap:12px;margin-top:10px}
.card .floors i{display:block;width:150px;height:18px;border-radius:9px;background:${C.gold}}.card .floors i.off{background:#ffffff22}
.card .tl{position:absolute;left:0;right:0;bottom:180px;font:700 40px Martel,serif;color:${C.goldL}cc}
#panel{position:absolute;left:40px;top:40px;width:1000px;background:rgba(10,58,47,.94);border-radius:26px;border-left:10px solid ${C.gold};
  padding:18px 32px 16px;box-shadow:0 14px 44px rgba(0,0,0,.42)}
#panel .k{display:flex;align-items:center;gap:16px;margin-bottom:6px}
#panel .p{font:700 26px Hind,sans-serif;color:${C.green};background:${C.goldL};border-radius:999px;padding:4px 16px 0;white-space:nowrap}
#panel .h{font:700 36px/1.35 Martel,serif;color:${C.goldL}}
#panel .c{font:600 44px/1.42 Hind,sans-serif;color:#fff}
`;
const page_ = body => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
function chunks(text, max = 92) {
  const sents = text.match(/[^.!?।]+[.!?।]?/g).map(s => s.trim()).filter(Boolean); const out = [];
  for (const s of sents) { if (s.length <= max) { out.push(s); continue; } let cur = '';
    for (const part of s.split(/(?<=[,;])\s+/)) { if ((cur + ' ' + part).trim().length > max && cur) { out.push(cur.trim()); cur = part; } else cur = (cur + ' ' + part).trim(); }
    if (cur) out.push(cur.trim()); }
  const m = []; for (const c of out) { if (m.length && (m.at(-1) + ' ' + c).length <= max && (c.length < 30 || m.at(-1).length < 30)) m[m.length - 1] += ' ' + c; else m.push(c); }
  return m;
}
// the floor indicator lights one more floor per chapter, like the lift going up through the guide
const floors = (k, n) => `<div class="floors">${Array.from({ length: n }, (_, i) => `<i class="${i < n - k ? 'off' : ''}"></i>`).join('')}</div>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  const set = async html => { await page.setContent(page_(html), { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); };
  const layers = { scenes: {} };
  const N = script.chapters.length;
  const [t1, t2] = script.title.split(' — ');
  await set(`<div class="bg"></div><div class="card">${LOGO}<div class="t">${t1}</div><div class="n">${t2 || ''}</div><div class="e">${script.subtitle_en}</div>
    <div class="tl">${script.tagline}</div></div>`);
  await page.screenshot({ path: path.join(outDir, 'card_title.png') });
  for (const [ci, ch] of script.chapters.entries()) {
    await set(`<div class="bg"></div><div class="card"><div class="n">भाग ${ch.num}</div><div class="t">${ch.title}</div><div class="e">Chapter ${ch.num} · ${ch.title_en}</div>
      ${floors(Math.min(ci + 1, 6), 6)}<div class="tl">${script.tagline}</div></div>`);
    await page.screenshot({ path: path.join(outDir, `card_${ch.id}.png`) });
    for (const sc of ch.scenes) {
      const cs = chunks(sc.narration);
      layers.scenes[sc.id] = [];
      for (const [k, text] of cs.entries()) {
        await set(`<div id="panel"><div class="k"><span class="p">भाग ${ch.num}</span><span class="h">${sc.key}</span></div><div class="c">${text}</div></div>`);
        const el = await page.$('#panel'); const box = await el.boundingBox();
        const file = `panel_${sc.id}_${k}.png`;
        await el.screenshot({ path: path.join(outDir, file), omitBackground: true });
        layers.scenes[sc.id].push({ file, text, weight: text.length, h: Math.round(box.height) });
      }
    }
  }
  fs.writeFileSync(path.join(outDir, 'layers.json'), JSON.stringify(layers, null, 1));
  await browser.close();
  console.log('guide layers written to', outDir);
})();
