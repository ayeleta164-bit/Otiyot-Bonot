// Renders tools/og.html to og.jpg, the picture shown when the game's link is shared.
// Run: node tools/make-og.js  (then: python3 -c "from PIL import Image;Image.open('og.tmp.png').convert('RGB').save('og.jpg',quality=86,optimize=True)" && rm og.tmp.png)
const path = require('path');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto('file://' + path.join(__dirname, 'og.html'));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await page.locator('#og').screenshot({ path: path.join(__dirname, '..', 'og.tmp.png') });
  await browser.close();
})();
