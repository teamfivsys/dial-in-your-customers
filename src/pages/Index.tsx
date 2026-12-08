import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, MapPin, ArrowRight, ArrowUpRight, Store, Facebook } from "lucide-react";
import Header from "@/components/landing/Header";
import SEO from "@/components/seo/SEO";
import StructuredData from "@/components/seo/StructuredData";
import { trackFounderEnquiry } from "@/lib/prelaunchAnalytics";
import { prelaunch } from "@/data/prelaunch";
import { WHATSAPP_URL } from "@/components/landing/WhatsAppCTA";
import InstagramIcon from "@/components/landing/InstagramIcon";
const KDISCONNECTED = "https://wa.me/917356137106?text=" + encodeURIComponent("Hi KDial team, I want to register my business on KDial (kdial.in). Please share the next steps.");
function FloatingWhatsApp() {
  return (<div className="kd-social-stack">
    <a href="https://www.instagram.com/kdial.in" target="_blank" rel="noopener noreferrer" className="kd-social-float" aria-label="KDial on Instagram"><InstagramIcon size={22}/></a>
    <a href="https://www.facebook.com/kdial.in" target="_blank" rel="noopener noreferrer" className="kd-social-float" aria-label="KDial on Facebook"><Facebook size={20}/></a>
    <a href={KDISCONNECTED} target="_blank" rel="noopener noreferrer" className="kd-wa-float" aria-label="WhatsApp KDial to register or enquire">
      <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.4A10 10 0 1 0 12 2Zm5.4 14.1c-.2.6-1.2 1.1-1.7 1.2-.5 0-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6c-.2.2-.3.4-.1.7.1.3.7 1.2 1.6 1.9 1.1 1 2 1.2 2.3 1.4.3.1.4.1.6-.1l.9-1c.2-.2.4-.2.7-.1l2 1c.3.1.5.2.6.4 0 .1 0 .7-.3 1.2Z"/></svg>
      <span className="kd-wa-label">Chat with us</span>
    </a></div>
  );
}
import { businessCategories } from "@/data/categories";
import { useListings } from "@/hooks/use-listings";
import { VisitorCount } from "@/lib/visitorCount";

export function DiscoverForm({ initialQuery = "" }: {initialQuery?: string; initialCity?: string}) {
  const [query, setQuery] = useState(initialQuery);
  const [district, setDistrict] = useState("");
  const navigate = useNavigate();
  return <form className="kd-search" role="search" onSubmit={e => {e.preventDefault(); const params = new URLSearchParams(); if (district) params.set("district", district); const value = query.trim(); if (value) params.set("q", value); const qs = params.toString(); navigate(qs ? `/directory?${qs}` : "/directory");}}>
    <label className="kd-search-field"><Search size={21}/><span className="sr-only">Business or service</span><input name="q" value={query} onChange={e => setQuery(e.target.value)} placeholder="What are you looking for?" list="kd-services" autoComplete="off"/></label>
    <datalist id="kd-services">{businessCategories.map(c => <option key={c.slug} value={c.name}/>)}</datalist>
    <label className="kd-search-city"><MapPin size={20}/><span className="sr-only">District</span><select name="district" value={district} onChange={e=>setDistrict(e.target.value)}><option value="">All Kerala</option><option value="Ernakulam">Kochi (Ernakulam)</option><option value="Thrissur">Thrissur</option><option value="Kozhikode">Kozhikode</option><option value="Malappuram">Malappuram</option><option value="Kannur">Kannur</option><option value="Thiruvananthapuram">Thiruvananthapuram</option></select></label>
    <button className="kd-button" type="submit">Explore <ArrowRight size={18}/></button>
  </form>;
}
export function SiteFooter() {
  const { records } = useListings(false);
  const listingCount = records.length || 372;
  return <footer className="kd-footer"><div className="kd-wrap"><div className="kd-footer-top"><a href="/" className="kd-wordmark">k<span>dial</span><i>.</i></a><p>Kerala's businesses. A little closer.</p><span className="kd-socials"><a href="https://www.instagram.com/kdial.in" target="_blank" rel="noopener noreferrer" aria-label="KDial on Instagram"><InstagramIcon size={17}/></a><a href="https://www.facebook.com/kdial.in" target="_blank" rel="noopener noreferrer" aria-label="KDial on Facebook"><Facebook size={16}/></a></span><a href={WHATSAPP_URL} onClick={() => trackFounderEnquiry("footer")}  target="_blank" rel="noopener noreferrer">Talk to KDial <ArrowUpRight size={16}/></a></div><div className="kd-footer-bottom"><span>© {new Date().getFullYear()} KDial</span><span>Built for Kerala — live across multiple cities.</span><span>Live directory · {listingCount} listings across Kerala<VisitorCount/></span></div></div></footer>;
}
export default function Index() {
  const { records } = useListings(false);
  const listingCount = records.length || 372; // 372 live at 8 Dec 2026; dynamic once loaded
  return <div className="kd-site"><SEO/><StructuredData data={[
    {"@type":"Organization","@id":"https://kdial.in/#organization",name:"KDial — Kerala business directory",url:prelaunch.url,logo:"https://kdial.in/kdial-logo.png",description:"KDial is a live Kerala business directory for local shops, services and professionals across Kerala districts.",email:"teamfivsys@gmail.com",telephone:"+91 7356137106",areaServed:"Kerala, India",sameAs:["https://kdial.in/","https://kdial.in/directory","https://kdial.in/categories","https://kdial.in/submit-business"]},
    {"@type":"LocalBusiness","@id":"https://kdial.in/#localbusiness",name:"KDial — Kerala business directory",url:prelaunch.url,logo:"https://kdial.in/kdial-logo.png",description:"KDial is a live Kerala business directory for local shops, services and professionals across Kerala districts.",email:"teamfivsys@gmail.com",telephone:"+91 7356137106",areaServed:"Kerala, India",priceRange:"Free to browse",sameAs:["https://kdial.in/","https://kdial.in/directory","https://kdial.in/categories","https://kdial.in/submit-business"]},
    {"@type":"WebSite","@id":"https://kdial.in/#website",name:"KDial — Kerala business directory",url:prelaunch.url,inLanguage:"en-IN",publisher:{"@id":"https://kdial.in/#organization"},description:prelaunch.description},
    {"@type":"WebPage","@id":"https://kdial.in/#webpage",url:prelaunch.url,name:prelaunch.title,description:prelaunch.description,inLanguage:"en-IN",isPartOf:{"@id":"https://kdial.in/#website"},about:{"@id":"https://kdial.in/#organization"}}
  ]}/><Header/>
    <main id="main-content">
      <section className="kd-hero kd-hero--premium"><div className="kd-wrap kd-hero-inner">
        <div className="kd-hero-copy"><div className="kd-hero-badges"><span className="kd-badge kd-badge-live"><span className="kd-live-dot"/>Live now &middot; {listingCount} published listings</span></div><h1>Kerala business<br/>directory.<br/><em>Live now.</em></h1><p className="kd-intro">Find shops, services and professionals near you &mdash; across Kerala's cities.</p><DiscoverForm/><div className="kd-prelaunch-actions"><a className="kd-button kd-button-orange" href="/submit-business">List Your Business <ArrowRight size={18}/></a><a className="kd-button" href="/directory">Browse directory <ArrowRight size={18}/></a></div></div>
        </div></section>
      <section className="kd-steps-section kd-energy-steps" id="about"><div className="kd-wrap kd-section"><p className="kd-eyebrow">How KDial works</p><h2>A Kerala business directory, live across multiple cities.</h2><div className="kd-steps">{[{n:"01",title:"Search by service",text:"Find Kerala's local shops, services and professionals by what you need, category or neighbourhood."},{n:"02",title:"Browse live listings",text:"Explore published businesses across Kerala's cities and districts, with real contact details from the directory."},{n:"03",title:"List your business",text:"Run a business in Kerala? List it on kdial.in and get into the local picture."}].map(s => <div key={s.n}><span>{s.n}</span><h3>{s.title}</h3><p>{s.text}</p></div>)}</div></div></section>
      <section className="kd-wrap kd-section kd-energy-founder" id="list-business"><div className="kd-founder kd-founder-energy"><div className="kd-founder-copy"><p className="kd-eyebrow">For Kerala's business owners</p><h2>Your business belongs<br/>in the local picture.</h2><p>The KDial directory is live. List your business on kdial.in to join Kerala's local businesses in the directory.</p><div className="kd-founder-foot"><Store size={20}/><span>Live across Kerala's cities and districts.</span></div></div><div className="kd-price-card"><span className="kd-price-label">LIST YOUR BUSINESS</span><div className="kd-price">Get listed<span>on kdial.in</span></div><a href="/submit-business" className="kd-button">List Your Business <ArrowRight size={19}/></a><small>Name, category, locality and contact — reviewed before going public.</small></div></div></section>
      <StructuredData data={{"@type":"FAQPage", mainEntity:[
    {"@type":"Question",name:"What is KDial?",acceptedAnswer:{"@type":"Answer",text:"KDial is a live Kerala business directory for local shops, services and professionals across multiple cities and districts. Browse published listings with real contact details at kdial.in/directory."}},
    {"@type":"Question",name:"Is it free to browse KDial?",acceptedAnswer:{"@type":"Answer",text:"Yes. Browsing and searching KDial is free. Business owners submit their details for review before a listing goes public."}},
    {"@type":"Question",name:"Is KDial live yet?",acceptedAnswer:{"@type":"Answer",text:"Yes. The KDial public business directory is live now — browse published listings at /directory, live across multiple cities and districts in Kerala."}},
    {"@type":"Question",name:"How do I list my business?",acceptedAnswer:{"@type":"Answer",text:"Click List Your Business and submit your details on kdial.in/submit-business. We review your details before anything goes public."}},
    {"@type":"Question",name:"Which districts does KDial cover?",acceptedAnswer:{"@type":"Answer",text:"KDial covers Kerala across seven districts with published listings: Ernakulam (Kochi), Thrissur, Kozhikode, Malappuram, Kannur, Alappuzha and Thiruvananthapuram. Browse each district page at kdial.in/ernakulam, kdial.in/thrissur, kdial.in/kozhikode, kdial.in/malappuram, kdial.in/kannur, kdial.in/alappuzha and kdial.in/thiruvananthapuram."}},
    {"@type":"Question",name:"How do customers contact a listing?",acceptedAnswer:{"@type":"Answer",text:"Open the business listing page on KDial and use the Call or WhatsApp buttons shown there. KDial lists contact details provided by each business. For questions about KDial itself, contact teamfivsys@gmail.com or WhatsApp +91 7356137106."}}
  ]}}/>
  <section className="kd-wrap kd-faq" id="faq"><div><p className="kd-eyebrow">Good to know</p><h2>A little clarity <br/>before you begin.</h2></div><div>{[{q:"What is KDial?",a:"KDial is a live Kerala business directory for local shops, services and professionals across multiple cities and districts. Browse published listings with real contact details at kdial.in/directory."},{q:"Is it free to browse KDial?",a:"Yes. Browsing and searching KDial is free. Business owners submit their details for review before a listing goes public."},{q:"Is KDial live yet?",a:"Yes. The KDial public business directory is live now — browse published listings at /directory, live across multiple cities and districts in Kerala."},{q:"How do I list my business?",a:"Click List Your Business and submit your details on kdial.in/submit-business. We review your details before anything goes public — this is not an immediately activated listing."},{q:"Which districts does KDial cover?",a:"KDial covers Kerala across seven districts with published listings: Ernakulam (Kochi), Thrissur, Kozhikode, Malappuram, Kannur, Alappuzha and Thiruvananthapuram. Browse each district page at kdial.in/ernakulam, kdial.in/thrissur, kdial.in/kozhikode, kdial.in/malappuram, kdial.in/kannur, kdial.in/alappuzha and kdial.in/thiruvananthapuram."},{q:"How do customers contact a listing?",a:"Open the business listing page on KDial and use the Call or WhatsApp buttons shown there. KDial lists contact details provided by each business. For questions about KDial itself, contact teamfivsys@gmail.com or WhatsApp +91 7356137106."}].map(f => <details key={f.q}><summary>{f.q}<span>+</span></summary><p>{f.a}</p></details>)}</div></section>
    </main><SiteFooter/><FloatingWhatsApp/>
  </div>;
}
