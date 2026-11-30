const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const BASE = 'https://kdial-git-preview-owner-photo-felixs-projects-ff95cf4c.vercel.app/';
(async () => {
  const outDir = path.resolve(__dirname, 'artifacts', 'owner-photo-preview');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  async function check(name, vp, isMobile, ua) {
    const context = await browser.newContext({ viewport: vp, isMobile: !!isMobile, hasTouch: !!isMobile, deviceScaleFactor: 2, userAgent: ua || undefined });
    const page = await context.newPage();
    const resp = await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(2000);
    const info = await page.evaluate(() => {
      const img = document.querySelector('.kd-founder-photo img');
      const fig = document.querySelector('.kd-founder-photo');
      const r = fig ? fig.getBoundingClientRect() : null;
      return {
        finalUrl: location.href,
        hasImg: !!img,
        src: img ? img.src : null,
        natural: img ? [img.naturalWidth, img.naturalHeight] : null,
        complete: img ? img.complete : null,
        figRect: r ? {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)} : null,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        badge: (document.body.innerText.match(/(\d+)\s+published listings/)||[])[0] || null
      };
    });
    await page.evaluate(() => { const el = document.querySelector('#list-business'); if (el) el.scrollIntoView({block:'center'}); });
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(outDir, `kdial-preview-${name}-founder.png`) });
    await page.evaluate(() => window.scrollTo(0,0));
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(outDir, `kdial-preview-${name}-top.png`) });
    console.log(name, JSON.stringify(info));
    await context.close();
  }
  await check('desktop1440', { width: 1440, height: 900 }, false);
  await check('mobile390', { width: 390, height: 844 }, true, 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36');
  await browser.close();
  console.log('done -> ' + outDir);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
