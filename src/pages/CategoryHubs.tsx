import { Link, useParams } from "react-router-dom";
import { MapPin, ArrowUpRight, BadgeCheck, Phone, MessageCircle } from "lucide-react";
import Header from "@/components/landing/Header";
import SEO from "@/components/seo/SEO";
import StructuredData from "@/components/seo/StructuredData";
import { SiteFooter } from "./Index";
import { useListings } from "@/hooks/use-listings";
import { useDirectoryTaxonomy } from "@/hooks/use-directory-taxonomy";
import { profilePath, callHref, whatsappHref, verificationLabel } from "@/lib/directory";
import { buildShortMap } from "@/lib/slugs";
import { DISTRICT_HUBS } from "./DistrictHub";

function Card({ b, shortMap, catLabel }: { b: ReturnType<typeof useListings>["records"][number]; shortMap: Map<string, string>; catLabel: (s: string) => string }) {
  const initials = b.name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "KD";
  const dist = (b as { district?: string }).district;
  return (
    <article className="kd-business" key={b.slug}>
      <div className="kd-card-media">{b.photos?.[0] ? <img className="kd-card-image" loading="lazy" src={b.photos[0]} alt={`${b.name} - ${catLabel(b.categorySlug)} in Kerala`} /> : <span className="kd-card-initials" aria-hidden="true">{initials}</span>}</div>
      <div className="kd-card-body">
        <div className="kd-card-meta"><span className="kd-card-place"><MapPin size={15} />{b.locality ?? "Kerala"}{dist ? ` · ${dist}` : ""}</span></div>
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
}

export function CategoryIndex() {
  const { records, loading } = useListings(false);
  const { categories } = useDirectoryTaxonomy(false);
  const withCount = categories.filter((c) => records.some((b) => b.categorySlug === c.slug));
  const title = "Business categories in Kerala | KDial";
  const description = `Browse every business category in the KDial Kerala directory, with ${records.length || "..."} published listings across Kerala districts and neighbourhoods near you.`;
  return (
    <div className="kd-site">
      <SEO title={title} description={description} canonicalUrl="https://kdial.in/categories" />
      {!loading && withCount.length > 0 && (
        <StructuredData
          data={[
            { "@type": "WebPage", "@id": "https://kdial.in/categories#webpage", url: "https://kdial.in/categories", name: title, inLanguage: "en-IN" },
            { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: "https://kdial.in/" }, { "@type": "ListItem", position: 2, name: "Categories" }] },
            { "@type": "ItemList", name: "KDial business categories", numberOfItems: withCount.length, itemListElement: withCount.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: `${c.label} in Kerala`, url: `https://kdial.in/categories/${c.slug}` })) },
          ]}
        />
      )}
      <Header />
      <main id="main-content">
        <section className="kd-directory-head"><div className="kd-wrap">
          <nav aria-label="Breadcrumb" className="kd-breadcrumb"><Link to="/">Home</Link> / <span>Categories</span></nav>
          <p className="kd-eyebrow">Kerala / Business categories</p>
          <h1>Business categories in Kerala.</h1>
          <p className="kd-intro">{loading ? "Loading categories…" : `KDial organises ${records.length} published Kerala businesses into ${withCount.length} categories. Open a category to see listings across Kerala, then use the district pages to narrow to your area.`}</p>
        </div></section>
        <section className="kd-wrap kd-section">
          <div className="kd-hub-links">
            {withCount.map((c) => <Link key={c.slug} to={`/categories/${c.slug}`}>{c.label} ({records.filter((b) => b.categorySlug === c.slug).length})</Link>)}
          </div>
          <h2>Districts</h2>
          <div className="kd-hub-links">{DISTRICT_HUBS.map((d) => <Link key={d.slug} to={`/${d.slug}`}>{d.name}</Link>)}</div>
          <p><Link to="/directory">Back to directory</Link></p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

export function CategoryHub() {
  const { category } = useParams();
  const { records, loading } = useListings(false);
  const { categories } = useDirectoryTaxonomy(false);
  const shortMap = buildShortMap(records.map((r) => r.slug));
  const label = categories.find((c) => c.slug === category)?.label ?? (category ?? "");
  const mine = records.filter((b) => b.categorySlug === category);
  const catLabel = (s: string) => categories.find((c) => c.slug === s)?.label ?? s;
  const dists = [...new Set(mine.map((b) => ((b as { district?: string }).district ?? "")).filter(Boolean) as string[])];
  const locs = [...new Set(mine.map((b) => b.locality).filter(Boolean) as string[])];
  const title = `${label} in Kerala | KDial`;
  const description = `Browse ${mine.length || "..."} published ${label.toLowerCase()} listings across Kerala on KDial, in ${dists.slice(0, 3).join(", ") || "Kerala districts"}. Call and WhatsApp local businesses near you.`;
  return (
    <div className="kd-site">
      <SEO title={title} description={description} canonicalUrl={`https://kdial.in/categories/${category ?? ""}`} />
      {!loading && mine.length > 0 && (
        <StructuredData
          data={[
            { "@type": "WebPage", "@id": `https://kdial.in/categories/${category ?? ""}#webpage`, url: `https://kdial.in/categories/${category ?? ""}`, name: title, inLanguage: "en-IN" },
            { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: "https://kdial.in/" }, { "@type": "ListItem", position: 2, name: "Categories", item: "https://kdial.in/categories" }, { "@type": "ListItem", position: 3, name: label }] },
            { "@type": "ItemList", name: `${label} in Kerala`, numberOfItems: mine.length, itemListElement: mine.map((b, i) => ({ "@type": "ListItem", position: i + 1, name: b.name, url: `https://kdial.in/${shortMap.get(b.slug) ?? b.slug}` })) },
          ]}
        />
      )}
      <Header />
      <main id="main-content">
        <section className="kd-directory-head"><div className="kd-wrap">
          <nav aria-label="Breadcrumb" className="kd-breadcrumb"><Link to="/">Home</Link> / <Link to="/categories">Categories</Link> / <span>{label}</span></nav>
          <p className="kd-eyebrow">Kerala / {label}</p>
          <h1>{label} in Kerala.</h1>
          <p className="kd-intro">{loading ? "Loading listings…" : `KDial publishes ${mine.length} ${label.toLowerCase()} listings across Kerala, in ${dists.length} districts (${dists.join(", ")}) and neighbourhoods including ${locs.slice(0, 8).join(", ")}${locs.length > 8 ? " and more" : ""}. Browse ${label.toLowerCase()} businesses below, or open the full directory to filter by district and locality.`}</p>
        </div></section>
        <section className="kd-wrap kd-section">
          {loading ? <p role="status" className="kd-empty">Loading business listings…</p> : mine.length ? (
            <div className="kd-business-grid">{mine.map((b) => <Card key={b.slug} b={b} shortMap={shortMap} catLabel={catLabel} />)}</div>
          ) : <p className="kd-empty">No published {label.toLowerCase()} listings yet.</p>}
          {!!dists.length && <><h2>Districts</h2><div className="kd-hub-links">{DISTRICT_HUBS.filter((d) => dists.includes(d.name)).map((d) => <Link key={d.slug} to={`/${d.slug}`}>{d.name}</Link>)}</div></>}
          <p><Link to="/categories">All categories</Link> · <Link to="/directory">Full directory</Link></p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
