import { useState } from "react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Clock,
  CreditCard,
  MessageCircle,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { SuperAdminSaasAnalytics } from "../api";
import { getCountryConfig } from "../../../utils/uemoaCountries";
import {
  buildTrialOutreachWhatsAppUrl,
  formatDeltaBadge,
  formatFcfaCompact,
} from "../utils/saasAnalyticsHelpers";

interface SaasAnalyticsSectionProps {
  analytics: SuperAdminSaasAnalytics | null;
  loading?: boolean;
}

const fmtFcfa = (value: number) =>
  value.toLocaleString("fr-FR").replace(/\u202f/g, " ");

const planLabels: Record<string, string> = {
  FREE: "Gratuit",
  BASIC: "Starter",
  PRO: "Pro",
  PREMIUM: "Signature",
};

const deltaToneCls = (tone: "positive" | "negative" | "neutral") =>
  tone === "positive"
    ? "bg-emerald-50 text-jokko-deep"
    : tone === "negative"
      ? "bg-red-50 text-red-700"
      : "bg-slate-100 text-slate-600";

const trialUrgencyCls = (daysRemaining: number) =>
  daysRemaining <= 1
    ? "bg-red-100 text-red-800"
    : "bg-amber-100 text-amber-900";

export default function SaasAnalyticsSection({
  analytics,
  loading = false,
}: SaasAnalyticsSectionProps) {
  const [trendMode, setTrendMode] = useState<"volume" | "revenue">("volume");

  if (loading && !analytics) {
    return (
      <div className="grid gap-5 xl:grid-cols-2">
        {[0, 1].map((idx) => (
          <div
            key={idx}
            className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="h-4 w-48 rounded bg-slate-100" />
            <div className="mt-4 space-y-3">
              <div className="h-10 rounded-lg bg-slate-100" />
              <div className="h-10 rounded-lg bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!analytics) return null;

  const { trials, activation, treasury, monthlyTrend, platformActivity } =
    analytics;

  const treasuryDelta = formatDeltaBadge(treasury.monthOverMonthDeltaPct);
  const gmvDelta = formatDeltaBadge(platformActivity.gmvDeltaPct);

  const providerRows = [
    {
      key: "WAVE",
      label: "Wave",
      amount: treasury.byProvider.WAVE,
      barCls: "bg-sky-500",
    },
    {
      key: "ORANGE_MONEY",
      label: "Orange Money",
      amount: treasury.byProvider.ORANGE_MONEY,
      barCls: "bg-orange-500",
    },
    {
      key: "OTHER",
      label: "Autres",
      amount: treasury.byProvider.OTHER,
      barCls: "bg-slate-500",
    },
  ];
  const maxProviderAmount = Math.max(
    ...providerRows.map((row) => row.amount),
    1,
  );

  const totalPaidCycles =
    treasury.byBillingCycle.MONTHLY + treasury.byBillingCycle.ANNUAL;
  const monthlySharePct =
    totalPaidCycles > 0
      ? Math.max(0, 100 - treasury.byBillingCycle.annualSharePct)
      : 0;

  const funnelSteps = [
    {
      label: "Boutiques inscrites",
      count: activation.totalPrimaryShops,
      rate: activation.totalPrimaryShops > 0 ? 100 : 0,
      barCls: "bg-ink",
    },
    {
      label: "Catalogue créé (≥ 1 produit)",
      count: activation.withAtLeastOneProduct,
      rate: activation.productActivationRate,
      barCls: "bg-jokko",
    },
    {
      label: "Activées (≥ 1 vente)",
      count: activation.withAtLeastOneSale,
      rate: activation.saleActivationRate,
      barCls: "bg-jokko-deep",
    },
  ];

  const maxTrendVolume = Math.max(
    ...monthlyTrend.map((point) => Math.max(point.newShops, point.paidConversions)),
    1,
  );
  const maxTrendRevenue = Math.max(
    ...monthlyTrend.map((point) => point.revenueCollected),
    1,
  );

  return (
    <div className="space-y-5">
      {/* 5. Activité globale de la plateforme (GMV) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-jokko-deep">
              <ShoppingBag size={15} />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                Activité globale de la plateforme
              </h2>
              <p className="text-xs text-slate-600">
                Volume réel traité par vos commerçants sur le mois en cours
              </p>
            </div>
          </div>
          <span className="rounded-md bg-app-bg px-2.5 py-1 text-xs font-medium text-slate-700">
            Hors ventes annulées
          </span>
        </div>

        <dl className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200/80 bg-app-bg/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-xs font-medium text-slate-600">
                Volume traité (GMV)
              </dt>
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums ${deltaToneCls(gmvDelta.tone)}`}
              >
                {gmvDelta.label}
              </span>
            </div>
            <dd className="mt-2 text-xl font-semibold tabular-nums tracking-tight text-slate-900 sm:text-2xl">
              {fmtFcfa(platformActivity.gmvThisMonth)}{" "}
              <span className="text-xs font-medium text-slate-600">FCFA</span>
            </dd>
            <p className="mt-1 text-xs text-slate-600">
              Mois précédent : {fmtFcfa(platformActivity.gmvPreviousMonth)} FCFA
            </p>
          </div>

          <div className="rounded-lg border border-slate-200/80 bg-app-bg/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-xs font-medium text-slate-600">
                Ventes ce mois
              </dt>
              <TrendingUp size={14} className="text-jokko-deep" />
            </div>
            <dd className="mt-2 text-xl font-semibold tabular-nums tracking-tight text-slate-900 sm:text-2xl">
              {platformActivity.salesCountThisMonth.toLocaleString("fr-FR")}
            </dd>
            <p className="mt-1 text-xs text-slate-600">
              Mois précédent :{" "}
              {platformActivity.salesCountPreviousMonth.toLocaleString("fr-FR")}{" "}
              vente(s)
            </p>
          </div>

          <div className="rounded-lg border border-slate-200/80 bg-app-bg/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-xs font-medium text-slate-600">
                Utilisateurs actifs
              </dt>
              <span
                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                  platformActivity.onlineNowUsersCount > 0
                    ? "bg-emerald-50 text-jokko-deep"
                    : "bg-slate-100 text-slate-600"
                }`}
                title="Utilisateurs ayant interagi dans les 5 dernières minutes"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    platformActivity.onlineNowUsersCount > 0
                      ? "bg-jokko"
                      : "bg-slate-400"
                  }`}
                />
                {platformActivity.onlineNowUsersCount} en ligne
              </span>
            </div>
            <dd className="mt-2 flex items-baseline gap-2 text-xl font-semibold tabular-nums tracking-tight text-slate-900 sm:text-2xl">
              <span>{platformActivity.wauUsersCount.toLocaleString("fr-FR")}</span>
              <span className="text-xs font-medium text-slate-500">
                actifs 7j / {platformActivity.activeUsersCount.toLocaleString("fr-FR")} comptes
              </span>
            </dd>
            <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs tabular-nums text-slate-600">
              <span>
                24h : <strong className="font-semibold text-slate-800">{platformActivity.dauUsersCount}</strong>
              </span>
              <span>
                7j : <strong className="font-semibold text-slate-800">{platformActivity.wauUsersCount}</strong>
              </span>
              <span>
                30j : <strong className="font-semibold text-slate-800">{platformActivity.mauUsersCount}</strong>
              </span>
            </p>
          </div>
        </dl>
      </section>

      {/* 1. Essais expirant bientôt (J-3) & Conversion + 2. Activation & Santé (7j) */}
      <div className="grid gap-5 xl:grid-cols-2">
        {/* Card 1 */}
        <section className="flex flex-col rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                <Clock size={15} />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                  Essais expirant bientôt (J-3)
                </h2>
                <p className="text-xs text-slate-600">
                  {trials.expiringSoonCount} à relancer sur{" "}
                  {trials.activeTrialsCount} essai(s) actif(s)
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3 py-1.5 text-right">
              <p className="text-[11px] font-medium text-jokko-deep">
                Conversion Essai → Payant
              </p>
              <p className="text-sm font-semibold tabular-nums text-slate-900">
                {trials.conversionRate.toLocaleString("fr-FR")} %{" "}
                <span className="text-xs font-normal text-slate-600">
                  ({trials.convertedShopsCount}/{trials.eligibleShopsCount})
                </span>
              </p>
            </div>
          </div>

          {trials.expiringSoonShops.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-app-bg/40 px-4 py-8 text-center mt-4">
              <p className="text-sm font-semibold text-slate-800">
                Aucun essai n'expire dans les 3 prochains jours
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {trials.activeTrialsCount > 0
                  ? `${trials.activeTrialsCount} boutique(s) actuellement en période d'essai de 14 jours.`
                  : "Aucune boutique en période d'essai actuellement."}
              </p>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {trials.expiringSoonShops.map((shop) => {
                const country = getCountryConfig(shop.countryCode);
                const whatsappUrl = buildTrialOutreachWhatsAppUrl({
                  phone: shop.phone,
                  countryCode: shop.countryCode,
                  ownerName: shop.ownerName,
                  shopName: shop.shopName,
                  daysRemaining: shop.daysRemaining,
                  salesCount: shop.salesCount,
                });
                const isHotLead = shop.salesCount > 0;

                return (
                  <li
                    key={shop.shopId}
                    className="flex flex-col gap-2.5 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          to={`/admin/shops/${shop.shopId}`}
                          className="truncate text-sm font-semibold text-slate-900 hover:text-jokko-deep hover:underline"
                        >
                          {country.flag} {shop.shopName}
                        </Link>
                        <span
                          className={`inline-flex rounded px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${trialUrgencyCls(shop.daysRemaining)}`}
                        >
                          {shop.daysRemaining <= 0
                            ? "Aujourd'hui"
                            : `J-${shop.daysRemaining}`}
                        </span>
                        <span className="inline-flex rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                          {planLabels[shop.planCode] ?? shop.planName}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-600">
                        {shop.ownerName} ·{" "}
                        <span
                          className={
                            isHotLead
                              ? "font-semibold text-jokko-deep"
                              : "font-medium text-amber-800"
                          }
                        >
                          {shop.salesCount} vente(s)
                        </span>{" "}
                        · {shop.productsCount} produit(s)
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-jokko px-2.5 text-xs font-semibold text-white transition-colors hover:bg-jokko-deep"
                      >
                        <MessageCircle size={13} />
                        Relancer
                      </a>
                      <Link
                        to={`/admin/shops/${shop.shopId}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-jokko/40 hover:text-jokko-deep"
                      >
                        Fiche
                        <ArrowRight size={12} />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Card 2 */}
        <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                  <Activity size={15} />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                    Activation & Boutiques actives
                  </h2>
                  <p className="text-xs text-slate-600">
                    Usage réel sur les 7 derniers jours et entonnoir de démarrage
                  </p>
                </div>
              </div>
              <Link
                to="/admin/shops"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-app-bg px-3 text-xs font-semibold text-slate-800 transition-colors hover:border-jokko/40 hover:bg-jokko/10 hover:text-jokko-deep"
              >
                Boutiques
                <ArrowRight size={12} />
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-200/80 bg-app-bg/50 p-3.5">
                <p className="text-xs font-medium text-slate-600">
                  Actives (7 derniers jours)
                </p>
                <p className="mt-1.5 text-2xl font-semibold tabular-nums text-slate-900">
                  {activation.activeLast7DaysCount}
                  <span className="ml-1.5 text-sm font-normal text-slate-500">
                    / {activation.totalPrimaryShops}
                  </span>
                </p>
                <p className="mt-1 text-xs font-medium text-jokko-deep">
                  {activation.activeLast7DaysRate.toLocaleString("fr-FR")} % de la
                  base active
                </p>
              </div>

              <div className="rounded-lg border border-slate-200/80 bg-app-bg/50 p-3.5">
                <p className="text-xs font-medium text-slate-600">
                  Boutiques dormantes
                </p>
                <p
                  className={`mt-1.5 text-2xl font-semibold tabular-nums ${
                    activation.dormantShopsCount > 0
                      ? "text-amber-800"
                      : "text-slate-900"
                  }`}
                >
                  {activation.dormantShopsCount}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  0 vente après 3 jours d'inscription
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <p className="mb-3 text-xs font-semibold text-slate-700">
              Entonnoir d'activation (boutiques principales)
            </p>
            <ul className="space-y-3">
              {funnelSteps.map((step) => (
                <li key={step.label}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="truncate font-medium text-slate-800">
                      {step.label}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-slate-900">
                      {step.count}{" "}
                      <span className="text-xs font-normal text-slate-500">
                        ({step.rate.toLocaleString("fr-FR")} %)
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${step.barCls}`}
                      style={{
                        width: `${Math.max(step.rate, step.count > 0 ? 4 : 0)}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* 3. Trésorerie encaissée & Facturation + 4. Évolution sur 6 mois */}
      <div className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
        {/* Card 3 */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-jokko-deep">
                <Wallet size={15} />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                  Trésorerie encaissée & Facturation
                </h2>
                <p className="text-xs text-slate-600">
                  Paiements abonnements confirmés ce mois-ci
                </p>
              </div>
            </div>
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${deltaToneCls(treasuryDelta.tone)}`}
            >
              {treasuryDelta.label} vs mois dernier
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200/80 bg-app-bg/50 p-3.5">
              <p className="text-xs font-medium text-slate-600">
                Encaissé ce mois
              </p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums tracking-tight text-slate-900 sm:text-2xl">
                {fmtFcfa(treasury.collectedThisMonth)}{" "}
                <span className="text-xs font-medium text-slate-600">FCFA</span>
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {treasury.paymentsCountThisMonth} paiement(s) · Mois dernier :{" "}
                {fmtFcfa(treasury.collectedPreviousMonth)} F
              </p>
            </div>

            <div className="rounded-lg border border-slate-200/80 bg-app-bg/50 p-3.5">
              <p className="text-xs font-medium text-slate-600">
                ARR annualisé (MRR × 12)
              </p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums tracking-tight text-slate-900 sm:text-2xl">
                {fmtFcfa(treasury.arr)}{" "}
                <span className="text-xs font-medium text-slate-600">FCFA</span>
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Basé sur un MRR de {fmtFcfa(treasury.mrr)} FCFA
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-5 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <div>
              <p className="mb-2.5 text-xs font-semibold text-slate-700">
                Encaissements par moyen (ce mois)
              </p>
              <ul className="space-y-2.5">
                {providerRows.map((row) => (
                  <li key={row.key}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-700">
                        {row.label}
                      </span>
                      <span className="font-semibold tabular-nums text-slate-900">
                        {fmtFcfa(row.amount)} F
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${row.barCls}`}
                        style={{
                          width: `${
                            row.amount > 0
                              ? Math.max((row.amount / maxProviderAmount) * 100, 5)
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col justify-between">
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Répartition Mensuel / Annuel
                  </p>
                  <CreditCard size={14} className="text-slate-500" />
                </div>

                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 flex">
                  {totalPaidCycles > 0 ? (
                    <>
                      <div
                        className="h-full bg-jokko"
                        style={{ width: `${monthlySharePct}%` }}
                        title={`Mensuel : ${treasury.byBillingCycle.MONTHLY}`}
                      />
                      <div
                        className="h-full bg-ink"
                        style={{
                          width: `${treasury.byBillingCycle.annualSharePct}%`,
                        }}
                        title={`Annuel : ${treasury.byBillingCycle.ANNUAL}`}
                      />
                    </>
                  ) : null}
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                      <span className="h-2 w-2 rounded-full bg-jokko" />
                      Mensuel
                    </span>
                    <span className="font-semibold tabular-nums text-slate-900">
                      {treasury.byBillingCycle.MONTHLY} boutique(s)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                      <span className="h-2 w-2 rounded-full bg-ink" />
                      Annuel
                    </span>
                    <span className="font-semibold tabular-nums text-slate-900">
                      {treasury.byBillingCycle.ANNUAL} boutique(s){" "}
                      <span className="font-normal text-slate-500">
                        ({treasury.byBillingCycle.annualSharePct.toLocaleString("fr-FR")} %)
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              <p className="mt-3 text-[11px] text-slate-500">
                Calculé sur les abonnements payants actifs uniquement.
              </p>
            </div>
          </div>
        </section>

        {/* Card 4 */}
        <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                  <BarChart3 size={15} />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                    Évolution sur 6 mois
                  </h2>
                  <p className="text-xs text-slate-600">
                    {trendMode === "volume"
                      ? "Nouvelles boutiques et paiements confirmés"
                      : "Trésorerie abonnements encaissée (FCFA)"}
                  </p>
                </div>
              </div>

              <div className="inline-flex rounded-lg border border-slate-200 bg-app-bg p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setTrendMode("volume")}
                  className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                    trendMode === "volume"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Volume
                </button>
                <button
                  type="button"
                  onClick={() => setTrendMode("revenue")}
                  className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                    trendMode === "revenue"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  FCFA
                </button>
              </div>
            </div>

            {trendMode === "volume" ? (
              <div className="mt-4">
                <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-ink" />
                    Inscriptions
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-jokko" />
                    Paiements confirmés
                  </span>
                </div>

                <div className="grid grid-cols-6 gap-2 pt-2">
                  {monthlyTrend.map((point) => {
                    const shopsHeight =
                      point.newShops > 0
                        ? Math.max((point.newShops / maxTrendVolume) * 100, 10)
                        : 0;
                    const paidHeight =
                      point.paidConversions > 0
                        ? Math.max(
                            (point.paidConversions / maxTrendVolume) * 100,
                            10,
                          )
                        : 0;

                    return (
                      <div
                        key={point.monthKey}
                        className="flex flex-col items-center"
                      >
                        <div className="flex h-36 w-full items-end justify-center gap-1 rounded-lg bg-app-bg/60 px-1.5 pb-1.5 pt-4">
                          <div className="flex h-full flex-1 flex-col items-center justify-end">
                            {point.newShops > 0 && (
                              <span className="mb-1 text-[10px] font-semibold tabular-nums text-slate-700">
                                {point.newShops}
                              </span>
                            )}
                            <div
                              className="w-full max-w-[18px] rounded-t bg-ink transition-all"
                              style={{ height: `${shopsHeight}%` }}
                              title={`${point.label} : ${point.newShops} inscription(s)`}
                            />
                          </div>
                          <div className="flex h-full flex-1 flex-col items-center justify-end">
                            {point.paidConversions > 0 && (
                              <span className="mb-1 text-[10px] font-semibold tabular-nums text-jokko-deep">
                                {point.paidConversions}
                              </span>
                            )}
                            <div
                              className="w-full max-w-[18px] rounded-t bg-jokko transition-all"
                              style={{ height: `${paidHeight}%` }}
                              title={`${point.label} : ${point.paidConversions} paiement(s)`}
                            />
                          </div>
                        </div>
                        <span className="mt-2 text-xs font-medium text-slate-700">
                          {point.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <div className="mb-3 flex items-center gap-2 text-xs text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-xs bg-jokko-deep" />
                  Montant encaissé (FCFA)
                </div>

                <div className="grid grid-cols-6 gap-2 pt-2">
                  {monthlyTrend.map((point) => {
                    const revHeight =
                      point.revenueCollected > 0
                        ? Math.max(
                            (point.revenueCollected / maxTrendRevenue) * 100,
                            10,
                          )
                        : 0;
                    return (
                      <div
                        key={point.monthKey}
                        className="flex flex-col items-center"
                      >
                        <div className="flex h-36 w-full flex-col items-center justify-end rounded-lg bg-app-bg/60 px-1 pb-1.5 pt-4">
                          {point.revenueCollected > 0 && (
                            <span className="mb-1 text-[10px] font-semibold tabular-nums text-jokko-deep">
                              {formatFcfaCompact(point.revenueCollected)}
                            </span>
                          )}
                          <div
                            className="w-full max-w-[28px] rounded-t bg-jokko-deep transition-all"
                            style={{ height: `${revHeight}%` }}
                            title={`${point.label} : ${fmtFcfa(point.revenueCollected)} FCFA`}
                          />
                        </div>
                        <span className="mt-2 text-xs font-medium text-slate-700">
                          {point.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <span>
              Total 6 mois :{" "}
              <strong className="font-semibold tabular-nums text-slate-900">
                {monthlyTrend.reduce((acc, p) => acc + p.newShops, 0)}
              </strong>{" "}
              inscription(s)
            </span>
            <span>
              Encaissé 6 mois :{" "}
              <strong className="font-semibold tabular-nums text-slate-900">
                {fmtFcfa(
                  monthlyTrend.reduce((acc, p) => acc + p.revenueCollected, 0),
                )}{" "}
                FCFA
              </strong>
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
