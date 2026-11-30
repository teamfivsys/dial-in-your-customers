const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

(async () => {
  const outDir = path.resolve(__dirname, 'artifacts', 'mobile390');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'
  });
  const page = await context.newPage();
  const pages = [
    { name: 'submit-business', url: 'https://kdial.in/submit-business' },
    { name: 'element-builders', url: 'https://kdial.in/element-builders' },
    { name: 'directory', url: 'https://kdial.in/directory' }
  ];
  const results = [];
  for (const p of pages) {
    await page.goto(p.url, { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForTimeout(1500);
    const metrics = await page.evaluate(() => ({
      innerW: window.innerWidth,
      scrollW: document.documentElement.scrollWidth,
      bodyScrollW: document.body ? document.body.scrollWidth : null,
      title: document.title
    }));
    const extra = await page.evaluate(() => {
      const text = document.body ? document.body.innerText.slice(0, 4000) : '';
      const inputs = Array.from(document.querySelectorAll('input, textarea, select, button')).map(e => ({ tag: e.tagName, type: e.type || '', disabled: !!e.disabled, name: (e.name || e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 40) }));
      const disabledCount = inputs.filter(i => i.disabled).length;
      const shareBtn = document.querySelector('[aria-label*="Share"]');
      const links = Array.from(document.querySelectorAll('a')).map(a => a.getAttribute('href') || '');
      return { textSnippet: text.slice(0, 1500), inputs: inputs.slice(0, 20), disabledCount, totalInputs: inputs.length, hasShare: !!shareBtn, shareLabel: shareBtn ? shareBtn.getAttribute('aria-label') : null, hasGetDirections: text.includes('Get directions'), hasPremium: text.includes('Premium'), has129: text.includes('129') };
    });
    const shot = path.join(outDir, `kdial-mobile390-${p.name}.png`);
    await page.screenshot({ path: shot, fullPage: true });
    results.push({ name: p.name, url: p.url, finalUrl: page.url(), ...metrics, overflow: Math.max(0, metrics.scrollW - metrics.innerW), shot, ...extra });
  }
  await browser.close();
  console.log(JSON.stringify(results, null, 2));
})().catch(e => { console.error('FATAL', e); process.exit(1); });
