import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildDebtReminderMessage,
  buildDebtReminderWhatsAppUrl,
  formatLastRemindedLabel,
} from "./debtReminder.ts";

describe("debtReminder utils", () => {
  it("builds a polite reminder message with single invoice and shop phone", () => {
    const msg = buildDebtReminderMessage({
      clientName: "Cheikh Fall",
      totalRemaining: 125000,
      shopName: "Boutique Diop & Fils",
      shopPhone: "+221 77 412 85 90",
      invoiceNumbers: ["FAC-2026-00141"],
    });

    assert.ok(msg.includes("Bonjour Cheikh Fall,"));
    assert.ok(msg.includes("*Boutique Diop & Fils*"));
    assert.ok(msg.includes("*125 000 FCFA*"));
    assert.ok(msg.includes("(facture FAC-2026-00141)"));
    assert.ok(msg.includes("Wave / Orange Money au +221 77 412 85 90"));
  });

  it("summarizes multiple unpaid invoices cleanly", () => {
    const msg = buildDebtReminderMessage({
      clientName: "Fatou Bâ",
      totalRemaining: 210000,
      shopName: "Boutique Diop & Fils",
      invoiceNumbers: ["FAC-1", "FAC-2", "FAC-3", "FAC-4"],
    });

    assert.ok(msg.includes("(factures FAC-1, FAC-2, FAC-3 + 1 autre(s))"));
  });

  it("normalizes Senegalese 9-digit phone into wa.me/221... URL", () => {
    const url = buildDebtReminderWhatsAppUrl({
      clientName: "Cheikh Fall",
      clientPhone: "77 624 19 30",
      totalRemaining: 125000,
      shopName: "Boutique Diop & Fils",
    });

    assert.ok(url.startsWith("https://wa.me/221776241930?text="));
    assert.ok(decodeURIComponent(url).includes("125 000 FCFA"));
  });

  it("falls back to generic wa.me URL when client phone is missing", () => {
    const url = buildDebtReminderWhatsAppUrl({
      clientName: "Client comptoir",
      clientPhone: "",
      totalRemaining: 15000,
      shopName: "Boutique Diop & Fils",
    });

    assert.ok(url.startsWith("https://wa.me/?text="));
  });

  it("formats relative lastRemindedAt labels accurately", () => {
    const now = new Date("2026-12-10T12:00:00Z");
    assert.equal(formatLastRemindedLabel(null, now), null);
    assert.equal(formatLastRemindedLabel("invalid", now), null);
    assert.equal(
      formatLastRemindedLabel("2026-12-10T08:30:00Z", now),
      "Relancé aujourd'hui",
    );
    assert.equal(
      formatLastRemindedLabel("2026-12-09T18:00:00Z", now),
      "Relancé hier",
    );
    assert.equal(
      formatLastRemindedLabel("2026-12-06T10:00:00Z", now),
      "Relancé il y a 4 j",
    );
  });
});
