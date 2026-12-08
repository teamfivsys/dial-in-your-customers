import type { Business } from "../data/businesses";

/**
 * Expanded "About" copy for a business profile (150–250 words).
 * Built only from fields already published on the KDial profile (name,
 * category, locality, district, address, description, services, hours,
 * website, contact availability) plus live directory counts. Nothing is
 * invented: no hours, reviews, years in business or extra services appear
 * unless the listing itself supplies them.
 */
export interface AboutContext {
  categoryLabel?: string;
  districtCount?: number;
  categoryCount?: number;
  totalCount?: number;
}

function shortDescription(description: string, maxWords = 30): string {
  const words = description.trim().split(/\s+/);
  if (words.length <= maxWords) return description.trim();
  return words.slice(0, maxWords).join(" ") + "…";
}

export function listingAbout(b: Business, ctx: AboutContext = {}): string {
  const category = ctx.categoryLabel || b.categorySlug || "local business";
  const locality = b.locality || "";
  const district = (b as { district?: string }).district || "";
  const place = [locality, district].filter(Boolean).join(", ") || "Kerala";
  const sentences: string[] = [];

  sentences.push(`${b.name} is a ${category.toLowerCase()} listed on KDial in ${place}, Kerala. ${shortDescription(b.description)}`.trim());

  sentences.push(`The business is located at ${b.address}. Use the address on this profile to plan your visit and the map link on this page for directions.`);

  if (ctx.districtCount && district) {
    sentences.push(
      `${b.name} is one of ${ctx.districtCount} published KDial listings in ${district} district. KDial currently publishes ${ctx.totalCount ?? ""} listings across Kerala, including ${ctx.categoryCount ?? ""} ${category.toLowerCase()} listings, and counts change as new businesses are reviewed and approved.`
    );
  }

  if (b.services && b.services.length) {
    sentences.push(
      `Services listed for ${b.name} on KDial: ${b.services.join(", ")}. Use this list to judge whether the business matches what you need before you call, and ask directly about anything not on the list.`
    );
  } else {
    sentences.push(
      `No individual services list is published for ${b.name} on KDial yet. Use the category (${category}) and the description above as the guide, and confirm details directly when you contact the business.`
    );
  }

  if (b.hours && b.hours.length) {
    sentences.push(`Opening hours published for ${b.name}: ${b.hours.map((h) => `${h.days} ${h.opens}–${h.closes}`).join("; ")}. Hours are only shown when supplied for the listing, so check this profile before you travel.`);
  }

  const contactBits: string[] = [];
  if (b.phone) contactBits.push("a phone number is published on this profile");
  if (b.whatsapp) contactBits.push("a WhatsApp number is published on this profile");
  if (contactBits.length) {
    sentences.push(`To contact ${b.name}, use the call button on this profile, where ${contactBits.join(" and ")}${b.website ? "" : "."}`);
  } else {
    sentences.push(`No contact number is published for ${b.name} on KDial, so browse other ${category.toLowerCase()} listings in ${place} that do publish contact details.`);
  }

  if (b.website) {
    sentences.push(`${b.name} also publishes a website, linked from this profile, with any additional information the business chooses to share there.`);
  }

  sentences.push(
    `KDial is a Kerala business directory for local shops, services and professionals. Each listing is reviewed before publication, and this profile shows only the details supplied for ${b.name}. Browse more listings${district ? ` in ${district}` : ""} through the directory, or list your own business on KDial to appear alongside ${b.name}.`
  );

  let text = sentences.join(" ");
  // Keep About copy within 150–250 words even when the listing description,
  // address or services list is long: drop the optional website line first,
  // then shorten the closing line. The full description still shows on the
  // profile intro, so trimming here loses nothing.
  if (countWords(text) > 245 && b.website) {
    const withoutWebsite = sentences.filter((s) => !s.startsWith(`${b.name} also publishes a website`)).join(" ");
    if (countWords(withoutWebsite) <= 245) text = withoutWebsite;
  }
  if (countWords(text) > 245) {
    const words = text.split(/\s+/);
    text = words.slice(0, 245).join(" ") + ".";
  }
  return text;
}

/** Word count helper used by tests to keep About copy in the 150–250 range. */
export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
