import type { AuthUser } from "../types/auth";
import type { Sale } from "../types/index";
import type { ShopInvoiceBranding } from "../types/invoiceBranding";
import {
  buildInvoiceHtml,
  type InvoicePrintFormat,
} from "./invoiceTemplates/index.ts";
import { getPaymentMethodLabel } from "./paymentMethods.ts";

export { buildInvoiceHtml, SAMPLE_PREVIEW_INVOICE } from "./invoiceTemplates/index.ts";

/**
 * Normalise un numéro de téléphone pour WhatsApp (wa.me).
 * Par défaut, un numéro local sénégalais à 9 chiffres (ex: 77 123 45 67) est préfixé par 221.
 */
export function normalizeWhatsAppPhone(raw?: string | null): string {
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.length === 9 && /^(7[05678]|33)/.test(digits)) {
    return `221${digits}`;
  }
  return digits;
}

const fmtFcfa = (value: number) =>
  `${value.toLocaleString("fr-FR").replace(/\u202f/g, " ")} FCFA`;

/**
 * Construit un lien WhatsApp (wa.me) contenant le récapitulatif complet de la facture.
 */
export function buildInvoiceWhatsAppUrl(
  invoice: Sale,
  shopName: string,
): string {
  const num =
    invoice.invoiceNumber || `FAC-${String(invoice.id).padStart(5, "0")}`;
  const dateStr = new Date(invoice.createdAt).toLocaleDateString("fr-FR");
  const clientName =
    invoice.client?.name || invoice.customerName || "Client";
  const statusLabel =
    invoice.status === "PAID"
      ? "Soldée"
      : invoice.status === "PARTIAL"
        ? "Paiement partiel"
        : "Non réglée";

  const itemsText = invoice.items
    .map(
      (item) =>
        `• ${item.productName} (${item.quantity} × ${fmtFcfa(item.soldUnitPrice ?? item.unitPrice)}) = ${fmtFcfa(item.totalAmount)}`,
    )
    .join("\n");

  const methods =
    invoice.payments?.length > 0
      ? Array.from(
          new Set(
            invoice.payments.map((p) => getPaymentMethodLabel(p.paymentMethod)),
          ),
        ).join(", ")
      : "";

  const lines = [
    `*${shopName}*`,
    `Facture N° *${num}* · ${dateStr}`,
    `Client : ${clientName}`,
    "",
    itemsText,
    "",
    `Total : *${fmtFcfa(invoice.totalAmount)}*`,
    `Payé : ${fmtFcfa(invoice.paidAmount)}`,
    invoice.remaining > 0 ? `Reste à payer : *${fmtFcfa(invoice.remaining)}*` : null,
    `Statut : ${statusLabel}${methods ? ` (${methods})` : ""}`,
    "",
    "Merci pour votre confiance !",
  ].filter((l) => l !== null);

  const phone = normalizeWhatsAppPhone(invoice.client?.phone);
  const text = encodeURIComponent(lines.join("\n"));
  return phone
    ? `https://wa.me/${phone}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

export function shareInvoiceWhatsApp(invoice: Sale, shopName: string) {
  const url = buildInvoiceWhatsAppUrl(invoice, shopName);
  window.open(url, "_blank", "noopener,noreferrer");
}

/**
 * Imprime une facture sans bloquer les popups (via une iframe cachée).
 * Fonctionne sur PC, Android et iOS sans fenêtre pop-up bloquée.
 */
export function printInvoice(
  invoice: Sale,
  user: Pick<AuthUser, "shopName" | "plan">,
  format: InvoicePrintFormat = "A4",
  logoUrl?: string,
  branding?: Partial<ShopInvoiceBranding>,
) {
  const html = buildInvoiceHtml(invoice, user, format, logoUrl, branding);

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  };

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(cleanup, 1500);
    }
  };

  // Attendre le chargement éventuel du logo / cachet avant d'imprimer
  const images = Array.from(doc.images || []);
  if (images.length === 0) {
    window.setTimeout(triggerPrint, 200);
    return;
  }

  let settled = false;
  const oncePrint = () => {
    if (settled) return;
    settled = true;
    window.setTimeout(triggerPrint, 150);
  };

  Promise.all(
    images.map(
      (img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.onload = () => resolve();
              img.onerror = () => resolve();
            }),
    ),
  ).then(oncePrint);

  // Garde-fou si une image externe met trop longtemps
  window.setTimeout(oncePrint, 1500);
}
