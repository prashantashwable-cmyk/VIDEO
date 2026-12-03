// Caption layers and end cards for the full-screen ads (1080x1920, transparent PNGs).
// Usage: node overlays_fs.js <ads.json> <layersDir>   (layersDir must already hold qr_<adId>.png from qr_fs.py)
// Caption box sits at 64-78% of the height: above the app's bottom menu and clear of the Reels/Shorts caption area.
// A scene with "caption": "top" puts it near the top instead (for screens whose action happens in that band, e.g. a bottom sheet).
// Writes caption PNGs, end_<adId>.png and layers.json (caption chunks with relative weights for timing).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [adsPath, outDir] = process.argv.slice(2);
const ads = JSON.parse(fs.readFileSync(adsPath, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const FONT = path.resolve(__dirname, '../../aiec-video/assets/fonts');
const url = f => 'file://' + path.join(FONT, f);
const CSS = `
@font-face{font-family:Mukta;src:url('${url('Mukta-Regular.ttf')}');font-weight:400}
@font-face{font-family:Mukta;src:url('${url('Mukta-SemiBold.ttf')}');font-weight:600}
@font-face{font-family:Mukta;src:url('${url('Mukta-Bold.ttf')}');font-weight:700}
*{margin:0;padding:0;box-sizing:border-box} html,body{width:1080px;height:1920px;background:transparent;font-family:Mukta,sans-serif}
.cap{position:absolute;left:54px;right:54px;bottom:${1920 - 1500}px;background:rgba(9,58,47,.94);border:3px solid #B8873D;border-radius:30px;
  padding:26px 38px 30px;box-shadow:0 14px 40px rgba(0,0,0,.35)}
.cap.top{bottom:auto;top:120px}
.row{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
.key{color:#1b1206;background:#D9A957;font-weight:700;font-size:34px;line-height:1.25;padding:4px 20px;border-radius:999px}
.demo{color:#e9dcc3;font-size:24px;font-weight:600;border:2px solid rgba(233,220,195,.45);padding:2px 14px;border-radius:999px;white-space:nowrap}
.txt{color:#fff;font-weight:600;font-size:56px;line-height:1.32;text-shadow:0 2px 6px rgba(0,0,0,.25)}
`;
// split narration into caption chunks (≤ ~46 chars), at sentence and comma boundaries
function chunks(text) {
  const parts = text.split(/(?<=[.?!।,])\s+/).map(s => s.trim()).filter(Boolean);
  const out = []; let cur = '';
  for (const p of parts) {
    if (!cur) cur = p; else if ((cur + ' ' + p).length <= 46) cur += ' ' + p; else { out.push(cur); cur = p; }
  }
  if (cur) out.push(cur);
  return out.map(s => s.replace(/,$/, ''));
}
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  const layers = { scenes: {}, ends: {} };
  for (const ad of ads.chapters) {
    for (const sc of ad.scenes) {
      const list = [];
      for (const [i, c] of chunks(sc.narration).entries()) {
        await page.setContent(`<style>${CSS}</style><div class="cap${sc.caption === 'top' ? ' top' : ''}"><div class="row"><span class="key">${esc(sc.key)}</span><span class="demo">डेमो · उदाहरण माहिती</span></div><div class="txt" id="t">${esc(c)}</div></div>`);
        await page.evaluate(() => document.fonts.ready);
        // shrink if more than 2 lines
        await page.evaluate(() => { const t = document.getElementById('t'); let fs = 56; while (t.offsetHeight > fs * 1.32 * 2 + 4 && fs > 40) { fs -= 2; t.style.fontSize = fs + 'px'; } });
        const file = `cap_${sc.id}_${i}.png`;
        await page.screenshot({ path: path.join(outDir, file), omitBackground: true });
        list.push({ file, text: c, weight: c.length + 6 });
      }
      layers.scenes[sc.id] = list;
    }
    // end card
    const qr = 'data:image/png;base64,' + fs.readFileSync(path.resolve(outDir, `qr_${ad.id}.png`)).toString('base64');
    const steps = ad.cta_steps.map((s, i) => `<div class="st"><b>${i + 1}</b><span>${esc(s)}</span></div>`).join('<div class="ar">›</div>');
    await page.setContent(`<style>${CSS}
      body{background:radial-gradient(120% 80% at 50% 0%,#14604e 0%,#0b3d32 45%,#06241d 100%);color:#fff}
      .wrap{position:absolute;inset:0;padding:150px 80px 120px;display:flex;flex-direction:column;align-items:center;text-align:center}
      .brand{font-weight:700;font-size:44px;letter-spacing:10px;color:#D9A957}
      .brand2{font-weight:600;font-size:46px;color:#f3ead8;margin-top:6px}
      .line{width:160px;height:4px;background:#B8873D;margin:34px 0;border-radius:4px}
      .role{font-size:38px;font-weight:700;color:#1b1206;background:#D9A957;padding:6px 30px;border-radius:999px}
      .cta{font-size:76px;font-weight:700;line-height:1.2;margin:34px 0 30px}
      .steps{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap}
      .st{display:flex;align-items:center;gap:12px;background:rgba(255,255,255,.08);border:2px solid rgba(217,169,87,.6);border-radius:22px;padding:12px 20px;font-size:34px;font-weight:600}
      .st b{width:48px;height:48px;border-radius:50%;background:#D9A957;color:#1b1206;display:flex;align-items:center;justify-content:center;font-size:30px}
      .ar{font-size:50px;color:#D9A957}
      .qr{margin-top:46px;background:#fff;padding:18px;border-radius:28px;box-shadow:0 18px 50px rgba(0,0,0,.4)} .qr img{width:430px;height:430px;display:block}
      .url{margin-top:22px;font-size:30px;color:#e9dcc3;font-weight:600;word-break:break-all}
      .tag{position:absolute;bottom:150px;left:0;right:0;font-size:44px;font-weight:700;color:#D9A957}
      .note{position:absolute;bottom:90px;left:0;right:0;font-size:26px;color:rgba(233,220,195,.75)}
    </style><div class="wrap"><div class="brand">ALL INDIA ELEVATORS</div><div class="brand2">ऑल इंडिया एलिव्हेटर्स कंपनी</div><div class="line"></div>
      <div class="role">${esc(ad.role)}</div><div class="cta">${esc(ad.cta)}</div><div class="steps">${steps}</div>
      <div class="qr"><img src="${qr}"></div><div class="url">${esc(ads.app.replace('https://', '').replace(/\/$/, ''))}</div>
      <div class="tag">${esc(ads.tagline)}</div><div class="note">व्हिडिओतील नावे, रक्कम आणि आकडे डेमो मोडमधील उदाहरणे आहेत.</div></div>`);
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(150);
    const ef = `end_${ad.id}.png`;
    await page.screenshot({ path: path.join(outDir, ef) });
    layers.ends[ad.id] = ef;
    console.log(ad.id, Object.values(layers.scenes).length, 'scenes');
  }
  fs.writeFileSync(path.join(outDir, 'layers.json'), JSON.stringify(layers, null, 1));
  await browser.close();
})();
