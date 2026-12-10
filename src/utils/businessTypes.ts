export type ShopBusinessType =
  | "GENERAL_STORE"
  | "SUPERMARKET"
  | "HARDWARE"
  | "PHARMACY"
  | "COSMETICS"
  | "FASHION"
  | "ELECTRONICS"
  | "RESTAURANT"
  | "WHOLESALE"
  | "OTHER";

export type BusinessTypeOption = {
  code: ShopBusinessType;
  label: string;
  shortLabel: string;
};

export const BUSINESS_TYPE_OPTIONS: readonly BusinessTypeOption[] = [
  {
    code: "GENERAL_STORE",
    label: "Boutique / Commerce général",
    shortLabel: "Boutique",
  },
  {
    code: "SUPERMARKET",
    label: "Supérette / Alimentation",
    shortLabel: "Supérette",
  },
  {
    code: "HARDWARE",
    label: "Quincaillerie / Matériaux",
    shortLabel: "Quincaillerie",
  },
  {
    code: "PHARMACY",
    label: "Pharmacie / Parapharmacie",
    shortLabel: "Pharmacie",
  },
  {
    code: "COSMETICS",
    label: "Cosmétiques / Parfumerie",
    shortLabel: "Cosmétiques",
  },
  {
    code: "FASHION",
    label: "Mode / Habillement & Chaussures",
    shortLabel: "Mode",
  },
  {
    code: "ELECTRONICS",
    label: "Électronique / Téléphonie",
    shortLabel: "Électronique",
  },
  {
    code: "RESTAURANT",
    label: "Restaurant / Fast-food / Café",
    shortLabel: "Restaurant",
  },
  {
    code: "WHOLESALE",
    label: "Gros / Demi-gros / Dépôt",
    shortLabel: "Gros / Dépôt",
  },
  {
    code: "OTHER",
    label: "Autre activité",
    shortLabel: "Autre",
  },
];

const LABEL_MAP = new Map(
  BUSINESS_TYPE_OPTIONS.map((opt) => [opt.code, opt]),
);

export function getBusinessTypeLabel(
  code?: string | null,
  short = false,
): string {
  if (!code) return short ? "Boutique" : "Boutique / Commerce général";
  const match = LABEL_MAP.get(code as ShopBusinessType);
  if (!match) return short ? "Boutique" : "Boutique / Commerce général";
  return short ? match.shortLabel : match.label;
}
