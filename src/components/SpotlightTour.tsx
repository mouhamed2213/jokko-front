import { ArrowLeft, ArrowRight, Compass, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

export type TourStep = {
  /** Sélecteur CSS de l'élément à mettre en lumière (ex: '[data-tour="nav-sales"]') */
  target: string;
  title: string;
  description: string;
};

type SpotlightTourProps = {
  steps: TourStep[];
  open: boolean;
  onClose: () => void;
};

type Rect = { top: number; left: number; width: number; height: number };

const PADDING = 8;

function measureVisibleElement(selector: string): Rect | null {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return null;
  return {
    top: r.top,
    left: r.left,
    width: r.width,
    height: r.height,
  };
}

export function SpotlightTour({ steps, open, onClose }: SpotlightTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);

  const currentStep = steps[stepIndex];
  const isLast = stepIndex >= steps.length - 1;

  const updateTargetRect = useCallback(() => {
    if (!open || !currentStep) return;
    const el = document.querySelector<HTMLElement>(currentStep.target);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        el.scrollIntoView({ behavior: "smooth", block: "nearest" });
        setRect({
          top: r.top,
          left: r.left,
          width: r.width,
          height: r.height,
        });
        return;
      }
    }
    setRect(null);
  }, [open, currentStep]);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(updateTargetRect);
    const timer = setTimeout(updateTargetRect, 220);
    window.addEventListener("resize", updateTargetRect);
    window.addEventListener("scroll", updateTargetRect, true);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      window.removeEventListener("resize", updateTargetRect);
      window.removeEventListener("scroll", updateTargetRect, true);
    };
  }, [open, updateTargetRect]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight" || e.key === "Enter") {
        e.preventDefault();
        if (isLast) onClose();
        else setStepIndex((i) => Math.min(steps.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setStepIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, isLast, onClose, steps.length]);

  if (!open || !currentStep) return null;

  // Vérifie en temps réel si la cible existe encore pour éviter un spotlight vide
  const liveRect = rect ?? measureVisibleElement(currentStep.target);
  const isNavStepHiddenOnMobile =
    !liveRect && currentStep.target.includes("nav-");

  // Positionnement intelligent de la carte tooltip (desktop près de la cible, mobile optimisé)
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const isMobile = vw < 640;

  let cardStyle: React.CSSProperties;
  if (!liveRect) {
    // Sur mobile (ou élément hors écran) : carte proprement centrée
    cardStyle = {
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
    };
  } else if (isMobile) {
    cardStyle = {
      left: "50%",
      bottom: "16px",
      transform: "translateX(-50%)",
    };
  } else {
    const cardWidth = 340;
    const cardHeight = 220;
    const rightSpace = vw - (liveRect.left + liveRect.width + PADDING);
    const bottomSpace = vh - (liveRect.top + liveRect.height + PADDING);

    if (rightSpace >= cardWidth + 24 && liveRect.width < 320) {
      // Élément dans la sidebar gauche -> placer à droite
      cardStyle = {
        top: Math.max(16, Math.min(liveRect.top - 8, vh - cardHeight - 16)),
        left: liveRect.left + liveRect.width + PADDING + 14,
      };
    } else if (bottomSpace >= cardHeight + 24) {
      // Placer sous l'élément
      cardStyle = {
        top: liveRect.top + liveRect.height + PADDING + 14,
        left: Math.max(
          16,
          Math.min(liveRect.left, vw - cardWidth - 16),
        ),
      };
    } else {
      // Placer au-dessus de l'élément
      cardStyle = {
        top: Math.max(16, liveRect.top - cardHeight - PADDING - 14),
        left: Math.max(
          16,
          Math.min(liveRect.left, vw - cardWidth - 16),
        ),
      };
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Visite guidée : ${currentStep.title}`}
      className="fixed inset-0 z-70"
    >
      {/* Voile cliquable pour fermer (si pas de spotlight, fond sombre flouté) */}
      <div
        onClick={onClose}
        className={`fixed inset-0 transition-opacity duration-200 ${
          liveRect ? "bg-transparent" : "bg-ink/60 backdrop-blur-xs"
        }`}
      />

      {/* Cadre Spotlight avec découpe lumineuse réelle */}
      {liveRect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-xl ring-2 ring-sun transition-[top,left,width,height] duration-300 ease-out"
          style={{
            top: Math.max(4, liveRect.top - PADDING),
            left: Math.max(4, liveRect.left - PADDING),
            width: liveRect.width + PADDING * 2,
            height: liveRect.height + PADDING * 2,
            boxShadow: "0 0 0 9999px rgba(14, 30, 43, 0.62)",
          }}
        />
      )}

      {/* Carte d'explication flottante */}
      <div
        style={cardStyle}
        className="fixed z-70 w-[calc(100vw-2rem)] max-w-[340px] rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl transition-[top,left] duration-300 ease-out"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-50 text-jokko-deep">
              <Compass size={14} strokeWidth={2} />
            </span>
            <span className="text-xs font-semibold tabular-nums text-jokko-deep">
              Étape {stepIndex + 1} sur {steps.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Quitter la visite guidée"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={15} />
          </button>
        </div>

        <h3 className="mt-3 text-base font-bold text-slate-900">
          {currentStep.title}
        </h3>
        <p className="mt-1.5 text-sm leading-6 text-slate-600">
          {currentStep.description}
        </p>
        {isNavStepHiddenOnMobile && (
          <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600">
            Accessible depuis le menu latéral en haut à gauche.
          </p>
        )}

        {/* Indicateurs de progression */}
        <div className="mt-4 flex items-center gap-1.5">
          {steps.map((s, idx) => (
            <span
              key={s.target}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIndex
                  ? "w-5 bg-jokko"
                  : idx < stepIndex
                    ? "w-2 bg-jokko/40"
                    : "w-2 bg-slate-200"
              }`}
            />
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-slate-500 transition-colors hover:text-slate-800"
          >
            Passer
          </button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <ArrowLeft size={13} />
                Précédent
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  setStepIndex(0);
                  onClose();
                } else {
                  setStepIndex((i) => i + 1);
                }
              }}
              className="inline-flex h-9 items-center gap-1 rounded-lg bg-jokko px-3.5 text-xs font-semibold text-white transition-colors hover:bg-jokko-deep"
            >
              {isLast ? "Terminer" : "Suivant"}
              {!isLast && <ArrowRight size={13} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
