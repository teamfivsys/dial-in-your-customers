const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
(async () => {
  const outDir = '/home/user/workspace/kdial-countdown/artifacts/heartbeat-20261130';
  fs.mkdirSync(outDir, {recursive:true});
  const browser = await chromium.launch({headless:true});
  async function shot(name, url, width, height, mobile){
    const ctx = await browser.newContext({viewport:{width,height}, isMobile:mobile, hasTouch:mobile, userAgent: mobile?'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36'});
    const page = await ctx.newPage();
    await page.goto(url,{waitUntil:'networkidle',timeout:45000});
    await page.waitForTimeout(1500);
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.waitForTimeout(400);
    await page.screenshot({path:path.join(outDir,name+'.png')});
    const data = await page.evaluate(()=>{
      const t=document.body.innerText||'';
      const sw=document.documentElement.scrollWidth, cw=document.documentElement.clientWidth;
      const nav=document.body.innerHTML.slice(0,20000);
      return {overflow: sw-cw, scrollW: sw, clientW: cw, hasBlogHeading: t.includes('KDIAL Blog')||t.includes('Blog'), hasFeatured: t.includes('Featured'), snippet: t.slice(0,300), draft: (t.match(/check date unavailable|Unpublished candidate draft/gi)||[]).length};
    });
    console.log(name, JSON.stringify(data));
    await ctx.close();
  }
  await shot('blog_desktop','https://kdial.in/blog',1440,900,false);
  await shot('blog_390','https://kdial.in/blog',390,844,true);
  await shot('directory_390','https://kdial.in/directory',390,844,true);
  // directory counts 390
  const ctx2 = await browser.newContext({viewport:{width:390,height:844}, isMobile:true, hasTouch:true, userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36'});
  const p2 = await ctx2.newPage();
  await p2.goto('https://kdial.in/directory',{waitUntil:'networkidle',timeout:45000});
  await p2.waitForTimeout(2000);
  const counts = await p2.evaluate(()=>{
    const links=[...document.querySelectorAll('a')].filter(a=>(a.innerText||'').trim()==='View business');
    const t=document.body.innerText||'';
    const heads=[...document.querySelectorAll('h2,h3')].map(h=>h.innerText.trim()).filter(x=>x.length>2).slice(0,6);
    return {viewBusiness: links.length, has129: t.includes('129 published'), heads};
  });
  console.log('directory_counts', JSON.stringify(counts));
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
