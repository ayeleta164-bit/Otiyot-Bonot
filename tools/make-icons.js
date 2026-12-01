// Renders tools/icon.html to the PNG icons in icons/. Run: node tools/make-icons.js
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const root = path.join(__dirname, '..');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
  await page.goto('file://' + path.join(__dirname, 'icon.html'));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const shots = [['icon-512.png', 512, false], ['icon-192.png', 192, false], ['apple-touch-icon.png', 180, false], ['icon-maskable-512.png', 512, true]];
  for (const [name, size, safe] of shots) {
    await page.evaluate(s => document.getElementById('c').classList.toggle('safe', s), safe);
    await page.setViewportSize({ width: 512, height: 512 });
    const buf = await page.locator('#c').screenshot();
    if (size === 512) { require('fs').writeFileSync(path.join(root, 'icons', name), buf); continue; }
    const small = await browser.newPage({ viewport: { width: size, height: size } });
    await small.setContent(`<body style="margin:0"><img src="data:image/png;base64,${buf.toString('base64')}" width="${size}" height="${size}" style="display:block"></body>`);
    await small.locator('img').screenshot({ path: path.join(root, 'icons', name) });
    await small.close();
  }
  await browser.close();
})();
