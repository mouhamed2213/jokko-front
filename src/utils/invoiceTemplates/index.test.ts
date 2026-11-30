import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildInvoiceHtml, SAMPLE_PREVIEW_INVOICE } from "./index.ts";
import type { InvoiceTemplate } from "../../types/invoiceBranding.ts";

describe("invoiceTemplates modular renderer", () => {
  const proUser = { shopName: "Teranga Cosmetics", plan: "PRO" as const };
  const freeUser = { shopName: "Teranga Cosmetics", plan: "FREE" as const };

  it("renders all 4 structurally distinct A4 templates", () => {
    const templates: InvoiceTemplate[] = ["CLASSIC", "MODERN", "COMPACT", "ELEGANT"];
    const outputs = templates.map((invoiceTemplate) =>
      buildInvoiceHtml(SAMPLE_PREVIEW_INVOICE, proUser, "A4", undefined, {
        invoiceTemplate,
        invoicePrimaryColor: "#1e3a8a",
        ninea: "004123456 2G3",
        rccm: "SN DKR 2026 A 12345",
        invoiceShowSignatureBox: true,
        effectivePlanCode: "PRO",
      }),
    );

    // Every template tags its root and produces unique structural HTML
    templates.forEach((tpl, idx) => {
      assert.match(outputs[idx], new RegExp(`data-invoice-template="${tpl}"`));
      assert.match(outputs[idx], /004123456 2G3/);
      assert.match(outputs[idx], /SN DKR 2026 A 12345/);
    });
    assert.equal(new Set(outputs).size, 4);

    // COMPACT includes double OHADA signature boxes
    assert.match(outputs[2], /Signature Client/);
    assert.match(outputs[2], /Cachet & Signature Émetteur/);

    // ELEGANT uses serif headings
    assert.match(outputs[3], /Georgia/);
  });

  it("enforces FREE plan restrictions (watermark, CLASSIC template) and white-label on paid plans", () => {
    const freeHtml = buildInvoiceHtml(
      SAMPLE_PREVIEW_INVOICE,
      freeUser,
      "A4",
      undefined,
      {
        invoiceTemplate: "MODERN",
        invoiceFooterText: "Texte payant",
        invoiceStampUrl: "https://example.com/stamp.png",
        invoiceShowSignatureBox: true,
        effectivePlanCode: "FREE",
      },
    );

    assert.match(freeHtml, /data-invoice-template="CLASSIC"/);
    assert.match(freeHtml, /Généré avec/);
    assert.doesNotMatch(freeHtml, /stamp\.png/);
    assert.doesNotMatch(freeHtml, /Texte payant/);

    const paidHtml = buildInvoiceHtml(
      SAMPLE_PREVIEW_INVOICE,
      proUser,
      "A4",
      undefined,
      {
        invoiceTemplate: "MODERN",
        invoiceFooterText: "Merci client fidèle",
        invoiceStampUrl: "https://example.com/stamp.png",
        invoiceShowSignatureBox: true,
        effectivePlanCode: "PRO",
      },
    );

    assert.doesNotMatch(paidHtml, /Généré avec/);
    assert.match(paidHtml, /Merci client fidèle/);
    assert.match(paidHtml, /stamp\.png/);
  });

  it("escapes HTML in user-supplied fields to prevent XSS", () => {
    const html = buildInvoiceHtml(
      SAMPLE_PREVIEW_INVOICE,
      proUser,
      "A4",
      undefined,
      {
        shopName: "<script>alert(1)</script>",
        effectivePlanCode: "PRO",
      },
    );
    assert.doesNotMatch(html, /<script>/);
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  });
});
