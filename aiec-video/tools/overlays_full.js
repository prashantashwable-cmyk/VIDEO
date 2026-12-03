// Layers for the FULL-SCREEN training video (app fills the whole 1080x1920 frame).
// Usage: node overlays_full.js <script.json> <outDir>
// Writes card_title.png, card_<chapter>.png (full-frame cards) and panel_<scene>_<k>.png: a compact caption panel
// (chapter pill + key phrase + Marathi caption chunk), cut tight so the assembler can place it at the top or bottom.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [scriptPath, outDir] = process.argv.slice(2);
const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const FONTS = path.resolve(__dirname, '../assets/fonts');
const BG = '#1b1d25';
const LOGO = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" rx="14" fill="#23262f"/>
<rect x="19" y="12" width="26" height="40" rx="3" fill="none" stroke="#c9a227" stroke-width="4"/><path d="M32 12v40" stroke="#c9a227" stroke-width="3"/>
<path d="M24 26l4-5 4 5M32 38l4 5 4-5" fill="none" stroke="#fff" stroke-width="3"/></svg>`;
const CSS = `
@font-face{font-family:Mukta;src:url('file://${FONTS}/Mukta-Bold.ttf');font-weight:700}
@font-face{font-family:Mukta;src:url('file://${FONTS}/Mukta-SemiBold.ttf');font-weight:600}
@font-face{font-family:NotoDeva;src:url('file://${FONTS}/NotoSansDevanagari[wdth,wght].ttf')}
*{box-sizing:border-box;margin:0}html,body{width:1080px;height:1920px;overflow:hidden;background:transparent}
.bg{position:absolute;inset:0;background:linear-gradient(180deg,#2b2f3c 0px,${BG} 700px)}
.card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:28px;padding:0 70px}
.card svg{width:190px;height:190px;border-radius:40px;box-shadow:0 0 0 3px #c9a22788}
.card .n{font:700 52px Mukta,sans-serif;color:#c9a227;letter-spacing:.04em}
.card .t{font:700 92px/1.15 Mukta,sans-serif;color:#fff}
.card .e{font:400 34px Inter,sans-serif;color:#a9a493}
#panel{position:absolute;left:40px;top:40px;width:1000px;background:rgba(12,13,18,.88);border-radius:24px;border-left:9px solid #c9a227;
  padding:18px 30px 20px;box-shadow:0 12px 40px rgba(0,0,0,.45)}
#panel .k{display:flex;align-items:center;gap:14px;margin-bottom:8px}
#panel .p{font:700 24px Mukta,sans-serif;color:${BG};background:#c9a227;border-radius:999px;padding:2px 14px 0;white-space:nowrap}
#panel .h{font:700 36px/1.15 Mukta,sans-serif;color:#f2d36b}
#panel .c{font:500 44px/1.42 NotoDeva,sans-serif;color:#fff}
`;
const page_ = body => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
function chunks(text, max = 92) {
  const sents = text.match(/[^.!?।]+[.!?।]?/g).map(s => s.trim()).filter(Boolean); const out = [];
  for (const s of sents) { if (s.length <= max) { out.push(s); continue; } let cur = '';
    for (const part of s.split(/(?<=,)\s+/)) { if ((cur + ' ' + part).trim().length > max && cur) { out.push(cur.trim()); cur = part; } else cur = (cur + ' ' + part).trim(); }
    if (cur) out.push(cur.trim()); }
  const m = []; for (const c of out) { if (m.length && (m.at(-1) + ' ' + c).length <= max && (c.length < 30 || m.at(-1).length < 30)) m[m.length - 1] += ' ' + c; else m.push(c); }
  return m;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  const set = async html => { await page.setContent(page_(html), { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); };
  const layers = { scenes: {} };
  const [U, UE] = script.unit || ['भाग', 'Chapter'];   // task videos say "काम N · Task N"
  const sub = script.subtitle_en || 'How to use the app · Marathi';
  const [t1, t2] = script.title.split(' — ');
  await set(`<div class="bg"></div><div class="card">${LOGO}<div class="t">${t1}</div><div class="n">${t2 || ''}</div><div class="e">${sub}</div></div>`);
  await page.screenshot({ path: path.join(outDir, 'card_title.png') });
  for (const ch of script.chapters) {
    await set(`<div class="bg"></div><div class="card">${LOGO}<div class="n">${U} ${ch.num}</div><div class="t">${ch.title}</div><div class="e">${UE} ${ch.num} · ${ch.title_en}</div></div>`);
    await page.screenshot({ path: path.join(outDir, `card_${ch.id}.png`) });
    for (const sc of ch.scenes) {
      const cs = chunks(sc.narration);
      layers.scenes[sc.id] = [];
      for (const [k, text] of cs.entries()) {
        await set(`<div id="panel"><div class="k"><span class="p">${U} ${ch.num}</span><span class="h">${sc.key}</span></div><div class="c">${text}</div></div>`);
        const el = await page.$('#panel'); const box = await el.boundingBox();
        const file = `panel_${sc.id}_${k}.png`;
        await el.screenshot({ path: path.join(outDir, file), omitBackground: true });
        layers.scenes[sc.id].push({ file, text, weight: text.length, h: Math.round(box.height) });
      }
    }
  }
  fs.writeFileSync(path.join(outDir, 'layers.json'), JSON.stringify(layers, null, 1));
  await browser.close();
  console.log('full-screen layers written to', outDir);
})();
