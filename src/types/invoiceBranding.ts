export type InvoiceTemplate = "CLASSIC" | "MODERN" | "COMPACT";

export type ShopInvoiceBranding = {
  shopName: string;
  phone?: string | null;
  address?: string | null;
  ninea?: string | null;
  rccm?: string | null;
  logoUrl?: string | null;
  invoiceTemplate: InvoiceTemplate;
  invoicePrimaryColor: string;
  invoiceFooterText?: string | null;
  invoiceShowLogo: boolean;
  invoiceShowNineaRccm: boolean;
  invoiceShowCashier: boolean;
  invoiceShowNotes: boolean;
  invoiceShowSignatureBox: boolean;
  invoiceStampUrl?: string | null;
  effectivePlanCode: string;
};

export const DEFAULT_INVOICE_COLOR = "#0b7a5a";

export const BRAND_COLOR_PRESETS = [
  { label: "Vert Jokko", value: "#0b7a5a" },
  { label: "Bleu Marine", value: "#1e3a8a" },
  { label: "Noir Encre", value: "#0f172a" },
  { label: "Bordeaux", value: "#881337" },
  { label: "Ambre Or", value: "#b45309" },
  { label: "Ardoise", value: "#334155" },
] as const;

export const INVOICE_TEMPLATE_OPTIONS: Array<{
  id: InvoiceTemplate;
  label: string;
  description: string;
}> = [
  {
    id: "CLASSIC",
    label: "Classique",
    description: "En-tête équilibré et tableau structuré, idéal pour tout commerce.",
  },
  {
    id: "MODERN",
    label: "Moderne",
    description: "Bandeau supérieur coloré plein format et mise en valeur du total.",
  },
  {
    id: "COMPACT",
    label: "Épuré",
    description: "Design minimaliste, économe en encre, parfait pour l'impression rapide.",
  },
];

export const isPaidCustomizationPlan = (planCode?: string | null): boolean =>
  planCode === "BASIC" || planCode === "PRO" || planCode === "PREMIUM";

export const isStampAllowedPlan = (planCode?: string | null): boolean =>
  planCode === "PRO" || planCode === "PREMIUM";
