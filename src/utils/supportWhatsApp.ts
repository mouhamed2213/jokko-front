const DEFAULT_SUPPORT_WHATSAPP_DIGITS = "221782964386";
const DEFAULT_SUPPORT_WHATSAPP_DISPLAY = "+221 78 296 43 86";

const normalizeSupportDigits = (raw: string | undefined): string => {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (!digits) return DEFAULT_SUPPORT_WHATSAPP_DIGITS;
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.length === 9 && /^(70|75|76|77|78)\d{7}$/.test(digits)) {
    return `221${digits}`;
  }
  return digits;
};

const envSupportPhone =
  typeof import.meta !== "undefined" &&
  typeof (import.meta as { env?: Record<string, string | undefined> }).env === "object"
    ? (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_SUPPORT_WHATSAPP
    : undefined;

export const SUPPORT_WHATSAPP_DIGITS = normalizeSupportDigits(envSupportPhone);
export const SUPPORT_WHATSAPP_DISPLAY = envSupportPhone?.trim()
  ? envSupportPhone.trim()
  : DEFAULT_SUPPORT_WHATSAPP_DISPLAY;

const ROUTE_SCREEN_LABELS: Array<{ prefix: string; label: string }> = [
  { prefix: "/dashboard", label: "Tableau de bord" },
  { prefix: "/analytics", label: "Analytics" },
  { prefix: "/sales/history", label: "Historique des ventes" },
  { prefix: "/sales", label: "Ventes" },
  { prefix: "/cash", label: "Caisse" },
  { prefix: "/products/add", label: "Ajout de produit" },
  { prefix: "/products", label: "Produits" },
  { prefix: "/stock", label: "Stock" },
  { prefix: "/restock", label: "Réapprovisionnement" },
  { prefix: "/invoices", label: "Factures & Proformas" },
  { prefix: "/clients", label: "Clients" },
  { prefix: "/suppliers", label: "Fournisseurs" },
  { prefix: "/users", label: "Utilisateurs" },
  { prefix: "/settings", label: "Paramètres" },
  { prefix: "/account/security", label: "Sécurité du compte" },
  { prefix: "/help", label: "Centre d'aide" },
  { prefix: "/contact", label: "Contact" },
];

export const resolveScreenLabel = (pathname?: string): string | null => {
  if (!pathname) return null;
  const clean = pathname.trim().toLowerCase();
  for (const entry of ROUTE_SCREEN_LABELS) {
    if (clean === entry.prefix || clean.startsWith(`${entry.prefix}/`)) {
      return entry.label;
    }
  }
  return null;
};

export const buildSupportWhatsAppMessage = (params?: {
  shopName?: string | null;
  pathname?: string;
  topic?: string | null;
}): string => {
  const shopName = params?.shopName?.trim();
  const topic = params?.topic?.trim();
  const screenLabel = resolveScreenLabel(params?.pathname);

  if (shopName && screenLabel) {
    return `Bonjour support Jokko, j'ai besoin d'aide pour la boutique *${shopName}* (écran : ${screenLabel}).`;
  }
  if (shopName) {
    return `Bonjour support Jokko, j'ai besoin d'aide pour la boutique *${shopName}*.`;
  }
  if (topic) {
    return `Bonjour support Jokko, j'ai une question concernant *${topic}*.`;
  }
  return "Bonjour support Jokko, j'ai une question ou un souci à vous signaler.";
};

export const buildSupportWhatsAppUrl = (
  params?: {
    shopName?: string | null;
    pathname?: string;
    topic?: string | null;
  },
  overrideDigits?: string,
): string => {
  const digits = overrideDigits
    ? normalizeSupportDigits(overrideDigits)
    : SUPPORT_WHATSAPP_DIGITS;
  const message = buildSupportWhatsAppMessage(params);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
};
