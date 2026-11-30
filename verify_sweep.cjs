const { chromium } = require('@playwright/test');
const fs=require('fs'), path=require('path');
(async()=>{
 const out=path.resolve(__dirname,'artifacts','sweep-verify'); fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true});
 const pages=[
  {name:'directory',url:'https://kdial.in/directory'},
  {name:'blog',url:'https://kdial.in/blog'},
  {name:'deltafin',url:'https://kdial.in/deltafin-academy'},
 ];
 const results=[];
 for(const vp of [{label:'desktop',w:1440,h:900,mobile:false},{label:'390',w:390,h:844,mobile:true}]){
  const ctx=await browser.newContext({viewport:{width:vp.w,height:vp.h},isMobile:vp.mobile,deviceScaleFactor:2});
  const pg=await ctx.newPage();
  for(const p of pages){
   await pg.goto(p.url,{waitUntil:'networkidle',timeout:45000}); await pg.waitForTimeout(1200);
   const info=await pg.evaluate(()=>{const t=document.body.innerText;return {title:document.title,overflow:Math.max(0,document.documentElement.scrollWidth-window.innerWidth),hasLive:t.includes('LIVE DIRECTORY'),hasPrelaunch:t.includes('PRE-LAUNCH')||t.includes('pre-launch'),hasStillPre:t.includes('still pre-launch'),hasInPre:t.includes('in pre-launch'),hasDirectoryLive:t.includes('directory is live'),hasShare:!!document.querySelector('[aria-label*="Share"]'),shareLabel:document.querySelector('[aria-label*="Share"]')?.getAttribute('aria-label')||null,has129:t.includes('129 published listings'),snippet:t.slice(0,600)};});
   const shot=path.join(out,`${p.name}_${vp.label}.png`); await pg.screenshot({path:shot,fullPage:false});
   results.push({vp:vp.label,...p,...info,shot});
   // scroll to sidebar / CTA / footer for blog
   if(p.name==='blog'){ await pg.evaluate(()=>window.scrollTo(0,document.body.scrollHeight)); await pg.waitForTimeout(600); await pg.screenshot({path:path.join(out,`blog_${vp.label}_footer.png`)}); }
   if(p.name==='directory'){ await pg.evaluate(()=>window.scrollTo(0,600)); await pg.waitForTimeout(400); await pg.screenshot({path:path.join(out,`directory_${vp.label}_sidebar.png`)}); }
  }
  await ctx.close();
 }
 await browser.close(); console.log(JSON.stringify(results,null,1));
})().catch(e=>{console.error(e);process.exit(1)});
