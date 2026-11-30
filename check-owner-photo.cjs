const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
(async () => {
  const outDir = path.resolve(__dirname, 'artifacts', 'owner-photo-verify');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  async function check(name, vp, isMobile, ua) {
    const context = await browser.newContext({ viewport: vp, isMobile: !!isMobile, hasTouch: !!isMobile, deviceScaleFactor: 2, userAgent: ua || undefined });
    const page = await context.newPage();
    const resp = await page.goto('https://kdial.in/', { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForTimeout(1800);
    const info = await page.evaluate(() => {
      const img = document.querySelector('.kd-founder-photo img');
      const fig = document.querySelector('.kd-founder-photo');
      const card = document.querySelector('.kd-price-card');
      const r = fig ? fig.getBoundingClientRect() : null;
      const cr = card ? card.getBoundingClientRect() : null;
      return {
        status: 'ok',
        hasImg: !!img,
        src: img ? img.src : null,
        natural: img ? [img.naturalWidth, img.naturalHeight] : null,
        complete: img ? img.complete : null,
        figRect: r ? {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)} : null,
        cardRect: cr ? {x: Math.round(cr.x), y: Math.round(cr.y), w: Math.round(cr.width), h: Math.round(cr.height)} : null,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        badge: (document.body.innerText.match(/(\d+)\s+published listings/)||[])[0] || null
      };
    });
    // scroll founder into view for screenshot
    await page.evaluate(() => { const el = document.querySelector('#list-business'); if (el) el.scrollIntoView({block:'center'}); });
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(outDir, `kdial-${name}-founder.png`) });
    await page.evaluate(() => window.scrollTo(0,0));
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(outDir, `kdial-${name}-top.png`) });
    console.log(name, JSON.stringify(info));
    await context.close();
  }

  await check('desktop1440', { width: 1440, height: 900 }, false);
  await check('mobile390', { width: 390, height: 844 }, true, 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36');

  // counts: sitemap, element-builders status, old URL redirect, submit form wa link
  const fetchInfo = await (async () => {
    const { chromium: c2 } = require('@playwright/test');
    // use fetch via page to reuse network — simple: new page with request context
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    const sm = await p.goto('https://kdial.in/sitemap.xml', { waitUntil: 'domcontentloaded' });
    const smText = await p.locator('body').innerText();
    const urls = (smText.match(/<loc>/g)||[]).length;
    const eb = await p.goto('https://kdial.in/element-builders', { waitUntil: 'domcontentloaded' });
    const old = await ctx.request.get('https://kdial.in/businesses/element-builders-ernakulam', { maxRedirects: 0 }).catch(e=>e);
    let oldStatus = null, oldLoc = null;
    try { oldStatus = old.status(); oldLoc = old.headers()['location'] || null; } catch(e) { oldStatus = String(e); }
    await ctx.close();
    return { sitemapUrls: urls, elementBuilders: eb.status(), oldUrlStatus: oldStatus, oldUrlLocation: oldLoc };
  })();
  console.log('counts', JSON.stringify(fetchInfo));
  await browser.close();
  console.log('done -> ' + outDir);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
