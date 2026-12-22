import type { Sale } from "../../types/index";
import {
  DEFAULT_INVOICE_COLOR,
  isPaidCustomizationPlan,
  isStampAllowedPlan,
  type InvoiceTemplate,
  type ShopInvoiceBranding,
} from "../../types/invoiceBranding.ts";
import { getPaymentMethodLabel, summarizePayments } from "../paymentMethods.ts";

export function escapeHtml(value: string | null | undefined): string {
  if (!value) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export type ResolvedBranding = {
  shopName: string;
  phone: string;
  address: string;
  ninea: string;
  rccm: string;
  logoUrl: string;
  template: InvoiceTemplate;
  primaryColor: string;
  footerText: string;
  showLogo: boolean;
  showNineaRccm: boolean;
  showCashier: boolean;
  showNotes: boolean;
  showSignatureBox: boolean;
  stampUrl: string;
  showJokkoWatermark: boolean;
};

export type DocumentType = "INVOICE" | "PROFORMA";

export type InvoiceRenderOptions = {
  documentType?: DocumentType;
  validUntil?: string | null;
  statusOverride?: {
    text: string;
    color: string;
    bg: string;
  };
};

export type InvoiceRenderContext = {
  invoice: Sale;
  cfg: ResolvedBranding;
  documentType: DocumentType;
  isProforma: boolean;
  documentTitle: string;
  validUntilLabel: string;
  num: string;
  dateLong: string;
  dateShort: string;
  clientName: string;
  clientPhone: string;
  clientAddress: string;
  shopPhone: string;
  cashierName: string;
  legalIds: string;
  statusText: string;
  statusColor: string;
  statusBg: string;
  paymentSummary: ReturnType<typeof summarizePayments>;
};

const VALID_TEMPLATES: readonly InvoiceTemplate[] = [
  "CLASSIC",
  "MODERN",
  "COMPACT",
  "ELEGANT",
];

export function resolveEffectiveBranding(
  shopName: string,
  logoUrl?: string,
  branding?: Partial<ShopInvoiceBranding>,
  userPlan?: string,
): ResolvedBranding {
  const planCode = branding?.effectivePlanCode || userPlan || "FREE";
  const canCustomize = isPaidCustomizationPlan(planCode);
  const canUseStamp = isStampAllowedPlan(planCode);

  const template: InvoiceTemplate =
    canCustomize &&
    branding?.invoiceTemplate &&
    VALID_TEMPLATES.includes(branding.invoiceTemplate)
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

type SaleWithInvoiceExtras = Sale & {
  customerPhone?: string | null;
  user?: { name?: string | null } | null;
};

export function buildInvoiceContext(
  invoice: Sale,
  shopName: string,
  logoUrl?: string,
  branding?: Partial<ShopInvoiceBranding>,
  userPlan?: string,
  options?: InvoiceRenderOptions,
): InvoiceRenderContext {
  const cfg = resolveEffectiveBranding(shopName, logoUrl, branding, userPlan);
  const documentType: DocumentType = options?.documentType ?? "INVOICE";
  const isProforma = documentType === "PROFORMA";
  const documentTitle = isProforma ? "FACTURE PROFORMA" : "FACTURE";

  const num =
    invoice.invoiceNumber ||
    `${isProforma ? "PRO" : "FAC"}-${String(invoice.id).padStart(5, "0")}`;
  const created = new Date(invoice.createdAt);

  let validUntilLabel = "";
  if (isProforma && options?.validUntil) {
    const vd = new Date(options.validUntil);
    if (!Number.isNaN(vd.getTime())) {
      validUntilLabel = `Valable jusqu'au ${vd.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })}`;
    }
  }

  const dateLong = created.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const dateShort = created.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

  const statusColor =
    options?.statusOverride?.color ??
    (isProforma
      ? "#0369a1"
      : invoice.status === "PAID"
        ? "#059669"
        : invoice.status === "PARTIAL"
          ? "#d97706"
          : invoice.status === "CANCELLED"
            ? "#64748b"
            : "#dc2626");
  const statusBg =
    options?.statusOverride?.bg ??
    (isProforma
      ? "#e0f2fe"
      : invoice.status === "PAID"
        ? "#d1fae5"
        : invoice.status === "PARTIAL"
          ? "#fef3c7"
          : invoice.status === "CANCELLED"
            ? "#e2e8f0"
            : "#fee2e2");
  const statusText =
    options?.statusOverride?.text ??
    (isProforma
      ? "PROFORMA"
      : invoice.status === "PAID"
        ? "PAYÉE"
        : invoice.status === "PARTIAL"
          ? "PARTIELLE"
          : invoice.status === "CANCELLED"
            ? "ANNULÉE"
            : "NON RÉGLÉE");

  const legalIds = [
    cfg.ninea ? `NINEA : ${escapeHtml(cfg.ninea)}` : "",
    cfg.rccm ? `RCCM : ${escapeHtml(cfg.rccm)}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const extendedInvoice: SaleWithInvoiceExtras = invoice;

  return {
    invoice,
    cfg,
    documentType,
    isProforma,
    documentTitle,
    validUntilLabel,
    num,
    dateLong,
    dateShort,
    clientName:
      invoice.client?.name || invoice.customerName || "Client non précisé",
    clientPhone:
      invoice.client?.phone || extendedInvoice.customerPhone || "",
    clientAddress: invoice.client?.address || "",
    shopPhone: cfg.phone || invoice.shop?.phone || "",
    cashierName: extendedInvoice.user?.name || "",
    legalIds,
    statusText,
    statusColor,
    statusBg,
    paymentSummary: summarizePayments(invoice.payments),
  };
}

export function renderProformaDisclaimer(ctx: InvoiceRenderContext): string {
  if (!ctx.isProforma) return "";
  return `
  <div style="margin-bottom:16px;padding:10px 14px;border-radius:10px;background:#f8fafc;border:1px dashed #cbd5e1;font-size:11.5px;color:#475569">
    <strong>Document proforma :</strong> ce document est une offre tarifaire et ne constitue pas une facture définitive.${ctx.validUntilLabel ? ` ${escapeHtml(ctx.validUntilLabel)}.` : ""}
  </div>`;
}

export function renderPaymentHistoryTable(ctx: InvoiceRenderContext): string {
  if (ctx.isProforma || ctx.invoice.payments.length === 0) return "";
  const rows = ctx.invoice.payments
    .map(
      (p) => `
    <tr>
      <td style="padding:8px 14px;font-size:12px;color:#475569">
        ${new Date(p.paidAt).toLocaleString("fr-FR")}
      </td>
      <td style="padding:8px 14px;font-size:12px;color:#0f172a;font-weight:600">
        ${escapeHtml(getPaymentMethodLabel(p.paymentMethod))}
      </td>
      <td style="padding:8px 14px;font-size:12px;font-weight:600;color:#059669;text-align:right;white-space:nowrap">
        +${p.amount.toLocaleString("fr-FR")} FCFA
      </td>
      <td style="padding:8px 14px;font-size:12px;color:#94a3b8">${escapeHtml(p.note) || "—"}</td>
    </tr>`,
    )
    .join("");

  return `
  <div style="margin-bottom:18px">
    <div style="font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#94a3b8;font-weight:700;margin-bottom:8px">
      Historique des paiements
    </div>
    <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden">
      <thead>
        <tr style="background:#f8fafc">
          <th style="padding:8px 14px;text-align:left;font-size:11px;color:#64748b;font-weight:600">Date</th>
          <th style="padding:8px 14px;text-align:left;font-size:11px;color:#64748b;font-weight:600">Mode</th>
          <th style="padding:8px 14px;text-align:right;font-size:11px;color:#64748b;font-weight:600">Montant</th>
          <th style="padding:8px 14px;text-align:left;font-size:11px;color:#64748b;font-weight:600">Note</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  </div>`;
}

export function renderNoteBlock(ctx: InvoiceRenderContext): string {
  if (!ctx.cfg.showNotes || !ctx.invoice.note) return "";
  return `
  <div style="margin-bottom:18px;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:12px 16px">
    <div style="font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#92400e;font-weight:700;margin-bottom:4px">Note</div>
    <div style="font-size:12.5px;color:#78350f">${escapeHtml(ctx.invoice.note)}</div>
  </div>`;
}

export function renderSignatureBox(
  ctx: InvoiceRenderContext,
  label = "Cachet & Signature",
  includeStamp = true,
): string {
  return `
  <div style="width:210px;border:1px dashed #cbd5e1;border-radius:10px;padding:12px 14px;text-align:center">
    <div style="font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#94a3b8;font-weight:700;margin-bottom:8px">
      ${label}
    </div>
    ${
      includeStamp && ctx.cfg.stampUrl
        ? `<img src="${ctx.cfg.stampUrl}" alt="Cachet" style="max-height:70px;max-width:170px;object-fit:contain;margin:0 auto;display:block" />`
        : `<div style="height:54px"></div>`
    }
  </div>`;
}

export function renderWatermarkLabel(ctx: InvoiceRenderContext): string {
  return ctx.cfg.showJokkoWatermark
    ? `Généré avec <strong style="color:${ctx.cfg.primaryColor}">Jokko Business</strong>`
    : escapeHtml(ctx.cfg.shopName);
}

export function wrapA4Document(
  ctx: InvoiceRenderContext,
  bodyHtml: string,
  extraCss = "",
): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>Facture ${escapeHtml(ctx.num)} — ${escapeHtml(ctx.cfg.shopName)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Helvetica Neue', Arial, sans-serif; background: #fff; color: #0f172a; }
  @page { size: A4; margin: 12mm; }
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
  ${extraCss}
</style>
</head>
<body data-invoice-template="${ctx.cfg.template}" style="max-width:820px;margin:0 auto;padding:0">
${bodyHtml}
</body></html>`;
}
