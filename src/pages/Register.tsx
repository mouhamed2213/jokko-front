import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { registerShop } from "../services/index";
import type { PlanCode } from "../types";
import AuthShell from "../components/public/AuthShell";
import { PhoneInput } from "../components/PhoneInput";
import {
  BUSINESS_TYPE_OPTIONS,
  type ShopBusinessType,
} from "../utils/businessTypes";
import {
  DEFAULT_COUNTRY_CODE,
  formatInternationalPhone,
  getCountryConfig,
  parseInternationalPhone,
  UEMOA_COUNTRIES,
  validatePhoneForCountry,
  type UemoaCountryCode,
} from "../utils/uemoaCountries";

const emptyForm = {
  shopName: "",
  ownerName: "",
  businessType: "GENERAL_STORE" as ShopBusinessType,
  email: "",
  phone: "",
  address: "",
  adminPassword: "",
  confirmPassword: "", // Nouveau champ
  currentShop: "PRIMARY",
  planType: "FREE",
};

interface FormErrors {
  shopName?: string;
  ownerName?: string;
  email?: string;
  phone?: string;
  adminPassword?: string;
  confirmPassword?: string;
}

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [countryCode, setCountryCode] =
    useState<UemoaCountryCode>(DEFAULT_COUNTRY_CODE);
  const [loading, setLoading] = useState(false);
  const [queryParams] = useSearchParams();
  const planParam = queryParams.get("plan");
  const selectedPlan: PlanCode =
    planParam === "starter"
      ? "BASIC"
      : planParam === "pro"
        ? "PRO"
        : planParam === "premium"
          ? "PREMIUM"
          : "FREE";

  // États de contrôle pour l'affichage des mots de passe
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsError, setTermsError] = useState("");

  // Dictionnaire d'erreurs par champ
  const [errors, setErrors] = useState<FormErrors>({});

  const validateForm = (): boolean => {
    const localErrors: FormErrors = {};

    // Validation Shop Name
    if (!form.shopName.trim()) {
      localErrors.shopName = "Le nom de la boutique est obligatoire";
    } else if (form.shopName.trim().length < 2) {
      localErrors.shopName = "Le nom doit comporter au moins 2 caractères";
    }

    // Validation Owner Name
    if (!form.ownerName.trim()) {
      localErrors.ownerName = "Le nom du propriétaire est obligatoire";
    } else if (form.ownerName.trim().length < 2) {
      localErrors.ownerName = "Le nom doit comporter au moins 2 caractères";
    }

    // Validation Email
    if (!form.email.trim()) {
      localErrors.email = "L'adresse email est obligatoire";
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      localErrors.email = "Format d'email invalide";
    }

    // Validation Téléphone (format adapté au pays UEMOA sélectionné)
    const phoneCheck = validatePhoneForCountry(countryCode, form.phone);
    if (!phoneCheck.valid) {
      localErrors.phone = phoneCheck.message;
    }

    // Validation Mot de passe
    if (!form.adminPassword) {
      localErrors.adminPassword = "Le mot de passe est obligatoire";
    } else if (form.adminPassword.length < 6) {
      localErrors.adminPassword =
        "Le mot de passe doit faire au moins 6 caractères";
    }

    // Validation Confirmation Mot de passe
    if (form.adminPassword !== form.confirmPassword) {
      localErrors.confirmPassword = "Les mots de passe ne correspondent pas";
    }

    setErrors(localErrors);

    if (!acceptedTerms) {
      setTermsError(
        "Vous devez accepter les CGU et la Politique de confidentialité pour créer un compte.",
      );
      return false;
    }
    setTermsError("");

    // Le formulaire est valide s'il n'y a aucune clé d'erreur
    return Object.keys(localErrors).length === 0;
  };

  const handleChange = (key: keyof typeof emptyForm, value: string) => {
    setForm((p) => ({ ...p, [key]: value }));
    // On efface l'erreur du champ dès que l'utilisateur modifie sa valeur
    if (errors[key as keyof FormErrors]) {
      setErrors((p) => ({ ...p, [key]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation globale avant envoi
    if (!validateForm()) {
      toast.error("Veuillez corriger les erreurs du formulaire");
      return;
    }

    setLoading(true);
    try {
      const selectedCountry = getCountryConfig(countryCode);
      const regionTrimmed = form.address.trim();
      const formattedAddress =
        countryCode === "OTHER"
          ? regionTrimmed
          : regionTrimmed
            ? `${regionTrimmed}, ${selectedCountry.name}`
            : selectedCountry.name;

      // Nettoyage final avant envoi au backend
      const cleanForm = {
        ...form,
        phone: form.phone.trim(),
        address: formattedAddress,
      };

      // Suppression de la clé confirmPassword pour correspondre au DTO backend attendu
      const { confirmPassword: _confirmPassword, ...payloadData } = cleanForm;
      void _confirmPassword;
      const payload = {
        ...payloadData,
        countryCode,
        planType: selectedPlan,
        acceptedTerms: true,
      };

      const created = await registerShop(payload);
      if (!created.success) {
        toast.error("Inscription échouée veuillez reéssayer");
      } else {
        toast.success("Compte créé. Connectez-vous puis confirmez votre adresse email.");
        navigate("/login", { replace: true });
      }

    } catch (error: unknown) {
      const message =
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        typeof error.response === "object" &&
        error.response !== null &&
        "data" in error.response &&
        typeof error.response.data === "object" &&
        error.response.data !== null &&
        "message" in error.response.data &&
        typeof error.response.data.message === "string"
          ? error.response.data.message
          : "Une erreur est survenue";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <div className="w-full max-w-2xl rounded-3xl border border-ink/10 bg-[#FCFBF8] p-6 shadow-md shadow-ink/[0.04] sm:p-10">
        <div className="mb-8 flex flex-col items-center text-center">
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">
            Créer votre compte
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Démarrez la gestion de votre boutique en quelques minutes
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
            {/* Nom de la boutique */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Nom de la boutique *
              </label>
              <input
                type="text"
                placeholder="Ex: Boutique Sandaga"
                className={`w-full rounded-xl border bg-white px-4 py-3 outline-none transition focus:ring-2 ${
                  errors.shopName
                    ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                    : "border-gray-300 focus:border-jokko/100 focus:ring-jokko/15"
                }`}
                value={form.shopName}
                onChange={(e) => handleChange("shopName", e.target.value)}
              />
              {errors.shopName && (
                <p className="mt-1 text-xs font-medium text-red-500">
                  {errors.shopName}
                </p>
              )}
            </div>

            {/* Nom du propriétaire */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Nom du propriétaire *
              </label>
              <input
                type="text"
                placeholder="Prénom Nom"
                className={`w-full rounded-xl border bg-white px-4 py-3 outline-none transition focus:ring-2 ${
                  errors.ownerName
                    ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                    : "border-gray-300 focus:border-jokko/100 focus:ring-jokko/15"
                }`}
                value={form.ownerName}
                onChange={(e) => handleChange("ownerName", e.target.value)}
              />
              {errors.ownerName && (
                <p className="mt-1 text-xs font-medium text-red-500">
                  {errors.ownerName}
                </p>
              )}
            </div>

            {/* Type de boutique */}
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Type de boutique *
              </label>
              <select
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none transition focus:border-jokko/100 focus:ring-2 focus:ring-jokko/15 cursor-pointer"
                value={form.businessType}
                onChange={(e) =>
                  handleChange("businessType", e.target.value as ShopBusinessType)
                }
              >
                {BUSINESS_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code} className="bg-white text-ink">
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-slate-500">
                Des catégories de produits adaptées à votre activité seront pré-configurées automatiquement.
              </p>
            </div>

            {/* Email */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Email (identifiant) *
              </label>
              <input
                type="email"
                placeholder="contact@maboutique.com"
                className={`w-full rounded-xl border bg-white px-4 py-3 outline-none transition focus:ring-2 ${
                  errors.email
                    ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                    : "border-gray-300 focus:border-jokko/100 focus:ring-jokko/15"
                }`}
                value={form.email}
                onChange={(e) => handleChange("email", e.target.value)}
              />
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-red-500">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Téléphone */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Téléphone *
              </label>
              <PhoneInput
                value={form.phone}
                countryCode={countryCode}
                onCountryChange={(nextCode) => {
                  setCountryCode(nextCode);
                  if (form.address) handleChange("address", "");
                }}
                onChange={(val) => handleChange("phone", val)}
                error={Boolean(errors.phone)}
              />
              {errors.phone && (
                <p className="mt-1 text-xs font-medium text-red-500">
                  {errors.phone}
                </p>
              )}
            </div>

            {/* Pays */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Pays *
              </label>
              <select
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none transition focus:border-jokko/100 focus:ring-2 focus:ring-jokko/15 cursor-pointer"
                value={countryCode}
                onChange={(e) => {
                  const next = e.target.value as UemoaCountryCode;
                  setCountryCode(next);
                  handleChange("address", "");
                  if (form.phone.trim()) {
                    const parsed = parseInternationalPhone(form.phone, countryCode);
                    handleChange(
                      "phone",
                      formatInternationalPhone(next, parsed.nationalNumber),
                    );
                  }
                }}
              >
                {UEMOA_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code} className="bg-white text-ink">
                    {c.flag} {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Région / Ville selon le pays */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Région / Ville
              </label>
              {getCountryConfig(countryCode).regions.length > 0 ? (
                <select
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none transition focus:border-jokko/100 focus:ring-2 focus:ring-jokko/15 cursor-pointer"
                  value={form.address}
                  onChange={(e) => handleChange("address", e.target.value)}
                >
                  <option value="" className="bg-white text-ink">Sélectionnez votre région</option>
                  {getCountryConfig(countryCode).regions.map((region) => (
                    <option key={region} value={region} className="bg-white text-ink">
                      {region}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="Ex: Douala, Cameroun"
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none transition focus:border-jokko/100 focus:ring-2 focus:ring-jokko/15"
                  value={form.address}
                  onChange={(e) => handleChange("address", e.target.value)}
                />
              )}
            </div>

            {/* Mot de passe admin */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Mot de passe *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border bg-white pl-4 pr-11 py-3 outline-none transition focus:ring-2 ${
                    errors.adminPassword
                      ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                      : "border-gray-300 focus:border-jokko/100 focus:ring-jokko/15"
                  }`}
                  value={form.adminPassword}
                  onChange={(e) =>
                    handleChange("adminPassword", e.target.value)
                  }
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.adminPassword && (
                <p className="mt-1 text-xs font-medium text-red-500">
                  {errors.adminPassword}
                </p>
              )}
            </div>

            {/* Confirmation Mot de passe */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Confirmer le mot de passe *
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border bg-white pl-4 pr-11 py-3 outline-none transition focus:ring-2 ${
                    errors.confirmPassword
                      ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                      : "border-gray-300 focus:border-jokko/100 focus:ring-jokko/15"
                  }`}
                  value={form.confirmPassword}
                  onChange={(e) =>
                    handleChange("confirmPassword", e.target.value)
                  }
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 hover:text-gray-600"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-xs font-medium text-red-500">
                  {errors.confirmPassword}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <label className="flex items-start gap-2.5 text-xs text-gray-600 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => {
                  setAcceptedTerms(e.target.checked);
                  if (e.target.checked) setTermsError("");
                }}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-jokko focus:ring-jokko"
              />
              <span>
                J'accepte les{" "}
                <Link
                  to="/cgu"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-jokko hover:underline"
                >
                  Conditions Générales d'Utilisation
                </Link>{" "}
                et la{" "}
                <Link
                  to="/confidentialite"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-jokko hover:underline"
                >
                  Politique de confidentialité
                </Link>
                . *
              </span>
            </label>
            {termsError && (
              <p className="text-xs font-medium text-red-500">{termsError}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-jokko py-3 text-sm font-medium text-white transition hover:bg-jokko-deep disabled:cursor-not-allowed disabled:opacity-60 shadow-md"
          >
            {loading ? "Création en cours..." : "Créer mon compte"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-600">
          Déjà un compte ?{" "}
          <Link
            to="/login"
            className="font-semibold text-jokko hover:underline"
          >
            Se connecter
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
