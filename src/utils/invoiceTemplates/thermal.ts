import { getPaymentMethodLabel } from "../paymentMethods.ts";
import { escapeHtml, type InvoiceRenderContext } from "./shared.ts";

/**
 * Format Thermique — ticket de caisse 80mm
 * Compatible imprimantes thermiques POS (Epson, Bixolon, etc.)
 */
export function renderThermalReceipt(ctx: InvoiceRenderContext): string {
  const { invoice, cfg } = ctx;

  const statusText =
    invoice.status === "PAID"
      ? "** SOLDEE **"
      : invoice.status === "PARTIAL"
        ? "** PARTIELLE **"
        : "** NON REGLEE **";

  const sep = "--------------------------------";
  const sepDouble = "================================";

  const center = (text: string, width = 32): string => {
    const clean = text.slice(0, width);
    return clean.padStart(Math.floor((width + clean.length) / 2));
  };

  const line = (left: string, right: string, width = 32): string => {
    const maxLeft = width - right.length - 1;
    const l = left.length > maxLeft ? left.slice(0, maxLeft) : left;
    const spaces = " ".repeat(Math.max(1, width - l.length - right.length));
    return `${l}${spaces}${right}`;
  };

  const itemLines = invoice.items
    .map((item) => {
      const name =
        item.productName.length > 26
          ? item.productName.slice(0, 26)
          : item.productName;
      const total = `${item.totalAmount.toLocaleString("fr-FR")} F`;
      const detail = `  ${item.quantity} x ${(item.soldUnitPrice ?? item.unitPrice).toLocaleString("fr-FR")} F`;
      return `${name}\n${line(detail, total)}`;
    })
    .join("\n");

  const paymentLines =
    invoice.payments.length > 0
      ? invoice.payments
          .map((p) => {
            const d = new Date(p.paidAt).toLocaleString("fr-FR", {
              day: "2-digit",
              month: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            });
            return line(
              `  ${getPaymentMethodLabel(p.paymentMethod)} ${d}`,
              `+${p.amount.toLocaleString("fr-FR")} F`,
            );
          })
          .join("\n")
      : "";

  const receipt = [
    sepDouble,
    center(cfg.shopName.toUpperCase()),
    cfg.showNineaRccm && cfg.ninea ? center(`NINEA: ${cfg.ninea}`) : null,
    cfg.showNineaRccm && cfg.rccm ? center(`RCCM: ${cfg.rccm}`) : null,
    sepDouble,
    "",
    `Facture : ${ctx.num}`,
    `Date    : ${ctx.dateShort}`,
    `Client  : ${ctx.clientName}`,
    ctx.clientPhone ? `Tel     : ${ctx.clientPhone}` : null,
    sep,
    "ARTICLES",
    sep,
    itemLines,
    sep,
    line("TOTAL", `${invoice.totalAmount.toLocaleString("fr-FR")} F`),
    line("PAYE", `${invoice.paidAmount.toLocaleString("fr-FR")} F`),
    invoice.remaining > 0
      ? line("RESTE DU", `${invoice.remaining.toLocaleString("fr-FR")} F`)
      : null,
    sep,
    center(statusText),
    invoice.payments.length > 0 ? sep : null,
    invoice.payments.length > 0 ? "VERSEMENTS" : null,
    invoice.payments.length > 0 ? sep : null,
    invoice.payments.length > 0 ? paymentLines : null,
    cfg.showNotes && invoice.note ? sep : null,
    cfg.showNotes && invoice.note ? `Note: ${invoice.note}` : null,
    sep,
    ctx.shopPhone ? `Tel : ${ctx.shopPhone}` : null,
    cfg.footerText ? cfg.footerText : center("Merci pour votre confiance !"),
    cfg.showJokkoWatermark ? center("Genere avec Jokko Business") : null,
    sepDouble,
    "",
    "",
  ]
    .filter((l) => l !== null)
    .join("\n");

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>Ticket ${escapeHtml(ctx.num)}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: 'Courier New', Courier, monospace;
    font-size: 12px;
    line-height: 1.5;
    color: #000;
    background: #fff;
    width: 72mm;
    margin: 0 auto;
    padding: 4mm 0;
  }
  pre {
    white-space: pre-wrap;
    word-break: break-word;
    font-family: 'Courier New', Courier, monospace;
    font-size: 12px;
    line-height: 1.55;
  }
  @page {
    size: 80mm auto;
    margin: 0;
  }
  @media print {
    body {
      width: 72mm;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
  }
</style>
</head>
<body>
<pre>${escapeHtml(receipt)}</pre>
</body>
</html>`;
}
