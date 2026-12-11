import { Lightbulb, X } from "lucide-react";
import { useState } from "react";

type FeatureTipProps = {
  /** Clé unique mémorisée en localStorage (ex: "sales_barcode_tip") */
  storageKey: string;
  title: string;
  description: string;
};

/**
 * Tip contextuel d'onboarding (affiché une seule fois par écran jusqu'à fermeture).
 */
export function FeatureTip({
  storageKey,
  title,
  description,
}: FeatureTipProps) {
  const fullKey = `jokko_tip_dismissed_${storageKey}`;
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(fullKey) === "1";
    } catch {
      return false;
    }
  });

  if (dismissed) return null;

  const handleDismiss = () => {
    try {
      localStorage.setItem(fullKey, "1");
    } catch {
      // ignore storage errors
    }
    setDismissed(true);
  };

  return (
    <div
      role="note"
      className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-3 text-slate-800"
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-100 text-jokko-deep">
          <Lightbulb size={14} strokeWidth={2} />
        </span>
        <div className="min-w-0 text-xs leading-5 sm:text-sm">
          <span className="font-semibold text-slate-900">{title} : </span>
          <span className="text-slate-700">{description}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Fermer cette astuce"
        title="Ne plus afficher"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-emerald-100/80 hover:text-slate-700"
      >
        <X size={15} />
      </button>
    </div>
  );
}
