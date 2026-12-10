import type { AuthUser } from "../types/auth";
import type { Proforma, Sale } from "../types/index";
import type { ShopInvoiceBranding } from "../types/invoiceBranding";
import {
  buildInvoiceHtml,
  type InvoicePrintFormat,
} from "./invoiceTemplates/index.ts";
import type { InvoiceRenderOptions } from "./invoiceTemplates/shared.ts";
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

export function getInvoicePdfFileName(
  invoice: Sale,
  isProforma = false,
): string {
  const raw =
    invoice.invoiceNumber ||
    `${isProforma ? "PRO" : "FAC"}-${String(invoice.id).padStart(5, "0")}`;
  const safe = raw.replace(/[^a-zA-Z0-9_-]/g, "-");
  return `${isProforma ? "Proforma" : "Facture"}-${safe}.pdf`;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Génère un véritable fichier PDF A4 à partir du modèle HTML de la facture
 * (logo, cachet, couleur, NINEA/RCCM inclus). Les librairies sont chargées à la demande.
 */
export async function generateInvoicePdfBlob(
  invoice: Sale,
  user: Pick<AuthUser, "shopName" | "plan">,
  logoUrl?: string,
  branding?: Partial<ShopInvoiceBranding>,
  options?: InvoiceRenderOptions,
): Promise<{ blob: Blob; file: File; filename: string }> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas"),
    import("jspdf"),
  ]);

  const html = buildInvoiceHtml(
    invoice,
    user,
    "A4",
    logoUrl,
    branding,
    options,
  );
  const filename = getInvoicePdfFileName(
    invoice,
    options?.documentType === "PROFORMA",
  );

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.left = "-10000px";
  iframe.style.top = "0";
  iframe.style.width = "794px";
  iframe.style.height = "1123px";
  iframe.style.border = "0";
  iframe.style.background = "#ffffff";
  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) {
      throw new Error("Impossible d'initialiser le rendu PDF.");
    }

    doc.open();
    doc.write(html);
    doc.close();

    const images = Array.from(doc.images || []);
    if (images.length > 0) {
      await Promise.race([
        Promise.all(
          images.map((img) =>
            img.complete
              ? Promise.resolve()
              : new Promise<void>((resolve) => {
                  img.onload = () => resolve();
                  img.onerror = () => resolve();
                }),
          ),
        ),
        new Promise<void>((resolve) => window.setTimeout(resolve, 2000)),
      ]);
    }

    // Laisser le navigateur terminer le layout
    await new Promise<void>((resolve) => window.setTimeout(resolve, 120));

    const canvas = await html2canvas(doc.body, {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      backgroundColor: "#ffffff",
      windowWidth: 794,
    });

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = 210;
    const pageHeight = 297;
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    const imgData = canvas.toDataURL("image/jpeg", 0.94);

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 1) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    const blob = pdf.output("blob");
    const file = new File([blob], filename, { type: "application/pdf" });
    return { blob, file, filename };
  } finally {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  }
}

export async function downloadInvoicePdf(
  invoice: Sale,
  user: Pick<AuthUser, "shopName" | "plan">,
  logoUrl?: string,
  branding?: Partial<ShopInvoiceBranding>,
): Promise<string> {
  const { blob, filename } = await generateInvoicePdfBlob(
    invoice,
    user,
    logoUrl,
    branding,
  );
  triggerBlobDownload(blob, filename);
  return filename;
}

/**
 * Partage la facture en PDF via la feuille de partage native (WhatsApp, Email, Telegram, etc.)
 * sur mobile/navigateurs compatibles, ou télécharge automatiquement le PDF sur PC.
 */
export async function shareInvoicePdf(
  invoice: Sale,
  user: Pick<AuthUser, "shopName" | "plan">,
  logoUrl?: string,
  branding?: Partial<ShopInvoiceBranding>,
  options?: InvoiceRenderOptions,
): Promise<"shared" | "downloaded" | "cancelled"> {
  const { blob, file, filename } = await generateInvoicePdfBlob(
    invoice,
    user,
    logoUrl,
    branding,
    options,
  );

  const isProforma = options?.documentType === "PROFORMA";
  const docLabel = isProforma ? "Proforma" : "Facture";
  const num =
    invoice.invoiceNumber ||
    `${isProforma ? "PRO" : "FAC"}-${String(invoice.id).padStart(5, "0")}`;
  const shopName = user.shopName || "Ma Boutique";

  const canShareFiles =
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] });

  if (canShareFiles) {
    try {
      await navigator.share({
        title: `${docLabel} ${num} — ${shopName}`,
        text: `${docLabel} ${num} (${fmtFcfa(invoice.totalAmount)}) — ${shopName}`,
        files: [file],
      });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "cancelled";
      }
      // Repli silencieux sur le téléchargement si le partage natif échoue
    }
  }

  triggerBlobDownload(blob, filename);
  return "downloaded";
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
  options?: InvoiceRenderOptions,
) {
  const html = buildInvoiceHtml(
    invoice,
    user,
    format,
    logoUrl,
    branding,
    options,
  );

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

function adaptProformaToPrintableSale(proforma: Proforma): Sale {
  return {
    id: proforma.id,
    shopId: proforma.shopId,
    userId: proforma.userId,
    clientId: proforma.clientId,
    invoiceNumber: proforma.proformaNumber,
    customerName: proforma.customerName,
    totalAmount: proforma.totalAmount,
    paidAmount: 0,
    remaining: 0,
    status: "UNPAID",
    note: proforma.note,
    createdAt: proforma.createdAt,
    updatedAt: proforma.updatedAt,
    client: proforma.client
      ? proforma.client
      : proforma.customerPhone
        ? ({
            id: 0,
            shopId: proforma.shopId,
            name: proforma.customerName || "Client",
            phone: proforma.customerPhone,
            createdAt: proforma.createdAt,
            customerCount: null,
          } as Sale["client"])
        : null,
    items: proforma.items.map((item) => ({
      id: item.id,
      saleId: proforma.id,
      productId: item.productId,
      productName: item.productName,
      productImageUrl: item.productImageUrl,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      soldUnit: item.soldUnit,
      soldQuantity: item.soldQuantity,
      soldUnitPrice: item.soldUnitPrice,
      totalAmount: item.totalAmount,
      product: item.product,
    })),
    payments: [],
    meta: {},
    ...(proforma.user ? { user: proforma.user } : {}),
  } as Sale;
}

export function printProforma(
  proforma: Proforma,
  user: Pick<AuthUser, "shopName" | "plan">,
  logoUrl?: string,
  branding?: Partial<ShopInvoiceBranding>,
) {
  return printInvoice(
    adaptProformaToPrintableSale(proforma),
    user,
    "A4",
    logoUrl,
    branding,
    {
      documentType: "PROFORMA",
      validUntil: proforma.validUntil,
    },
  );
}

export function shareProformaPdf(
  proforma: Proforma,
  user: Pick<AuthUser, "shopName" | "plan">,
  logoUrl?: string,
  branding?: Partial<ShopInvoiceBranding>,
) {
  return shareInvoicePdf(
    adaptProformaToPrintableSale(proforma),
    user,
    logoUrl,
    branding,
    {
      documentType: "PROFORMA",
      validUntil: proforma.validUntil,
    },
  );
}
