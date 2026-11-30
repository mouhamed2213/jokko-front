import { getPaymentMethodLabel } from "../paymentMethods.ts";
import { escapeHtml, type InvoiceRenderContext } from "./shared.ts";

/**
 * Format Thermique — ticket de caisse 80mm ou 58mm
 * Compatible imprimantes thermiques POS (Epson, Xprinter, Rongta, Goojprt, Sunmi, Bixolon)
 */
export function renderThermalReceipt(
  ctx: InvoiceRenderContext,
  widthMm: 80 | 58 = 80,
): string {
  const { invoice, cfg } = ctx;
  const charWidth = widthMm === 58 ? 24 : 32;
  const bodyWidthMm = widthMm === 58 ? 48 : 72;
  const fontSizePx = widthMm === 58 ? "10.5px" : "12px";

  const statusText =
    invoice.status === "PAID"
      ? "** SOLDEE **"
      : invoice.status === "PARTIAL"
        ? "** PARTIELLE **"
        : "** NON REGLEE **";

  const sep = "-".repeat(charWidth);
  const sepDouble = "=".repeat(charWidth);

  const center = (text: string, width = charWidth): string => {
    const clean = text.slice(0, width);
    return clean.padStart(Math.floor((width + clean.length) / 2));
  };

  const line = (left: string, right: string, width = charWidth): string => {
    const maxLeft = Math.max(1, width - right.length - 1);
    const l = left.length > maxLeft ? left.slice(0, maxLeft) : left;
    const spaces = " ".repeat(Math.max(1, width - l.length - right.length));
    return `${l}${spaces}${right}`;
  };

  const itemLines = invoice.items
    .map((item) => {
      const maxName = charWidth - 4;
      const name =
        item.productName.length > maxName
          ? item.productName.slice(0, maxName)
          : item.productName;
      const total = `${item.totalAmount.toLocaleString("fr-FR")} F`;
      const detail = ` ${item.quantity}x${(item.soldUnitPrice ?? item.unitPrice).toLocaleString("fr-FR")}F`;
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
              ` ${getPaymentMethodLabel(p.paymentMethod)} ${d}`,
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
    `Facture: ${ctx.num}`,
    `Date   : ${ctx.dateShort}`,
    `Client : ${ctx.clientName}`,
    ctx.clientPhone ? `Tel    : ${ctx.clientPhone}` : null,
    sep,
    "ARTICLES",
    sep,
    itemLines,
    sep,
    line("TOTAL", `${invoice.totalAmount.toLocaleString("fr-FR")} F`),
    line("PAYE", `${invoice.paidAmount.toLocaleString("fr-FR")} F`),
    invoice.remaining > 0
      ? line("RESTE", `${invoice.remaining.toLocaleString("fr-FR")} F`)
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
    ctx.shopPhone ? `Tel: ${ctx.shopPhone}` : null,
    cfg.footerText ? cfg.footerText : center("Merci pour votre confiance"),
    cfg.showJokkoWatermark ? center("Jokko Business") : null,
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
<title>Ticket ${widthMm}mm ${escapeHtml(ctx.num)}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: 'Courier New', Courier, monospace;
    font-size: ${fontSizePx};
    line-height: 1.45;
    color: #000;
    background: #fff;
    width: ${bodyWidthMm}mm;
    margin: 0 auto;
    padding: 3mm 0;
  }
  pre {
    white-space: pre-wrap;
    word-break: break-word;
    font-family: 'Courier New', Courier, monospace;
    font-size: ${fontSizePx};
    line-height: 1.5;
  }
  @page {
    size: ${widthMm}mm auto;
    margin: 0;
  }
  @media print {
    body {
      width: ${bodyWidthMm}mm;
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
