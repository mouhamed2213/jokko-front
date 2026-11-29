import type { AuthUser } from "../types/auth";
import type { Sale } from "../types/index";
import {
  DEFAULT_INVOICE_COLOR,
  isPaidCustomizationPlan,
  isStampAllowedPlan,
  type InvoiceTemplate,
  type ShopInvoiceBranding,
} from "../types/invoiceBranding";
import { formatSaleItemQty } from "./packaging";
import {
  getPaymentMethodLabel,
  summarizePayments,
} from "./paymentMethods";

function escapeHtml(value: string | null | undefined): string {
  if (!value) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolveEffectiveBranding(
  shopName: string,
  logoUrl?: string,
  branding?: Partial<ShopInvoiceBranding>,
  userPlan?: string,
) {
  const planCode = branding?.effectivePlanCode || userPlan || "FREE";
  const canCustomize = isPaidCustomizationPlan(planCode);
  const canUseStamp = isStampAllowedPlan(planCode);

  const template: InvoiceTemplate =
    canCustomize &&
    (branding?.invoiceTemplate === "CLASSIC" ||
      branding?.invoiceTemplate === "MODERN" ||
      branding?.invoiceTemplate === "COMPACT")
      ? branding.invoiceTemplate
      : "CLASSIC";

  const primaryColor =
    canCustomize &&
    branding?.invoicePrimaryColor &&
    /^#[0-9a-fA-F]{6}$/.test(branding.invoicePrimaryColor)
      ? branding.invoicePrimaryColor
      : DEFAULT_INVOICE_COLOR;

  return {
    shopName: branding?.shopName || shopName,
    phone: branding?.phone || "",
    address: branding?.address || "",
    ninea: branding?.ninea || "",
    rccm: branding?.rccm || "",
    logoUrl: branding?.logoUrl || logoUrl || "",
    template,
    primaryColor,
    footerText: canCustomize ? branding?.invoiceFooterText?.trim() || "" : "",
    showLogo: canCustomize ? (branding?.invoiceShowLogo ?? true) : true,
    showNineaRccm: canCustomize
      ? (branding?.invoiceShowNineaRccm ?? true)
      : true,
    showCashier: canCustomize ? (branding?.invoiceShowCashier ?? true) : true,
    showNotes: canCustomize ? (branding?.invoiceShowNotes ?? true) : true,
    showSignatureBox: canCustomize
      ? (branding?.invoiceShowSignatureBox ?? false)
      : false,
    stampUrl: canUseStamp ? branding?.invoiceStampUrl || "" : "",
    showJokkoWatermark: !canCustomize,
  };
}

// ============================================================
//  Format A4 — facture professionnelle complète (3 modèles)
// ============================================================
function buildA4(
  invoice: Sale,
  shopName: string,
  logoUrl?: string,
  branding?: Partial<ShopInvoiceBranding>,
  userPlan?: string,
): string {
  const cfg = resolveEffectiveBranding(shopName, logoUrl, branding, userPlan);
  const num =
    invoice.invoiceNumber || `FAC-${String(invoice.id).padStart(5, "0")}`;
  const date = new Date(invoice.createdAt).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const clientName =
    invoice.client?.name || invoice.customerName || "Client non précisé";
  const clientPhone = invoice.client?.phone || "";
  const clientAddress = (invoice.client as any)?.address || "";
  const shopPhone = cfg.phone || invoice.shop?.phone || "";
  const cashierName = (invoice as any).user?.name || "";

  const legalIds = [
    cfg.ninea ? `NINEA : ${escapeHtml(cfg.ninea)}` : "",
    cfg.rccm ? `RCCM : ${escapeHtml(cfg.rccm)}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const statusColor =
    invoice.status === "PAID"
      ? "#059669"
      : invoice.status === "PARTIAL"
        ? "#d97706"
        : invoice.status === "CANCELLED"
          ? "#64748b"
          : "#dc2626";
  const statusBg =
    invoice.status === "PAID"
      ? "#d1fae5"
      : invoice.status === "PARTIAL"
        ? "#fef3c7"
        : invoice.status === "CANCELLED"
          ? "#e2e8f0"
          : "#fee2e2";
  const statusText =
    invoice.status === "PAID"
      ? "PAYÉE"
      : invoice.status === "PARTIAL"
        ? "PARTIELLE"
        : invoice.status === "CANCELLED"
          ? "ANNULÉE"
          : "NON RÉGLÉE";

  const itemRows = invoice.items
    .map((item, i) => {
      const bg = i % 2 === 0 ? "#ffffff" : "#f8fafc";
      const safeProdName = escapeHtml(item.productName);
      const imgHtml =
        cfg.template === "COMPACT"
          ? ""
          : item.productImageUrl
            ? `<img src="${item.productImageUrl}" alt="${safeProdName}"
             style="width:40px;height:40px;object-fit:cover;border-radius:8px;margin-right:12px;
             vertical-align:middle;border:1px solid #e2e8f0;display:inline-block;flex-shrink:0" />`
            : `<span style="display:inline-flex;align-items:center;justify-content:center;
             width:40px;height:40px;background:#e2e8f0;border-radius:8px;margin-right:12px;
             font-weight:700;color:#94a3b8;font-size:16px;flex-shrink:0">
             ${escapeHtml(item.productName.charAt(0).toUpperCase())}</span>`;
      const rowPad = cfg.template === "COMPACT" ? "9px 14px" : "12px 16px";
      return `
      <tr style="background:${bg}">
        <td style="padding:${rowPad};vertical-align:middle">
          <div style="display:flex;align-items:center">
            ${imgHtml}
            <span style="font-weight:500;color:#0f172a">${safeProdName}</span>
          </div>
        </td>
        <td style="padding:${rowPad};text-align:center;color:#64748b">${escapeHtml(formatSaleItemQty(item))}</td>
        <td style="padding:${rowPad};text-align:right;color:#64748b;white-space:nowrap">
          ${(item.soldUnitPrice ?? item.unitPrice).toLocaleString("fr-FR")} FCFA
        </td>
        <td style="padding:${rowPad};text-align:right;font-weight:600;color:#0f172a;white-space:nowrap">
          ${item.totalAmount.toLocaleString("fr-FR")} FCFA
        </td>
      </tr>`;
    })
    .join("");

  const paymentSummary = summarizePayments(invoice.payments);

  const paymentRows = invoice.payments
    .map(
      (p) => `
    <tr>
      <td style="padding:8px 16px;font-size:13px;color:#475569">
        ${new Date(p.paidAt).toLocaleString("fr-FR")}
      </td>
      <td style="padding:8px 16px;font-size:12px;color:#0f172a;font-weight:600">
        ${escapeHtml(getPaymentMethodLabel(p.paymentMethod))}
      </td>
      <td style="padding:8px 16px;font-size:13px;font-weight:600;color:#059669;text-align:right;white-space:nowrap">
        +${p.amount.toLocaleString("fr-FR")} FCFA
      </td>
      <td style="padding:8px 16px;font-size:13px;color:#94a3b8">${escapeHtml(p.note) || "—"}</td>
    </tr>`,
    )
    .join("");

  const isModern = cfg.template === "MODERN";
  const isCompact = cfg.template === "COMPACT";

  const headerStyle = isModern
    ? `background:${cfg.primaryColor};color:white;padding:30px 36px;display:flex;justify-content:space-between;align-items:flex-start;border-radius:0 0 20px 20px;margin-bottom:22px`
    : isCompact
      ? `background:#ffffff;color:#0f172a;padding:24px 36px 18px;display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid ${cfg.primaryColor};margin-bottom:18px`
      : `background:#0f172a;color:white;padding:30px 36px;display:flex;justify-content:space-between;align-items:flex-start;border-bottom:4px solid ${cfg.primaryColor};border-radius:0 0 18px 18px;margin-bottom:22px`;

  const subTextColor = isCompact ? "#64748b" : "rgba(255,255,255,0.75)";
  const mutedHeaderText = isCompact ? "#94a3b8" : "rgba(255,255,255,0.55)";
  const tableHeaderBg = isCompact ? "#334155" : cfg.primaryColor;
  const totalBoxBg = isCompact ? "#0f172a" : cfg.primaryColor;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>Facture ${escapeHtml(num)} — ${escapeHtml(cfg.shopName)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Helvetica Neue', Arial, sans-serif; background: #fff; color: #0f172a; }
  @page { size: A4; margin: 12mm; }
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body style="max-width:820px;margin:0 auto;padding:0">

  <!-- Header -->
  <div style="${headerStyle}">
    <div style="display:flex;align-items:center;gap:16px">
      ${cfg.showLogo && cfg.logoUrl ? `<img src="${cfg.logoUrl}" alt="${escapeHtml(cfg.shopName)}" style="height:54px;width:54px;object-fit:contain;background:white;border-radius:10px;padding:4px;border:1px solid rgba(15,23,42,0.08)" />` : ""}
      <div>
        <div style="font-size:24px;font-weight:800;letter-spacing:-0.5px">${escapeHtml(cfg.shopName)}</div>
        ${shopPhone ? `<div style="font-size:12px;color:${subTextColor};margin-top:4px">Tél : ${escapeHtml(shopPhone)}</div>` : ""}
        ${cfg.address ? `<div style="font-size:12px;color:${subTextColor};margin-top:2px">${escapeHtml(cfg.address)}</div>` : ""}
        ${cfg.showNineaRccm && legalIds ? `<div style="font-size:11px;color:${mutedHeaderText};margin-top:4px;letter-spacing:0.3px">${legalIds}</div>` : ""}
      </div>
    </div>
    <div style="text-align:right">
      <div style="font-size:11px;color:${mutedHeaderText};text-transform:uppercase;letter-spacing:1.5px;margin-bottom:4px">Facture</div>
      <div style="font-size:21px;font-weight:700">${escapeHtml(num)}</div>
      <div style="font-size:12px;color:${subTextColor};margin-top:4px">${date}</div>
      <div style="margin-top:9px;display:inline-block;background:${statusBg};color:${statusColor};
        padding:4px 14px;border-radius:20px;font-size:11px;font-weight:700;letter-spacing:0.5px">
        ${statusText}
      </div>
    </div>
  </div>

  <!-- Client + Boutique -->
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:0 36px 20px">
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:15px">
      <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.5px;color:#94a3b8;
        font-weight:700;margin-bottom:8px">Client</div>
      <div style="font-size:15px;font-weight:700">${escapeHtml(clientName)}</div>
      ${clientPhone ? `<div style="font-size:13px;color:#64748b;margin-top:3px">Tél : ${escapeHtml(clientPhone)}</div>` : ""}
      ${clientAddress ? `<div style="font-size:13px;color:#64748b;margin-top:2px">Adresse : ${escapeHtml(clientAddress)}</div>` : ""}
    </div>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid ${cfg.primaryColor};border-radius:14px;padding:15px">
      <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.5px;color:${cfg.primaryColor};
        font-weight:700;margin-bottom:8px">Émetteur</div>
      <div style="font-size:15px;font-weight:700">${escapeHtml(cfg.shopName)}</div>
      ${cfg.showNineaRccm && legalIds ? `<div style="font-size:12px;color:#64748b;margin-top:3px">${legalIds}</div>` : ""}
      ${cfg.showCashier && cashierName ? `<div style="font-size:12px;color:#64748b;margin-top:3px">Vendeur : ${escapeHtml(cashierName)}</div>` : ""}
    </div>
  </div>

  <!-- Articles -->
  <div style="padding:0 36px 20px">
    <table style="width:100%;border-collapse:collapse;border-radius:14px;overflow:hidden;
      border:1px solid #e2e8f0">
      <thead>
        <tr style="background:${tableHeaderBg};color:white">
          <th style="padding:11px 16px;text-align:left;font-size:11px;text-transform:uppercase;
            letter-spacing:0.5px;font-weight:600">Désignation</th>
          <th style="padding:11px 16px;text-align:center;font-size:11px;text-transform:uppercase;
            letter-spacing:0.5px;font-weight:600">Qté</th>
          <th style="padding:11px 16px;text-align:right;font-size:11px;text-transform:uppercase;
            letter-spacing:0.5px;font-weight:600">Prix unit.</th>
          <th style="padding:11px 16px;text-align:right;font-size:11px;text-transform:uppercase;
            letter-spacing:0.5px;font-weight:600">Montant</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>
  </div>

  <!-- Totaux -->
  <div style="padding:0 36px 20px;display:flex;justify-content:flex-end">
    <div style="width:295px;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0">
      <div style="padding:10px 16px;display:flex;justify-content:space-between;
        border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;background:#f8fafc">
        <span>Sous-total</span>
        <span>${invoice.totalAmount.toLocaleString("fr-FR")} FCFA</span>
      </div>
      <div style="padding:10px 16px;display:flex;justify-content:space-between;
        border-bottom:1px solid #e2e8f0;font-size:13px;color:#059669;font-weight:600;background:#f0fdf4">
        <span>Montant payé</span>
        <span>+${invoice.paidAmount.toLocaleString("fr-FR")} FCFA</span>
      </div>
      ${
        paymentSummary.entries.length > 0
          ? `
      <div style="padding:9px 16px;border-bottom:1px solid #e2e8f0;font-size:11px;color:#475569;background:#f8fafc">
        <strong>Règlement :</strong> ${escapeHtml(paymentSummary.summaryText)}
      </div>`
          : ""
      }
      ${
        invoice.remaining > 0
          ? `
      <div style="padding:10px 16px;display:flex;justify-content:space-between;
        border-bottom:1px solid #e2e8f0;font-size:13px;color:#dc2626;font-weight:600;background:#fff5f5">
        <span>Reste à payer</span>
        <span>${invoice.remaining.toLocaleString("fr-FR")} FCFA</span>
      </div>`
          : ""
      }
      <div style="padding:14px 16px;display:flex;justify-content:space-between;
        background:${totalBoxBg};color:white">
        <span style="font-size:14px;font-weight:700">TOTAL</span>
        <span style="font-size:18px;font-weight:800">
          ${invoice.totalAmount.toLocaleString("fr-FR")} FCFA
        </span>
      </div>
    </div>
  </div>

  ${
    invoice.payments.length > 0
      ? `
  <!-- Historique paiements -->
  <div style="padding:0 36px 20px">
    <div style="font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#94a3b8;
      font-weight:700;margin-bottom:9px">Historique des paiements</div>
    <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;
      border-radius:12px;overflow:hidden">
      <thead>
        <tr style="background:#f8fafc">
          <th style="padding:9px 16px;text-align:left;font-size:11px;color:#64748b;font-weight:600">Date</th>
          <th style="padding:9px 16px;text-align:left;font-size:11px;color:#64748b;font-weight:600">Mode</th>
          <th style="padding:9px 16px;text-align:right;font-size:11px;color:#64748b;font-weight:600">Montant</th>
          <th style="padding:9px 16px;text-align:left;font-size:11px;color:#64748b;font-weight:600">Note</th>
        </tr>
      </thead>
      <tbody>${paymentRows}</tbody>
    </table>
  </div>`
      : ""
  }

  ${
    cfg.showNotes && invoice.note
      ? `
  <div style="padding:0 36px 20px">
    <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:13px 16px">
      <div style="font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#92400e;
        font-weight:700;margin-bottom:4px">Note</div>
      <div style="font-size:13px;color:#78350f">${escapeHtml(invoice.note)}</div>
    </div>
  </div>`
      : ""
  }

  ${
    cfg.showSignatureBox
      ? `
  <div style="padding:0 36px 20px;display:flex;justify-content:flex-end">
    <div style="width:210px;border:1px dashed #cbd5e1;border-radius:12px;padding:12px 16px;text-align:center">
      <div style="font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#94a3b8;font-weight:700;margin-bottom:8px">
        Cachet &amp; Signature
      </div>
      ${
        cfg.stampUrl
          ? `<img src="${cfg.stampUrl}" alt="Cachet" style="max-height:74px;max-width:170px;object-fit:contain;margin:0 auto;display:block" />`
          : `<div style="height:58px"></div>`
      }
    </div>
  </div>`
      : ""
  }

  <!-- Footer -->
  <div style="background:#f8fafc;border-top:2px solid ${cfg.primaryColor};padding:15px 36px;
    display:flex;justify-content:space-between;align-items:center;gap:16px;margin-top:8px">
    <div style="font-size:12px;font-weight:600;color:#0f172a;line-height:1.5">
      ${escapeHtml(cfg.footerText) || "Merci pour votre confiance !"}
    </div>
    <div style="font-size:11px;color:#94a3b8;text-align:right;white-space:nowrap">
      ${
        cfg.showJokkoWatermark
          ? `Généré avec <strong style="color:${cfg.primaryColor}">Jokko Business</strong>`
          : escapeHtml(cfg.shopName)
      }
    </div>
  </div>

</body></html>`;
}

// ============================================================
//  Format Thermique — ticket de caisse 80mm
//  Compatible imprimantes thermiques POS (Epson, Bixolon, etc.)
// ============================================================
function buildThermal(
  invoice: Sale,
  shopName: string,
  branding?: Partial<ShopInvoiceBranding>,
  userPlan?: string,
): string {
  const cfg = resolveEffectiveBranding(shopName, undefined, branding, userPlan);
  const num =
    invoice.invoiceNumber || `FAC-${String(invoice.id).padStart(5, "0")}`;
  const date = new Date(invoice.createdAt).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  const clientName = invoice.client?.name || invoice.customerName || "Client";
  const clientPhone = invoice.client?.phone || "";
  const shopPhone = cfg.phone || invoice.shop?.phone || "";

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
    `Facture : ${num}`,
    `Date    : ${date}`,
    `Client  : ${clientName}`,
    clientPhone ? `Tel     : ${clientPhone}` : null,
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
    shopPhone ? `Tel : ${shopPhone}` : null,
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
<title>Ticket ${escapeHtml(num)}</title>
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

// ============================================================
//  Export principal — choisir le format
// ============================================================
export function printInvoice(
  invoice: Sale,
  user: AuthUser,
  format: "A4" | "THERMAL" = "A4",
  logoUrl?: string,
  branding?: Partial<ShopInvoiceBranding>,
) {
  const shopName = branding?.shopName || user?.shopName || "Jokko Business";

  const html =
    format === "THERMAL"
      ? buildThermal(invoice, shopName, branding, user?.plan)
      : buildA4(invoice, shopName, logoUrl, branding, user?.plan);

  const w = window.open("", "_blank");
  if (!w) {
    alert("Autorisez les popups pour imprimer.");
    return;
  }
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 800);
}
