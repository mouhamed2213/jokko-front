import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { LEGAL_INFO } from "../data/legalInfo";
import { acceptCurrentTerms } from "../features/auth/api";
import { getApiErrorMessage } from "../utils/apiError";

export default function TermsConsentModal() {
  const { user, isSuperAdmin, updateUser } = useAuth();
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!user || isSuperAdmin) return null;

  const requiredVersion = user.currentTermsVersion || LEGAL_INFO.termsVersion;
  const needsConsent =
    !user.termsAcceptedAt || user.termsVersion !== requiredVersion;

  if (!needsConsent) return null;

  const handleAccept = async () => {
    if (!checked) {
      toast.error(
        "Veuillez cocher la case pour confirmer votre acceptation.",
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await acceptCurrentTerms();
      updateUser({
        termsAcceptedAt: res.termsAcceptedAt,
        termsVersion: res.termsVersion,
        currentTermsVersion: res.currentTermsVersion,
      });
      toast.success("Merci, votre acceptation a bien été enregistrée.");
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(
          error,
          "Impossible d'enregistrer votre acceptation. Réessayez.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-consent-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h2
              id="terms-consent-title"
              className="text-base font-bold text-slate-900"
            >
              Mise à jour de nos conditions
            </h2>
            <p className="text-xs text-slate-500">
              Version du {LEGAL_INFO.lastUpdated}
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-6 text-slate-600">
          Pour continuer à utiliser <strong>{LEGAL_INFO.appName}</strong> en
          toute transparence, veuillez prendre connaissance et accepter nos{" "}
          <Link
            to="/cgu"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-emerald-700 hover:underline"
          >
            Conditions Générales d'Utilisation
          </Link>{" "}
          ainsi que notre{" "}
          <Link
            to="/confidentialite"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-emerald-700 hover:underline"
          >
            Politique de confidentialité
          </Link>
          .
        </p>

        <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-700">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span>
            J'ai lu et j'accepte les Conditions Générales d'Utilisation et la
            Politique de confidentialité de {LEGAL_INFO.appName}.
          </span>
        </label>

        <button
          type="button"
          onClick={handleAccept}
          disabled={submitting || !checked}
          className="mt-5 w-full rounded-xl bg-jokko px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-jokko-deep disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "Enregistrement..." : "Accepter et continuer"}
        </button>
      </div>
    </div>
  );
}
