// Render PNG layers for the vertical role ads (1080x1920), keeping text inside the social "safe zone"
// (Reels/Shorts/Status cover roughly the top 220 px, bottom 380 px and right 140 px with their own UI).
// Usage: node overlays_ads.js <ads.json> <outDir>   (outDir must already hold qr_<ad>.png from qr.py)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [scriptPath, outDir] = process.argv.slice(2);
const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
const FONTS = path.resolve(__dirname, '../assets/fonts');
const BG = '#17181f';
const L = { W: 1080, H: 1920, screen: { x: 150, y: 540, w: 780, h: 860 }, rec: { w: 860, h: 1864 }, sub: { x: 70, y: 1420, w: 870, h: 170 } };
L.cropH = Math.round(L.screen.h * L.rec.w / L.screen.w);

const LOGO = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" rx="14" fill="#23262f"/>
<rect x="19" y="12" width="26" height="40" rx="3" fill="none" stroke="#c9a227" stroke-width="4"/><path d="M32 12v40" stroke="#c9a227" stroke-width="3"/>
<path d="M24 26l4-5 4 5M32 38l4 5 4-5" fill="none" stroke="#fff" stroke-width="3"/></svg>`;
const CSS = `
@font-face{font-family:Mukta;src:url('file://${FONTS}/Mukta-Bold.ttf');font-weight:700}
@font-face{font-family:Mukta;src:url('file://${FONTS}/Mukta-SemiBold.ttf');font-weight:600}
@font-face{font-family:Mukta;src:url('file://${FONTS}/Mukta-Regular.ttf');font-weight:400}
@font-face{font-family:NotoDeva;src:url('file://${FONTS}/NotoSansDevanagari[wdth,wght].ttf')}
*{box-sizing:border-box;margin:0}html,body{width:${L.W}px;height:${L.H}px;overflow:hidden;background:transparent}
.bg{position:absolute;inset:0;background:linear-gradient(180deg,#343848 0px,#252833 300px,${BG} 500px,${BG} 100%)}
.glow{position:absolute;left:0;right:0;top:1500px;height:420px;background:linear-gradient(180deg,transparent,#c9a22714)}
.brand{position:absolute;left:70px;top:80px;display:flex;align-items:center;gap:14px;color:#fff;opacity:.9}
.brand svg{width:58px;height:58px;border-radius:13px}.brand b{font:700 30px Mukta,sans-serif}
.pill{position:absolute;left:70px;top:236px;font:700 30px Mukta,sans-serif;color:${BG};background:#c9a227;border-radius:999px;padding:4px 22px 1px}
.key{position:absolute;left:70px;top:290px;width:880px;height:230px;display:flex;align-items:center;font:700 76px/1.12 Mukta,sans-serif;color:#fff}
.key.hook{font-size:88px;color:#f2d36b}
.frame{position:absolute;left:${L.screen.x}px;top:${L.screen.y}px;width:${L.screen.w}px;height:${L.screen.h}px;border-radius:30px;border:3px solid #c9a227bb;box-shadow:0 0 0 46px ${BG}}
.shadow{position:absolute;left:${L.screen.x}px;top:${L.screen.y}px;width:${L.screen.w}px;height:${L.screen.h}px;border-radius:30px;box-shadow:0 30px 90px rgba(0,0,0,.6)}
.tag{position:absolute;left:0;right:0;top:1660px;text-align:center;font:600 34px Mukta,sans-serif;color:#c9a227cc}
.sub{position:absolute;left:${L.sub.x}px;top:${L.sub.y}px;width:${L.sub.w}px;height:${L.sub.h}px;display:flex;align-items:flex-start;justify-content:center}
.sub div{font:600 42px/1.38 NotoDeva,sans-serif;color:#fff;background:rgba(8,9,12,.85);border-radius:16px;padding:12px 24px 10px;text-align:center}
.end{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding-top:250px;text-align:center}
.end svg{width:120px;height:120px;border-radius:26px;box-shadow:0 0 0 3px #c9a22788}
.end .co{font:700 40px Mukta,sans-serif;color:#fff;margin-top:18px}.end .co2{font:400 28px Mukta,sans-serif;color:#cfc9b8}
.end .cta{font:700 70px/1.15 Mukta,sans-serif;color:#f2d36b;margin-top:44px;max-width:900px}
.end .cs{font:600 34px Mukta,sans-serif;color:#fff;margin-top:14px}
.end .qr{margin-top:40px;background:#fff;border-radius:24px;padding:18px}.end .qr img{width:330px;height:330px;display:block}
.end .scan{font:400 28px Mukta,sans-serif;color:#cfc9b8;margin-top:12px}
.end .tl{font:700 38px Mukta,sans-serif;color:#c9a227;margin-top:30px}
`;
const page_ = body => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
function chunks(text, max = 70) {
  const sents = text.match(/[^.!?।]+[.!?।]?/g).map(s => s.trim()).filter(Boolean); const out = [];
  for (const s of sents) { if (s.length <= max) { out.push(s); continue; } let cur = '';
    for (const part of s.split(/(?<=,)\s+/)) { if ((cur + ' ' + part).trim().length > max && cur) { out.push(cur.trim()); cur = part; } else cur = (cur + ' ' + part).trim(); }
    if (cur) out.push(cur.trim()); }
  const m = []; for (const c of out) { if (m.length && (m.at(-1) + ' ' + c).length <= max && (c.length < 24 || m.at(-1).length < 24)) m[m.length - 1] += ' ' + c; else m.push(c); }
  return m;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: L.W, height: L.H } });
  const shot = async (html, file, transparent = false) => {
    await page.setContent(page_(html), { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(outDir, file), omitBackground: transparent });
  };
  const layers = { layout: L, scenes: {}, ends: {} };
  await shot(`<div class="frame"></div>`, 'frame.png', true);
  for (const ad of script.chapters) {
    for (const [i, sc] of ad.scenes.entries()) {
      await shot(`<div class="bg"></div><div class="glow"></div><div class="brand">${LOGO}<b>AIEC</b></div>
        <div class="pill">${ad.role}</div><div class="key${i === 0 ? ' hook' : ''}">${sc.key}</div><div class="shadow"></div>
        <div class="tag">${script.tagline}</div>`, `bg_${sc.id}.png`);
      const cs = chunks(sc.narration);
      layers.scenes[sc.id] = cs.map((text, k) => ({ file: `sub_${sc.id}_${k}.png`, text, weight: text.length }));
      for (const [k, text] of cs.entries()) await shot(`<div class="sub"><div>${text}</div></div>`, `sub_${sc.id}_${k}.png`, true);
    }
    const qr = 'data:image/png;base64,' + fs.readFileSync(path.resolve(outDir, `qr_${ad.id}.png`)).toString('base64');
    await shot(`<div class="bg"></div><div class="glow"></div><div class="end">${LOGO}<div class="co">ऑल इंडिया एलिव्हेटर्स कंपनी</div>
      <div class="co2">AIEC एलिव्हेटर OS</div><div class="cta">${ad.cta}</div><div class="cs">${ad.cta_sub}</div>
      <div class="qr"><img src="${qr}"></div><div class="scan">फोनच्या कॅमेऱ्याने स्कॅन करा</div><div class="tl">${script.tagline}</div></div>`, `end_${ad.id}.png`);
    layers.ends[ad.id] = `end_${ad.id}.png`;
  }
  fs.writeFileSync(path.join(outDir, 'layers.json'), JSON.stringify(layers, null, 1));
  await browser.close();
  console.log('ad layers written to', outDir);
})();
