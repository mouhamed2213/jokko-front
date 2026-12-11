import { ArrowRight, Check, MessageCircle, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { plans, type BillingCycle } from "../data/plans";

const comparisonRows = [
  {
    label: "Produits dans le catalogue",
    values: ["Jusqu'à 20", "Illimités", "Illimités", "Illimités"],
  },
  {
    label: "Ventes par mois",
    values: ["Jusqu'à 10", "Illimitées", "Illimitées", "Illimitées"],
  },
  {
    label: "Nombre de boutiques",
    values: ["1 boutique", "1 boutique", "Jusqu'à 2", "Jusqu'à 5"],
  },
  {
    label: "Comptes utilisateurs",
    values: ["1 utilisateur", "Jusqu'à 3", "Jusqu'à 5", "Illimités"],
  },
  {
    label: "Scan code-barres (caméra & douchette)",
    values: [true, true, true, true],
  },
  {
    label: "Relance créances WhatsApp & liste réappro. A4",
    values: [true, true, true, true],
  },
  {
    label: "Factures A4 marque blanche (4 modèles)",
    values: [false, true, true, true],
  },
  {
    label: "Cachet & signature numérique sur facture",
    values: [false, false, true, true],
  },
  {
    label: "Factures Proforma / Devis (conversion 1 clic)",
    values: [false, false, true, true],
  },
  {
    label: "Commandes fournisseurs & réapprovisionnement groupé",
    values: [false, false, true, true],
  },
  {
    label: "Rapport e-mail automatique de clôture de caisse",
    values: [false, false, true, true],
  },
  {
    label: "Fournisseurs & suivi des dettes",
    values: ["Jusqu'à 5", "Illimités", "Illimités", "Illimités"],
  },
  {
    label: "Rapports avancés & vue multi-boutiques",
    values: [false, false, "Standard", "Consolidée"],
  },
];

const questions = [
  {
    question: "Puis-je commencer gratuitement ?",
    answer:
      "Oui. La formule Gratuit permet de démarrer sans abonnement ni carte bancaire pour tester Jokko Business avec vos propres produits.",
  },
  {
    question: "Y a-t-il une période d'essai sur les offres payantes ?",
    answer:
      "Oui. Chaque formule payante (Starter, Pro, Signature) inclut 14 jours d'essai gratuit avant le premier règlement.",
  },
  {
    question: "Comment fonctionne l'abonnement annuel ?",
    answer:
      "Vous réglez 10 mois pour 12 mois d'accès complet (2 mois offerts). Les sauvegardes automatiques, mises à jour et le support sont inclus.",
  },
  {
    question: "Comment régler mon abonnement ?",
    answer:
      "Les abonnements se règlent directement par Wave, Orange Money ou virement bancaire. Vous pouvez changer de formule à tout moment.",
  },
];

export default function PricingPage() {
  const navigate = useNavigate();
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("MONTHLY");
  const isAnnual = billingCycle === "ANNUAL";

  return (
    <main className="min-h-screen bg-cream text-ink">
      {/* En-tête sobre & direct */}
      <section className="border-b border-ink/10 bg-ink px-4 py-14 text-paper sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-sm font-medium text-sun">Tarifs en FCFA</p>
          <h1 className="mt-2 max-w-2xl text-3xl font-bold leading-tight tracking-[-0.02em] text-white sm:text-5xl">
            Des formules claires, adaptées à la taille de votre commerce.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-paper/80">
            Commencez gratuitement, puis passez à une offre supérieure quand votre activité grandit. 14 jours d'essai sur les formules payantes.
          </p>
        </div>
      </section>

      {/* Grille des 4 formules */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              Choisissez votre rythme de facturation
            </h2>
            <p className="mt-1 text-sm text-ink/75">
              Règlement par Wave, Orange Money ou virement · Sans engagement en mensuel.
            </p>
          </div>

          <div
            role="group"
            aria-label="Cycle de facturation"
            className="inline-flex max-w-full flex-wrap self-start rounded-lg border border-ink/15 bg-paper p-1 sm:self-auto"
          >
            <button
              type="button"
              onClick={() => setBillingCycle("MONTHLY")}
              className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors duration-150 sm:px-4 ${
                !isAnnual ? "bg-ink text-white" : "text-ink/75 hover:text-ink"
              }`}
            >
              Mensuel
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle("ANNUAL")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors duration-150 sm:gap-2 sm:px-4 ${
                isAnnual ? "bg-jokko text-white" : "text-ink/75 hover:text-ink"
              }`}
            >
              <span>Annuel</span>
              <span
                className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                  isAnnual
                    ? "bg-white/20 text-white"
                    : "bg-jokko/12 text-jokko-deep"
                }`}
              >
                2 mois offerts
              </span>
            </button>
          </div>
        </div>

        <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => (
            <article
              key={plan.id}
              className={`flex min-w-0 flex-col rounded-xl bg-paper p-5 sm:p-6 ${
                plan.highlighted
                  ? "border-2 border-jokko shadow-sm"
                  : "border border-ink/12"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-ink">{plan.name}</h3>
                {plan.highlighted && (
                  <span className="rounded-md bg-jokko/12 px-2 py-0.5 text-xs font-semibold text-jokko-deep">
                    Recommandé
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs font-medium text-jokko-deep">
                {plan.eyebrow}
              </p>
              <p className="mt-2.5 text-sm leading-6 text-ink/75 sm:min-h-[3.75rem]">
                {plan.summary}
              </p>

              <div className="mt-4 border-y border-ink/10 py-4">
                <div className="flex flex-wrap items-baseline gap-x-1.5">
                  <span className="text-3xl font-bold tabular-nums tracking-tight text-ink">
                    {isAnnual && plan.annualPrice > 0
                      ? plan.annualPriceFormatted
                      : plan.price}
                  </span>
                  <span className="text-xs font-semibold text-ink/70">
                    {plan.annualPrice === 0
                      ? "FCFA"
                      : isAnnual
                        ? "FCFA / an"
                        : "FCFA / mois"}
                  </span>
                </div>
                <p className="mt-1.5 text-xs font-medium text-jokko-deep">
                  {plan.annualPrice === 0
                    ? "Gratuit sans limite de durée"
                    : isAnnual
                      ? `Économisez ${plan.annualSavingsFormatted} FCFA par an`
                      : "14 jours d'essai gratuit"}
                </p>
              </div>

              <ul className="my-5 flex-1 space-y-2.5">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-sm leading-5 text-ink/80"
                  >
                    <Check
                      size={15}
                      strokeWidth={2}
                      className="mt-0.5 shrink-0 text-jokko"
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => navigate(`/register?plan=${plan.id}`)}
                className={`mt-auto inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-semibold transition-colors duration-150 active:scale-[0.98] ${
                  plan.highlighted
                    ? "bg-jokko text-white hover:bg-jokko-deep"
                    : "border border-ink/20 bg-cream text-ink hover:bg-ink hover:text-white"
                }`}
              >
                {plan.action}
                <ArrowRight size={15} strokeWidth={1.75} />
              </button>
            </article>
          ))}
        </div>

        {/* Tableau comparatif (responsive avec défilement horizontal sur mobile) */}
        <div className="mt-12 overflow-hidden rounded-xl border border-ink/12 bg-paper sm:mt-14">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 px-4 py-4 sm:px-6">
            <h2 className="text-base font-bold text-ink">
              Comparaison rapide des capacités
            </h2>
            <span className="text-xs text-ink/55 md:hidden">
              Faites glisser pour comparer →
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 bg-cream/60 text-xs font-semibold text-ink/75">
                  <th className="sticky left-0 z-10 bg-cream/95 py-3.5 pl-4 pr-3 backdrop-blur-sm sm:pl-6 sm:pr-4">
                    Fonctionnalité
                  </th>
                  {plans.map((p) => (
                    <th
                      key={p.id}
                      className={`px-3 py-3.5 text-center sm:px-4 ${
                        p.highlighted ? "text-jokko-deep" : "text-ink"
                      }`}
                    >
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/8">
                {comparisonRows.map((row) => (
                  <tr key={row.label} className="hover:bg-cream/40">
                    <td className="sticky left-0 z-10 bg-paper py-3.5 pl-4 pr-3 text-xs font-medium text-ink sm:pl-6 sm:pr-4 sm:text-sm">
                      {row.label}
                    </td>
                    {row.values.map((val, idx) => (
                      <td key={idx} className="px-3 py-3.5 text-center sm:px-4">
                        {val === true ? (
                          <Check
                            size={16}
                            strokeWidth={2.25}
                            className="mx-auto text-jokko"
                          />
                        ) : val === false ? (
                          <Minus
                            size={15}
                            className="mx-auto text-ink/35"
                            aria-label="Non inclus"
                          />
                        ) : (
                          <span className="whitespace-nowrap text-xs font-semibold tabular-nums text-ink/85">
                            {val}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-ink/10 bg-paper px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.78fr_1.22fr]">
          <div>
            <p className="text-sm font-medium text-jokko-deep">
              Questions fréquentes
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Besoin d'aide pour choisir ?
            </h2>
            <p className="mt-3 text-sm leading-6 text-ink/75">
              Notre équipe à Dakar vous aide à choisir la formule adaptée à votre boutique ou réseau de points de vente.
            </p>
            <Link
              to="/contact?subject=Question%20sur%20les%20formules%20Jokko%20Business"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-jokko-deep hover:underline"
            >
              <MessageCircle size={16} />
              Contacter l'équipe
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="divide-y divide-ink/10 border-y border-ink/10">
            {questions.map((item) => (
              <details key={item.question} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-ink marker:hidden [&::-webkit-details-marker]:hidden">
                  <span>{item.question}</span>
                  <Plus
                    size={18}
                    strokeWidth={1.75}
                    className="shrink-0 text-ink/70 transition-transform duration-200 group-open:rotate-45 group-open:text-ink"
                  />
                </summary>
                <p className="mt-3 text-sm leading-6 text-ink/75">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
