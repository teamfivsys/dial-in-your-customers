const { chromium } = require('@playwright/test');
const fs = require('fs');
(async()=>{
  const browser = await chromium.launch({headless:true});
  const page = await browser.newPage();
  let captured = null;
  page.on('response', async (res)=>{
    const u = res.url();
    if(u.includes('kdial_public_listings') && res.request().method()==='POST'){
      try{ captured = await res.json(); console.log('captured', Array.isArray(captured)?captured.length:typeof captured); }catch(e){ console.log('capture parse fail', e.message); }
    }
  });
  await page.goto('https://kdial.in/directory',{waitUntil:'networkidle',timeout:60000});
  await page.waitForTimeout(3000);
  if(!captured){
    console.log('NO_CAPTURE');
    // fallback: read DOM cards
    const dom = await page.evaluate(()=>Array.from(document.querySelectorAll('article')).slice(0,3).map(a=>a.innerText.slice(0,400)));
    console.log(JSON.stringify(dom,null,2));
  } else {
    fs.mkdirSync('/tmp/kdial-audit',{recursive:true});
    fs.writeFileSync('/tmp/kdial-audit/listings.json', JSON.stringify(captured,null,2));
    const rows = captured;
    console.log('total', rows.length);
    const has = (v)=> v!==null && v!==undefined && !(Array.isArray(v)&&v.length===0) && !(typeof v==='string'&&v.trim()==='');
    const fields = ['phone','whatsapp','website','services','hours','photos','address','description'];
    for(const f of fields){
      const c = rows.filter(r=>has(r[f])).length;
      console.log(f, c+'/'+rows.length);
    }
    // verify whatsapp format
    const badWa = rows.filter(r=>r.whatsapp && !/^\+91[6-9][0-9]{9}$/.test(r.whatsapp));
    console.log('badWhatsapp', badWa.length, badWa.slice(0,3).map(b=>b.slug+':'+b.whatsapp));
    const badSite = rows.filter(r=>r.website && !r.website.startsWith('https://'));
    console.log('badWebsite', badSite.length);
    // founders first? RPC order by name, so check first 5 slugs
    console.log('first5', rows.slice(0,5).map(r=>r.slug));
    // find founders slugs
    for(const s of ['deltafin-academy','homark-interiors','probrick-builders-pvt-ltd','element-builders']){
      const r = rows.find(x=>x.slug===s);
      console.log(s, r?JSON.stringify({phone:r.phone,whatsapp:r.whatsapp,website:r.website,services:(r.services||[]).length,hours:(r.hours||[]).length,photos:(r.photos||[]).length}):'MISSING');
    }
    // list slugs missing each
    for(const f of ['phone','whatsapp','website','services','hours','photos']){
      const miss = rows.filter(r=>!has(r[f])).map(r=>r.slug);
      console.log('missing_'+f, miss.length, miss.slice(0,12).join(','));
    }
  }
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
