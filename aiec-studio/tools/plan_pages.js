// plan_pages.js <plan.html> <outPrefix>: render the plan into PNG pages split at section headings (max ~3400 px each). Example: node tools/plan_pages.js $PWD/plan/plan.html plan/renders/plan
const { chromium } = require('playwright');
(async () => {
  const [f, pre] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 1 });
  await p.goto('file://' + f); await p.waitForTimeout(800);
  const { H, cuts } = await p.evaluate(() => {
    const ys = [...document.querySelectorAll('h2, .wrap > .card, details.ep, .wrap > .grid, footer')].map(e => e.getBoundingClientRect().top + scrollY - 14);
    return { H: document.body.scrollHeight, cuts: [...new Set(ys.map(Math.round))].sort((a, b) => a - b) };
  });
  const pages = []; let start = 0;
  for (const c of [...cuts, H]) { if (c - start > 3400) { const prev = cuts.filter(x => x > start + 600 && x < c).pop(); const end = prev || Math.min(c, start + 3400); pages.push([start, end]); start = end; } }
  pages.push([start, H]);
  let i = 1; for (const [a, z] of pages) { if (z - a < 50) continue; await p.screenshot({ path: `${pre}-${String(i).padStart(2, '0')}.png`, fullPage: true, clip: { x: 0, y: a, width: 1180, height: z - a } }); i++; }
  console.log(pages.length, 'pages', H);
  await b.close();
})();
