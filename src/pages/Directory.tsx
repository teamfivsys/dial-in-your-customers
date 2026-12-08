import { useSearchParams, Link } from "react-router-dom";
import { MapPin, ArrowUpRight, SearchX, Search, X, BadgeCheck, Phone, MessageCircle, Star } from "lucide-react";
import Header from "@/components/landing/Header";
import SEO from "@/components/seo/SEO";
import StructuredData from "@/components/seo/StructuredData";
import { SiteFooter } from "./Index";
import { useDirectoryTaxonomy } from "@/hooks/use-directory-taxonomy";
import { filterListings, profilePath, DEMO_ENABLED, callHref, whatsappHref, verificationLabel } from "@/lib/directory";
import { buildShortMap } from "@/lib/slugs";
import { useListings } from "@/hooks/use-listings";
import DemoNotice from "@/components/directory/DemoNotice";
import NotFound from "./NotFound";

const PREMIUM_SLUG = "element-builders-ernakulam";
const PREMIUM_SLUGS = ["element-builders-ernakulam", "dr-anils-multi-speciality-homoeo-clinic", "aquarain-water-solutions"];
const PREMIUM_MAP = "https://share.google/IsLWPE44dciWHYVw4";
function mapsHref(slug: string, address?: string) {
  if (slug === PREMIUM_SLUG) return PREMIUM_MAP;
  if (!address?.trim()) return undefined;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}
export default function Directory({demo = false}: {demo?: boolean}) {
  const [params, setParams] = useSearchParams();
  const {records, loading, error, retry} = useListings(demo);
  const category = params.get("category") ?? "";
  const q = params.get("q") ?? "";
  const locality = params.get("locality") ?? "";
  const district = params.get("district") ?? "";
  const city = params.get("city") ?? "";
  const {categories: allCategories,localities: allLocalities} = useDirectoryTaxonomy(demo);
  const categoryName = allCategories.find(c => c.slug === category)?.label;
  const results = filterListings(records, {q, category, locality, district, city, categoryLabels: Object.fromEntries(allCategories.map(c => [c.slug, c.label]))});
  const shortMap = demo ? undefined : buildShortMap(records.map(r => r.slug));
  const districts = [...new Set([...allLocalities.map(l=>l.district).filter(Boolean) as string[],...records.map(b => (b as {district?:string}).district).filter(Boolean) as string[]])].sort();
  const localities = [...new Set([...allLocalities.map(l=>l.label),...records.map(b => b.locality).filter(Boolean)])].sort();
  const categories = allCategories;
  function change(name: string, value: string) { const next = new URLSearchParams(params); if(value) next.set(name, value); else next.delete(name); setParams(next); }
  if (demo && !DEMO_ENABLED) return <NotFound/>;
  const faqItems = [
    ["What is the KDial Kerala business directory?", "KDial is a live Kerala business directory for local shops, services and professionals across districts including Kochi (Ernakulam), Thrissur, Kozhikode, Malappuram, Kannur, Alappuzha and Thiruvananthapuram. Browse published listings with real contact details at kdial.in/directory."],
    ["Is browsing KDial free?", "Yes. Browsing and searching KDial is free. Business owners submit their details for review before a listing goes public."],
    ["How do I find businesses in my district?", "Filter the directory by district and neighbourhood, or open a district page such as /ernakulam, /thrissur, /kozhikode, /malappuram, /kannur or /alappuzha to see published listings in that district."],
    ["How do I list my business on KDial?", "Submit your details at kdial.in/submit-business. Your details are reviewed before anything goes public."],
    ["How do customers contact a listing?", "Open the listing page and use Call or WhatsApp there. Each listing shows the contact details provided by that business. For KDial itself, email teamfivsys@gmail.com or WhatsApp +91 7356137106."],
  ] as const;
  const districtLinks: [string, string][] = [
    ["ernakulam", "Ernakulam"],
    ["thrissur", "Thrissur"],
    ["kozhikode", "Kozhikode"],
    ["malappuram", "Malappuram"],
    ["kannur", "Kannur"],
    ["alappuzha", "Alappuzha"],
    ["thiruvananthapuram", "Thiruvananthapuram"],
  ];
  return <div className="kd-site kd-directory-page"><SEO title={demo ? "Fictional directory demo | KDial" : "Kerala business directory | KDial"} description={`Search ${records.length || 372} published businesses across Kerala on KDial — by service, category and locality. Call and WhatsApp local shops, services and professionals near you.`} canonicalUrl="https://kdial.in/directory" noIndex={demo || !results.length || !!params.size}/>{!demo && <StructuredData data={{"@type": "FAQPage", mainEntity: faqItems.map(([q, a]) => ({"@type": "Question", name: q, acceptedAnswer: {"@type": "Answer", text: a}}))}}/>}
    <Header/>{demo && <DemoNotice/>}<main id="main-content">
    <section className="kd-directory-head"><div className="kd-wrap"><Link className="kd-back" to="/">Home / Directory</Link><p className="kd-eyebrow">Kerala / Business directory</p><h1>Kerala business directory.</h1><p className="kd-intro">Search {records.length || 372} published businesses across Kerala on KDial, including Kochi (Ernakulam), Thrissur, Kozhikode, Malappuram, Kannur, Alappuzha and Thiruvananthapuram. Find shops, services and professionals by category and locality, then call or WhatsApp them directly.</p>
    <form className="kd-search" role="search" onSubmit={e => {e.preventDefault(); const value = new FormData(e.currentTarget).get("q"); change("q", String(value ?? "").trim());}}>
      <label className="kd-search-field"><Search size={21}/><span className="sr-only">Business or service</span><input key={q} name="q" defaultValue={q} placeholder="Business or service"/></label>
      <span className="kd-location-fixed"><MapPin size={18}/>Kerala</span><button className="kd-button" type="submit">Search</button>
    </form><div className="kd-area-index"><span>Browse by neighbourhood</span>{allLocalities.filter(l=>!district || l.district===district).slice(0,6).map(l=><button key={l.slug} onClick={()=>change("locality",l.label)} aria-pressed={locality===l.label}>{l.label}</button>)}</div></div></section>
    <section className="kd-wrap kd-section kd-directory-body"><aside className="kd-filters"><label htmlFor="category-select">Category</label><select id="category-select" value={category} onChange={e=>change("category",e.target.value)}><option value="">All categories</option>{categories.map(c=><option key={c.slug} value={c.slug}>{c.label}</option>)}</select>
      <label htmlFor="district-select" className="kd-filter-space">District</label><select id="district-select" value={district} onChange={e=>change("district",e.target.value)}><option value="">All districts</option>{districts.map(d=><option key={d} value={d}>{d}</option>)}{district && !districts.includes(district) && <option value={district}>{district}</option>}</select>
      <label htmlFor="locality-select" className="kd-filter-space">Neighbourhood</label><select id="locality-select" value={locality} onChange={e=>change("locality",e.target.value)}><option value="">All neighbourhoods</option>{localities.map(l=><option key={l} value={l}>{l}</option>)}{locality && !localities.includes(locality) && <option value={locality}>{locality}</option>}</select>
      <p>{demo ? "DEVELOPMENT PREVIEW" : "LIVE DIRECTORY"}</p><h3>Before you visit</h3><span>{demo ? "All records are fictional. No verification or payment has taken place." : "Check each business profile for its address, contact details and supplied hours. Only approved listings appear here."}</span><Link className="kd-text-link" to="/submit-business">List your business <ArrowUpRight size={15}/></Link></aside>
      <div className="kd-results" aria-live="polite"><div className="kd-result-heading"><h2>{categoryName ?? "All businesses"} in {district || "Kerala"}</h2><span>{loading ? "Loading…" : `${results.length} ${demo ? "demo" : "published"} ${results.length === 1 ? "listing" : "listings"}`}</span></div>
      {!!params.size && <div className="kd-active-filters">{[q,categoryName,district,locality,city && city !== "kochi" ? city : ""].filter(Boolean).map((v,i)=><span key={i}>{v}</span>)}<button onClick={()=>setParams({})}>Clear filters <X size={14}/></button></div>}
      {loading ? <p role="status" className="kd-empty">Loading business listings…</p> : error ? <div role="alert" className="kd-empty"><h3>We couldn’t load the directory.</h3><p>{error}</p><button className="kd-button" onClick={retry}>Try again</button></div> : results.length ? <div className="kd-business-grid">{results.map(b=>{const initials = b.name.replace(/[^A-Za-z0-9 ]/g," ").split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join("").toUpperCase() || "KD"; const cat = allCategories.find(c=>c.slug===b.categorySlug)?.label ?? b.categorySlug; const dist = (b as {district?:string}).district; return <article className="kd-business" key={b.slug}><div className="kd-card-media">{b.photos?.[0] ? <img className="kd-card-image" loading="lazy" src={b.photos[0]} alt={b.demo ? "Fictional illustration" : `${b.name} - ${cat} in ${dist ?? "Kerala"}`} /> : <span className="kd-card-initials" aria-hidden="true">{initials}</span>}</div><div className="kd-card-body"><div className="kd-card-meta"><span className="kd-card-place"><MapPin size={15}/>{b.locality ?? "Kochi"}{dist ? ` · ${dist}` : ""}</span></div><div className="kd-card-pills"><span className="kd-card-category">{cat}</span>{!demo && <small className="kd-card-verified"><BadgeCheck size={14}/>{verificationLabel(b.verified, b.verifiedAt).replace(/^Business details /,"").replace(/^verified/,"Verified")}</small>}{!demo && PREMIUM_SLUGS.includes(b.slug) && <small className="kd-card-premium"><Star size={14}/>★ 5.0 Premium</small>}</div><h3>{b.name}</h3><p>{b.description}</p>{b.address && <small className="kd-card-address"><MapPin size={14}/>{b.address}{!demo && mapsHref(b.slug, b.address) && <a className="kd-map-link" href={mapsHref(b.slug, b.address)} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}><MapPin size={13}/>Map</a>}</small>}</div><div className="kd-card-actions"><Link className="kd-action-primary" to={profilePath(b.slug,demo,shortMap)}>View business <ArrowUpRight size={16}/></Link>{!demo && callHref(b.phone) && <a className="kd-action" href={callHref(b.phone)} aria-label={`Call ${b.name}`}><Phone size={16}/>Call</a>}{!demo && whatsappHref(b.whatsapp) && <a className="kd-action" href={whatsappHref(b.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${b.name}`}><MessageCircle size={16}/>WhatsApp</a>}</div></article>})}</div> : <div className="kd-empty"><span className="kd-empty-icon"><SearchX size={32}/></span><p className="kd-eyebrow">{records.length ? "No matches" : "No published listings yet"}</p><h3>{records.length ? "Try a wider search." : "No businesses published yet."}</h3><p>{records.length ? "Try another service or neighbourhood, or clear your filters." : "We’re preparing the Kerala directory. Business submissions stay private until they’ve been reviewed and approved."}</p>{records.length || params.size ? <button className="kd-button kd-button-secondary" onClick={()=>setParams({})}>Clear filters</button> : <Link className="kd-text-link" to="/submit-business">Submit your business for review <ArrowUpRight size={16}/></Link>}</div>}
      </div></section>
    {!demo && (
      <section className="kd-wrap kd-hubs">
        <h2>Browse by district</h2>
        <p>KDial publishes listings across Kerala. Open a district page to see businesses there:</p>
        <div className="kd-hub-links">
          {districtLinks.map(([slug, label]) => (
            <Link key={slug} to={`/${slug}`}>{label}</Link>
          ))}
        </div>
        <h2>Browse by category</h2>
        <p><Link to="/categories">All categories in Kerala</Link></p>
      </section>
    )}
    {!demo && (
      <section className="kd-wrap kd-faq" id="faq">
        <h2>Good to know</h2>
        {faqItems.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
    )}
    </main><SiteFooter/></div>;
}
