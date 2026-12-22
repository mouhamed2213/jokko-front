import {
  Crown,
  FileText,
  Lock,
  Palette,
  Printer,
  Save,
  Stamp,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { api } from "../../../services/api";
import {
  BRAND_COLOR_PRESETS,
  DEFAULT_INVOICE_COLOR,
  INVOICE_TEMPLATE_OPTIONS,
  isPaidCustomizationPlan,
  isStampAllowedPlan,
  type InvoiceTemplate,
  type ShopInvoiceBranding,
} from "../../../types/invoiceBranding";
import { getApiErrorMessage } from "../../../utils/apiError";
import type { ShopBusinessType } from "../../../utils/businessTypes";
import {
  buildInvoiceHtml,
  printInvoice,
  SAMPLE_PREVIEW_INVOICE,
} from "../../../utils/printInvoice";
import type { UemoaCountryCode } from "../../../utils/uemoaCountries";
import type { PlanCode } from "../types";
import type { SettingsSubscription } from "./SubscriptionPlanCard";

export type UpdatedInvoiceShop = {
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

type InvoiceCustomizationCardProps = {
  branding: ShopInvoiceBranding;
  onUpdated: (updatedShop: UpdatedInvoiceShop) => void;
};

/** Mini vignette visuelle représentant la structure réelle de chaque modèle. */
function TemplateWireframe({
  template,
  accent,
}: {
  template: InvoiceTemplate;
  accent: string;
}) {
  if (template === "MODERN") {
    return (
      <div className="mb-2 h-14 w-full overflow-hidden rounded-lg border border-slate-200 bg-white flex">
        <div className="w-1.5 shrink-0" style={{ backgroundColor: accent }} />
        <div className="flex-1 p-1.5 space-y-1.5">
          <div className="flex justify-between items-center">
            <div className="h-2 w-10 rounded-xs" style={{ backgroundColor: accent }} />
            <div className="h-2.5 w-2.5 rounded-xs bg-slate-200" />
          </div>
          <div className="grid grid-cols-3 gap-1">
            <div className="h-2.5 rounded-xs bg-slate-100" />
            <div className="h-2.5 rounded-xs bg-slate-100" />
            <div className="h-2.5 rounded-xs bg-slate-100" />
          </div>
          <div className="h-2 w-full border-t border-slate-200" />
        </div>
      </div>
    );
  }

  if (template === "COMPACT") {
    return (
      <div className="mb-2 h-14 w-full overflow-hidden rounded-lg border border-slate-200 bg-white p-1.5 space-y-1">
        <div className="h-3 w-full border border-slate-700 px-1 flex items-center justify-between">
          <div className="h-1 w-8 bg-slate-700" />
          <div className="h-1 w-4" style={{ backgroundColor: accent }} />
        </div>
        <div className="grid grid-cols-4 gap-px bg-slate-300 border border-slate-300">
          <div className="h-3 bg-white" />
          <div className="h-3 bg-white col-span-2" />
          <div className="h-3 bg-white" />
        </div>
        <div className="flex justify-between pt-0.5">
          <div className="h-2 w-7 border border-dashed border-slate-300" />
          <div className="h-2 w-7 border border-dashed border-slate-300" />
        </div>
      </div>
    );
  }

  if (template === "ELEGANT") {
    return (
      <div className="mb-2 h-14 w-full overflow-hidden rounded-lg border border-slate-200 bg-white p-1.5 flex flex-col items-center justify-between">
        <div className="flex flex-col items-center gap-0.5">
          <div className="h-2 w-2 rounded-full bg-slate-300" />
          <div className="h-1.5 w-12 rounded-xs bg-slate-800" />
          <div className="h-0.5 w-5" style={{ backgroundColor: accent }} />
        </div>
        <div className="w-full space-y-1">
          <div className="h-0.5 w-full bg-slate-700" />
          <div className="h-1.5 w-full bg-slate-100" />
        </div>
        <div className="h-1 w-10 bg-slate-200 rounded-xs" />
      </div>
    );
  }

  // CLASSIC
  return (
    <div className="mb-2 h-14 w-full overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div
        className="h-4 w-full bg-slate-900 border-b-2 px-1.5 flex items-center justify-between"
        style={{ borderBottomColor: accent }}
      >
        <div className="h-1.5 w-8 rounded-xs bg-white/80" />
        <div className="h-1.5 w-5 rounded-xs bg-white/50" />
      </div>
      <div className="p-1.5 space-y-1">
        <div className="grid grid-cols-2 gap-1">
          <div className="h-2.5 rounded-xs bg-slate-100" />
          <div className="h-2.5 rounded-xs bg-slate-100" />
        </div>
        <div className="h-2 w-full rounded-xs" style={{ backgroundColor: accent, opacity: 0.25 }} />
      </div>
    </div>
  );
}

export function InvoiceCustomizationCard(
  props: InvoiceCustomizationCardProps,
) {
  const { branding } = props;
  const brandingKey = [
    branding.invoiceTemplate || "CLASSIC",
    branding.invoicePrimaryColor || DEFAULT_INVOICE_COLOR,
    branding.invoiceFooterText || "",
    branding.invoiceShowLogo ?? true,
    branding.invoiceShowNineaRccm ?? true,
    branding.invoiceShowCashier ?? true,
    branding.invoiceShowNotes ?? true,
    branding.invoiceShowSignatureBox ?? false,
    branding.invoiceStampUrl || "",
  ].join("|");

  return <InvoiceCustomizationCardContent key={brandingKey} {...props} />;
}

function InvoiceCustomizationCardContent({
  branding,
  onUpdated,
}: InvoiceCustomizationCardProps) {
  const navigate = useNavigate();
  const stampInputRef = useRef<HTMLInputElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(0.58);

  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;
    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setPreviewScale(Math.min(1, w / 820));
      }
    };
    updateScale();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const canCustomize = isPaidCustomizationPlan(branding.effectivePlanCode);
  const canUseStamp = isStampAllowedPlan(branding.effectivePlanCode);

  const [template, setTemplate] = useState<InvoiceTemplate>(
    branding.invoiceTemplate || "CLASSIC",
  );
  const [primaryColor, setPrimaryColor] = useState(
    branding.invoicePrimaryColor || DEFAULT_INVOICE_COLOR,
  );
  const [footerText, setFooterText] = useState(
    branding.invoiceFooterText || "",
  );
  const [showLogo, setShowLogo] = useState(branding.invoiceShowLogo ?? true);
  const [showNineaRccm, setShowNineaRccm] = useState(
    branding.invoiceShowNineaRccm ?? true,
  );
  const [showCashier, setShowCashier] = useState(
    branding.invoiceShowCashier ?? true,
  );
  const [showNotes, setShowNotes] = useState(branding.invoiceShowNotes ?? true);
  const [showSignatureBox, setShowSignatureBox] = useState(
    branding.invoiceShowSignatureBox ?? false,
  );
  const [stampPreview, setStampPreview] = useState(
    branding.invoiceStampUrl || "",
  );

  const [saving, setSaving] = useState(false);
  const [uploadingStamp, setUploadingStamp] = useState(false);

  const draftBranding: ShopInvoiceBranding = useMemo(
    () => ({
      ...branding,
      invoiceTemplate: template,
      invoicePrimaryColor: primaryColor,
      invoiceFooterText: footerText.trim() || null,
      invoiceShowLogo: showLogo,
      invoiceShowNineaRccm: showNineaRccm,
      invoiceShowCashier: showCashier,
      invoiceShowNotes: showNotes,
      invoiceShowSignatureBox: showSignatureBox,
      invoiceStampUrl: stampPreview || null,
    }),
    [
      branding,
      template,
      primaryColor,
      footerText,
      showLogo,
      showNineaRccm,
      showCashier,
      showNotes,
      showSignatureBox,
      stampPreview,
    ],
  );

  // Aperçu 100 % fidèle généré par le même moteur que l'impression réelle
  const previewHtml = useMemo(
    () =>
      buildInvoiceHtml(
        SAMPLE_PREVIEW_INVOICE,
        {
          shopName: draftBranding.shopName,
          plan: draftBranding.effectivePlanCode as PlanCode,
        },
        "A4",
        draftBranding.logoUrl || undefined,
        draftBranding,
      ),
    [draftBranding],
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCustomize) {
      toast.error(
        "La personnalisation des factures est disponible à partir du forfait Starter.",
      );
      return;
    }
    setSaving(true);
    try {
      const res = await api.put("/shop/invoice-settings", {
        invoiceTemplate: template,
        invoicePrimaryColor: primaryColor,
        invoiceFooterText: footerText.trim() || null,
        invoiceShowLogo: showLogo,
        invoiceShowNineaRccm: showNineaRccm,
        invoiceShowCashier: showCashier,
        invoiceShowNotes: showNotes,
        invoiceShowSignatureBox: showSignatureBox,
      });
      onUpdated(res.data.shop);
      toast.success("Personnalisation des factures enregistrée");
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(
          error,
          "Erreur lors de l'enregistrement de la personnalisation",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStampSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!canUseStamp) {
      toast.error(
        "Le cachet numérique est réservé aux forfaits Pro et Signature.",
      );
      return;
    }
    setUploadingStamp(true);
    try {
      const formData = new FormData();
      formData.append("stamp", file);
      const res = await api.post("/shop/invoice-stamp", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setStampPreview(res.data.invoiceStampUrl);
      toast.success("Cachet / signature enregistré");
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "Erreur lors de l'upload du cachet"),
      );
    } finally {
      setUploadingStamp(false);
      if (stampInputRef.current) stampInputRef.current.value = "";
    }
  };

  const handleDeleteStamp = async () => {
    setUploadingStamp(true);
    try {
      await api.delete("/shop/invoice-stamp");
      setStampPreview("");
      toast.success("Cachet supprimé");
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "Impossible de supprimer le cachet"),
      );
    } finally {
      setUploadingStamp(false);
    }
  };

  const handleTestPrint = () => {
    printInvoice(
      SAMPLE_PREVIEW_INVOICE,
      {
        shopName: draftBranding.shopName,
        plan: draftBranding.effectivePlanCode as PlanCode,
      },
      "A4",
      draftBranding.logoUrl || undefined,
      draftBranding,
    );
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Palette size={20} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Personnalisation des factures
            </h2>
            <p className="text-xs text-gray-500">
              Choisissez la forme, la couleur et les mentions de vos factures A4
              et tickets thermiques (marque blanche incluse sur tous les
              forfaits payants).
            </p>
          </div>
        </div>
        {!canCustomize && (
          <button
            type="button"
            onClick={() =>
              navigate(
                "/contact?subject=Activation%20forfait%20Starter%20pour%20personnalisation%20factures",
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-jokko px-3.5 py-2 text-xs font-semibold text-white hover:bg-jokko-deep"
          >
            <Crown size={14} /> Débloquer dès Starter
          </button>
        )}
      </div>

      {!canCustomize && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <Lock size={15} className="shrink-0" />
          <span>
            Vous utilisez le forfait <strong>Gratuit</strong> : vos factures
            incluent votre NINEA/RCCM et une signature discrète Jokko Business.
            Passez au forfait <strong>Starter</strong> ou supérieur pour choisir
            parmi les 4 modèles, changer la couleur, personnaliser le pied de
            page et passer en marque blanche.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.15fr_1fr] items-start">
        {/* Formulaire réglages */}
        <form onSubmit={handleSave} className="min-w-0 space-y-5">
          {/* 4 Modèles avec vignettes visuelles */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">
              Modèle &amp; structure de facture (A4)
            </label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {INVOICE_TEMPLATE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!canCustomize}
                  onClick={() => setTemplate(opt.id)}
                  className={`rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    template === opt.id
                      ? "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <TemplateWireframe
                    template={opt.id}
                    accent={canCustomize ? primaryColor : DEFAULT_INVOICE_COLOR}
                  />
                  <p className="text-sm font-semibold text-gray-900">
                    {opt.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-4 text-gray-500">
                    {opt.description}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Couleur */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">
              Couleur principale
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {BRAND_COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  disabled={!canCustomize}
                  onClick={() => setPrimaryColor(preset.value)}
                  title={preset.label}
                  className={`h-8 w-8 rounded-full border-2 transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    primaryColor.toLowerCase() === preset.value
                      ? "border-gray-900 scale-110"
                      : "border-white shadow-sm"
                  }`}
                  style={{ backgroundColor: preset.value }}
                />
              ))}
              <label className="ml-1 inline-flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-1.5 text-xs text-gray-600">
                <span>Libre</span>
                <input
                  type="color"
                  value={primaryColor}
                  disabled={!canCustomize}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="h-5 w-7 cursor-pointer border-0 bg-transparent p-0 disabled:cursor-not-allowed"
                />
              </label>
            </div>
          </div>

          {/* Pied de page personnalisé */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500">
              Message en pied de facture (facultatif)
            </label>
            <textarea
              rows={2}
              maxLength={300}
              disabled={!canCustomize}
              value={footerText}
              onChange={(e) => setFooterText(e.target.value)}
              placeholder="Ex: Merci pour votre confiance ! Règlement Wave / OM au +221 78 000 00 00. Marchandise ni reprise ni échangée après 48h."
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-jokko disabled:bg-gray-50 disabled:text-slate-600"
            />
            <p className="mt-1 text-right text-[11px] text-slate-600">
              {footerText.length}/300
            </p>
          </div>

          {/* Options d'affichage */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">
              Éléments affichés
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                {
                  label: "Logo de la boutique",
                  checked: showLogo,
                  onChange: setShowLogo,
                },
                {
                  label: "NINEA & RCCM",
                  checked: showNineaRccm,
                  onChange: setShowNineaRccm,
                },
                {
                  label: "Nom du vendeur / caissier",
                  checked: showCashier,
                  onChange: setShowCashier,
                },
                {
                  label: "Notes de vente",
                  checked: showNotes,
                  onChange: setShowNotes,
                },
                {
                  label: "Encadré « Cachet & Signature »",
                  checked: showSignatureBox,
                  onChange: setShowSignatureBox,
                },
              ].map((item) => (
                <label
                  key={item.label}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700"
                >
                  <input
                    type="checkbox"
                    disabled={!canCustomize}
                    checked={item.checked}
                    onChange={(e) => item.onChange(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 disabled:cursor-not-allowed"
                  />
                  {item.label}
                </label>
              ))}
            </div>
          </div>

          {/* Bonus Pro & Signature : Cachet / Signature numérique */}
          <div className="rounded-xl border border-purple-200/80 bg-purple-50/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Stamp size={16} className="text-purple-600" />
                <p className="text-sm font-semibold text-gray-900">
                  Cachet / Signature numérique
                </p>
                <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-700">
                  Pro &amp; Signature
                </span>
              </div>
              {!canUseStamp && (
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      "/contact?subject=Passage%20au%20forfait%20Pro%20(Cachet%20num%C3%A9rique)",
                    )
                  }
                  className="text-xs font-semibold text-purple-700 hover:underline"
                >
                  Passer à Pro →
                </button>
              )}
            </div>
            <p className="text-xs text-gray-600">
              Importez une image PNG (fond transparent recommandé) de votre
              cachet ou signature pour l'apposer automatiquement dans l'encadré
              de vos factures A4.
            </p>

            {canUseStamp ? (
              <div className="flex flex-wrap items-center gap-3">
                {stampPreview && (
                  <img
                    src={stampPreview}
                    alt="Cachet boutique"
                    className="h-14 w-auto max-w-[140px] rounded-lg border border-gray-200 bg-white object-contain p-1.5"
                  />
                )}
                <input
                  ref={stampInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleStampSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingStamp}
                  onClick={() => stampInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-purple-300 bg-white px-3.5 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-50 disabled:opacity-50"
                >
                  <Upload size={14} />
                  {uploadingStamp
                    ? "Envoi..."
                    : stampPreview
                      ? "Changer le cachet"
                      : "Importer un cachet"}
                </button>
                {stampPreview && (
                  <button
                    type="button"
                    disabled={uploadingStamp}
                    onClick={handleDeleteStamp}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 size={13} /> Supprimer
                  </button>
                )}
              </div>
            ) : (
              <p className="inline-flex items-center gap-1.5 text-xs text-purple-800/80">
                <Lock size={13} /> Réservé aux forfaits Pro et Signature.
              </p>
            )}
          </div>

          {canCustomize && (
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-jokko px-5 py-2.5 text-sm font-medium text-white hover:bg-jokko-deep disabled:opacity-60 transition"
            >
              <Save size={15} />
              {saving ? "Enregistrement..." : "Enregistrer la personnalisation"}
            </button>
          )}
        </form>

        {/* Aperçu A4 100% fidèle en direct via iframe */}
        <div className="min-w-0 space-y-3 xl:sticky xl:top-6">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500">
              <FileText size={13} /> Aperçu réel A4 en direct
            </p>
            <button
              type="button"
              onClick={handleTestPrint}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 transition"
            >
              <Printer size={13} /> Tester l'impression
            </button>
          </div>
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-slate-100 p-2 shadow-inner">
            <div
              ref={previewContainerRef}
              className="relative w-full overflow-hidden rounded-lg bg-white shadow-sm"
              style={{ height: `${Math.round(1120 * previewScale)}px` }}
            >
              <iframe
                title="Aperçu en direct de la facture A4"
                srcDoc={previewHtml}
                sandbox="allow-same-origin"
                className="absolute left-0 top-0 origin-top-left border-0 bg-white"
                style={{
                  width: "820px",
                  height: "1120px",
                  transform: `scale(${previewScale})`,
                }}
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-600">
            Cet aperçu utilise exactement le même moteur que l'impression
            finale. Les modifications sont appliquées dès l'enregistrement.
          </p>
        </div>
      </div>
    </div>
  );
}
