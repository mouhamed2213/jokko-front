import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildTrialOutreachWhatsAppUrl,
  formatDeltaBadge,
  formatFcfaCompact,
  normalizeWhatsAppDigits,
} from "./saasAnalyticsHelpers.ts";

describe("saasAnalyticsHelpers", () => {
  it("normalizes UEMOA local and international phone numbers for WhatsApp", () => {
    assert.equal(normalizeWhatsAppDigits("77 123 45 67", "SN"), "221771234567");
    assert.equal(normalizeWhatsAppDigits("+221 77 123 45 67", "SN"), "221771234567");
    assert.equal(normalizeWhatsAppDigits("07 12 34 56 78", "CI"), "2250712345678");
    assert.equal(normalizeWhatsAppDigits("00221771234567", "SN"), "221771234567");
    assert.equal(normalizeWhatsAppDigits("", "SN"), "");
  });

  it("builds tailored WhatsApp outreach messages for active vs inactive trial shops", () => {
    const activeUrl = buildTrialOutreachWhatsAppUrl({
      phone: "77 800 11 22",
      countryCode: "SN",
      ownerName: "Moussa",
      shopName: "Touba Tech",
      daysRemaining: 1,
      salesCount: 14,
    });

    assert.ok(activeUrl.startsWith("https://wa.me/221778001122?text="));
    const decodedActive = decodeURIComponent(activeUrl);
    assert.ok(decodedActive.includes("Bonjour Moussa,"));
    assert.ok(decodedActive.includes("*Touba Tech*"));
    assert.ok(decodedActive.includes("se termine demain"));
    assert.ok(decodedActive.includes("enregistrer vos ventes"));

    const dormantUrl = buildTrialOutreachWhatsAppUrl({
      phone: "",
      countryCode: "SN",
      ownerName: "",
      shopName: "Boutique Nord",
      daysRemaining: 0,
      salesCount: 0,
    });

    assert.ok(dormantUrl.startsWith("https://wa.me/?text="));
    const decodedDormant = decodeURIComponent(dormantUrl);
    assert.ok(decodedDormant.includes("se termine aujourd'hui"));
    assert.ok(decodedDormant.includes("accompagnement rapide"));
  });

  it("formats compact FCFA amounts and MoM delta badges cleanly", () => {
    assert.equal(formatFcfaCompact(0), "0");
    assert.equal(formatFcfaCompact(4500), "4 500");
    assert.equal(formatFcfaCompact(125000), "125 k");
    assert.equal(formatFcfaCompact(1500000), "1,5 M");
    assert.equal(formatFcfaCompact(2000000), "2 M");

    assert.deepEqual(formatDeltaBadge(null), { label: "—", tone: "neutral" });
    assert.deepEqual(formatDeltaBadge(24.5), { label: "+24,5 %", tone: "positive" });
    assert.deepEqual(formatDeltaBadge(-12), { label: "-12 %", tone: "negative" });
    assert.deepEqual(formatDeltaBadge(0), { label: "0 %", tone: "neutral" });
  });
});
