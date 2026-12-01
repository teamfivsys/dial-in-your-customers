import type { Listing } from "./directory";
import { businessCategories } from "../data/categories";
import { contactPhone } from "./directory";

export type AssistantCategory = { slug: string; label: string };
export type AssistantLocality = { slug: string; label: string; district?: string };

export type AssistantListingResult = {
  slug: string;
  name: string;
  categoryLabel: string;
  locality: string;
  district?: string;
  address: string;
  phone?: string;
  website?: string;
  services: string[];
  hours: { days: string; opens: string; closes: string }[];
  profilePath: string;
};

export type AssistantAnswer = {
  kind:
    | "greetings"
    | "listings"
    | "specific_listing"
    | "hours_missing"
    | "list_business"
    | "what_is_kdial"
    | "free_browse"
    | "contact_kdial"
    | "medical_guard"
    | "no_match"
    | "clarify"
    | "thanks";
  text: string;
  listings?: AssistantListingResult[];
  offerWhatsApp?: boolean;
  offerLeadForm?: boolean;
  suggestions?: string[];
};

const OWNER_WHATSAPP = "917356137106";

export function normalizeText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function placeAliases(): { alias: string; district: string }[] {
  return [
    { alias: "kochi", district: "Ernakulam" },
    { alias: "cochin", district: "Ernakulam" },
    { alias: "ernakulam", district: "Ernakulam" },
    { alias: "thrissur", district: "Thrissur" },
    { alias: "trissur", district: "Thrissur" },
    { alias: "kozhikode", district: "Kozhikode" },
    { alias: "calicut", district: "Kozhikode" },
    { alias: "malappuram", district: "Malappuram" },
    { alias: "kannur", district: "Kannur" },
    { alias: "thiruvananthapuram", district: "Thiruvananthapuram" },
    { alias: "trivandrum", district: "Thiruvananthapuram" },
    { alias: "kollam", district: "Kollam" },
    { alias: "alappuzha", district: "Alappuzha" },
    { alias: "alleppey", district: "Alappuzha" },
    { alias: "palakkad", district: "Palakkad" },
    { alias: "kottayam", district: "Kottayam" },
    { alias: "pathanamthitta", district: "Pathanamthitta" },
    { alias: "idukki", district: "Idukki" },
    { alias: "wayanad", district: "Wayanad" },
    { alias: "kasaragod", district: "Kasaragod" },
  ];
}

function categoryTerms(categories: AssistantCategory[]): { term: string; slug: string }[] {
  const terms: { term: string; slug: string }[] = [];
  const seen = new Set<string>();
  const push = (raw: string, slug: string) => {
    const term = normalizeText(raw);
    if (!term || seen.has(`${term}|${slug}`)) return;
    seen.add(`${term}|${slug}`);
    terms.push({ term, slug });
  };
  for (const c of categories) {
    push(c.label, c.slug);
    push(c.slug.replace(/-/g, " "), c.slug);
    push(c.slug, c.slug);
  }
  for (const c of businessCategories) {
    push(c.name, c.slug);
    push(c.slug.replace(/-/g, " "), c.slug);
    for (const k of c.keywords ?? []) push(k, c.slug);
    for (const s of c.subcategories ?? []) push(s, c.slug);
  }
  // Longest terms first so "dental clinic" wins over "clinic".
  return terms.sort((a, b) => b.term.length - a.term.length);
}

export function toResult(listing: Listing, categoryLabels: Record<string, string>): AssistantListingResult {
  return {
    slug: listing.slug,
    name: listing.name,
    categoryLabel: categoryLabels[listing.categorySlug] ?? listing.categorySlug,
    locality: listing.locality ?? "Kerala",
    district: (listing as { district?: string }).district,
    address: listing.address,
    phone: contactPhone(listing.phone),
    website: listing.website,
    services: listing.services ?? [],
    hours: listing.hours ?? [],
    profilePath: `/${encodeURIComponent(listing.slug)}`,
  };
}

export function answerAssistantQuery(
  rawQuery: string,
  listings: Listing[],
  categories: AssistantCategory[],
  localities: AssistantLocality[],
): AssistantAnswer {
  const q = normalizeText(rawQuery);
  const categoryLabels: Record<string, string> = {};
  for (const c of categories) categoryLabels[c.slug] = c.label;
  for (const c of businessCategories) categoryLabels[c.slug] ??= c.name;

  const suggestions = [
    "Dentist in Kochi",
    "Plumber in Thrissur",
    "How do I list my business?",
    "Phone number for a listed business",
  ];

  if (!q) {
    return {
      kind: "clarify",
      text: "Ask me about a service and place, for example “Dentist in Kochi” or “Plumber in Thrissur”. I only use verified KDial listing details.",
      suggestions,
    };
  }

  if (/^(hi|hello|hey|namaste|good morning|good afternoon|good evening)\b/.test(q)) {
    return {
      kind: "greetings",
      text: `Hello. I can help you find a business from the ${listings.length} verified listings on KDial. Try a service and place, like “Dentist in Kochi”.`,
      suggestions,
    };
  }

  if (/^(thank|thanks|thank you|super|great|ok|okay|sheriya|nandi)\b/.test(q)) {
    return { kind: "thanks", text: "You're welcome. If you need another service, tell me the service and place.", suggestions };
  }

  if (/(medical advice|should i take|diagnos|symptom|treatment for|my .* hurts|fever.*medicine)/.test(q)) {
    return {
      kind: "medical_guard",
      text: "I can't give medical advice. I can help you find a listed clinic or doctor's contact details on KDial, or you can WhatsApp KDial for help finding one.",
      offerWhatsApp: true,
      offerLeadForm: true,
      suggestions: ["Clinics in Kochi", "Dentists in Kochi"],
    };
  }

  const wantsList =
    /(list (my|your|a) business|add (my|your|a) business|register (my|your|a) business|how do i list|how to list|join kdial|founder package|listing price|listing cost|how much.*list|publish my business)/.test(q) ||
    ((/(price|cost|fee|charge|₹|rs)/.test(q) || q.includes("founder")) && /(list|business|kdial|package)/.test(q));

  if (wantsList) {
    return {
      kind: "list_business",
      text: "To list your business: go to List Your Business on kdial.in and share your business name, category, locality and contact. KDial reviews your details before anything goes public — it is not activated immediately. For Founder Package pricing and payment terms, use the WhatsApp enquiry on this site, which states ₹501 for the first year and ₹701 at renewal after the first year, with manual payment and no auto-charge. I don't quote any new terms here.",
      offerWhatsApp: true,
      suggestions,
    };
  }

  if (/(what is kdial|what is kDial|about kdial|what does kdial do)/.test(q)) {
    return {
      kind: "what_is_kdial",
      text: "KDial is a live Kerala business directory for local shops, services and professionals across multiple cities and districts. Browse published listings with real contact details in the directory. Browsing is free; business listings are reviewed before they go public.",
      offerWhatsApp: true,
      suggestions,
    };
  }

  if (/(is (it|kdial) free|free to browse|is browsing free|free directory)/.test(q)) {
    return {
      kind: "free_browse",
      text: "Yes, browsing and searching KDial is free. Business owners submit their details for review before a listing goes public.",
      suggestions,
    };
  }

  if (/(contact kdial|talk to kdial|call kdial|kdial contact|kdial phone|kdial whatsapp|talk to human|human help|call you)/.test(q)) {
    return {
      kind: "contact_kdial",
      text: "You can reach the KDial team on WhatsApp using the button below. If you are looking for a business, tell me the service and place and I will check the verified listings first.",
      offerWhatsApp: true,
      offerLeadForm: true,
      suggestions,
    };
  }

  const wantsHours = /(hour|timing|open|close|closes|opens|sunday|monday|tuesday|wednesday|thursday|friday|saturday|when.*open)/.test(q);
  const wantsPhone = /(phone|number|call|contact|whatsapp|mobile|telephone)/.test(q);

  // Place detection: district aliases + locality labels from taxonomy.
  let district: string | undefined;
  let localityLabel: string | undefined;
  for (const p of placeAliases()) {
    if (new RegExp(`\\b${p.alias}\\b`).test(q)) {
      district = p.district;
      break;
    }
  }
  if (/\bkerala\b/.test(q)) district = undefined;
  const localityMatches = localities
    .map((l) => ({ label: l.label, norm: normalizeText(l.label) }))
    .filter((l) => l.norm && q.includes(l.norm))
    .sort((a, b) => b.norm.length - a.norm.length);
  if (localityMatches[0]) localityLabel = localityMatches[0].label;

  // Category detection.
  const terms = categoryTerms(categories);
  let categorySlug: string | undefined;
  for (const t of terms) {
    if (t.term && q.includes(t.term)) {
      categorySlug = t.slug;
      break;
    }
  }

  // Specific business name match: full-name substring OR first token +
  // at least one more name token present (so "Asta Dental Care hours"
  // matches "Asta Dental Care, Chalad" without matching other clinics).
  let specific: Listing | undefined;
  const nameMatches = listings
    .map((l) => {
      const norm = normalizeText(l.name);
      const tokens = norm.split(" ").filter((w) => w.length >= 3);
      const hits = tokens.filter((w) => q.includes(w)).length;
      const firstHit = tokens.length > 0 && q.includes(tokens[0]);
      const full = norm.length >= 3 && q.includes(norm);
      return { listing: l, norm, hits, firstHit, full, tokens: tokens.length };
    })
    .filter((x) => x.full || (x.firstHit && x.hits >= Math.min(2, x.tokens)))
    .sort((a, b) => b.hits - a.hits || b.norm.length - a.norm.length);
  if (nameMatches[0]) specific = nameMatches[0].listing;

  if (wantsHours || wantsPhone) {
    if (specific) {
      const result = toResult(specific, categoryLabels);
      if (wantsHours) {
        if (result.hours.length) {
          const hoursText = result.hours.map((h) => `${h.days}: ${h.opens}–${h.closes}`).join("; ");
          return {
            kind: "specific_listing",
            text: `${result.name} hours (as listed): ${hoursText}.`,
            listings: [result],
            offerWhatsApp: true,
          };
        }
        return {
          kind: "hours_missing",
          text: `${result.name} does not have verified hours listed on KDial, so I can't give Sunday or daily hours for it. The listing shows: ${result.locality}${result.district ? `, ${result.district}` : ""}${result.phone ? ` · Phone ${result.phone}` : " · No phone listed"}. You can call or WhatsApp the business directly, or send an enquiry below.`,
          listings: [result],
          offerWhatsApp: true,
          offerLeadForm: true,
        };
      }
      return {
        kind: "specific_listing",
        text: result.phone
          ? `${result.name} phone (as listed): ${result.phone}.`
          : `${result.name} does not have a verified phone number listed on KDial. You can view the listing or send an enquiry below.`,
        listings: [result],
        offerWhatsApp: true,
        offerLeadForm: !result.phone,
      };
    }
    // Hours/phone asked without a named business.
    if (wantsHours) {
      return {
        kind: "hours_missing",
        text: "I only give hours when the listing itself lists verified hours. Tell me the business name — for example “Element Builders hours” — and I will check it. If hours are not listed, I will say so and offer WhatsApp instead of guessing.",
        offerWhatsApp: true,
        offerLeadForm: true,
        suggestions,
      };
    }
    if (wantsPhone && !categorySlug && !district && !localityLabel) {
      return {
        kind: "clarify",
        text: "Which business do you need the phone number for? Tell me the business name, or a service and place like “Dentist in Kochi”, and I will look it up from the verified listings.",
        offerWhatsApp: true,
        suggestions,
      };
    }
  }

  // General search scoring.
  const inPlace = (listing: Listing): boolean => {
    const r = toResult(listing, categoryLabels);
    if (localityLabel && normalizeText(r.locality) === normalizeText(localityLabel)) return true;
    if (district) {
      if (r.district && normalizeText(r.district) === normalizeText(district)) return true;
      if (normalizeText(r.locality) === normalizeText(district)) return true;
    }
    return false;
  };
  const scoredAll = listings
    .map((listing) => {
      const r = toResult(listing, categoryLabels);
      let score = 0;
      const hay = normalizeText(
        [r.name, r.categoryLabel, listing.categorySlug, r.locality, r.district, r.address, ...(r.services ?? [])]
          .filter(Boolean)
          .join(" "),
      );
      if (categorySlug && listing.categorySlug === categorySlug) score += 10;
      if (categorySlug && hay.includes(categorySlug.replace(/-/g, " "))) score += 2;
      if (inPlace(listing)) score += 6;
      // Free-text service words from the query that match the listing.
      for (const word of q.split(" ")) {
        if (word.length >= 4 && hay.includes(word)) score += 1;
      }
      if (specific && listing.slug === specific.slug) score += 50;
      return { listing, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  // Strict filter: with a category AND a place, require both (count is honest).
  let scored = scoredAll;
  if (categorySlug && (district || localityLabel)) {
    const strict = scoredAll.filter((x) => x.listing.categorySlug === categorySlug && inPlace(x.listing));
    if (strict.length) scored = strict;
  } else if (categorySlug) {
    const byCat = scoredAll.filter((x) => x.listing.categorySlug === categorySlug);
    if (byCat.length) scored = byCat;
  } else if (district || localityLabel) {
    const byPlace = scoredAll.filter((x) => inPlace(x.listing));
    if (byPlace.length) scored = byPlace;
  }

  // Require at least a category or a place signal for a listing search.
  if (!categorySlug && !district && !localityLabel && !specific) {
    // Fall back to a plain keyword search so “plumber” alone still works.
    const kw = scored.filter((x) => x.score >= 2);
    if (!kw.length) {
      return {
        kind: "no_match",
        text: `I couldn't find a verified match for “${rawQuery.trim().slice(0, 80)}” in the ${listings.length} listings on KDial. Try a service and place, like “Dentist in Kochi”. Or send an enquiry and the KDial team can help.`,
        offerWhatsApp: true,
        offerLeadForm: true,
        suggestions,
      };
    }
    const results = kw.slice(0, 5).map((x) => toResult(x.listing, categoryLabels));
    return {
      kind: "listings",
      text: `I found ${kw.length} verified listing${kw.length === 1 ? "" : "s"} matching “${rawQuery.trim().slice(0, 80)}”. Here are the top ${results.length}:`,
      listings: results,
      offerWhatsApp: true,
      offerLeadForm: true,
      suggestions,
    };
  }

  if (!scored.length) {
    const placeText = localityLabel ?? district ?? "that place";
    const catText = categorySlug ? categoryLabels[categorySlug] ?? categorySlug : "that service";
    return {
      kind: "no_match",
      text: `I couldn't find a verified ${catText} listing for ${placeText} in the ${listings.length} listings on KDial. I won't guess a phone number or hours. Try a nearby place or a wider service, or send an enquiry below.`,
      offerWhatsApp: true,
      offerLeadForm: true,
      suggestions,
    };
  }

  const top = scored.slice(0, 5);
  const results = top.map((x) => toResult(x.listing, categoryLabels));
  const placeText = localityLabel ?? district;
  const catText = categorySlug ? categoryLabels[categorySlug] ?? categorySlug : undefined;
  const lead = catText && placeText
    ? `I found ${scored.length} verified ${catText} listings for ${placeText}. Here are the top ${results.length}:`
    : catText
      ? `I found ${scored.length} verified ${catText} listings. Here are the top ${results.length}:`
      : placeText
        ? `I found ${scored.length} verified listings for ${placeText}. Here are the top ${results.length}:`
        : `Here are ${results.length} verified listings:`;
  return {
    kind: "listings",
    text: lead,
    listings: results,
    offerWhatsApp: true,
    offerLeadForm: true,
    suggestions,
  };
}

export function buildLeadWhatsAppUrl(name: string, phone: string, message: string): string {
  const text = [
    "New KDial website enquiry",
    `Name: ${name}`,
    `Mobile: ${phone}`,
    `Message: ${message}`,
  ].join("\n");
  return `https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(text)}`;
}

export function isValidIndianMobile(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  const normalized = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(normalized);
}
