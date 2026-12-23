// PNG layers for the vertical role ads (1080x1920) in the app's own brand: deep green field, gold, alabaster,
// Martel headlines and Hind captions (the app's Devanagari pair). Text stays inside the social "safe zone"
// (Reels/Shorts/Status cover roughly the top 220 px, the bottom 380 px and the right 140 px with their own buttons).
// Usage: node overlays_ads.js <ads.json> <outDir>   (outDir may hold qr_<ad>.png from qr.py)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [scriptPath, outDir] = process.argv.slice(2);
const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const FONTS = path.resolve(__dirname, '../assets/fonts');
const C = { green: '#0E4B3D', green2: '#0a3a2f', gold: '#B8873D', goldL: '#E6C68C', bg: '#F8F6F1', ink: '#2A2723' };
// screen window and the part of the 1080x1920 recording it shows (follow-camera pans inside the recording)
const L = { W: 1080, H: 1920, screen: { x: 110, y: 560, w: 860, h: 840 }, rec: { w: 1080, h: 1920 }, sub: { x: 60, y: 1428, w: 900 } };
L.cropH = Math.round(L.screen.h * L.rec.w / L.screen.w);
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
*{box-sizing:border-box;margin:0}html,body{width:${L.W}px;height:${L.H}px;overflow:hidden;background:transparent}
.bg{position:absolute;inset:0;background:linear-gradient(180deg,#125a49 0px,${C.green} 520px,${C.green2} 1920px)}
.floors{position:absolute;right:60px;top:84px;display:flex;flex-direction:column;gap:9px}
.floors i{display:block;width:64px;height:12px;border-radius:6px;background:${C.gold}}.floors i.off{background:#ffffff22}
.brand{position:absolute;left:60px;top:76px;display:flex;align-items:center;gap:16px}
.brand svg{width:66px;height:66px;border-radius:15px}.brand b{font:600 40px Fraunces,serif;color:#fff;letter-spacing:.02em}
.pill{position:absolute;left:60px;top:236px;font:700 32px Hind,sans-serif;color:${C.green};background:${C.goldL};border-radius:999px;padding:6px 24px 2px}
.key{position:absolute;left:60px;top:300px;width:900px;height:230px;display:flex;align-items:center;font:800 70px/1.3 Martel,serif;color:#fff;text-wrap:balance}
.key.hook{color:${C.goldL};font-size:76px}
.frame{position:absolute;left:${L.screen.x}px;top:${L.screen.y}px;width:${L.screen.w}px;height:${L.screen.h}px;border-radius:34px;border:4px solid ${C.gold};box-shadow:0 0 0 60px ${C.green2}}
.shadow{position:absolute;left:${L.screen.x}px;top:${L.screen.y}px;width:${L.screen.w}px;height:${L.screen.h}px;border-radius:34px;box-shadow:0 34px 90px rgba(0,0,0,.55)}
.tag{position:absolute;left:0;right:0;top:1660px;text-align:center;font:700 36px Martel,serif;color:${C.goldL}cc}
.sub{position:absolute;left:${L.sub.x}px;top:${L.sub.y}px;width:${L.sub.w}px;display:flex;justify-content:center}
.sub div{font:600 44px/1.36 Hind,sans-serif;color:#fff;background:rgba(6,30,24,.9);border:2px solid ${C.gold}88;border-radius:18px;padding:14px 26px 8px;text-align:center}
.end{position:absolute;inset:0;background:${C.bg};display:flex;flex-direction:column;align-items:center;padding:230px 70px 0;text-align:center}
.end svg{width:170px;height:170px;border-radius:38px;box-shadow:0 10px 40px rgba(14,75,61,.18)}
.end .co{font:800 46px/1.3 Martel,serif;color:${C.green};margin-top:28px}.end .co2{font:500 30px Hind,sans-serif;color:#6b6560;margin-top:4px}
.end .cta{font:800 66px/1.32 Martel,serif;color:${C.ink};margin-top:56px;max-width:880px;text-wrap:balance}
.end .cs{font:600 38px/1.35 Hind,sans-serif;color:${C.green};margin-top:20px;max-width:860px}
.end .qr{margin-top:44px;background:#fff;border-radius:26px;padding:18px;box-shadow:0 8px 30px rgba(14,75,61,.15)}.end .qr img{width:300px;height:300px;display:block}
.end .scan{font:500 30px Hind,sans-serif;color:#6b6560;margin-top:12px}
.end .big{margin-top:60px;display:flex;flex-direction:column;gap:16px}.end .big i{display:block;width:220px;height:30px;border-radius:15px;background:${C.gold}}
.end .big i.off{background:${C.green};opacity:.18}
.end .tl{position:absolute;left:0;right:0;top:1600px;font:800 44px Martel,serif;color:${C.gold}}
`;
const page_ = body => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
function chunks(text, max = 64) {
  const sents = text.match(/[^.!?।]+[.!?।]?/g).map(s => s.trim()).filter(Boolean); const out = [];
  for (const s of sents) { if (s.length <= max) { out.push(s); continue; } let cur = '';
    for (const part of s.split(/(?<=,)\s+/)) { if ((cur + ' ' + part).trim().length > max && cur) { out.push(cur.trim()); cur = part; } else cur = (cur + ' ' + part).trim(); }
    if (cur) out.push(cur.trim()); }
  const m = []; for (const c of out) { if (m.length && (m.at(-1) + ' ' + c).length <= max && (c.length < 22 || m.at(-1).length < 22)) m[m.length - 1] += ' ' + c; else m.push(c); }
  return m;
}
const floors = n => `<div class="floors">${[0, 1, 2, 3, 4].map(i => `<i class="${i < 5 - n ? 'off' : ''}"></i>`).join('')}</div>`;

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
      // the floor indicator lights one more floor per scene, like a lift going up
      await shot(`<div class="bg"></div><div class="brand">${LOGO}<b>AIEC</b></div>${floors(i + 1)}
        <div class="pill">${ad.role}</div><div class="key${i === 0 ? ' hook' : ''}">${sc.key}</div><div class="shadow"></div>
        <div class="tag">${script.tagline}</div>`, `bg_${sc.id}.png`);
      const cs = chunks(sc.narration);
      layers.scenes[sc.id] = cs.map((text, k) => ({ file: `sub_${sc.id}_${k}.png`, text, weight: text.length }));
      for (const [k, text] of cs.entries()) await shot(`<div class="sub"><div>${text}</div></div>`, `sub_${sc.id}_${k}.png`, true);
    }
    const qrFile = path.resolve(outDir, `qr_${ad.id}.png`);
    const qr = fs.existsSync(qrFile) ? `<div class="qr"><img src="data:image/png;base64,${fs.readFileSync(qrFile).toString('base64')}"></div><div class="scan">फोनच्या कॅमेऱ्याने स्कॅन करा</div>`
      : `<div class="big"><i></i><i></i><i></i><i class="off"></i><i class="off"></i></div>`;
    await shot(`<div class="end">${LOGO}<div class="co">ऑल इंडिया एलिव्हेटर्स कंपनी</div><div class="co2">AIEC · सर्वेक्षणापासून हस्तांतरणापर्यंत</div>
      <div class="cta">${ad.cta}</div><div class="cs">${ad.cta_sub}</div>${qr}<div class="tl">${script.tagline}</div></div>`, `end_${ad.id}.png`);
    layers.ends[ad.id] = `end_${ad.id}.png`;
  }
  fs.writeFileSync(path.join(outDir, 'layers.json'), JSON.stringify(layers, null, 1));
  await browser.close();
  console.log('ad layers written to', outDir);
})();
