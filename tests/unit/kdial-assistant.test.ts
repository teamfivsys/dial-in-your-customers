import { test } from "node:test";
import assert from "node:assert/strict";
import { answerAssistantQuery } from "../../src/lib/kdialAssistant";
import { demoBusinesses } from "../../src/data/demoBusinesses";

const categories = [{ slug: "electrician", label: "Electricians" }, { slug: "cafes", label: "Cafés" }, { slug: "restaurants", label: "Restaurants" }];
const localities = [{ slug: "kaloor", label: "Kaloor" }, { slug: "edappally", label: "Edappally" }];

test("category + locality query returns matching listings only", () => {
  const a = answerAssistantQuery("electrician in Kaloor", demoBusinesses as never, categories, localities);
  assert.equal(a.kind, "listings");
  assert.ok(a.listings && a.listings.length >= 1);
  assert.ok(a.listings.every((l) => l.categoryLabel === "Electricians"));
});

test("hours for a listing without verified hours says not listed without WhatsApp", () => {
  const cafe = demoBusinesses.find((b) => b.categorySlug === "restaurants") ?? demoBusinesses[0];
  const a = answerAssistantQuery(`${cafe.name} hours`, demoBusinesses as never, categories, localities);
  assert.equal(a.kind, "hours_missing");
  assert.match(a.text, /does not have verified hours/);
  assert.equal(a.offerWhatsApp, undefined);
  assert.doesNotMatch(a.text, /whatsapp/i);
});

test("list-business question uses approved copy without inventing terms", () => {
  const a = answerAssistantQuery("how do i list my business", demoBusinesses as never, categories, localities);
  assert.equal(a.kind, "list_business");
  assert.match(a.text, /reviews your details before anything goes public/);
  assert.equal(a.offerWhatsApp, undefined);
  assert.doesNotMatch(a.text, /whatsapp/i);
});

test("no-match never invents a phone number", () => {
  const a = answerAssistantQuery("zyzzx plughole in Atlantis", demoBusinesses as never, categories, localities);
  assert.equal(a.kind, "no_match");
  assert.equal(a.listings, undefined);
  assert.equal(a.offerWhatsApp, undefined);
  assert.doesNotMatch(a.text, /whatsapp/i);
});
