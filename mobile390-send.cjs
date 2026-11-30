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
  await context.route('**/wa.me/**', route => route.abort());
  await context.route('**/api.whatsapp.com/**', route => route.abort());
  const page = await context.newPage();
  await page.goto('https://kdial.in/submit-business', { waitUntil: 'networkidle', timeout: 45000 });
  await page.waitForTimeout(1200);

  const data = {
    business_name: 'TEST Mobile Verify Builders',
    owner_name: 'Test Owner Mobile',
    phone: '+919876543210',
    whatsapp: '+919876543210',
    category: 'Builders',
    locality: 'Kakkanad, Ernakulam',
    address: 'TEST address, Kakkanad, Ernakulam, Kerala 682030',
    services: 'TEST service one',
    description: 'TEST ONLY mobile verification submission, please ignore, no real business.'
  };
  for (const [name, value] of Object.entries(data)) {
    await page.fill(`form input[name="${name}"], form textarea[name="${name}"]`, value);
  }
  await page.evaluate(() => {
    const el = document.querySelector('.kd-submit-form');
    if (el) el.scrollIntoView({ block: 'start' });
  });
  await page.waitForTimeout(400);
  const filledShot = path.join(outDir, 'kdial-mobile390-submit-filled.png');
  await page.screenshot({ path: filledShot });
  const preMetrics = await page.evaluate(() => ({ innerW: window.innerWidth, scrollW: document.documentElement.scrollWidth }));

  // Intercept window.open: record the URL, never open/load WhatsApp
  await page.evaluate(() => {
    window.__opened = [];
    window.open = (url) => { window.__opened.push(String(url)); return null; };
  });
  await page.click('form button[type="submit"]');
  await page.waitForTimeout(1000);
  const opened = await page.evaluate(() => window.__opened || []);
  const popupUrl = opened[0] || '';

  await page.evaluate(() => {
    const el = document.querySelector('.kd-submit-success');
    if (el) el.scrollIntoView({ block: 'center' });
  });
  await page.waitForTimeout(400);
  const promptShot = path.join(outDir, 'kdial-mobile390-submit-send-prompt.png');
  await page.screenshot({ path: promptShot });
  const fullShot = path.join(outDir, 'kdial-mobile390-submit-send-prompt-full.png');
  await page.screenshot({ path: fullShot, fullPage: true });

  const post = await page.evaluate(() => {
    const text = document.body.innerText;
    const success = document.querySelector('.kd-submit-success');
    const retry = success ? success.querySelector('a[href*="wa.me"]') : null;
    const tel = success ? success.querySelector('a[href^="tel:"]') : null;
    return {
      innerW: window.innerWidth,
      scrollW: document.documentElement.scrollWidth,
      hasAlmostDone: text.includes('Almost done'),
      hasPleaseTapSend: text.includes('Please tap Send in WhatsApp'),
      hasNothingSent: text.includes('Nothing is sent until you send'),
      hasRetry: !!retry,
      retryHref: retry ? retry.getAttribute('href') : null,
      hasTel: !!tel,
      telHref: tel ? tel.getAttribute('href') : null,
      disabledCount: Array.from(document.querySelectorAll('input,textarea,select,button')).filter(e => e.disabled).length,
      snippet: success ? success.innerText.slice(0, 600) : ''
    };
  });

  const decoded = (() => { try { return decodeURIComponent(new URL(popupUrl).searchParams.get('text') || ''); } catch(e) { return ''; } })();
  const result = {
    popupUrl,
    isWaMe917356137106: popupUrl.startsWith('https://wa.me/917356137106?text='),
    decodedText: decoded,
    hasHeader: decoded.startsWith('New KDial listing request'),
    hasBusiness: decoded.includes('Business name: TEST Mobile Verify Builders'),
    hasOwner: decoded.includes('Owner name: Test Owner Mobile'),
    hasLocality: decoded.includes('Locality / district: Kakkanad, Ernakulam'),
    hasDescription: decoded.includes('TEST ONLY mobile verification'),
    retryMatchesPopup: post.retryHref === popupUrl,
    preMetrics,
    post,
    overflow: Math.max(0, post.scrollW - post.innerW),
    filledShot,
    promptShot,
    fullShot,
    note: 'window.open intercepted (recorded, returned null) + wa.me route aborted — nothing opened or sent to WhatsApp. Earlier debug run with real window.open also fired popup event (chrome-error after abort) with same URL.'
  };
  await browser.close();
  console.log(JSON.stringify(result, null, 2));
})().catch(e => { console.error('FATAL', e); process.exit(1); });
