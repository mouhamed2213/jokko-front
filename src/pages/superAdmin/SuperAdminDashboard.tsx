import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Clock,
  CreditCard,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  getPlatformStats,
  getSubscriptionOverviewStats,
  getSuperAdminSaasAnalytics,
  type SubscriptionOverviewStats,
  type SuperAdminSaasAnalytics,
} from "../../services";
import SaasAnalyticsSection from "../../features/super-admin/components/SaasAnalyticsSection";
import { getBusinessTypeLabel } from "../../utils/businessTypes";
import { getCountryConfig } from "../../utils/uemoaCountries";

interface PlatformStats {
  totalShops: number;
  shopsByStatus: Record<string, number>;
  shopsByBusinessType?: Record<string, number>;
  shopsByCountry?: Record<string, number>;
  subscriptionsByStatus: Record<string, number>;
  subscriptionsByPlan: Record<string, number>;
  mrr: number;
  recentShops: {
    id: number;
    name: string;
    countryCode?: string;
    businessType?: string;
    email: string;
    createdAt: string;
    status: string;
  }[];
  recentSubscriptions: {
    id: number;
    shopId: number;
    status: string;
    startDate: string;
    endDate: string | null;
    plan: { code: string; name: string; price: number };
    shop: { id: number; name: string; email: string };
  }[];
}

const planLabels: Record<string, string> = {
  FREE: "Gratuit",
  BASIC: "Starter",
  PRO: "Pro",
  PREMIUM: "Signature",
};

const planColors: Record<string, string> = {
  FREE: "bg-slate-400",
  BASIC: "bg-jokko",
  PRO: "bg-jokko-deep",
  PREMIUM: "bg-amber-500",
};

const subscriptionStatusLabels: Record<string, string> = {
  ACTIVE: "Actif",
  TRIAL: "Essai",
  GRACE_PERIOD: "Période de grâce",
  EXPIRED: "Expiré",
  TRIAL_EXPIRED: "Essai terminé",
  SUSPENDED: "Suspendu",
  ARCHIVED: "Archivée",
  PENDING_DELETION: "Suppression prévue",
};

const statusTone = (status: string) =>
  status === "TRIAL"
    ? "bg-blue-50 text-blue-800"
    : status === "GRACE_PERIOD" || status === "PENDING_DELETION"
      ? "bg-amber-100 text-amber-900"
      : status === "EXPIRED" || status === "TRIAL_EXPIRED" || status === "ARCHIVED"
        ? "bg-red-100 text-red-800"
        : status === "SUSPENDED"
          ? "bg-slate-100 text-slate-700"
          : "bg-emerald-50 text-jokko-deep";

const fmtFcfa = (value: number) =>
  value.toLocaleString("fr-FR").replace(/\u202f/g, " ");

export default function SuperAdminDashboard() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [subscriptionOverview, setSubscriptionOverview] =
    useState<SubscriptionOverviewStats | null>(null);
  const [saasAnalytics, setSaasAnalytics] =
    useState<SuperAdminSaasAnalytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [sevenDaysAgoTs] = useState(() => Date.now() - 7 * 24 * 60 * 60 * 1000);

  useEffect(() => {
    getPlatformStats()
      .then(setStats)
      .catch(() => setStats(null));
    getSubscriptionOverviewStats()
      .then(setSubscriptionOverview)
      .catch(() => setSubscriptionOverview(null));
    getSuperAdminSaasAnalytics()
      .then(setSaasAnalytics)
      .catch(() => setSaasAnalytics(null))
      .finally(() => setAnalyticsLoading(false));
  }, []);

  if (!stats) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
        Chargement des statistiques...
      </div>
    );
  }

  const totalShops = stats.totalShops;
  const subscriptionsByPlan =
    subscriptionOverview?.subscriptionsByPlan ?? stats.subscriptionsByPlan;
  const freeCount = subscriptionsByPlan.FREE ?? 0;
  const billingShops = Object.values(subscriptionsByPlan).reduce(
    (total, count) => total + count,
    0,
  );
  const payingShops =
    subscriptionOverview?.activePaidCount ??
    Math.max(0, billingShops - freeCount);
  const mrr = subscriptionOverview?.mrr ?? stats.mrr;
  const arpu = payingShops > 0 ? Math.round(mrr / payingShops) : 0;
  const trialCount =
    subscriptionOverview?.subscriptionsByStatus.TRIAL ??
    stats.subscriptionsByStatus.TRIAL ??
    0;
  const activeCount =
    subscriptionOverview?.subscriptionsByStatus.ACTIVE ??
    stats.subscriptionsByStatus.ACTIVE ??
    0;
  const gracePeriodCount =
    subscriptionOverview?.gracePeriodCount ??
    stats.subscriptionsByStatus.GRACE_PERIOD ??
    0;
  const expiredCount = subscriptionOverview?.expiredCount ?? 0;
  const pendingPaymentsCount =
    subscriptionOverview?.pendingSubscriptionPayments ?? 0;
  const trialShare =
    billingShops > 0 ? Math.round((trialCount / billingShops) * 100) : 0;

  const newThisWeek = stats.recentShops.filter(
    (s) => new Date(s.createdAt).getTime() >= sevenDaysAgoTs,
  ).length;

  const recentSubscriptions =
    subscriptionOverview?.recentSubscriptions ?? stats.recentSubscriptions;
  const planEntries = Object.entries(subscriptionsByPlan);
  const maxPlanCount = Math.max(...planEntries.map(([, c]) => c), 1);

  const sectorEntries = Object.entries(stats.shopsByBusinessType ?? {}).sort(
    ([, a], [, b]) => b - a,
  );
  const maxSectorCount = Math.max(...sectorEntries.map(([, c]) => c), 1);

  const countryEntries = Object.entries(stats.shopsByCountry ?? {}).sort(
    ([, a], [, b]) => b - a,
  );
  const maxCountryCount = Math.max(...countryEntries.map(([, c]) => c), 1);

  const todo = [
    {
      label: "Paiements en attente",
      hint: "Demandes de renouvellement à confirmer",
      count: pendingPaymentsCount,
      icon: CreditCard,
      iconCls: "bg-amber-100 text-amber-800",
    },
    {
      label: "En période de grâce",
      hint: `Délai configuré : ${subscriptionOverview?.gracePeriodDays ?? 5} jour(s)`,
      count: gracePeriodCount,
      icon: Clock,
      iconCls: "bg-blue-100 text-blue-700",
    },
    {
      label: "Abonnements expirés",
      hint: "Passés au forfait gratuit",
      count: expiredCount,
      icon: AlertTriangle,
      iconCls: "bg-red-100 text-red-700",
    },
  ];

  const figures = [
    {
      label: "Boutiques",
      value: String(totalShops),
      hint: `+${newThisWeek} cette semaine`,
      icon: Building2,
      iconCls: "bg-emerald-100 text-jokko-deep",
    },
    {
      label: "Abonnements actifs",
      value: String(activeCount),
      hint: `${payingShops} boutique(s) payante(s)`,
      icon: CreditCard,
      iconCls: "bg-blue-100 text-blue-700",
    },
    {
      label: "En essai",
      value: String(trialCount),
      hint: `${trialShare} % de la base`,
      icon: Clock,
      iconCls: "bg-amber-100 text-amber-800",
    },
    {
      label: "ARPU moyen",
      value: `${fmtFcfa(arpu)} FCFA`,
      hint: "Par boutique payante",
      icon: TrendingUp,
      iconCls: "bg-slate-100 text-slate-700",
    },
  ];

  return (
    <div className="space-y-5">
      {/* MRR + À traiter */}
      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <section className="flex flex-col justify-between rounded-xl bg-ink p-6 text-white">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-sun">
                <Wallet size={16} strokeWidth={2} />
              </span>
              <p className="text-xs font-medium text-white/80">
                Revenu mensuel récurrent (MRR)
              </p>
            </div>
            <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white/80">
              Plateforme
            </span>
          </div>

          <p className="mt-5 text-3xl font-semibold tabular-nums tracking-tight sm:text-5xl">
            {fmtFcfa(mrr)}{" "}
            <span className="text-lg font-medium text-white/75 sm:text-2xl">
              FCFA
            </span>
          </p>

          <p className="mt-4 border-t border-white/10 pt-3.5 text-xs leading-5 text-white/75 sm:text-sm">
            {payingShops > 0
              ? `Porté par ${payingShops} boutique(s) payante(s), soit ${fmtFcfa(arpu)} FCFA en moyenne par boutique.`
              : "Aucune boutique payante active pour le moment."}
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
              À traiter
            </h2>
            <Link
              to="/admin/subscriptions"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-app-bg px-3 text-xs font-semibold text-slate-800 transition-colors hover:border-jokko/40 hover:bg-jokko/10 hover:text-jokko-deep"
            >
              Abonnements
              <ArrowRight size={13} />
            </Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {todo.map(({ label, hint, count, icon: Icon, iconCls }) => (
              <li key={label}>
                <Link
                  to="/admin/subscriptions"
                  className="group flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconCls}`}
                    >
                      <Icon size={15} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-jokko-deep">
                        {label}
                      </p>
                      <p className="truncate text-xs text-slate-600">{hint}</p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-xl font-semibold tabular-nums ${
                      count > 0 ? "text-slate-900" : "text-slate-500"
                    }`}
                  >
                    {count}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Chiffres clés */}
      <dl className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {figures.map(({ label, value, hint, icon: Icon, iconCls }) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <dt className="text-xs font-medium text-slate-600">{label}</dt>
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${iconCls}`}
              >
                <Icon size={14} />
              </span>
            </div>
            <dd className="mt-2.5 text-xl font-semibold tabular-nums tracking-tight text-slate-900 sm:text-2xl">
              {value}
            </dd>
            <p className="mt-1 text-xs text-slate-600">{hint}</p>
          </div>
        ))}
      </dl>

      {/* Analytics SaaS avancés (GMV, Essais J-3, Activation, Trésorerie, Évolution 6 mois) */}
      <SaasAnalyticsSection
        analytics={saasAnalytics}
        loading={analyticsLoading}
      />

      {/* Répartitions : Formules + Pays + Secteurs d'activité */}
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="border-b border-slate-100 pb-3 text-sm font-semibold text-slate-900 sm:text-base">
            Répartition par formule
          </h2>
          <ul className="mt-4 space-y-3.5">
            {planEntries.map(([plan, count]) => (
              <li key={plan}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">
                    {planLabels[plan] ?? plan}
                  </span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {count}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${planColors[plan] ?? "bg-slate-500"}`}
                    style={{
                      width: `${Math.max((count / maxPlanCount) * 100, count > 0 ? 4 : 0)}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
              Inscriptions par pays
            </h2>
            <span className="text-xs font-medium tabular-nums text-slate-500">
              {countryEntries.length} pays
            </span>
          </div>
          {countryEntries.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              Aucune donnée géographique disponible.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {countryEntries.map(([code, count]) => {
                const country = getCountryConfig(code);
                const share =
                  totalShops > 0 ? Math.round((count / totalShops) * 100) : 0;
                return (
                  <li key={code}>
                    <Link
                      to={`/admin/shops?countryCode=${encodeURIComponent(code)}`}
                      className="group block"
                    >
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="truncate font-medium text-slate-800 group-hover:text-jokko-deep">
                          {country.flag} {country.name}
                        </span>
                        <span className="shrink-0 pl-2 font-semibold tabular-nums text-slate-900">
                          {count}{" "}
                          <span className="text-xs font-normal text-slate-500">
                            ({share}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-ink/80 transition-all group-hover:bg-jokko-deep"
                          style={{
                            width: `${Math.max((count / maxCountryCount) * 100, count > 0 ? 4 : 0)}%`,
                          }}
                        />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
              Répartition par secteur d'activité
            </h2>
            <span className="text-xs font-medium tabular-nums text-slate-500">
              {totalShops} boutique(s)
            </span>
          </div>
          {sectorEntries.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              Aucune donnée sectorielle disponible.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {sectorEntries.map(([code, count]) => {
                const share =
                  totalShops > 0 ? Math.round((count / totalShops) * 100) : 0;
                return (
                  <li key={code}>
                    <Link
                      to={`/admin/shops?businessType=${encodeURIComponent(code)}`}
                      className="group block"
                    >
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="truncate font-medium text-slate-800 group-hover:text-jokko-deep">
                          {getBusinessTypeLabel(code)}
                        </span>
                        <span className="shrink-0 pl-2 font-semibold tabular-nums text-slate-900">
                          {count}{" "}
                          <span className="text-xs font-normal text-slate-500">
                            ({share}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-jokko transition-all group-hover:bg-jokko-deep"
                          style={{
                            width: `${Math.max((count / maxSectorCount) * 100, count > 0 ? 4 : 0)}%`,
                          }}
                        />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Nouvelles boutiques */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                Nouvelles boutiques
              </h2>
              <p className="text-xs text-slate-600">
                {stats.recentShops.length} récente(s)
              </p>
            </div>
            <Link
              to="/admin/shops"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-app-bg px-3 text-xs font-semibold text-slate-800 transition-colors hover:border-jokko/40 hover:bg-jokko/10 hover:text-jokko-deep"
            >
              Toutes
              <ArrowRight size={13} />
            </Link>
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="pb-2.5 pr-3">Boutique</th>
                  <th className="pb-2.5 pr-3">Pays</th>
                  <th className="pb-2.5 pr-3">Secteur</th>
                  <th className="pb-2.5 pr-3">E-mail</th>
                  <th className="pb-2.5 pr-3">Statut</th>
                  <th className="pb-2.5 text-right">Créée le</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.recentShops.slice(0, 6).map((shop) => (
                  <tr key={shop.id} className="hover:bg-app-bg/60">
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">
                      <Link
                        to={`/admin/shops/${shop.id}`}
                        className="hover:text-jokko-deep hover:underline"
                      >
                        {shop.name}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap text-xs font-medium text-slate-700">
                      {getCountryConfig(shop.countryCode).flag}{" "}
                      {getCountryConfig(shop.countryCode).name}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        {getBusinessTypeLabel(shop.businessType, true)}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">{shop.email}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${statusTone(shop.status)}`}
                      >
                        {subscriptionStatusLabels[shop.status] ?? shop.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right text-xs tabular-nums text-slate-600">
                      {new Date(shop.createdAt).toLocaleDateString("fr-FR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked cards */}
          <div className="space-y-2 sm:hidden">
            {stats.recentShops.slice(0, 6).map((shop) => (
              <Link
                key={shop.id}
                to={`/admin/shops/${shop.id}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {shop.name}
                  </p>
                  <p className="truncate text-xs text-slate-600">
                    {getBusinessTypeLabel(shop.businessType, true)} · {shop.email}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <span
                    className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${statusTone(shop.status)}`}
                  >
                    {subscriptionStatusLabels[shop.status] ?? shop.status}
                  </span>
                  <p className="mt-1 text-[11px] tabular-nums text-slate-600">
                    {new Date(shop.createdAt).toLocaleDateString("fr-FR")}
                  </p>
                </div>
              </Link>
            ))}
          </div>
      </section>

      {/* Abonnements récents */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
              Abonnements récents
            </h2>
            <p className="text-xs text-slate-600">
              Du plus récent au plus ancien
            </p>
          </div>
          <Link
            to="/admin/subscriptions"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-app-bg px-3 text-xs font-semibold text-slate-800 transition-colors hover:border-jokko/40 hover:bg-jokko/10 hover:text-jokko-deep"
          >
            Voir tout
            <ArrowRight size={13} />
          </Link>
        </div>

        {/* Desktop */}
        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="pb-2.5 pr-3">Boutique</th>
                <th className="pb-2.5 pr-3">Formule</th>
                <th className="pb-2.5 pr-3">Statut</th>
                <th className="pb-2.5 pr-3 text-right">Prix</th>
                <th className="pb-2.5 text-right">Fin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentSubscriptions.slice(0, 8).map((sub) => (
                <tr key={sub.id} className="hover:bg-app-bg/60">
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">
                    <Link
                      to={`/admin/shops/${sub.shop.id}`}
                      className="hover:text-jokko-deep hover:underline"
                    >
                      {sub.shop.name}
                    </Link>
                  </td>
                  <td className="py-2.5 pr-3 text-slate-700">
                    {sub.plan.name}
                  </td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${statusTone(sub.status)}`}
                    >
                      {subscriptionStatusLabels[sub.status] ?? sub.status}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-right font-medium tabular-nums text-slate-900">
                    {fmtFcfa(sub.plan.price)} FCFA
                  </td>
                  <td className="py-2.5 text-right text-xs tabular-nums text-slate-600">
                    {sub.endDate
                      ? new Date(sub.endDate).toLocaleDateString("fr-FR")
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile */}
        <div className="space-y-2 sm:hidden">
          {recentSubscriptions.slice(0, 8).map((sub) => (
            <Link
              key={sub.id}
              to={`/admin/shops/${sub.shop.id}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {sub.shop.name}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {sub.plan.name} · Fin{" "}
                  {sub.endDate
                    ? new Date(sub.endDate).toLocaleDateString("fr-FR")
                    : "—"}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold tabular-nums text-slate-900">
                  {fmtFcfa(sub.plan.price)} F
                </p>
                <span
                  className={`mt-1 inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${statusTone(sub.status)}`}
                >
                  {subscriptionStatusLabels[sub.status] ?? sub.status}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
