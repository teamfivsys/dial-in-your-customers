import { Link } from "react-router-dom";
import { MapPin, ArrowUpRight, BadgeCheck, Phone, MessageCircle } from "lucide-react";
import Header from "@/components/landing/Header";
import SEO from "@/components/seo/SEO";
import StructuredData from "@/components/seo/StructuredData";
import { SiteFooter } from "./Index";
import { useListings } from "@/hooks/use-listings";
import { useDirectoryTaxonomy } from "@/hooks/use-directory-taxonomy";
import { profilePath, callHref, whatsappHref, verificationLabel } from "@/lib/directory";
import { buildShortMap } from "@/lib/slugs";

export const DISTRICT_HUBS: { slug: string; name: string; also?: string }[] = [
  { slug: "ernakulam", name: "Ernakulam", also: "Kochi" },
  { slug: "thrissur", name: "Thrissur" },
  { slug: "kozhikode", name: "Kozhikode", also: "Calicut" },
  { slug: "malappuram", name: "Malappuram" },
  { slug: "kannur", name: "Kannur" },
  { slug: "alappuzha", name: "Alappuzha" },
  { slug: "thiruvananthapuram", name: "Thiruvananthapuram", also: "Trivandrum" },
];

export default function DistrictHub({ slug, name, also }: { slug: string; name: string; also?: string }) {
  const { records, loading } = useListings(false);
  const { categories } = useDirectoryTaxonomy(false);
  const shortMap = buildShortMap(records.map((r) => r.slug));
  const mine = records.filter((b) => ((b as { district?: string }).district ?? "") === name);
  const catLabel = (s: string) => categories.find((c) => c.slug === s)?.label ?? s;
  const cats = [...new Set(mine.map((b) => b.categorySlug))];
  const locs = [...new Set(mine.map((b) => b.locality).filter(Boolean) as string[])];
  const title = mine.length ? `${name} Business Directory | ${mine.length} Businesses | KDial` : `${name} business directory | KDial`;
  const description = `Browse ${mine.length || "..."} published businesses in ${name}, Kerala on KDial - by category and locality. Call and WhatsApp local shops, services and professionals near you.`;
  return (
    <div className="kd-site">
      <SEO title={title} description={description} canonicalUrl={`https://kdial.in/${slug}`} />
      {!loading && mine.length > 0 && (
        <StructuredData
          data={[
            { "@type": "WebPage", "@id": `https://kdial.in/${slug}#webpage`, url: `https://kdial.in/${slug}`, name: title, inLanguage: "en-IN" },
            { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: "https://kdial.in/" }, { "@type": "ListItem", position: 2, name: "Directory", item: "https://kdial.in/directory" }, { "@type": "ListItem", position: 3, name }] },
            { "@type": "ItemList", name: `${name} businesses on KDial`, numberOfItems: mine.length, itemListElement: mine.map((b, i) => ({ "@type": "ListItem", position: i + 1, name: b.name, url: `https://kdial.in/${shortMap.get(b.slug) ?? b.slug}` })) },
          ]}
        />
      )}
      <Header />
      <main id="main-content">
        <section className="kd-directory-head">
          <div className="kd-wrap">
            <nav aria-label="Breadcrumb" className="kd-breadcrumb"><Link to="/">Home</Link> / <Link to="/directory">Directory</Link> / <span>{name}</span></nav>
            <p className="kd-eyebrow">Kerala / {name} business directory</p>
            <h1>{name} business directory{also ? ` (${also})` : ""}.</h1>
            <p className="kd-intro">
              {loading ? "Loading businesses…" : `${name}${also ? ` (${also})` : ""} has ${mine.length} published listings on KDial, across ${cats.length} categories (${cats.map(catLabel).join(", ")}) and neighbourhoods including ${locs.slice(0, 8).join(", ")}${locs.length > 8 ? " and more" : ""}. Browse businesses below, or open the full Kerala directory to filter by service, category and locality.`}
            </p>
          </div>
        </section>
        <section className="kd-wrap kd-section">
          {loading ? <p role="status" className="kd-empty">Loading business listings…</p> : mine.length ? (
            <div className="kd-business-grid">
              {mine.map((b) => {
                const initials = b.name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "KD";
                return (
                  <article className="kd-business" key={b.slug}>
                    <div className="kd-card-media">{b.photos?.[0] ? <img className="kd-card-image" loading="lazy" src={b.photos[0]} alt={`${b.name} - ${catLabel(b.categorySlug)} in ${name}, Kerala`} /> : <span className="kd-card-initials" aria-hidden="true">{initials}</span>}</div>
                    <div className="kd-card-body">
                      <div className="kd-card-meta"><span className="kd-card-place"><MapPin size={15} />{b.locality ?? name} · {name}</span></div>
                      <div className="kd-card-pills"><span className="kd-card-category">{catLabel(b.categorySlug)}</span><small className="kd-card-verified"><BadgeCheck size={14} />{verificationLabel(b.verified, b.verifiedAt).replace(/^Business details /, "").replace(/^verified/, "Verified")}</small></div>
                      <h3>{b.name}</h3><p>{b.description}</p>
                    </div>
                    <div className="kd-card-actions">
                      <Link className="kd-action-primary" to={profilePath(b.slug, false, shortMap)}>View business <ArrowUpRight size={16} /></Link>
                      {callHref(b.phone) && <a className="kd-action" href={callHref(b.phone)} aria-label={`Call ${b.name}`}><Phone size={16} />Call</a>}
                      {whatsappHref(b.whatsapp) && <a className="kd-action" href={whatsappHref(b.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${b.name}`}><MessageCircle size={16} />WhatsApp</a>}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : <p className="kd-empty">No published listings in {name} yet.</p>}
        </section>
        <section className="kd-wrap kd-hubs">
          <h2>Other districts</h2>
          <div className="kd-hub-links">{DISTRICT_HUBS.filter((d) => d.slug !== slug).map((d) => <Link key={d.slug} to={`/${d.slug}`}>{d.name}</Link>)}</div>
          <p><Link to="/categories">All categories in Kerala</Link> · <Link to="/directory">Full directory</Link></p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
