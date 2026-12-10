import { ChevronDown } from "lucide-react";
import { useState } from "react";
import {
  DEFAULT_COUNTRY_CODE,
  formatInternationalPhone,
  getCountryConfig,
  parseInternationalPhone,
  UEMOA_COUNTRIES,
  type UemoaCountryCode,
} from "../utils/uemoaCountries";

type PhoneInputProps = {
  value: string;
  onChange: (fullInternationalPhone: string) => void;
  countryCode?: UemoaCountryCode;
  onCountryChange?: (code: UemoaCountryCode) => void;
  disabled?: boolean;
  error?: boolean;
  required?: boolean;
  placeholder?: string;
  className?: string;
  size?: "md" | "sm";
  id?: string;
};

/**
 * Champ téléphone international orienté zone UEMOA (Sénégal +221 par défaut).
 * Stocke et émet toujours le numéro au format international (ex : "+221 77 123 45 67").
 */
export function PhoneInput({
  value,
  onChange,
  countryCode: controlledCountry,
  onCountryChange,
  disabled = false,
  error = false,
  required = false,
  placeholder,
  className = "",
  size = "md",
  id,
}: PhoneInputProps) {
  const [internalCountry, setInternalCountry] = useState<UemoaCountryCode>(
    () => parseInternationalPhone(value, DEFAULT_COUNTRY_CODE).countryCode,
  );

  // Si la valeur externe contient un indicatif explicite (ex : chargement depuis API),
  // on en déduit le pays actif sauf si contrôlé explicitement par le parent.
  const parsed = parseInternationalPhone(
    value,
    controlledCountry ?? internalCountry,
  );
  const activeCountryCode: UemoaCountryCode =
    controlledCountry ??
    (value.trim().startsWith("+") || value.trim().startsWith("00")
      ? parsed.countryCode
      : internalCountry);

  const country = getCountryConfig(activeCountryCode);
  const nationalValue =
    activeCountryCode === parsed.countryCode
      ? parsed.nationalNumber
      : parseInternationalPhone(value, activeCountryCode).nationalNumber;

  const handleCountrySelect = (nextCode: UemoaCountryCode) => {
    setInternalCountry(nextCode);
    onCountryChange?.(nextCode);

    // Si un numéro local est déjà saisi, on le reformate avec le nouvel indicatif
    if (nationalValue.trim()) {
      const cleanNational =
        nextCode === "OTHER"
          ? nationalValue.trim()
          : nationalValue.replace(/^\+\d+\s*/, "").trim();
      onChange(formatInternationalPhone(nextCode, cleanNational));
    }
  };

  const handleNationalChange = (rawLocal: string) => {
    // Si l'utilisateur colle un numéro complet avec indicatif (+225...), on détecte automatiquement le pays
    const trimmed = rawLocal.trim();
    if (trimmed.startsWith("+") || trimmed.startsWith("00")) {
      const detected = parseInternationalPhone(trimmed, activeCountryCode);
      if (detected.countryCode !== activeCountryCode) {
        setInternalCountry(detected.countryCode);
        onCountryChange?.(detected.countryCode);
      }
      onChange(
        formatInternationalPhone(detected.countryCode, detected.nationalNumber),
      );
      return;
    }

    onChange(formatInternationalPhone(activeCountryCode, rawLocal));
  };

  const heightCls = size === "sm" ? "py-2 text-sm" : "py-3 text-sm";

  return (
    <div
      className={`flex w-full items-center overflow-hidden rounded-xl border bg-white transition focus-within:ring-2 ${
        error
          ? "border-red-400 focus-within:border-red-500 focus-within:ring-red-100"
          : "border-gray-300 focus-within:border-jokko focus-within:ring-jokko/15"
      } ${disabled ? "bg-gray-50 text-gray-500" : ""} ${className}`}
    >
      {/* Sélecteur drapeau + indicatif */}
      <div
        className={`relative flex shrink-0 items-center gap-1 border-r border-gray-200 px-2.5 ${heightCls} ${
          disabled ? "cursor-not-allowed opacity-70" : "hover:bg-slate-50"
        }`}
      >
        <span className="text-base leading-none" aria-hidden="true">
          {country.flag}
        </span>
        <ChevronDown size={13} className="text-slate-500" />
        <select
          aria-label="Pays et indicatif téléphonique"
          disabled={disabled}
          value={activeCountryCode}
          onChange={(e) =>
            handleCountrySelect(e.target.value as UemoaCountryCode)
          }
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        >
          {UEMOA_COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.flag} {c.name} {c.dialCode ? `(${c.dialCode})` : ""}
            </option>
          ))}
        </select>
      </div>

      {/* Préfixe indicatif + saisie numéro */}
      <div className="flex min-w-0 flex-1 items-center">
        {country.dialCode && (
          <span
            className="shrink-0 select-none pl-3 pr-1.5 text-sm font-medium tabular-nums text-slate-600"
            aria-hidden="true"
          >
            {country.dialCode}
          </span>
        )}
        <input
          id={id}
          type="tel"
          inputMode="tel"
          required={required}
          disabled={disabled}
          value={nationalValue}
          onChange={(e) => handleNationalChange(e.target.value)}
          placeholder={placeholder ?? country.placeholder}
          className={`min-w-0 flex-1 bg-transparent pr-3 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:text-gray-500 ${
            country.dialCode ? "pl-0" : "pl-3"
          } ${heightCls}`}
        />
      </div>
    </div>
  );
}
