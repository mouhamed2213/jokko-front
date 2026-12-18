import { getCountryConfig } from "../../../utils/uemoaCountries.ts";

export const formatFcfaCompact = (value: number): string => {
  if (Math.abs(value) >= 1_000_000) {
    const millions = value / 1_000_000;
    const formatted = Number.isInteger(millions)
      ? String(millions)
      : millions.toFixed(1).replace(".", ",");
    return `${formatted} M`;
  }
  if (Math.abs(value) >= 10_000) {
    const thousands = Math.round(value / 1_000);
    return `${thousands} k`;
  }
  return value.toLocaleString("fr-FR").replace(/\u202f/g, " ");
};

export const normalizeWhatsAppDigits = (
  phone: string,
  countryCode?: string,
): string => {
  const digits = String(phone ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) {
    return digits.slice(2);
  }
  const country = getCountryConfig(countryCode);
  const dialDigits = country.dialCode.replace(/\D/g, "");
  if (dialDigits && digits.startsWith(dialDigits)) {
    return digits;
  }
  if (
    dialDigits &&
    digits.length >= country.minDigits &&
    digits.length <= country.maxDigits
  ) {
    return `${dialDigits}${digits}`;
  }
  return digits;
};

export const buildTrialOutreachWhatsAppUrl = (params: {
  phone: string;
  countryCode?: string;
  ownerName: string;
  shopName: string;
  daysRemaining: number;
  salesCount: number;
}): string => {
  const digits = normalizeWhatsAppDigits(params.phone, params.countryCode);
  const timing =
    params.daysRemaining <= 0
      ? "se termine aujourd'hui"
      : params.daysRemaining === 1
        ? "se termine demain"
        : `se termine dans ${params.daysRemaining} jours`;

  const greeting = params.ownerName?.trim()
    ? `Bonjour ${params.ownerName.trim()},`
    : "Bonjour,";

  const body =
    params.salesCount > 0
      ? `${greeting} votre période d'essai Jokko Business pour *${params.shopName}* ${timing}. Comme vous avez déjà commencé à enregistrer vos ventes, je reste disponible si vous souhaitez activer votre abonnement (Wave / Orange Money) ou si vous avez des questions.`
      : `${greeting} votre période d'essai Jokko Business pour *${params.shopName}* ${timing}. Souhaitez-vous un accompagnement rapide pour démarrer ou une prolongation de test ?`;

  const encoded = encodeURIComponent(body);
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
};

export const formatDeltaBadge = (
  deltaPct: number | null,
): { label: string; tone: "positive" | "negative" | "neutral" } => {
  if (deltaPct === null) {
    return { label: "—", tone: "neutral" };
  }
  if (deltaPct > 0) {
    return {
      label: `+${deltaPct.toLocaleString("fr-FR")} %`,
      tone: "positive",
    };
  }
  if (deltaPct < 0) {
    return {
      label: `${deltaPct.toLocaleString("fr-FR")} %`,
      tone: "negative",
    };
  }
  return { label: "0 %", tone: "neutral" };
};
