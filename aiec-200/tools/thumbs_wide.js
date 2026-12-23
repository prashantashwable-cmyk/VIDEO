// YouTube thumbnails (1280x720) for the detailed 16:9 guide: one for the full video, one per chapter.
// A real frame of the chapter on the right, the Marathi title large on the left, brand green and gold.
// Usage: node thumbs_wide.js <guide-wide.json> <posterDir (aiec-guide-wide-chNN.jpg)> <outDir>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [scriptPath, posterDir, outDir] = process.argv.slice(2);
const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const FONTS = path.resolve(__dirname, '../assets/fonts');
const img = f => 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64');
const CSS = `
@font-face{font-family:Martel;src:url('file://${FONTS}/Martel-ExtraBold.ttf');font-weight:800}
@font-face{font-family:Hind;src:url('file://${FONTS}/Hind-Bold.ttf');font-weight:700}
*{box-sizing:border-box;margin:0}body{width:1280px;height:720px;overflow:hidden;background:#0a3a2f}
.bg{position:absolute;inset:0;background:radial-gradient(900px 600px at 20% 30%,#13604e,#0E4B3D 50%,#0a3a2f)}
.shot{position:absolute;right:44px;top:120px;width:640px;height:360px;border-radius:22px;overflow:hidden;transform:rotate(-2.5deg);
  box-shadow:0 30px 70px rgba(0,0,0,.55),0 0 0 8px #E6C68C}
.shot img{width:100%;height:100%;object-fit:cover}
.phone{position:absolute;right:150px;top:70px;width:326px;height:566px;border-radius:40px;transform:rotate(-2.5deg);
  box-shadow:0 30px 70px rgba(0,0,0,.55),0 0 0 8px #E6C68C;background-size:1057px 595px;background-position:-129px -14px}
.l{position:absolute;left:56px;top:0;bottom:0;width:540px;display:flex;flex-direction:column;justify-content:center;gap:18px}
.n{align-self:flex-start;font:700 34px Hind,sans-serif;color:#0E4B3D;background:#E6C68C;border-radius:999px;padding:6px 22px 0}
.t{font:800 66px/1.25 Martel,serif;color:#fff;text-shadow:0 4px 16px rgba(0,0,0,.45);text-wrap:balance}
.s{font:700 32px Hind,sans-serif;color:#E6C68C}
.brand{position:absolute;left:56px;bottom:34px;font:800 30px Martel,serif;color:#E6C68Ccc}
`;
const page_ = (shot, n, t, s, phone = false) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>
<div class="bg"></div>${phone ? `<div class="phone" style="background-image:url('${shot}')"></div>` : `<div class="shot"><img src="${shot}"></div>`}
<div class="l"><span class="n">${n}</span><div class="t">${t}</div><div class="s">${s}</div></div><div class="brand">AIEC · मराठी मार्गदर्शक</div></body></html>`;

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const shoot = async (html, file) => { await p.setContent(html, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(outDir, file), type: 'jpeg', quality: 88 }); };
  const poster = n => path.join(posterDir, `aiec-guide-wide-ch${String(n).padStart(2, '0')}.jpg`);
  await shoot(page_(img(poster(7)), 'संपूर्ण मार्गदर्शक', 'AIEC ॲप कसे वापरायचे', 'प्रत्येक स्क्रीन, प्रत्येक बटण · ४७ मिनिटे'), 'thumb-full.jpg');
  for (const ch of script.chapters) {
    const [who, what] = ch.title.includes(': ') ? ch.title.split(': ') : ['', ch.title];
    await shoot(page_(img(poster(ch.num)), `भाग ${ch.num}`, what, who || 'AIEC ॲप', ch.view === 'phone'), `thumb-ch${String(ch.num).padStart(2, '0')}.jpg`);
  }
  await b.close(); console.log('thumbnails in', outDir);
})();
