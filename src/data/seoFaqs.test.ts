import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { LANDING_FAQS, PRICING_FAQS, SITE_ENTITY } from "./seoFaqs";

describe("seoFaqs & entity integrity", () => {
  it("matches exact verified founder, Lucknow address, email, and phone", () => {
    assert.equal(SITE_ENTITY.url, "https://edusmartpro.in");
    assert.equal(SITE_ENTITY.founderName, "Shahnawaz Ali");
    assert.equal(SITE_ENTITY.founderLegalName, "SHAHNAWAZ ALI");
    assert.equal(SITE_ENTITY.email, "support@edusmartpro.in");
    assert.equal(SITE_ENTITY.supportEmail, "support@edusmartpro.in");
    assert.equal(SITE_ENTITY.telephone, "+91-73887-39691");
    assert.equal(SITE_ENTITY.address.addressLocality, "Lucknow");
    assert.equal(SITE_ENTITY.address.addressRegion, "Uttar Pradesh");
    assert.equal(SITE_ENTITY.address.addressCountry, "IN");
  });

  it("keeps sameAs focused on external authoritative profiles", () => {
    assert.ok(!SITE_ENTITY.sameAs.includes(SITE_ENTITY.url as never));
    assert.ok(SITE_ENTITY.sameAs.includes("https://shahx.me"));
  });

  it("keeps landing and pricing FAQs concise (40-60 words) for AEO", () => {
    for (const faq of [...LANDING_FAQS, ...PRICING_FAQS]) {
      assert.ok(faq.q.trim().length > 10);
      const wordCount = faq.a.trim().split(/\s+/).length;
      assert.ok(
        wordCount >= 40 && wordCount <= 60,
        `Expected 40-60 words, got ${wordCount} for "${faq.q}"`
      );
    }
  });
});
