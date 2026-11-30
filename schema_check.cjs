const { chromium } = require('@playwright/test');
(async()=>{
  const b=await chromium.launch({headless:true});
  const p=await b.newPage();
  await p.goto('https://kdial.in/element-builders',{waitUntil:'networkidle',timeout:45000});
  await p.waitForTimeout(1500);
  const d=await p.evaluate(()=>{
    const scripts=[...document.querySelectorAll('script[type="application/ld+json"]')].map(s=>s.textContent.slice(0,500));
    const t=document.body.innerText||'';
    return {ld: scripts.length, hasLocal: scripts.join(' ').includes('LocalBusiness'), hasName: t.includes('Element Builders'), phone: t.slice(0,600)};
  });
  console.log(JSON.stringify(d,null,2));
  const p2=await b.newPage();
  await p2.goto('https://kdial.in/',{waitUntil:'networkidle',timeout:45000});
  await p2.waitForTimeout(1000);
  const d2=await p2.evaluate(()=>{
    const s=[...document.querySelectorAll('script[type="application/ld+json"]')].map(x=>x.textContent).join(' ');
    return {hasFAQ: s.includes('FAQPage'), has129: s.includes('129')};
  });
  console.log(JSON.stringify(d2));
  await b.close();
})().catch(e=>{console.error(e);process.exit(1);});
