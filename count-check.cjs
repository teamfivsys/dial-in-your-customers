const { chromium } = require('@playwright/test');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36' });
  const page = await context.newPage();
  await page.goto('https://kdial.in/directory', { waitUntil: 'networkidle', timeout: 45000 });
  await page.waitForTimeout(1500);
  const data = await page.evaluate(() => {
    const txt = document.body.innerText;
    const headings = Array.from(document.querySelectorAll('h2, h3')).map(h => h.innerText.trim()).filter(t => t.length > 2);
    // detail links
    const hrefs = Array.from(document.querySelectorAll('a[href*="businesses"], a[href^="/"][href*="builders"], a')).map(a => a.getAttribute('href')).filter(Boolean);
    return { has129: txt.includes('129 published listings'), firstHeadings: headings.slice(0, 8), bodySnippetAround129: txt.slice(txt.indexOf('129')-50, txt.indexOf('129')+50) };
  });
  console.log(JSON.stringify(data, null, 2));
  // count cards via View business links
  const links = await page.evaluate(() => Array.from(document.querySelectorAll('a')).map(a => ({ href: a.getAttribute('href'), text: (a.innerText||'').trim().slice(0,30) })).filter(x => x.text === 'View business' || x.text.startsWith('View')));
  console.log('viewLinks', links.length, links.slice(0,5));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
