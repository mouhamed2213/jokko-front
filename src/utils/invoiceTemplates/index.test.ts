import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildInvoiceHtml, SAMPLE_PREVIEW_INVOICE } from "./index.ts";
import {
  buildInvoiceWhatsAppUrl,
  getInvoicePdfFileName,
  normalizeWhatsAppPhone,
} from "../printInvoice.ts";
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

  it("renders distinct 80mm and 58mm thermal receipts", () => {
    const html80 = buildInvoiceHtml(SAMPLE_PREVIEW_INVOICE, proUser, "THERMAL");
    const html58 = buildInvoiceHtml(
      SAMPLE_PREVIEW_INVOICE,
      proUser,
      "THERMAL_58",
    );

    assert.match(html80, /size:\s*80mm auto/);
    assert.match(html80, /width:\s*72mm/);

    assert.match(html58, /size:\s*58mm auto/);
    assert.match(html58, /width:\s*48mm/);
    assert.notEqual(html80, html58);
  });

  it("normalizes WhatsApp phone numbers and builds share URL", () => {
    assert.equal(normalizeWhatsAppPhone("77 123 45 67"), "221771234567");
    assert.equal(normalizeWhatsAppPhone("+221 78 296 43 86"), "221782964386");
    assert.equal(normalizeWhatsAppPhone("00221 76 555 44 33"), "221765554433");
    assert.equal(normalizeWhatsAppPhone(""), "");

    const urlWithPhone = buildInvoiceWhatsAppUrl(
      {
        ...SAMPLE_PREVIEW_INVOICE,
        client: {
          id: 1,
          name: "Awa Diallo",
          phone: "77 123 45 67",
        } as unknown as typeof SAMPLE_PREVIEW_INVOICE.client,
      },
      "Teranga Cosmetics",
    );
    assert.ok(urlWithPhone.startsWith("https://wa.me/221771234567?text="));
    const decoded = decodeURIComponent(urlWithPhone.split("?text=")[1]);
    assert.match(decoded, /Teranga Cosmetics/);
    assert.match(decoded, /FAC-/);
    assert.match(decoded, /FCFA/);

    const urlNoPhone = buildInvoiceWhatsAppUrl(
      { ...SAMPLE_PREVIEW_INVOICE, client: undefined },
      "Teranga Cosmetics",
    );
    assert.ok(urlNoPhone.startsWith("https://wa.me/?text="));
  });

  it("sanitizes invoice PDF filenames cleanly", () => {
    assert.equal(
      getInvoicePdfFileName({
        ...SAMPLE_PREVIEW_INVOICE,
        invoiceNumber: "FAC-2026/00008",
      }),
      "Facture-FAC-2026-00008.pdf",
    );
    assert.equal(
      getInvoicePdfFileName(
        {
          ...SAMPLE_PREVIEW_INVOICE,
          invoiceNumber: "PRO-2026-00004",
        },
        true,
      ),
      "Proforma-PRO-2026-00004.pdf",
    );
  });

  it("renders FACTURE PROFORMA cleanly across all 4 A4 templates without payment balance rows", () => {
    const templates = ["CLASSIC", "MODERN", "COMPACT", "ELEGANT"] as const;
    for (const tpl of templates) {
      const html = buildInvoiceHtml(
        {
          ...SAMPLE_PREVIEW_INVOICE,
          invoiceNumber: "PRO-2026-00004",
          paidAmount: 0,
          remaining: 0,
          payments: [],
        },
        { shopName: "Quincaillerie Sandaga", plan: "PRO" },
        "A4",
        undefined,
        { invoiceTemplate: tpl, effectivePlanCode: "PRO" },
        { documentType: "PROFORMA", validUntil: "2026-12-31T00:00:00Z" },
      );

      assert.match(html, /FACTURE PROFORMA/);
      assert.match(html, /PRO-2026-00004/);
      assert.match(html, /Valable jusqu(&#39;|')au/);
      assert.match(html, /ne constitue pas une facture définitive/);
      assert.doesNotMatch(html, /Reste à payer/);
    }
  });
});
