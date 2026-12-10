import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildCashCloseWhatsAppMessage,
  buildCashCloseWhatsAppUrl,
} from "./cashCloseWhatsApp.ts";

describe("cashCloseWhatsApp utils", () => {
  it("formats a complete cash close message with discrepancy and payment breakdown", () => {
    const msg = buildCashCloseWhatsAppMessage(
      {
        date: "10/12/2026",
        openingAmount: 50000,
        totalIn: 250000,
        totalOut: 15000,
        closingAmount: 285000,
        countedAmount: 280000,
        discrepancy: -5000,
        closedBy: "Fatou",
        salesCount: 9,
        salesTotal: 250000,
        paymentMethodSummary: [
          { method: "CASH", label: "Espèces", totalIn: 150000, totalOut: 15000, net: 135000 },
          { method: "WAVE", label: "Wave", totalIn: 100000, totalOut: 0, net: 100000 },
        ],
      },
      "Boutique Diop & Fils",
    );

    assert.ok(msg.includes("*CLÔTURE DE CAISSE — Boutique Diop & Fils*"));
    assert.ok(msg.includes("Solde théorique : *285 000 FCFA*"));
    assert.ok(msg.includes("Montant compté : *280 000 FCFA*"));
    assert.ok(msg.includes("Manque -5 000 FCFA"));
    assert.ok(msg.includes("Wave : +100 000 FCFA"));
  });

  it("builds a clean wa.me URL with or without recipient phone", () => {
    const base = {
      openingAmount: 20000,
      totalIn: 80000,
      totalOut: 0,
      closingAmount: 100000,
    };

    const withPhone = buildCashCloseWhatsAppUrl(
      base,
      "Boutique Diop",
      "77 412 85 90",
    );
    assert.ok(withPhone.startsWith("https://wa.me/221774128590?text="));

    const withoutPhone = buildCashCloseWhatsAppUrl(base, "Boutique Diop");
    assert.ok(withoutPhone.startsWith("https://wa.me/?text="));
  });
});
