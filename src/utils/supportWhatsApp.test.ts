import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildSupportWhatsAppMessage,
  buildSupportWhatsAppUrl,
  resolveScreenLabel,
  SUPPORT_WHATSAPP_DIGITS,
} from "./supportWhatsApp.ts";

describe("supportWhatsApp utils", () => {
  it("defaults to Senegalese support WhatsApp number with +221 country code", () => {
    assert.equal(SUPPORT_WHATSAPP_DIGITS, "221782964386");
  });

  it("maps merchant dashboard paths to clean French screen labels", () => {
    assert.equal(resolveScreenLabel("/sales"), "Ventes");
    assert.equal(resolveScreenLabel("/sales/history"), "Historique des ventes");
    assert.equal(resolveScreenLabel("/products/add"), "Ajout de produit");
    assert.equal(resolveScreenLabel("/cash"), "Caisse");
    assert.equal(resolveScreenLabel("/unknown-path"), null);
  });

  it("builds contextualized WhatsApp URL with shop name and active screen", () => {
    const url = buildSupportWhatsAppUrl({
      shopName: "Touba Technologie",
      pathname: "/cash",
    });

    assert.ok(url.startsWith("https://wa.me/221782964386?text="));
    const decoded = decodeURIComponent(url);
    assert.ok(decoded.includes("*Touba Technologie*"));
    assert.ok(decoded.includes("(écran : Caisse)"));
  });

  it("handles topic-only and generic support messages cleanly", () => {
    assert.equal(
      buildSupportWhatsAppMessage({ topic: "Factures & Proformas" }),
      "Bonjour support Jokko, j'ai une question concernant *Factures & Proformas*.",
    );
    assert.equal(
      buildSupportWhatsAppMessage(),
      "Bonjour support Jokko, j'ai une question ou un souci à vous signaler.",
    );
  });

  it("normalizes 9-digit local override numbers automatically", () => {
    const url = buildSupportWhatsAppUrl(undefined, "78 296 43 86");
    assert.ok(url.startsWith("https://wa.me/221782964386?text="));
  });
});
