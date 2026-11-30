const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
(async () => {
  const outDir = path.resolve(__dirname, 'artifacts', 'mobile390');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'
  });
  const page = await context.newPage();
  const pages = [
    { name: 'submit-business', url: 'https://kdial.in/submit-business' },
    { name: 'element-builders', url: 'https://kdial.in/element-builders' },
    { name: 'directory', url: 'https://kdial.in/directory' }
  ];
  for (const p of pages) {
    await page.goto(p.url, { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(outDir, `kdial-mobile390-${p.name}-viewport.png`) });
  }
  await browser.close();
  console.log('done');
})().catch(e => { console.error('FATAL', e); process.exit(1); });
