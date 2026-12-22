import {
  Building2,
  FileBadge2,
  FileText,
  Lightbulb,
  MapPin,
  Phone,
  Save,
  Shield,
  Store,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import { DataPrivacyCard } from "../features/shops/components/DataPrivacyCard";
import { InvoiceCustomizationCard } from "../features/shops/components/InvoiceCustomizationCard";
import {
  SubscriptionPlanCard,
  type SettingsPlan,
  type SettingsSubscription,
} from "../features/shops/components/SubscriptionPlanCard";
import { useAuth } from "../contexts/AuthContext";
import { useSubscription } from "../hooks/useSubscription";
import { showModal } from "../components/upgradeModal";
import { PhoneInput } from "../components/PhoneInput";
import { api } from "../services/api";
import type { InvoiceTemplate } from "../types/invoiceBranding";
import { getApiErrorMessage } from "../utils/apiError";
import {
  BUSINESS_TYPE_OPTIONS,
  type ShopBusinessType,
} from "../utils/businessTypes";
import {
  DEFAULT_COUNTRY_CODE,
  UEMOA_COUNTRIES,
  type UemoaCountryCode,
} from "../utils/uemoaCountries";

type ShopInfo = {
  id: number;
  name: string;
  ownerName: string;
  countryCode?: UemoaCountryCode;
  businessType?: ShopBusinessType;
  email: string;
  phone: string | null;
  address: string | null;
  ninea?: string | null;
  rccm?: string | null;
  logoUrl: string | null;
  invoiceTemplate?: InvoiceTemplate;
  invoicePrimaryColor?: string;
  invoiceFooterText?: string | null;
  invoiceShowLogo?: boolean;
  invoiceShowNineaRccm?: boolean;
  invoiceShowCashier?: boolean;
  invoiceShowNotes?: boolean;
  invoiceShowSignatureBox?: boolean;
  invoiceStampUrl?: string | null;
  effectivePlanCode?: string;
  status: string;
  subscriptions: SettingsSubscription[];
  _count: {
    users: number;
    products: number;
    sales: number;
    clients: number;
  };
};

type SettingsTab = "shop" | "invoices" | "privacy";

export default function Settings() {
  const { user, isAdmin, updateUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab") as SettingsTab | null;
  const activeTab: SettingsTab =
    isAdmin && (requestedTab === "invoices" || requestedTab === "privacy")
      ? requestedTab
      : "shop";

  const setActiveTab = (tab: SettingsTab) => {
    if (tab === "shop") {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab }, { replace: true });
    }
  };

  const [shop, setShop] = useState<ShopInfo | null>(null);
  const { subscription: subscriptionInfo } = useSubscription();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    ownerName: "",
    countryCode: DEFAULT_COUNTRY_CODE as UemoaCountryCode,
    businessType: "GENERAL_STORE" as ShopBusinessType,
    phone: "",
    address: "",
    ninea: "",
    rccm: "",
    cashCloseEmailEnabled: false,
  });
  const [cashCloseUpgradeOpen, setCashCloseUpgradeOpen] = useState(false);
  const [formErrors, setFormErrors] = useState<
    Partial<Record<keyof typeof form, string>>
  >({});

  const updateField = (key: keyof typeof form, value: string) => {
    setForm((p) => ({ ...p, [key]: value }));
    if (formErrors[key]) {
      setFormErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const validateShopForm = (): boolean => {
    const errs: Partial<Record<keyof typeof form, string>> = {};
    const name = form.name.trim();
    const ownerName = form.ownerName.trim();
    const phone = form.phone.trim();
    const address = form.address.trim();
    const ninea = form.ninea.trim();
    const rccm = form.rccm.trim();

    if (name.length < 2 || name.length > 100) {
      errs.name = "Le nom de la boutique doit contenir entre 2 et 100 caractères.";
    }
    if (ownerName.length < 2 || ownerName.length > 100) {
      errs.ownerName = "Le nom du propriétaire doit contenir entre 2 et 100 caractères.";
    }
    const phoneDigits = phone.replace(/\D/g, "");
    if (
      !phone ||
      !/^\+?[\d\s()-]+$/.test(phone) ||
      phoneDigits.length < 8 ||
      phoneDigits.length > 15
    ) {
      errs.phone = "Numéro invalide (format international, ex : +221 77 123 45 67).";
    }
    if (address.length > 200) {
      errs.address = "L'adresse ne peut pas dépasser 200 caractères.";
    }
    if (ninea && !/^[A-Za-z0-9\s-]{5,30}$/.test(ninea)) {
      errs.ninea = "NINEA invalide (5 à 30 caractères : lettres, chiffres, espaces ou tirets).";
    }
    if (rccm && !/^[A-Za-z0-9\s./-]{5,50}$/.test(rccm)) {
      errs.rccm = "RCCM invalide (5 à 50 caractères : lettres, chiffres, espaces, tirets, points ou /).";
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const [logoPreview, setLogoPreview] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchShop = async () => {
    try {
      const res = await api.get("/shop/settings");
      setShop(res.data);
      setForm({
        name: res.data.name,
        ownerName: res.data.ownerName,
        countryCode: (res.data.countryCode || DEFAULT_COUNTRY_CODE) as UemoaCountryCode,
        businessType: (res.data.businessType || "GENERAL_STORE") as ShopBusinessType,
        phone: res.data.phone || "",
        address: res.data.address || "",
        ninea: res.data.ninea || "",
        rccm: res.data.rccm || "",
        cashCloseEmailEnabled: res.data.cashCloseEmailEnabled ?? false,
      });
      setLogoPreview(res.data.logoUrl || "");
      if (res.data.logoUrl) {
        localStorage.setItem("shopLogo", res.data.logoUrl);
        localStorage.setItem("shopName", res.data.name);
      }
    } catch {
      toast.error("Erreur chargement paramètres");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .get("/shop/settings")
      .then((res) => {
        if (!active) return;
        setShop(res.data);
        setForm({
          name: res.data.name,
          ownerName: res.data.ownerName,
          countryCode: (res.data.countryCode || DEFAULT_COUNTRY_CODE) as UemoaCountryCode,
          businessType: (res.data.businessType || "GENERAL_STORE") as ShopBusinessType,
          phone: res.data.phone || "",
          address: res.data.address || "",
          ninea: res.data.ninea || "",
          rccm: res.data.rccm || "",
          cashCloseEmailEnabled: res.data.cashCloseEmailEnabled ?? false,
        });
        setLogoPreview(res.data.logoUrl || "");
        if (res.data.logoUrl) {
          localStorage.setItem("shopLogo", res.data.logoUrl);
          localStorage.setItem("shopName", res.data.name);
        }
      })
      .catch(() => {
        if (active) toast.error("Erreur chargement paramètres");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateShopForm()) {
      return toast.error("Veuillez corriger les champs invalides");
    }
    setSaving(true);
    try {
      const res = await api.put("/shop/settings", form);
      setShop(res.data.shop);
      setForm({
        name: res.data.shop.name,
        ownerName: res.data.shop.ownerName,
        countryCode: (res.data.shop.countryCode || DEFAULT_COUNTRY_CODE) as UemoaCountryCode,
        businessType: (res.data.shop.businessType || "GENERAL_STORE") as ShopBusinessType,
        phone: res.data.shop.phone || "",
        address: res.data.shop.address || "",
        ninea: res.data.shop.ninea || "",
        rccm: res.data.shop.rccm || "",
        cashCloseEmailEnabled: res.data.shop.cashCloseEmailEnabled ?? false,
      });
      localStorage.setItem("shopName", res.data.shop.name);
      updateUser({ shopName: res.data.shop.name });
      toast.success("Paramètres sauvegardés");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Erreur"));
    } finally {
      setSaving(false);
    }
  };

  const handleLogoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setLogoPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("logo", file);
      const res = await api.post("/shop/logo", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setLogoPreview(res.data.logoUrl);
      localStorage.setItem("shopLogo", res.data.logoUrl);
      toast.success("Logo mis à jour — visible sur vos factures");
      window.dispatchEvent(new Event("shopLogoUpdated"));
      fetchShop();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Erreur upload logo"));
      setLogoPreview(shop?.logoUrl || "");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeleteLogo = async () => {
    if (!confirm("Supprimer le logo de la boutique ?")) return;
    try {
      await api.delete("/shop/logo");
      setLogoPreview("");
      localStorage.removeItem("shopLogo");
      toast.success("Logo supprimé");
      window.dispatchEvent(new Event("shopLogoUpdated"));
    } catch {
      toast.error("Erreur suppression logo");
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center text-slate-600">
        Chargement...
      </div>
    );
  }

  const storedSubscription = shop?.subscriptions?.[0] ?? null;
  const subscription: SettingsSubscription | null = storedSubscription
    ? {
        ...storedSubscription,
        status: subscriptionInfo?.status ?? storedSubscription.status,
        endDate: subscriptionInfo?.endDate
          ? String(subscriptionInfo.endDate)
          : storedSubscription.endDate,
        plan: subscriptionInfo
          ? {
              ...storedSubscription.plan,
              code: subscriptionInfo.plan.code as SettingsPlan["code"],
              name: subscriptionInfo.plan.name,
              maxSalesPerMonth: subscriptionInfo.limits.sales,
              maxProducts: subscriptionInfo.limits.products,
              maxCustomers: subscriptionInfo.limits.customers,
              maxUsers: subscriptionInfo.limits.users ?? 0,
              maxStores: subscriptionInfo.limits.stores ?? 0,
            }
          : storedSubscription.plan,
      }
    : null;

  return (
    <section
      className={`mx-auto space-y-6 ${activeTab === "invoices" ? "max-w-6xl" : "max-w-3xl"}`}
    >
      {/* Sous-sections Paramètres */}
      {isAdmin && (
        <nav
          aria-label="Sections des paramètres"
          className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-gray-200 bg-white p-1.5 shadow-sm"
        >
          {[
            { id: "shop" as const, label: "Ma boutique", icon: Store },
            { id: "invoices" as const, label: "Factures", icon: FileText },
            {
              id: "privacy" as const,
              label: "Données & Confidentialité",
              icon: Shield,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-jokko text-white shadow-xs"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </nav>
      )}

      {activeTab === "shop" && (
        <>
          {/* Stats rapides */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Produits", value: shop?._count?.products ?? 0 },
          { label: "Clients", value: shop?._count?.clients ?? 0 },
          { label: "Ventes", value: shop?._count?.sales ?? 0 },
          { label: "Utilisateurs", value: shop?._count?.users ?? 0 },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-2xl bg-white p-4 shadow-sm text-center"
          >
            <p className="text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="mt-1 text-xs text-gray-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Bloc abonnement actuel */}
      {subscription && (
        <SubscriptionPlanCard
          subscription={subscription}
          subscriptionInfo={subscriptionInfo}
        />
      )}

      {/* Logo de la boutique */}
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="mb-1 text-lg font-bold text-slate-900">
          Logo de la boutique
        </h3>
        <p className="mb-5 text-sm text-gray-500">
          Ce logo apparaîtra dans la barre latérale et sur toutes vos factures.
        </p>

        <div className="flex flex-col items-start gap-4 sm:flex-row sm:gap-6">
          <div
            onClick={() =>
              isAdmin && !uploading && fileInputRef.current?.click()
            }
            className={`relative flex h-28 w-28 shrink-0 items-center justify-center rounded-2xl border-2 overflow-hidden transition ${
              isAdmin ? "cursor-pointer" : "cursor-default"
            } ${
              logoPreview
                ? "border-emerald-300 bg-emerald-50"
                : "border-dashed border-gray-300 bg-gray-50 hover:border-emerald-400"
            }`}
          >
            {logoPreview ? (
              <img
                src={logoPreview}
                alt="Logo boutique"
                className="h-full w-full object-contain p-2"
              />
            ) : (
              <div className="flex flex-col items-center gap-1 text-slate-600">
                <Building2 size={28} />
                <span className="text-xs text-center px-1">Pas de logo</span>
              </div>
            )}
            {uploading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-2xl">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
              </div>
            )}
          </div>

          {isAdmin && (
            <div className="flex-1 space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                className="hidden"
                onChange={handleLogoSelect}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                <Upload size={15} />
                {uploading
                  ? "Upload en cours..."
                  : logoPreview
                    ? "Changer le logo"
                    : "Uploader un logo"}
              </button>

              {logoPreview && (
                <button
                  type="button"
                  onClick={handleDeleteLogo}
                  className="flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={14} /> Supprimer le logo
                </button>
              )}

              <p className="text-xs text-slate-600">
                JPG, PNG, WebP ou SVG — max 3MB
              </p>
              <p className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
                <Lightbulb size={13} className="shrink-0" />
                Le logo sera immédiatement visible sur vos nouvelles factures.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Informations de la boutique */}
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="mb-1 text-lg font-bold text-slate-900">
          Informations de la boutique
        </h3>
        <p className="mb-5 text-sm text-gray-500">
          Ces informations apparaissent sur vos factures.
          {!isAdmin && (
            <span className="ml-1 text-orange-500">
              Seul l'administrateur peut modifier ces informations.
            </span>
          )}
        </p>

        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                <Building2 size={14} className="inline mr-1.5 text-slate-600" />
                Nom de la boutique *
              </label>
              <input
                type="text"
                maxLength={100}
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                disabled={!isAdmin}
                className={`w-full rounded-xl border px-4 py-3 text-sm outline-none disabled:bg-gray-50 disabled:text-gray-500 ${
                  formErrors.name
                    ? "border-red-400 focus:border-red-500"
                    : "border-gray-300 focus:border-jokko"
                }`}
                placeholder="Ex: Boutique Fatou"
              />
              {formErrors.name && (
                <p className="mt-1 text-xs text-red-600">{formErrors.name}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                <User size={14} className="inline mr-1.5 text-slate-600" />
                Nom du propriétaire *
              </label>
              <input
                type="text"
                maxLength={100}
                value={form.ownerName}
                onChange={(e) => updateField("ownerName", e.target.value)}
                disabled={!isAdmin}
                className={`w-full rounded-xl border px-4 py-3 text-sm outline-none disabled:bg-gray-50 disabled:text-gray-500 ${
                  formErrors.ownerName
                    ? "border-red-400 focus:border-red-500"
                    : "border-gray-300 focus:border-jokko"
                }`}
                placeholder="Ex: Fatou Diallo"
              />
              {formErrors.ownerName && (
                <p className="mt-1 text-xs text-red-600">
                  {formErrors.ownerName}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                <MapPin size={14} className="inline mr-1.5 text-slate-600" />
                Pays
              </label>
              <select
                value={form.countryCode}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    countryCode: e.target.value as UemoaCountryCode,
                  }))
                }
                disabled={!isAdmin}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-jokko disabled:bg-gray-50 disabled:text-gray-500"
              >
                {UEMOA_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                <Store size={14} className="inline mr-1.5 text-slate-600" />
                Type de boutique
              </label>
              <select
                value={form.businessType}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    businessType: e.target.value as ShopBusinessType,
                  }))
                }
                disabled={!isAdmin}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-jokko disabled:bg-gray-50 disabled:text-gray-500"
              >
                {BUSINESS_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                <Phone size={14} className="inline mr-1.5 text-slate-600" />
                Téléphone *
              </label>
              <PhoneInput
                value={form.phone}
                onChange={(val) => updateField("phone", val)}
                disabled={!isAdmin}
                error={Boolean(formErrors.phone)}
              />
              {formErrors.phone && (
                <p className="mt-1 text-xs text-red-600">{formErrors.phone}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                <MapPin size={14} className="inline mr-1.5 text-slate-600" />
                Adresse
              </label>
              <input
                type="text"
                maxLength={200}
                value={form.address}
                onChange={(e) => updateField("address", e.target.value)}
                disabled={!isAdmin}
                className={`w-full rounded-xl border px-4 py-3 text-sm outline-none disabled:bg-gray-50 disabled:text-gray-500 ${
                  formErrors.address
                    ? "border-red-400 focus:border-red-500"
                    : "border-gray-300 focus:border-jokko"
                }`}
                placeholder="Ex: Dakar, Sénégal"
              />
              {formErrors.address && (
                <p className="mt-1 text-xs text-red-600">
                  {formErrors.address}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                <FileBadge2 size={14} className="inline mr-1.5 text-slate-600" />
                NINEA / IFU / NIF (affiché sur vos factures)
              </label>
              <input
                type="text"
                maxLength={30}
                value={form.ninea}
                onChange={(e) => updateField("ninea", e.target.value)}
                disabled={!isAdmin}
                className={`w-full rounded-xl border px-4 py-3 text-sm outline-none disabled:bg-gray-50 disabled:text-gray-500 ${
                  formErrors.ninea
                    ? "border-red-400 focus:border-red-500"
                    : "border-gray-300 focus:border-jokko"
                }`}
                placeholder="Ex: 004123456 2G3"
              />
              {formErrors.ninea && (
                <p className="mt-1 text-xs text-red-600">{formErrors.ninea}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                <FileBadge2 size={14} className="inline mr-1.5 text-slate-600" />
                Registre de commerce — RCCM (affiché sur vos factures)
              </label>
              <input
                type="text"
                maxLength={50}
                value={form.rccm}
                onChange={(e) => updateField("rccm", e.target.value)}
                disabled={!isAdmin}
                className={`w-full rounded-xl border px-4 py-3 text-sm outline-none disabled:bg-gray-50 disabled:text-gray-500 ${
                  formErrors.rccm
                    ? "border-red-400 focus:border-red-500"
                    : "border-gray-300 focus:border-jokko"
                }`}
                placeholder="Ex: SN DKR 2026 A 12345"
              />
              {formErrors.rccm && (
                <p className="mt-1 text-xs text-red-600">{formErrors.rccm}</p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Email (identifiant de connexion)
            </label>
            <input
              type="email"
              value={shop?.email || ""}
              disabled
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500"
            />
            <p className="mt-1 text-xs text-slate-600">
              L'email ne peut être modifié que par le Super Administrateur.
            </p>
          </div>

          {isAdmin && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Rapport automatique de clôture de caisse par e-mail
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Option désactivée par défaut (réservée à l'administrateur). Activez-la pour recevoir automatiquement par e-mail le bilan complet (Espèces, Wave, Orange Money, écarts et alertes stock) à chaque fermeture de caisse.
                  </p>
                </div>
                {(shop?.effectivePlanCode || user?.plan) === "PRO" ||
                (shop?.effectivePlanCode || user?.plan) === "PREMIUM" ? (
                  <input
                    type="checkbox"
                    checked={form.cashCloseEmailEnabled}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        cashCloseEmailEnabled: e.target.checked,
                      }))
                    }
                    className="mt-1 h-5 w-5 accent-jokko cursor-pointer"
                    aria-label="Activer le rapport e-mail de clôture de caisse"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setCashCloseUpgradeOpen(true)}
                    className="shrink-0 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    Plan Pro
                  </button>
                )}
              </div>
            </div>
          )}

          {isAdmin && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-jokko px-6 py-3 text-sm font-medium text-white hover:bg-jokko-deep disabled:opacity-60 transition"
            >
              <Save size={15} />
              {saving ? "Sauvegarde..." : "Sauvegarder les modifications"}
            </button>
          )}
        </form>
      </div>
      {cashCloseUpgradeOpen &&
        showModal(
          cashCloseUpgradeOpen,
          () => setCashCloseUpgradeOpen(false),
          "cashCloseEmailReport",
        )}
        </>
      )}

      {isAdmin && activeTab === "invoices" && shop && (
        <InvoiceCustomizationCard
          branding={{
            shopName: form.name || shop.name,
            phone: form.phone || shop.phone,
            address: form.address || shop.address,
            ninea: form.ninea || shop.ninea,
            rccm: form.rccm || shop.rccm,
            logoUrl: logoPreview || shop.logoUrl,
            invoiceTemplate: shop.invoiceTemplate ?? "CLASSIC",
            invoicePrimaryColor: shop.invoicePrimaryColor ?? "#0b7a5a",
            invoiceFooterText: shop.invoiceFooterText ?? null,
            invoiceShowLogo: shop.invoiceShowLogo ?? true,
            invoiceShowNineaRccm: shop.invoiceShowNineaRccm ?? true,
            invoiceShowCashier: shop.invoiceShowCashier ?? true,
            invoiceShowNotes: shop.invoiceShowNotes ?? true,
            invoiceShowSignatureBox: shop.invoiceShowSignatureBox ?? false,
            invoiceStampUrl: shop.invoiceStampUrl ?? null,
            effectivePlanCode:
              shop.effectivePlanCode ??
              shop.subscriptions?.[0]?.plan?.code ??
              "FREE",
          }}
          onUpdated={(updatedShop) => setShop(updatedShop)}
        />
      )}

      {isAdmin && activeTab === "privacy" && shop && (
        <DataPrivacyCard shopName={shop.name} />
      )}
    </section>
  );
}
