const { chromium } = require('@playwright/test');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
    acceptDownloads: false
  });
  await context.route('**/wa.me/**', route => route.abort());
  const page = await context.newPage();
  page.on('console', m => console.log('CONSOLE', m.type(), m.text()));
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  page.on('dialog', d => { console.log('DIALOG', d.type(), d.message()); d.dismiss().catch(()=>{}); });
  context.on('page', p => console.log('CONTEXT PAGE event', p.url()));
  page.on('popup', p => console.log('PAGE popup event', p.url()));
  await page.goto('https://kdial.in/submit-business', { waitUntil: 'networkidle', timeout: 45000 });
  await page.waitForTimeout(1000);
  const data = {
    business_name: 'TEST Mobile Verify Builders', owner_name: 'Test Owner Mobile',
    phone: '+919876543210', whatsapp: '+919876543210', category: 'Builders',
    locality: 'Kakkanad, Ernakulam', address: 'TEST address, Kakkanad, Ernakulam, Kerala 682030',
    services: 'TEST service one', description: 'TEST ONLY mobile verification submission, please ignore, no real business.'
  };
  for (const [name, value] of Object.entries(data)) {
    await page.fill(`form input[name="${name}"], form textarea[name="${name}"]`, value);
  }
  const validity = await page.evaluate(() => {
    const form = document.querySelector('form');
    const fields = Array.from(form.querySelectorAll('input,textarea')).map(f => ({ name: f.name, valid: f.checkValidity(), msg: f.validationMessage, value: f.value.slice(0,30) }));
    return { formValid: form.checkValidity(), fields, submitBtns: Array.from(form.querySelectorAll('button[type="submit"]')).map(b => b.textContent.trim()) };
  });
  console.log('VALIDITY', JSON.stringify(validity, null, 2));
  // hook window.open to capture synchronously if popup event is missed
  await page.evaluate(() => {
    window.__opened = [];
    const orig = window.open.bind(window);
    window.open = (url, target, features) => { window.__opened.push(url); console.log('window.open called', url); return orig(url, target, features); };
  });
  await page.click('form button[type="submit"]');
  await page.waitForTimeout(3000);
  const after = await page.evaluate(() => ({
    opened: window.__opened || [],
    pages: null,
    bodyHasAlmost: document.body.innerText.includes('Almost done'),
    errorText: (document.querySelector('.kd-submit-error') || {}).innerText || null,
    successText: (document.querySelector('.kd-submit-success') || {}).innerText || null,
    url: location.href
  }));
  console.log('AFTER', JSON.stringify(after, null, 2));
  console.log('context pages', context.pages().map(p => p.url()));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
