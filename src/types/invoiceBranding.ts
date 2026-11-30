export type InvoiceTemplate = "CLASSIC" | "MODERN" | "COMPACT" | "ELEGANT";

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
    description: "En-tête sombre, cartes structurées et vignettes produits.",
  },
  {
    id: "MODERN",
    label: "Moderne",
    description: "Titre éditorial, bandeau KPI 3 colonnes et tableau sans bordures.",
  },
  {
    id: "COMPACT",
    label: "Bordereau B2B",
    description: "100 % blanc, tableau quadrillé numéroté et double signature OHADA.",
  },
  {
    id: "ELEGANT",
    label: "Boutique / Luxe",
    description: "En-tête centré symétrique, filets fins et typographie raffinée.",
  },
];

export const isPaidCustomizationPlan = (planCode?: string | null): boolean =>
  planCode === "BASIC" || planCode === "PRO" || planCode === "PREMIUM";

export const isStampAllowedPlan = (planCode?: string | null): boolean =>
  planCode === "PRO" || planCode === "PREMIUM";
