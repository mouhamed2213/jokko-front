export type UemoaCountryCode =
  | "SN"
  | "CI"
  | "ML"
  | "BF"
  | "BJ"
  | "TG"
  | "NE"
  | "GW"
  | "OTHER";

export type CountryConfig = {
  code: UemoaCountryCode;
  name: string;
  flag: string;
  dialCode: string; // e.g. "+221", or "" for OTHER
  minDigits: number;
  maxDigits: number;
  placeholder: string;
  regions: readonly string[];
};

export const UEMOA_COUNTRIES: readonly CountryConfig[] = [
  {
    code: "SN",
    name: "Sénégal",
    flag: "🇸🇳",
    dialCode: "+221",
    minDigits: 9,
    maxDigits: 9,
    placeholder: "77 123 45 67",
    regions: [
      "Dakar",
      "Thiès",
      "Diourbel",
      "Fatick",
      "Kaffrine",
      "Kaolack",
      "Kédougou",
      "Kolda",
      "Louga",
      "Matam",
      "Saint-Louis",
      "Sédhiou",
      "Tambacounda",
      "Ziguinchor",
    ],
  },
  {
    code: "CI",
    name: "Côte d'Ivoire",
    flag: "🇨🇮",
    dialCode: "+225",
    minDigits: 10,
    maxDigits: 10,
    placeholder: "07 12 34 56 78",
    regions: [
      "Abidjan",
      "Bouaké",
      "Yamoussoukro",
      "San-Pédro",
      "Daloa",
      "Korhogo",
      "Man",
      "Gagnoa",
      "Abengourou",
      "Divo",
      "Autre ville",
    ],
  },
  {
    code: "ML",
    name: "Mali",
    flag: "🇲🇱",
    dialCode: "+223",
    minDigits: 8,
    maxDigits: 8,
    placeholder: "70 12 34 56",
    regions: [
      "Bamako",
      "Sikasso",
      "Kayes",
      "Koulikoro",
      "Ségou",
      "Mopti",
      "Gao",
      "Tombouctou",
      "Kidal",
      "Autre région",
    ],
  },
  {
    code: "BF",
    name: "Burkina Faso",
    flag: "🇧🇫",
    dialCode: "+226",
    minDigits: 8,
    maxDigits: 8,
    placeholder: "70 12 34 56",
    regions: [
      "Ouagadougou",
      "Bobo-Dioulasso",
      "Koudougou",
      "Ouahigouya",
      "Banfora",
      "Kaya",
      "Fada N'Gourma",
      "Tenkodogo",
      "Dédougou",
      "Autre région",
    ],
  },
  {
    code: "BJ",
    name: "Bénin",
    flag: "🇧🇯",
    dialCode: "+229",
    minDigits: 8,
    maxDigits: 10,
    placeholder: "01 97 12 34 56",
    regions: [
      "Cotonou",
      "Abomey-Calavi",
      "Porto-Novo",
      "Parakou",
      "Bohicon",
      "Natitingou",
      "Lokossa",
      "Ouidah",
      "Autre ville",
    ],
  },
  {
    code: "TG",
    name: "Togo",
    flag: "🇹🇬",
    dialCode: "+228",
    minDigits: 8,
    maxDigits: 8,
    placeholder: "90 12 34 56",
    regions: [
      "Lomé",
      "Sokodé",
      "Kara",
      "Kpalimé",
      "Atakpamé",
      "Dapaong",
      "Tsévié",
      "Aného",
      "Autre ville",
    ],
  },
  {
    code: "NE",
    name: "Niger",
    flag: "🇳🇪",
    dialCode: "+227",
    minDigits: 8,
    maxDigits: 8,
    placeholder: "90 12 34 56",
    regions: [
      "Niamey",
      "Zinder",
      "Maradi",
      "Tahoua",
      "Agadez",
      "Dosso",
      "Tillabéri",
      "Diffa",
      "Autre région",
    ],
  },
  {
    code: "GW",
    name: "Guinée-Bissau",
    flag: "🇬🇼",
    dialCode: "+245",
    minDigits: 7,
    maxDigits: 9,
    placeholder: "95 512 34 56",
    regions: [
      "Bissau",
      "Bafatá",
      "Gabú",
      "Cacheu",
      "Bolama",
      "Canchungo",
      "Autre région",
    ],
  },
  {
    code: "OTHER",
    name: "Autre pays",
    flag: "🌍",
    dialCode: "",
    minDigits: 8,
    maxDigits: 15,
    placeholder: "+33 6 12 34 56 78",
    regions: [],
  },
];

export const DEFAULT_COUNTRY_CODE: UemoaCountryCode = "SN";

const COUNTRY_BY_CODE = new Map<UemoaCountryCode, CountryConfig>(
  UEMOA_COUNTRIES.map((c) => [c.code, c]),
);

const KNOWN_DIAL_COUNTRIES = UEMOA_COUNTRIES.filter((c) => c.dialCode !== "");

export function getCountryConfig(code?: string | null): CountryConfig {
  if (!code) return COUNTRY_BY_CODE.get(DEFAULT_COUNTRY_CODE)!;
  return (
    COUNTRY_BY_CODE.get(code as UemoaCountryCode) ??
    COUNTRY_BY_CODE.get(DEFAULT_COUNTRY_CODE)!
  );
}

export type ParsedPhone = {
  countryCode: UemoaCountryCode;
  nationalNumber: string;
};

/**
 * Décompose un numéro stocké (ex: "+221 77 123 45 67", "771234567", "+225 07 12 34 56 78")
 * en code pays + numéro national nettoyé.
 */
export function parseInternationalPhone(
  raw?: string | null,
  fallbackCountry: UemoaCountryCode = DEFAULT_COUNTRY_CODE,
): ParsedPhone {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    return { countryCode: fallbackCountry, nationalNumber: "" };
  }

  // Normalise 00XXX -> +XXX
  const normalized = trimmed.startsWith("00")
    ? `+${trimmed.slice(2)}`
    : trimmed;

  if (normalized.startsWith("+")) {
    const digitsOnly = normalized.replace(/\D/g, "");
    for (const country of KNOWN_DIAL_COUNTRIES) {
      const dialDigits = country.dialCode.slice(1);
      if (digitsOnly.startsWith(dialDigits)) {
        const rest = normalized
          .slice(normalized.indexOf(dialDigits) + dialDigits.length)
          .trim();
        return {
          countryCode: country.code,
          nationalNumber: rest,
        };
      }
    }
    // Indicatif non-UEMOA (ex: +33, +224, +237)
    return {
      countryCode: "OTHER",
      nationalNumber: normalized,
    };
  }

  // Numéro local sans indicatif -> on conserve le pays de repli (Sénégal par défaut)
  return {
    countryCode: fallbackCountry,
    nationalNumber: trimmed,
  };
}

/**
 * Construit le numéro complet au format international propre (ex: "+221 77 123 45 67").
 * Retourne "" si le numéro national est vide.
 */
export function formatInternationalPhone(
  countryCode: UemoaCountryCode,
  nationalNumber: string,
): string {
  const cleanLocal = nationalNumber.trim().replace(/\s+/g, " ");
  if (!cleanLocal) return "";

  const country = getCountryConfig(countryCode);
  if (country.code === "OTHER" || !country.dialCode) {
    return cleanLocal;
  }

  // Évite un double indicatif si l'utilisateur a collé "+221 77..." dans le champ local
  const dialDigits = country.dialCode.slice(1);
  if (cleanLocal.startsWith(country.dialCode)) {
    const rest = cleanLocal.slice(country.dialCode.length).trim();
    return rest ? `${country.dialCode} ${rest}` : "";
  }
  if (cleanLocal.startsWith(`00${dialDigits}`)) {
    const rest = cleanLocal.slice(dialDigits.length + 2).trim();
    return rest ? `${country.dialCode} ${rest}` : "";
  }

  return `${country.dialCode} ${cleanLocal}`;
}

export function validatePhoneForCountry(
  countryCode: UemoaCountryCode,
  rawPhone: string,
): { valid: boolean; message?: string } {
  const country = getCountryConfig(countryCode);
  const parsed = parseInternationalPhone(rawPhone, countryCode);
  const digits = parsed.nationalNumber.replace(/\D/g, "");

  if (!digits) {
    return { valid: false, message: "Le numéro de téléphone est obligatoire" };
  }

  if (country.code === "OTHER") {
    if (digits.length < country.minDigits || digits.length > country.maxDigits) {
      return {
        valid: false,
        message: "Numéro international invalide (ex : +33 6 12 34 56 78)",
      };
    }
    return { valid: true };
  }

  if (digits.length < country.minDigits || digits.length > country.maxDigits) {
    const expected =
      country.minDigits === country.maxDigits
        ? `${country.minDigits} chiffres`
        : `${country.minDigits} à ${country.maxDigits} chiffres`;
    return {
      valid: false,
      message: `Numéro ${country.name} invalide (${expected}, ex : ${country.placeholder})`,
    };
  }

  return { valid: true };
}
