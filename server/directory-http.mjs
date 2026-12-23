// Read-only HTTP rendering. This module never uses a service-role key or private tables.
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Short root slugs: mirror src/lib/slugs.ts exactly.
// Short = full slug with trailing district token removed, only when unique
// across all published slugs and not reserved; otherwise keep full slug.
const DISTRICT_SUFFIXES = new Set(["ernakulam","kozhikode","thrissur","kochi","alappuzha","thiruvananthapuram","cochin","kerala","kannur","kollam","malappuram","palakkad","kottayam","pathanamthitta","idukki","wayanad","kasaragod"]);
const RESERVED_SLUGS = new Set(["directory","submit-business","businesses","blog","admin","categories","business-directory-kochi","demo","pay","404","api","favicon.ico","robots.txt","sitemap","sitemap.xml","about","login","privacy","terms"]);
const CITY_SLUGS = new Set(["kochi","calicut","trivandrum","thrissur","malappuram","palakkad","kannur","kollam","alappuzha","kottayam","idukki","wayanad","pathanamthitta","kasaragod"]);
function shortCandidate(fullSlug) {
  const parts = String(fullSlug).split("-");
  if (parts.length >= 2 && DISTRICT_SUFFIXES.has(parts[parts.length - 1])) {
    const candidate = parts.slice(0, -1).join("-");
    return candidate || fullSlug;
  }
  return fullSlug;
}
function isReservedShort(short) {
  if (RESERVED_SLUGS.has(short) || CITY_SLUGS.has(short)) return true;
  if (String(short).startsWith("business-directory-")) return true;
  return false;
}
function buildShortMap(fullSlugs) {
  const normalized = [...new Set(fullSlugs)].filter(Boolean);
  const fullSet = new Set(normalized);
  const candidates = new Map();
  for (const full of normalized) candidates.set(full, shortCandidate(full));
  const counts = new Map();
  for (const candidate of candidates.values()) counts.set(candidate, (counts.get(candidate) ?? 0) + 1);
  const map = new Map();
  for (const [full, candidate] of candidates) {
    if (candidate === full) { map.set(full, full); continue; }
    const collides = (counts.get(candidate) ?? 0) > 1 || (fullSet.has(candidate) && candidate !== full) || isReservedShort(candidate);
    map.set(full, collides ? full : candidate);
  }
  return map;
}
function decodeBase64UrlJson(payload) {
 const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
 const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
 return JSON.parse(atob(padded));
}
function validPublicKey(key) {
 if (key?.startsWith('sb_publishable_')) return true;
 try { return decodeBase64UrlJson(key.split('.')[1]).role === 'anon'; } catch { return false; }
}
export async function publishedRecords(env = process.env, fetcher = fetch, directoryStore = null) {
 if (directoryStore) {
  const records = await directoryStore.listPublicListings();
  if (!Array.isArray(records) || records.some(b => !b || typeof b.slug !== 'string' || !slugPattern.test(b.slug) || b.status !== 'approved' || b.citySlug !== 'kochi' || typeof b.name !== 'string' || typeof b.description !== 'string')) throw new Error('Invalid public listing projection');
  return records;
 }
 if ((env.KDIAL_DIRECTORY_BACKEND_ENABLED ?? env.VITE_DIRECTORY_BACKEND_ENABLED) !== 'true') return [];
 const host = env.KDIAL_SUPABASE_URL ?? env.VITE_SUPABASE_URL;
 const key = env.KDIAL_SUPABASE_PUBLISHABLE_KEY ?? env.VITE_SUPABASE_PUBLISHABLE_KEY;
 if (!host || !validPublicKey(key)) throw new Error('Public directory backend not configured');
 const url = new URL(host);
 // Loopback HTTP is only for this project's isolated integration tests.
 if (url.protocol !== 'https:' && !(env.KDIAL_LOCAL_TEST === 'true' && ['127.0.0.1','localhost'].includes(url.hostname))) throw new Error('HTTPS backend required');
 const headers = {'Content-Type':'application/json', apikey:key};
 if (key.split('.').length === 3) headers.Authorization = `Bearer ${key}`;
 const response = await fetcher(new URL('/rest/v1/rpc/kdial_public_listings', url), {method:'POST',headers,body:'{}',signal:AbortSignal.timeout(5000),cache:'no-store'});
 if (!response.ok) throw new Error('Published listing query failed');
 const records = await response.json();
 if (!Array.isArray(records) || records.some(b => !b || typeof b.slug !== 'string' || !slugPattern.test(b.slug) || b.status !== 'approved' || b.citySlug !== 'kochi' || typeof b.name !== 'string' || typeof b.description !== 'string')) throw new Error('Invalid public listing projection');
 return records;
}
// ---- SEO uplift helpers (Dec 8, 2026): Kerala-wide copy, district/category hubs,
// LocalBusiness + BreadcrumbList JSON-LD, expanded About from verified fields only.
const CATEGORY_LABELS = {"cafes":"Cafés","car-repair":"Car repair","clinics":"Clinics","construction":"Construction","dentists":"Dentists","education":"Education","electrician":"Electricians","fitness":"Fitness","hardware":"Hardware","home-cleaning":"Home cleaning","interiors":"Interiors","photographers":"Photographers","plumbers":"Plumbers","restaurants":"Restaurants","ro-water-purifier":"RO Water Purifier","salons":"Salons","web-design":"Web design"};
// Mirror of src/data/categories.ts slugs (100). Used only to validate legacy
// redirects server-side; keep in sync when categories change.
const CATEGORY_SLUGS = new Set(["dentists","skin-clinic","hair-transplant","homeopathy","ayurvedic-clinic","eye-hospital","ent-clinic","orthopedic","physiotherapy","ivf-centre","plumber","electrician","ac-repair","refrigerator-repair","washing-machine-repair","cctv-installation","inverter-repair","ro-water-purifier","pest-control","cleaning-service","car-service","bike-service","car-washing","car-detailing","tyre-shop","battery-dealer","towing-service","car-insurance-agent","driving-school","used-car-dealer","digital-marketing","website-designers","seo-services","gst-consultant","ca","company-registration","legal-services","advocates","trademark-registration","accounting-firms","building-contractors","interior-designers","architects","real-estate-agents","property-developers","modular-kitchen","waterproofing","electrical-contractors","plumbing-contractors","land-surveyors","furniture-shops","mobile-shops","computer-stores","cctv-shops","hardware-stores","electrical-shops","mattress-stores","tile-dealers","paint-dealers","glass-shops","tuition-centres","entrance-coaching","ielts-coaching","driving-schools","computer-institutes","skill-training","music-classes","dance-classes","online-coaching","study-abroad-consultants","travel-agencies","tour-operators","taxi-services","car-rentals","resorts","hotels","homestays","yoga-centres","gyms","spa-wellness","restaurants","catering-services","bakeries","cloud-kitchens","juice-bars","cafes","ice-cream-parlours","food-trucks","wedding-caterers","event-caterers","wedding-planners","photography","videography","makeup-artists","bridal-studios","decoration","flower-shops","event-management","dj-services","sound-light"]);
const knownCategory = slug => CATEGORY_SLUGS.has(slug) || Object.prototype.hasOwnProperty.call(CATEGORY_LABELS, slug);
// Legacy single-segment city names for the district hubs (DISTRICTS "also" names).
const CITY_ALIASES = {"kochi":"ernakulam","calicut":"kozhikode","trivandrum":"thiruvananthapuram"};
const DISTRICTS = [
  {slug:"ernakulam",name:"Ernakulam",also:"Kochi"},
  {slug:"thrissur",name:"Thrissur"},
  {slug:"kozhikode",name:"Kozhikode",also:"Calicut"},
  {slug:"malappuram",name:"Malappuram"},
  {slug:"kannur",name:"Kannur"},
  {slug:"alappuzha",name:"Alappuzha"},
  {slug:"thiruvananthapuram",name:"Thiruvananthapuram",also:"Trivandrum"},
];
const DISTRICT_BY_SLUG = new Map(DISTRICTS.map(d => [d.slug,d]));
const pincodeOf = address => { const m = String(address ?? "").match(/\b6[0-9]{5}\b/); return m ? m[0] : undefined; };
const phoneDigits = value => { const d = String(value ?? "").replace(/\D/g,""); const n = d.length===12 && d.startsWith("91") ? d.slice(2) : d; return /^[6-9]\d{9}$/.test(n) ? n : undefined; };
function countWords(text){ return String(text).trim().split(/\s+/).filter(Boolean).length; }
function shortDescription(description, maxWords = 30){ const w = String(description ?? "").trim().split(/\s+/); return w.length <= maxWords ? String(description ?? "").trim() : w.slice(0,maxWords).join(" ")+"…"; }
function listingMetaDescription(b, catLabel, district) {
  const place = district || "Kerala";
  const lead = `${b.name} — ${catLabel} in ${place} on KDial.`;
  const body = shortDescription(b.description, 18).replace(/\s*Call to enquire about[^.]*\./, "").trim();
  const bits = [];
  if (b.address) bits.push("address");
  const phone = phoneDigits(b.phone);
  const wa = phoneDigits(b.whatsapp);
  if (phone || wa) bits.push(phone && wa ? "phone and WhatsApp" : phone ? "phone" : "WhatsApp");
  const tail = bits.length ? `View ${bits.join(", ")} details and directions.` : "View address and directions on KDial.";
  let text = `${lead} ${body} ${tail}`.replace(/\s+/g, " ").trim();
  if (text.length > 160) { const cut = text.slice(0, 160); text = cut.slice(0, cut.lastIndexOf(" ")).trimEnd() + "…"; }
  return text;
}
// Mirror of src/lib/listingAbout.ts (server must stay dependency-free).
function listingAbout(b, ctx = {}) {
  const category = ctx.categoryLabel || b.categorySlug || "local business";
  const locality = b.locality || "";
  const district = b.district || "";
  const place = [locality, district].filter(Boolean).join(", ") || "Kerala";
  const s = [];
  s.push(`${b.name} is a ${category.toLowerCase()} listed on KDial in ${place}, Kerala. ${shortDescription(b.description)}`.trim());
  s.push(`The business is located at ${b.address}. Use the address on this profile to plan your visit and the map link on this page for directions.`);
  if (ctx.districtCount && district) s.push(`${b.name} is one of ${ctx.districtCount} published KDial listings in ${district} district. KDial currently publishes ${ctx.totalCount} listings across Kerala, including ${ctx.categoryCount} ${category.toLowerCase()} listings, and counts change as new businesses are reviewed and approved.`);
  if (b.services && b.services.length) s.push(`Services listed for ${b.name} on KDial: ${b.services.join(", ")}. Use this list to judge whether the business matches what you need before you call, and ask directly about anything not on the list.`);
  else s.push(`No individual services list is published for ${b.name} on KDial yet. Use the category (${category}) and the description above as the guide, and confirm details directly when you contact the business.`);
  if (b.hours && b.hours.length) s.push(`Opening hours published for ${b.name}: ${b.hours.map(h => `${h.days} ${h.opens}–${h.closes}`).join("; ")}. Hours are only shown when supplied for the listing, so check this profile before you travel.`);
  const bits = [];
  if (b.phone) bits.push("a phone number is published on this profile");
  if (b.whatsapp) bits.push("a WhatsApp number is published on this profile");
  if (bits.length) s.push(`To contact ${b.name}, use the call button on this profile, where ${bits.join(" and ")}${b.website ? "" : "."}`);
  else s.push(`No contact number is published for ${b.name} on KDial, so browse other ${category.toLowerCase()} listings in ${place} that do publish contact details.`);
  if (b.website) s.push(`${b.name} also publishes a website, linked from this profile, with any additional information the business chooses to share there.`);
  s.push(`KDial is a Kerala business directory for local shops, services and professionals. Each listing is reviewed before publication, and this profile shows only the details supplied for ${b.name}. Browse more listings${district ? ` in ${district}` : ""} through the directory, or list your own business on KDial to appear alongside ${b.name}.`);
  let text = s.join(" ");
  if (countWords(text) > 245 && b.website) { const w = s.filter(x => !x.startsWith(`${b.name} also publishes a website`)).join(" "); if (countWords(w) <= 245) text = w; }
  if (countWords(text) > 245) text = text.split(/\s+/).slice(0,245).join(" ")+".";
  return text;
}
const DIRECTORY_FAQ = [
  ["What is the KDial Kerala business directory?","KDial is a live Kerala business directory for local shops, services and professionals across districts including Kochi (Ernakulam), Thrissur, Kozhikode, Malappuram, Kannur, Alappuzha and Thiruvananthapuram. Browse published listings with real contact details at kdial.in/directory."],
  ["Is browsing KDial free?","Yes. Browsing and searching KDial is free. Business owners submit their details for review before a listing goes public."],
  ["How do I find businesses in my district?","Open a district page such as /ernakulam, /thrissur, /kozhikode, /malappuram, /kannur or /alappuzha to see published listings in that district, or filter the directory by district and neighbourhood."],
  ["How do I list my business on KDial?","Submit your details at kdial.in/submit-business. Your details are reviewed before anything goes public."],
];
const faqJsonLd = () => ({"@type":"FAQPage",mainEntity:DIRECTORY_FAQ.map(([name,text]) => ({"@type":"Question",name,acceptedAnswer:{"@type":"Answer",text}}))});
const breadcrumbJsonLd = items => ({"@type":"BreadcrumbList",itemListElement:items.map((it,i) => ({"@type":"ListItem",position:i+1,name:it.name,...(it.item ? {item:it.item} : {})}))});
function jsonLdScript(graph){ const json=JSON.stringify({"@context":"https://schema.org","@graph":graph}).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029"); return `<script type="application/ld+json">${json}</script>`; }
function listingCard(b, shortMap, index){
  const cat = CATEGORY_LABELS[b.categorySlug] || b.categorySlug;
  const link = `/${shortMap ? (shortMap.get(b.slug) ?? b.slug) : b.slug}`;
  const photo = b.photos && b.photos[0] ? `<img loading="lazy" src="${escape(b.photos[0])}" alt="${escape(b.name)}"/>` : "";
  return `<li>${photo}<h3><a href="${escape(link)}">${escape(b.name)}</a></h3><p>${escape(b.locality || "")}${b.district ? ` · ${escape(b.district)}` : ""} · ${escape(cat)}</p><p>${escape(b.description)}</p></li>`;
}

function document(shell,{title,description,path,noindex=true,content,jsonLd=null}) {
 const canonical = `https://kdial.in${path}`;
 let head = `<title>${escape(title)}</title>\n<meta name="description" content="${escape(description)}"/>\n<link rel="canonical" href="${escape(canonical)}"/>\n<meta name="robots" content="${noindex?'noindex,follow':'index,follow,max-image-preview:large'}"/>\n<meta property="og:type" content="website"/>\n<meta property="og:title" content="${escape(title)}"/>\n<meta property="og:description" content="${escape(description)}"/>\n<meta property="og:url" content="${escape(canonical)}"/>\n<meta property="og:image" content="https://kdial.in/og-image.png"/>`;
 if (jsonLd) head += `\n${jsonLdScript(Array.isArray(jsonLd)?jsonLd:[jsonLd])}`;
 if (!shell.includes('<!--seo-head-start-->') || !shell.includes('<div id="root"></div>')) throw new Error('Original Vite shell required');
 return shell.replace(/<!--seo-head-start-->[\s\S]*?<!--seo-head-end-->/,()=>head).replace('<div id="root"></div>',()=>`<div id="root"><main>${content}</main></div>`);
}
export async function renderDirectoryHttp({path,shell,env=process.env,fetcher=fetch,directoryStore=null}) {
 const headers = {'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
 const notFound = () => ({status:404,headers,body:document(shell,{title:'Business not found | KDial',description:'This business listing is not available.',path:'/404',content:'<h1>Business not found</h1><p>This listing is not available.</p><a href="/directory">Browse the directory</a>'})});
 const redirect = (to) => ({status:301,headers:{...headers,'Cache-Control':'public, max-age=86400','Location':`https://kdial.in${to}`},body:''});
 const isDirectory = path === '/directory' || path === '/business-directory-kochi';
 const legacyMatch = /^\/businesses\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path);
 const rootMatch = /^\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path);
 const districtMatch = /^\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path);
 const categoriesMatch = path === '/categories';
 const categoryMatch = /^\/categories\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path);
 const twoSegmentMatch = /^\/([a-z0-9]+(?:-[a-z0-9]+)*)\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path);
 if (!isDirectory && !legacyMatch && !rootMatch && !categoriesMatch && !categoryMatch && !twoSegmentMatch) return notFound();
 // Legacy /:city/:category and city aliases redirect server-side (mirrors the
 // client LegacyDirectoryRoute) so crawlers get a 301 instead of the SPA shell.
 // /businesses/:slug and /categories/:category keep their own handlers below;
 // /pay/:token is routed to the SPA by vercel.json before this function runs.
 if (twoSegmentMatch && !legacyMatch && !categoryMatch) {
  const place = twoSegmentMatch[1], category = twoSegmentMatch[2];
  if (place === 'kerala' && knownCategory(category)) return redirect(`/directory?category=${category}`);
  if (CITY_SLUGS.has(place) && knownCategory(category)) return redirect(`/directory?city=${place}&category=${category}`);
  return notFound();
 }
 if (rootMatch && CITY_ALIASES[rootMatch[1]]) return redirect(`/${CITY_ALIASES[rootMatch[1]]}`);
 let records;
 try { records = await publishedRecords(env,fetcher,directoryStore); }
 catch { return {status:503,headers:{...headers,'Retry-After':'60'},body:document(shell,{title:'Directory temporarily unavailable | KDial',description:'Please try the KDial directory again shortly.',path:isDirectory?'/directory':path,content:'<h1>Directory temporarily unavailable</h1><p>Please try again shortly.</p>'})}; }
 const shortMap = buildShortMap(records.map(b => b.slug));
 const linkFor = b => `/${shortMap.get(b.slug) ?? b.slug}`;
 const districtLinks = DISTRICTS.filter(d => records.some(b => b.district === d.name)).map(d => `<li><a href="/${d.slug}">${escape(d.name)} business directory</a> (${records.filter(b => b.district === d.name).length})</li>`).join('');
 const categoryLinks = Object.entries(CATEGORY_LABELS).filter(([slug]) => records.some(b => b.categorySlug === slug)).map(([slug,label]) => `<li><a href="/categories/${slug}">${escape(label)} in Kerala</a> (${records.filter(b => b.categorySlug === slug).length})</li>`).join('');
 // District hub: /ernakulam, /thrissur, ... (takes precedence over /:slug business lookup)
 if (districtMatch && DISTRICT_BY_SLUG.has(districtMatch[1]) && !isDirectory) {
  const d = DISTRICT_BY_SLUG.get(districtMatch[1]);
  const mine = records.filter(b => b.district === d.name);
  if (!mine.length) return notFound();
  const cats = [...new Set(mine.map(b => b.categorySlug))].map(s => CATEGORY_LABELS[s] || s);
  const locs = [...new Set(mine.map(b => b.locality).filter(Boolean))];
  const crumbTop = `<nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/directory">Directory</a> / <span>${escape(d.name)}</span></nav>`;
  const intro = `${d.name}${d.also ? ` (${d.also})` : ""} has ${mine.length} published listings on KDial, across ${cats.length} categories (${cats.join(", ")}) and neighbourhoods including ${locs.slice(0,8).join(", ")}${locs.length > 8 ? " and more" : ""}. Browse ${d.name} businesses below, or open the full <a href="/directory">Kerala directory</a> to filter by service, category and locality.`;
  const itemList = {"@type":"ItemList",name:`${d.name} businesses on KDial`,numberOfItems:mine.length,itemListElement:mine.map((b,i) => ({"@type":"ListItem",position:i+1,name:b.name,url:`https://kdial.in${linkFor(b)}`}))};
  return {status:200,headers,body:document(shell,{title:`${d.name} Business Directory | ${mine.length} Businesses | KDial`,description:`Browse ${mine.length} published businesses in ${d.name}, Kerala on KDial - by category and locality. Call and WhatsApp local shops, services and professionals near you.`,path:`/${d.slug}`,noindex:false,jsonLd:[{"@type":"WebPage","@id":`https://kdial.in/${d.slug}#webpage`,url:`https://kdial.in/${d.slug}`,name:`${d.name} business directory | KDial`,description:`${mine.length} published businesses in ${d.name}, Kerala.`,inLanguage:"en-IN"},breadcrumbJsonLd([{name:"Home",item:"https://kdial.in/"},{name:"Directory",item:"https://kdial.in/directory"},{name:d.name}]),itemList],content:`${crumbTop}<h1>${escape(d.name)} business directory</h1><p>${intro}</p><ul>${mine.map((b,i) => listingCard(b,shortMap,i)).join('')}</ul><h2>Other districts</h2><ul>${districtLinks}</ul><h2>Categories</h2><ul>${categoryLinks}</ul><p><a href="/directory">Back to directory</a></p>`})};
 }
 // Category index: /categories
 if (categoriesMatch) {
  if (!records.length) return {status:200,headers,body:document(shell,{title:'Business categories in Kerala | KDial',description:'Browse business categories in the KDial Kerala directory.',path:'/categories',noindex:true,content:'<h1>Business categories in Kerala</h1><p>No published listings yet. The directory is in preparation.</p>'})};
  const crumbTop = `<nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Categories</span></nav>`;
  const intro = `KDial organises ${records.length} published Kerala businesses into ${Object.keys(CATEGORY_LABELS).filter(s => records.some(b => b.categorySlug === s)).length} categories. Open a category to see listings across Kerala, then use the district pages to narrow to your area.`;
  const itemList = {"@type":"ItemList",name:"KDial business categories",numberOfItems:Object.keys(CATEGORY_LABELS).filter(s => records.some(b => b.categorySlug === s)).length,itemListElement:Object.entries(CATEGORY_LABELS).filter(([s]) => records.some(b => b.categorySlug === s)).map(([s,label],i) => ({"@type":"ListItem",position:i+1,name:`${label} in Kerala`,url:`https://kdial.in/categories/${s}`}))};
  return {status:200,headers,body:document(shell,{title:'Business categories in Kerala | KDial',description:`Browse every business category in the KDial Kerala directory, with ${records.length} published listings across Kerala districts and neighbourhoods near you.`,path:'/categories',noindex:false,jsonLd:[{"@type":"WebPage","@id":"https://kdial.in/categories#webpage",url:"https://kdial.in/categories",name:"Business categories in Kerala | KDial",inLanguage:"en-IN"},breadcrumbJsonLd([{name:"Home",item:"https://kdial.in/"},{name:"Categories"}]),itemList],content:`${crumbTop}<h1>Business categories in Kerala</h1><p>${intro}</p><ul>${categoryLinks}</ul><h2>Districts</h2><ul>${districtLinks}</ul><p><a href="/directory">Back to directory</a></p>`})};
 }
 // Category hub: /categories/:slug
 if (categoryMatch) {
  const slug = categoryMatch[1];
  const label = CATEGORY_LABELS[slug];
  if (!label) { if (knownCategory(slug)) return redirect(`/directory?category=${slug}`); return notFound(); }
  const mine = records.filter(b => b.categorySlug === slug);
  if (!mine.length) return notFound();
  const dists = [...new Set(mine.map(b => b.district).filter(Boolean))];
  const locs = [...new Set(mine.map(b => b.locality).filter(Boolean))];
  const crumbTop = `<nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/categories">Categories</a> / <span>${escape(label)}</span></nav>`;
  const intro = `KDial publishes ${mine.length} ${label.toLowerCase()} listings across Kerala, in ${dists.length} districts (${dists.join(", ")}) and neighbourhoods including ${locs.slice(0,8).join(", ")}${locs.length > 8 ? " and more" : ""}. Browse ${label.toLowerCase()} businesses below, or open the <a href="/directory">full directory</a> to filter by district and locality.`;
  const itemList = {"@type":"ItemList",name:`${label} in Kerala`,numberOfItems:mine.length,itemListElement:mine.map((b,i) => ({"@type":"ListItem",position:i+1,name:b.name,url:`https://kdial.in${linkFor(b)}`}))};
  const distLinks = dists.map(dn => { const dd = DISTRICTS.find(x => x.name === dn); return dd ? `<li><a href="/${dd.slug}">${escape(dn)} business directory</a></li>` : ""; }).join('');
  return {status:200,headers,body:document(shell,{title:`${label} in Kerala | KDial`,description:`Browse ${mine.length} published ${label.toLowerCase()} listings across Kerala on KDial, in ${dists.slice(0,3).join(", ")}. Call and WhatsApp local businesses near you.`,path:`/categories/${slug}`,noindex:false,jsonLd:[{"@type":"WebPage","@id":`https://kdial.in/categories/${slug}#webpage`,url:`https://kdial.in/categories/${slug}`,name:`${label} in Kerala | KDial`,inLanguage:"en-IN"},breadcrumbJsonLd([{name:"Home",item:"https://kdial.in/"},{name:"Categories",item:"https://kdial.in/categories"},{name:label}]),itemList],content:`${crumbTop}<h1>${escape(label)} in Kerala</h1><p>${intro}</p><ul>${mine.map((b,i) => listingCard(b,shortMap,i)).join('')}</ul>${distLinks ? `<h2>Districts</h2><ul>${distLinks}</ul>` : ''}<h2>All categories</h2><ul>${categoryLinks}</ul><p><a href="/directory">Back to directory</a></p>`})};
 }
 if (isDirectory) return {status:200,headers,body:document(shell,{title:'Kerala business directory | KDial',description:`Search ${records.length} published businesses across Kerala on KDial - by service, category and locality. Call and WhatsApp local shops, services and professionals near you.`,path:'/directory',noindex:!records.length,jsonLd:[{"@type":"WebPage","@id":"https://kdial.in/directory#webpage",url:"https://kdial.in/directory",name:"Kerala business directory | KDial",description:`Search ${records.length} published businesses across Kerala.`,inLanguage:"en-IN"},faqJsonLd()],content:`<nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Directory</span></nav><h1>Kerala business directory</h1><p>Search ${records.length} published businesses across Kerala on KDial, including Kochi (Ernakulam), Thrissur, Kozhikode, Malappuram, Kannur, Alappuzha and Thiruvananthapuram. Find shops, services and professionals by category and locality, then call or WhatsApp them directly.</p>${records.length?`<ul>${records.map((b,i)=>listingCard(b,shortMap,i)).join('')}</ul>`:'<p>No published listings yet. The directory is in preparation.</p>'}<h2>Browse by district</h2><ul>${districtLinks}</ul><h2>Browse by category</h2><ul>${categoryLinks}</ul><h2>Good to know</h2>${DIRECTORY_FAQ.map(([q,a]) => `<details><summary>${escape(q)}</summary><p>${escape(a)}</p></details>`).join('')}`})};
 // Legacy /businesses/:slug -> permanent redirect to short root URL. Never serve duplicate content here.
 if (legacyMatch) {
  const business = records.find(b => b.slug === legacyMatch[1]);
  if (!business) return notFound();
  const short = shortMap.get(business.slug) ?? business.slug;
  return redirect(`/${short}`);
 }
 // Root /:slug (short or full). Full -> redirect to short; short -> render with canonical short.
 const incoming = rootMatch[1];
 const business = records.find(b => (shortMap.get(b.slug) ?? b.slug) === incoming || b.slug === incoming);
 if (!business) return notFound();
 const short = shortMap.get(business.slug) ?? business.slug;
 if (incoming !== short) return redirect(`/${short}`);
 const canonical = `https://kdial.in/${short}`;
 const catLabel = CATEGORY_LABELS[business.categorySlug] || business.categorySlug || "Local business";
 const district = business.district || "Kerala";
 const place = [business.locality, business.district].filter(Boolean).join(", ") || "Kerala";
 const pin = pincodeOf(business.address);
 const phone = phoneDigits(business.phone);
 const wa = phoneDigits(business.whatsapp);
 const related = records.filter(r => r.slug !== business.slug).sort((ra,rb) => { const score = x => (x.categorySlug === business.categorySlug ? 4 : 0) + (x.locality === business.locality ? 2 : 0) + (business.district && x.district === business.district ? 1 : 0); return score(rb)-score(ra); }).slice(0,4);
 const districtCount = business.district ? records.filter(r => r.district === business.district).length : undefined;
 const categoryCount = records.filter(r => r.categorySlug === business.categorySlug).length;
 const about = listingAbout(business, {categoryLabel: catLabel, districtCount, categoryCount, totalCount: records.length});
 const localBusiness = {"@type": (typeof business.schemaType === "string" && business.schemaType) || "LocalBusiness","@id":`${canonical}#business`,name:business.name,url:canonical,description:business.description,...(phone ? {telephone:`+91${phone}`} : {}),...(business.address ? {address:{"@type":"PostalAddress",streetAddress:business.address,addressLocality:business.district || business.locality || "Kerala",addressRegion:"Kerala",...(pin ? {postalCode:pin} : {}),addressCountry:"IN"}} : {}),...(business.website ? {sameAs:business.website} : {})};
 const servicesHtml = business.services && business.services.length ? `<h2>Services</h2><ul>${business.services.map(s => `<li>${escape(s)}</li>`).join('')}</ul>` : "";
 const hoursHtml = business.hours && business.hours.length ? `<h2>Hours</h2>${business.hours.map(h => `<p>${escape(h.days)}: ${escape(h.opens)}–${escape(h.closes)}</p>`).join('')}` : "";
 const photoHtml = business.photos && business.photos[0] ? `<img loading="lazy" src="${escape(business.photos[0])}" alt="${escape(business.name)}"/>` : "";
 const contactHtml = `${phone ? `<a href="tel:+91${phone}">Call now</a>` : ""}${wa ? `<a href="https://wa.me/91${wa}" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : ""}${business.website ? `<a href="${escape(business.website)}" target="_blank" rel="noopener noreferrer">Website</a>` : ""}`;
 const relatedHtml = related.length ? `<h2>Related businesses in ${escape(district)}</h2><ul>${related.map((r,i) => listingCard(r,shortMap,i)).join('')}</ul>` : "";
 const crumbTop = `<nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/directory">Directory</a> / <span>${escape(business.name)}</span></nav>`;
 return {status:200,headers,body:document(shell,{title:`${business.name} — ${catLabel}${business.district ? ` in ${district}` : ""} | KDial`,description:listingMetaDescription(business,catLabel,district),path:`/${short}`,noindex:false,jsonLd:[localBusiness,breadcrumbJsonLd([{name:"Home",item:"https://kdial.in/"},{name:"Directory",item:"https://kdial.in/directory"},{name:business.name}])],content:`${crumbTop}<h1>${escape(business.name)}</h1><p>${escape(catLabel)} · ${escape(place)}</p>${photoHtml}<p>${escape(business.description)}</p><p>${escape(business.address)}${pin ? `, ${pin}` : ""}</p><p>${escape(place)}</p>${contactHtml ? `<p>${contactHtml}</p>` : ""}<h2>About ${escape(business.name)}</h2><p>${escape(about)}</p>${servicesHtml}${hoursHtml}${relatedHtml}<a href="/directory">Back to directory</a>`})};
}

// Sitemap lastmod uses only dates already present in the public projection:
// Supabase supplies date-only updatedAt; the MySQL store supplies verifiedAt
// (ISO). Hub pages derive their date from the newest contributing listing.
// Static blog pages have no per-page date in the projection, so they omit
// lastmod rather than inventing one.
function sitemapDate(value) {
 if (typeof value !== 'string') return null;
 const v = value.trim();
 if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v ? v : null;
 }
 if (v.includes('T')) {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
 }
 return null;
}
function recordSitemapDate(record) { return sitemapDate(record?.updatedAt) || sitemapDate(record?.verifiedAt); }
function maxSitemapDate(list) {
 let best = null;
 for (const record of list) { const date = recordSitemapDate(record); if (date && (!best || date > best)) best = date; }
 return best;
}

// Same public projection as the HTTP renderer. Never read admin/private tables or use privileged keys.
export async function renderSitemapHttp({env=process.env,fetcher=fetch,directoryStore=null}={}) {
 const headers={'Content-Type':'application/xml; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
 try {
  const records=await publishedRecords(env,fetcher,directoryStore);
  const slugs=[...new Set(records.map(b=>b.slug))].sort();
  const shortMap=buildShortMap(slugs);
  const shorts=[...new Set(slugs.map(s=>shortMap.get(s) ?? s))].sort();
  const BLOG_SLUGS=["best-marketing-strategies-kerala-shops","how-local-businesses-rank-google-kerala","how-to-get-customers-kerala-business","kdial-vs-justdial-kerala-businesses","why-paid-business-listings-work-better","best-business-directories-in-kerala","how-to-list-your-business-online-in-kerala","how-local-seo-helps-kerala-businesses","how-to-get-more-customers-in-kochi","get-found-on-google-kerala-businesses","why-kerala-businesses-need-online-presence","business-listing-vs-google-business-profile","how-customers-find-local-businesses-in-kerala","local-seo-guide-kerala-businesses","whatsapp-enquiries-kerala-businesses","best-electricals-and-plumbers-in-kochi","how-to-list-your-business-on-kdial","dentists-in-kochi-how-to-choose","car-workshops-in-kochi-guide"];
  const listingDates = new Map();
  for (const b of records) {
   const date = recordSitemapDate(b);
   if (!date) continue;
   const short = shortMap.get(b.slug) ?? b.slug;
   const prev = listingDates.get(short);
   if (!prev || date > prev) listingDates.set(short, date);
  }
  const newest = maxSitemapDate(records);
  const districtEntries = DISTRICTS.filter(d => records.some(b => b.district === d.name)).map(d => ({path:`/${d.slug}`, lastmod:maxSitemapDate(records.filter(b => b.district === d.name))}));
  const categoryEntries = Object.keys(CATEGORY_LABELS).filter(s => records.some(b => b.categorySlug === s)).map(s => ({path:`/categories/${s}`, lastmod:maxSitemapDate(records.filter(b => b.categorySlug === s))}));
  const entries=[{path:'/',lastmod:newest},...(shorts.length?[{path:'/directory',lastmod:newest},{path:'/categories',lastmod:newest}]:[]),...districtEntries,...categoryEntries,{path:'/blog',lastmod:null},...BLOG_SLUGS.map(s=>({path:`/blog/${s}`,lastmod:null})),...shorts.map(s=>({path:`/${s}`,lastmod:listingDates.get(s) ?? null}))];
  if(entries.length>50000)throw new Error('Sitemap index required');
  const body=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.map(e=>`  <url><loc>https://kdial.in${escape(e.path)}</loc>${e.lastmod?`<lastmod>${e.lastmod}</lastmod>`:''}</url>`).join('\n')}\n</urlset>\n`;
  return {status:200,headers,body};
 }catch{return {status:503,headers:{...headers,'Content-Type':'text/plain; charset=utf-8','Retry-After':'60'},body:'Sitemap temporarily unavailable.'};}
}
