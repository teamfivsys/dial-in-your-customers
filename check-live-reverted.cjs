const { chromium } = require('@playwright/test');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto('https://kdial.in/', { waitUntil: 'networkidle', timeout: 45000 });
  await page.waitForTimeout(1500);
  const info = await page.evaluate(() => ({
    hasPhoto: !!document.querySelector('.kd-founder-photo'),
    badge: (document.body.innerText.match(/(\d+)\s+published listings/)||[])[0] || null,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
  }));
  console.log(JSON.stringify(info));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
