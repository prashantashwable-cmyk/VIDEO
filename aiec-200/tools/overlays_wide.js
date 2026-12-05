// Layers for the detailed 16:9 Marathi guide (1920x1080), in the app's own brand: deep green, gold, alabaster;
// Martel headlines and Hind text (the app's Devanagari pair).
// Usage: node overlays_wide.js <guide-wide.json> <outDir>
// Writes:
//   card_title.png, card_<chapter>.png      full-frame cards
//   desk chapters:  panel_<scene>_<k>.png   a lower-third caption (chapter pill, key phrase, caption chunk), cut tight;
//                                           the assembler puts it at the bottom, or at the top when the highlight is down there
//   phone chapters: side_<scene>_<k>.png    an opaque 1920x1080 backdrop: brand green, the caption column on the right;
//                   phone_frame.png         the phone bezel drawn over the screen (transparent screen with rounded corners)
//   layers.json                             per scene: files, text, weight (caption length), panel height; and the phone slot
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [scriptPath, outDir] = process.argv.slice(2);
const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const FONTS = path.resolve(__dirname, '../assets/fonts');
const C = { green: '#0E4B3D', green2: '#0a3a2f', gold: '#B8873D', goldL: '#E6C68C', bg: '#F8F6F1' };
// phone slot: the 1080x1920 recording scaled to 560x996, inside a bezel
const SLOT = { x: 250, y: 42, w: 560, h: 996, bezel: 16, r: 46 };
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
*{box-sizing:border-box;margin:0}html,body{width:1920px;height:1080px;overflow:hidden;background:transparent}
.bg{position:absolute;inset:0;background:radial-gradient(1400px 900px at 30% 20%,#13604e 0%,${C.green} 45%,${C.green2} 100%)}
.card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:26px;padding:0 160px}
.card svg{width:170px;height:170px;border-radius:38px;box-shadow:0 14px 50px rgba(0,0,0,.35)}
.card .n{font:700 44px Hind,sans-serif;color:${C.goldL};letter-spacing:.06em}
.card .t{font:800 92px/1.25 Martel,serif;color:#fff;text-wrap:balance}
.card .e{font:500 34px Hind,sans-serif;color:#cfe0d9}
.card .floors{display:flex;gap:14px;margin-top:8px}
.card .floors i{display:block;width:70px;height:14px;border-radius:7px;background:${C.gold}}.card .floors i.off{background:#ffffff22}
.card .tl{position:absolute;left:0;right:0;bottom:70px;font:700 36px Martel,serif;color:${C.goldL}cc}
#panel{position:absolute;left:40px;top:40px;width:1480px;background:rgba(10,58,47,.95);border-radius:22px;border-left:10px solid ${C.gold};
  padding:14px 34px 12px}
#panel .k{display:flex;align-items:center;gap:16px;margin-bottom:2px}
#panel .p{font:700 24px Hind,sans-serif;color:${C.green};background:${C.goldL};border-radius:999px;padding:3px 14px 0;white-space:nowrap}
#panel .h{font:700 30px/1.35 Martel,serif;color:${C.goldL}}
#panel .c{font:600 40px/1.42 Hind,sans-serif;color:#fff}
.side{position:absolute;left:900px;top:0;width:900px;height:1080px;display:flex;flex-direction:column;justify-content:center;gap:26px}
.side .p{align-self:flex-start;font:700 28px Hind,sans-serif;color:${C.green};background:${C.goldL};border-radius:999px;padding:5px 20px 0}
.side .h{font:800 64px/1.3 Martel,serif;color:${C.goldL};text-wrap:balance}
.side .c{font:600 50px/1.5 Hind,sans-serif;color:#fff;border-left:8px solid ${C.gold};padding-left:28px;min-height:230px}
.side .dots{display:flex;gap:10px;margin-top:6px}.side .dots i{width:16px;height:16px;border-radius:8px;background:#ffffff26}.side .dots i.on{background:${C.gold}}
.brand{position:absolute;left:900px;bottom:46px;display:flex;align-items:center;gap:18px;font:700 28px Martel,serif;color:${C.goldL}b0}
.brand svg{width:54px;height:54px;border-radius:13px}
.chap{position:absolute;left:900px;top:56px;font:600 30px Hind,sans-serif;color:#cfe0d9}
.frame{position:absolute;left:${SLOT.x - SLOT.bezel}px;top:${SLOT.y - SLOT.bezel}px;width:${SLOT.w + 2 * SLOT.bezel}px;height:${SLOT.h + 2 * SLOT.bezel}px;
  border-radius:${SLOT.r + SLOT.bezel}px;border:${SLOT.bezel}px solid #0b0f0d;box-shadow:0 0 0 2px #2b3a34, 0 24px 70px rgba(0,0,0,.55)}
.hole{position:absolute;left:${SLOT.bezel}px;top:${SLOT.bezel}px;width:${SLOT.w}px;height:${SLOT.h}px;border-radius:${SLOT.r}px;box-shadow:0 0 0 40px #0b0f0d}
.clipbox{position:absolute;left:${SLOT.x - SLOT.bezel}px;top:${SLOT.y - SLOT.bezel}px;width:${SLOT.w + 2 * SLOT.bezel}px;height:${SLOT.h + 2 * SLOT.bezel}px;
  border-radius:${SLOT.r + SLOT.bezel}px;overflow:hidden}
`;
const page_ = body => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
// caption chunks: whole sentences, long ones split at commas (max characters per chunk)
function chunks(text, max) {
  const sents = text.match(/[^.!?।]+[.!?।]?/g).map(s => s.trim()).filter(Boolean); const out = [];
  for (const s of sents) { if (s.length <= max) { out.push(s); continue; } let cur = '';
    for (const part of s.split(/(?<=[,;:])\s+/)) { if ((cur + ' ' + part).trim().length > max && cur) { out.push(cur.trim()); cur = part; } else cur = (cur + ' ' + part).trim(); }
    if (cur) out.push(cur.trim()); }
  const m = []; for (const c of out) { if (m.length && (m.at(-1) + ' ' + c).length <= max && (c.length < 34 || m.at(-1).length < 34)) m[m.length - 1] += ' ' + c; else m.push(c); }
  return m;
}
const floors = (k, n) => `<div class="floors">${Array.from({ length: n }, (_, i) => `<i class="${i < k ? '' : 'off'}"></i>`).join('')}</div>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const set = async html => { await page.setContent(page_(html), { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); };
  const layers = { slot: SLOT, panel_x: 400, scenes: {} };   // desk captions sit over the page, clear of the 360 px sidebar
  const N = script.chapters.length;
  const [t1, t2] = script.title.split(' — ');
  await set(`<div class="bg"></div><div class="card">${LOGO}<div class="t">${t1}</div><div class="n">${t2 || ''}</div><div class="e">${script.subtitle_en}</div>
    <div class="tl">${script.tagline}</div></div>`);
  await page.screenshot({ path: path.join(outDir, 'card_title.png') });
  // phone bezel: transparent everywhere except the frame and the screen's rounded corners
  await set(`<div class="clipbox"><div class="hole"></div></div><div class="frame"></div>`);
  await page.screenshot({ path: path.join(outDir, 'phone_frame.png'), omitBackground: true });
  for (const [ci, ch] of script.chapters.entries()) {
    await set(`<div class="bg"></div><div class="card"><div class="n">भाग ${ch.num}</div><div class="t">${ch.title}</div><div class="e">Chapter ${ch.num} · ${ch.title_en}</div>
      ${floors(ci + 1, N)}<div class="tl">${script.tagline}</div></div>`);
    await page.screenshot({ path: path.join(outDir, `card_${ch.id}.png`) });
    for (const [si, sc] of ch.scenes.entries()) {
      layers.scenes[sc.id] = { view: ch.view, parts: [] };
      if (ch.view === 'desk') {
        for (const [k, text] of chunks(sc.narration, 96).entries()) {
          await set(`<div id="panel"><div class="k"><span class="p">भाग ${ch.num}</span><span class="h">${sc.key}</span></div><div class="c">${text}</div></div>`);
          const el = await page.$('#panel'); const box = await el.boundingBox();
          const file = `panel_${sc.id}_${k}.png`;
          await el.screenshot({ path: path.join(outDir, file), omitBackground: true });
          layers.scenes[sc.id].parts.push({ file, text, weight: text.length, h: Math.round(box.height), w: Math.round(box.width) });
        }
      } else {
        const dots = `<div class="dots">${ch.scenes.map((_, i) => `<i class="${i === si ? 'on' : ''}"></i>`).join('')}</div>`;
        for (const [k, text] of chunks(sc.narration, 96).entries()) {
          await set(`<div class="bg"></div><div class="chap">भाग ${ch.num} · ${ch.title}</div>
            <div class="side"><span class="p">${si + 1} / ${ch.scenes.length}</span><div class="h">${sc.key}</div><div class="c">${text}</div>${dots}</div>
            <div class="brand">${LOGO}${script.tagline}</div>`);
          const file = `side_${sc.id}_${k}.png`;
          await page.screenshot({ path: path.join(outDir, file) });
          layers.scenes[sc.id].parts.push({ file, text, weight: text.length });
        }
      }
    }
  }
  fs.writeFileSync(path.join(outDir, 'layers.json'), JSON.stringify(layers, null, 1));
  await browser.close();
  console.log('wide layers written to', outDir);
})();
