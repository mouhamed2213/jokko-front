import { ArrowRight, CheckCircle2, Circle, Compass, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  SpotlightTour,
  type TourStep,
} from "../../../components/SpotlightTour";
import type { DashboardStats } from "../types";

const DASHBOARD_TOUR_STEPS: TourStep[] = [
  {
    target: '[data-tour="dashboard-kpis"]',
    title: "Vos chiffres vitaux en un coup d'œil",
    description:
      "Suivez en direct votre chiffre d'affaires du mois, votre bénéfice net, vos créances clients et vos dettes fournisseurs.",
  },
  {
    target: '[data-tour="nav-products"]',
    title: "Stocks, Produits & Réapprovisionnements",
    description:
      "Ajoutez vos articles (manuellement ou par scan code-barres), gérez les cartons/pièces et imprimez vos listes de réapprovisionnement A4.",
  },
  {
    target: '[data-tour="nav-cash"]',
    title: "Caisse journalière",
    description:
      "Ouvrez votre caisse chaque matin avant de vendre, puis contrôlez vos espèces, Wave et Orange Money à la clôture du soir.",
  },
  {
    target: '[data-tour="nav-sales"]',
    title: "Point de vente & Encaissement",
    description:
      "Encaissez rapidement au comptoir (ou à la douchette/caméra), acceptez les paiements mixtes et remettez un reçu immédiatement.",
  },
  {
    target: '[data-tour="nav-invoices"]',
    title: "Factures, Proformas & Relances",
    description:
      "Consultez vos factures A4/ticket, relancez vos clients impayés en 1 clic sur WhatsApp et créez des Factures Proforma convertibles en vente. Vous pouvez également personnaliser vos factures avec votre logo et vos informations fiscales.",
  },
  {
    target: '[data-tour="dashboard-checklist"]',
    title: "Votre guide de démarrage",
    description:
      "Suivez ces 4 étapes simples pour réaliser votre première vente. Ce bloc disparaîtra automatiquement dès que vous aurez terminé.",
  },
];

type OnboardingStep = {
  id: string;
  title: string;
  description: string;
  cta: string;
  to: string;
  done: boolean;
};

type OnboardingChecklistProps = {
  shopId: number;
  shopName: string;
  stats: DashboardStats;
  hasLogo: boolean;
};

function getDismissKey(shopId: number): string {
  return `jokko_onboarding_dismissed_${shopId}`;
}

function getWelcomeKey(shopId: number): string {
  return `jokko_welcome_seen_${shopId}`;
}

export function OnboardingChecklist({
  shopId,
  shopName,
  stats,
  hasLogo,
}: OnboardingChecklistProps) {
  const [tourOpen, setTourOpen] = useState(false);

  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(getDismissKey(shopId)) === "1";
    } catch {
      return false;
    }
  });

  const [showWelcomeModal, setShowWelcomeModal] = useState<boolean>(() => {
    if (stats.totalProducts > 0 || stats.totalSales > 0) return false;
    try {
      return localStorage.getItem(getWelcomeKey(shopId)) !== "1";
    } catch {
      return false;
    }
  });

  const closeWelcomeModal = () => {
    try {
      localStorage.setItem(getWelcomeKey(shopId), "1");
    } catch {
      // ignore storage errors
    }
    setShowWelcomeModal(false);
  };

  const steps: OnboardingStep[] = [
    {
      id: "product",
      title: "Ajouter votre premier produit",
      description:
        "Créez un article manuellement ou en scannant son code-barres",
      cta: "Ajouter un produit",
      to: "/products",
      done: stats.totalProducts > 0,
    },
    {
      id: "cash",
      title: "Ouvrir la caisse du jour",
      description:
        "Déclarez votre fond de caisse pour tracer chaque encaissement",
      cta: "Ouvrir la caisse",
      to: "/cash",
      done: stats.cashOpen || stats.totalSales > 0,
    },
    {
      id: "sale",
      title: "Enregistrer votre première vente",
      description:
        "Encaissez en Espèces, Wave ou Orange Money et générez votre facture",
      cta: "Faire une vente",
      to: "/sales",
      done: stats.totalSales > 0,
    },
    {
      id: "branding",
      title: "Personnaliser l'identité de vos factures",
      description:
        "Ajoutez votre logo et votre NINEA / IFU / NIF dans les paramètres",
      cta: "Configurer",
      to: "/settings",
      done: hasLogo,
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const allDone = completedCount === steps.length;

  // Masquer automatiquement si tout est terminé ou si fermé par l'utilisateur
  if (dismissed || allDone) {
    return (
      <SpotlightTour
        steps={DASHBOARD_TOUR_STEPS}
        open={tourOpen}
        onClose={() => setTourOpen(false)}
      />
    );
  }

  const nextStepId = steps.find((s) => !s.done)?.id;
  const progressPct = Math.round((completedCount / steps.length) * 100);

  const handleDismiss = () => {
    try {
      localStorage.setItem(getDismissKey(shopId), "1");
    } catch {
      // ignore storage errors
    }
    setDismissed(true);
  };

  return (
    <>
      {/* Visite guidée interactive avec Spotlight */}
      <SpotlightTour
        steps={DASHBOARD_TOUR_STEPS}
        open={tourOpen}
        onClose={() => setTourOpen(false)}
      />

      {/* Modal d'accueil unique : demande à l'utilisateur s'il souhaite une visite guidée */}
      {showWelcomeModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-modal-title"
          className="fixed inset-0 z-60 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs"
          onClick={closeWelcomeModal}
        >
          <div
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-jokko-deep">
                  <Compass size={20} strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-xs font-semibold text-jokko-deep">
                    Espace prêt
                  </p>
                  <h2
                    id="welcome-modal-title"
                    className="text-lg font-bold tracking-tight text-slate-900"
                  >
                    Bienvenue dans {shopName}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={closeWelcomeModal}
                aria-label="Fermer"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={16} />
              </button>
            </div>

            <p className="mt-4 text-sm leading-6 text-slate-600">
              Vos catégories métier sont déjà configurées. Souhaitez-vous faire
              une rapide{" "}
              <strong className="font-semibold text-slate-900">
                visite guidée interactive (30 secondes)
              </strong>{" "}
              pour découvrir les zones clés de votre boutique ?
            </p>

            <div className="mt-6 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  closeWelcomeModal();
                  setTourOpen(true);
                }}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-jokko px-4 text-sm font-semibold text-white transition-colors hover:bg-jokko-deep"
              >
                <Compass size={16} />
                Oui, lancer la visite guidée
                <ArrowRight size={15} />
              </button>
              <button
                type="button"
                onClick={closeWelcomeModal}
                className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Non merci, explorer seul
              </button>
            </div>
          </div>
        </div>
      )}

      <section
        data-tour="dashboard-checklist"
        aria-label="Démarrage rapide de votre boutique"
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-semibold text-slate-900">
                Premiers pas avec votre boutique
              </h2>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-jokko-deep">
                {completedCount} / {steps.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Suivez ces étapes pour enregistrer votre première vente et activer
              votre suivi quotidien.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTourOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-jokko/40 hover:bg-emerald-50 hover:text-jokko-deep"
            >
              <Compass size={13} />
              Visite guidée
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              title="Masquer ce guide"
              aria-label="Masquer le guide de démarrage"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Barre de progression */}
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-jokko transition-[width] duration-300"
            style={{ width: `${Math.max(progressPct, 6)}%` }}
          />
        </div>

        {/* Liste des 4 étapes */}
        <ol className="mt-4 divide-y divide-slate-100">
          {steps.map((step) => {
            const isNext = step.id === nextStepId;
            return (
              <li
                key={step.id}
                className="flex flex-col gap-3 py-3 first:pt-1 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  {step.done ? (
                    <CheckCircle2
                      size={18}
                      strokeWidth={1.75}
                      className="mt-0.5 shrink-0 text-jokko"
                    />
                  ) : (
                    <Circle
                      size={18}
                      strokeWidth={1.75}
                      className={`mt-0.5 shrink-0 ${
                        isNext ? "text-jokko" : "text-slate-300"
                      }`}
                    />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        step.done
                          ? "text-slate-400 line-through"
                          : "text-slate-900"
                      }`}
                    >
                      {step.title}
                    </p>
                    {!step.done && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {step.description}
                      </p>
                    )}
                  </div>
                </div>

                {!step.done && (
                  <Link
                    to={step.to}
                    className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                      isNext
                        ? "bg-jokko text-white hover:bg-jokko-deep"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {step.cta}
                    <ArrowRight size={13} />
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
