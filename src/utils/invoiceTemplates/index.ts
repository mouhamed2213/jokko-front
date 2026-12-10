import type { AuthUser } from "../../types/auth";
import type { Sale } from "../../types/index";
import type {
  InvoiceTemplate,
  ShopInvoiceBranding,
} from "../../types/invoiceBranding";
import { renderClassicA4 } from "./classic.ts";
import { renderCompactA4 } from "./compact.ts";
import { renderElegantA4 } from "./elegant.ts";
import { renderModernA4 } from "./modern.ts";
import {
  buildInvoiceContext,
  type InvoiceRenderContext,
  type InvoiceRenderOptions,
} from "./shared.ts";
import { renderThermalReceipt } from "./thermal.ts";

/**
 * Registre unique des modèles A4 : ajouter un nouveau modèle consiste uniquement
 * à créer son fichier renderer et l'enregistrer ici.
 * L'aperçu dans Paramètres et l'impression réelle utilisent exactement ce même registre.
 */
export const A4_TEMPLATE_RENDERERS: Record<
  InvoiceTemplate,
  (ctx: InvoiceRenderContext) => string
> = {
  CLASSIC: renderClassicA4,
  MODERN: renderModernA4,
  COMPACT: renderCompactA4,
  ELEGANT: renderElegantA4,
};

export type InvoicePrintFormat = "A4" | "THERMAL" | "THERMAL_58";

export function buildInvoiceHtml(
  invoice: Sale,
  user: Pick<AuthUser, "shopName" | "plan"> | null | undefined,
  format: InvoicePrintFormat = "A4",
  logoUrl?: string,
  branding?: Partial<ShopInvoiceBranding>,
  options?: InvoiceRenderOptions,
): string {
  const shopName = branding?.shopName || user?.shopName || "Jokko Business";
  const ctx = buildInvoiceContext(
    invoice,
    shopName,
    logoUrl,
    branding,
    user?.plan,
    options,
  );

  if (format === "THERMAL") {
    return renderThermalReceipt(ctx, 80);
  }
  if (format === "THERMAL_58") {
    return renderThermalReceipt(ctx, 58);
  }

  const renderer = A4_TEMPLATE_RENDERERS[ctx.cfg.template] ?? renderClassicA4;
  return renderer(ctx);
}

/** Facture de démonstration utilisée pour l'aperçu en direct et le test d'impression. */
export const SAMPLE_PREVIEW_INVOICE: Sale = {
  id: 128,
  invoiceNumber: "FAC-2026-00128",
  customerName: "Awa Ndiaye",
  totalAmount: 42500,
  paidAmount: 42500,
  remaining: 0,
  status: "PAID",
  note: "Livraison boutique Dakar — Garantie 6 mois",
  createdAt: "2026-11-29T14:30:00.000Z",
  client: {
    id: 1,
    name: "Awa Ndiaye",
    phone: "+221 77 456 78 90",
  },
  user: {
    id: 1,
    name: "Modou Fall",
  },
  items: [
    {
      id: 1,
      productId: 1,
      productName: "Coffret Parfum Ambre 100ml",
      quantity: 2,
      unitPrice: 15000,
      totalAmount: 30000,
    },
    {
      id: 2,
      productId: 2,
      productName: "Crème Hydratante Karité Bio",
      quantity: 5,
      unitPrice: 2500,
      totalAmount: 12500,
    },
  ],
  payments: [
    {
      id: 1,
      amount: 20000,
      paymentMethod: "CASH",
      paidAt: "2026-11-29T14:30:00.000Z",
      note: "Acompte espèces",
    },
    {
      id: 2,
      amount: 22500,
      paymentMethod: "WAVE",
      paidAt: "2026-11-29T14:31:00.000Z",
      note: "Solde Wave",
    },
  ],
} as unknown as Sale;
