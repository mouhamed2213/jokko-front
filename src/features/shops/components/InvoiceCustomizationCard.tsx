import {
  Crown,
  FileText,
  Lock,
  Palette,
  Save,
  Stamp,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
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

type InvoiceCustomizationCardProps = {
  branding: ShopInvoiceBranding;
  onUpdated: (updatedShop: any) => void;
};

export function InvoiceCustomizationCard({
  branding,
  onUpdated,
}: InvoiceCustomizationCardProps) {
  const navigate = useNavigate();
  const stampInputRef = useRef<HTMLInputElement>(null);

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

  useEffect(() => {
    setTemplate(branding.invoiceTemplate || "CLASSIC");
    setPrimaryColor(branding.invoicePrimaryColor || DEFAULT_INVOICE_COLOR);
    setFooterText(branding.invoiceFooterText || "");
    setShowLogo(branding.invoiceShowLogo ?? true);
    setShowNineaRccm(branding.invoiceShowNineaRccm ?? true);
    setShowCashier(branding.invoiceShowCashier ?? true);
    setShowNotes(branding.invoiceShowNotes ?? true);
    setShowSignatureBox(branding.invoiceShowSignatureBox ?? false);
    setStampPreview(branding.invoiceStampUrl || "");
  }, [branding]);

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
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          "Erreur lors de l'enregistrement de la personnalisation",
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
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          "Erreur lors de l'upload du cachet",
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
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          "Impossible de supprimer le cachet",
      );
    } finally {
      setUploadingStamp(false);
    }
  };

  const effectiveColor = canCustomize ? primaryColor : DEFAULT_INVOICE_COLOR;
  const effectiveTemplate: InvoiceTemplate = canCustomize
    ? template
    : "CLASSIC";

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
              Adaptez vos factures A4 et tickets thermiques à l'image de votre
              boutique (marque blanche incluse sur tous les forfaits payants).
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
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
            Passez au forfait <strong>Starter</strong> ou supérieur pour
            personnaliser les couleurs, modèles, pied de page et passer en
            marque blanche.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Formulaire réglages */}
        <form onSubmit={handleSave} className="space-y-5">
          {/* Modèle */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">
              Modèle de facture (A4)
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {INVOICE_TEMPLATE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!canCustomize}
                  onClick={() => setTemplate(opt.id)}
                  className={`rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    template === opt.id
                      ? "border-emerald-600 bg-emerald-50/70"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <p className="text-sm font-semibold text-gray-900">
                    {opt.label}
                  </p>
                  <p className="mt-1 text-[11px] leading-4 text-gray-500">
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
              placeholder="Ex: Merci pour votre confiance ! Règlement Wave / OM au 78 000 00 00. Marchandise ni reprise ni échangée après 48h."
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 disabled:bg-gray-50 disabled:text-gray-400"
            />
            <p className="mt-1 text-right text-[11px] text-gray-400">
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
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60 transition"
            >
              <Save size={15} />
              {saving ? "Enregistrement..." : "Enregistrer la personnalisation"}
            </button>
          )}
        </form>

        {/* Aperçu en direct miniature */}
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500">
            <FileText size={13} /> Aperçu en direct (A4)
          </p>
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm text-[11px] text-slate-700">
            {/* Header */}
            <div
              className="p-4 flex items-start justify-between gap-3"
              style={
                effectiveTemplate === "MODERN"
                  ? { backgroundColor: effectiveColor, color: "#ffffff" }
                  : effectiveTemplate === "COMPACT"
                    ? { borderBottom: "1px solid #e2e8f0" }
                    : { borderBottom: `3px solid ${effectiveColor}` }
              }
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {showLogo && branding.logoUrl && (
                  <img
                    src={branding.logoUrl}
                    alt="Logo"
                    className="h-9 w-9 rounded-lg object-contain bg-white/90 p-0.5 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-bold text-xs truncate">
                    {branding.shopName || "Ma Boutique"}
                  </p>
                  {showNineaRccm && (branding.ninea || branding.rccm) && (
                    <p className="text-[9px] opacity-80 truncate">
                      {[
                        branding.ninea ? `NINEA: ${branding.ninea}` : "",
                        branding.rccm ? `RCCM: ${branding.rccm}` : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                </div>
              </div>
              <div className="text-right shrink-0">
                <p
                  className="text-[10px] font-extrabold uppercase tracking-wider"
                  style={
                    effectiveTemplate === "MODERN"
                      ? { color: "#ffffff" }
                      : { color: effectiveColor }
                  }
                >
                  FACTURE
                </p>
                <p className="text-[9px] opacity-75">FAC-00128</p>
              </div>
            </div>

            {/* Body sample */}
            <div className="p-4 space-y-3">
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>Client : Awa Ndiaye</span>
                {showCashier && <span>Vendeur : Modou</span>}
              </div>

              <div className="rounded-lg border border-slate-100 overflow-hidden">
                <div
                  className="grid grid-cols-3 px-2.5 py-1.5 text-[9px] font-bold uppercase text-white"
                  style={{
                    backgroundColor:
                      effectiveTemplate === "COMPACT"
                        ? "#334155"
                        : effectiveColor,
                  }}
                >
                  <span>Article</span>
                  <span className="text-center">Qté</span>
                  <span className="text-right">Total</span>
                </div>
                <div className="grid grid-cols-3 px-2.5 py-1.5 text-[10px] border-t border-slate-100">
                  <span className="truncate">Produit exemple</span>
                  <span className="text-center">2</span>
                  <span className="text-right font-semibold">15 000 F</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] text-slate-500">
                  Paiement : Espèces + Wave
                </span>
                <span
                  className="text-xs font-extrabold"
                  style={{ color: effectiveColor }}
                >
                  Total : 15 000 FCFA
                </span>
              </div>

              {showNotes && (
                <p className="rounded bg-slate-50 px-2 py-1 text-[9px] text-slate-500">
                  Note : Livraison boutique Dakar
                </p>
              )}

              {showSignatureBox && (
                <div className="flex justify-end pt-1">
                  <div className="w-32 rounded-lg border border-dashed border-slate-300 p-2 text-center">
                    <p className="text-[9px] text-slate-400">
                      Cachet &amp; Signature
                    </p>
                    {canUseStamp && stampPreview ? (
                      <img
                        src={stampPreview}
                        alt="Cachet"
                        className="mx-auto mt-1 h-9 object-contain"
                      />
                    ) : (
                      <div className="h-7" />
                    )}
                  </div>
                </div>
              )}

              <div className="border-t border-slate-100 pt-2 text-center text-[9px] text-slate-400">
                {canCustomize && footerText.trim()
                  ? footerText.trim()
                  : "Merci pour votre confiance !"}
                {!canCustomize && (
                  <p className="mt-1 text-[8px] text-slate-400/80">
                    Généré avec Jokko Business — jokko-business.com
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
