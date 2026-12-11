import {
  AlertTriangle,
  ArrowRight,
  Ban,
  BarChart3,
  Boxes,
  CreditCard,
  ShoppingCart,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMethodBreakdown, MethodIcon } from "../features/cash/constants";
import { OnboardingChecklist } from "../features/dashboard/components/OnboardingChecklist";
import { getCurrentCash, getDashboardStats } from "../services/index";
import { useAuth } from "../contexts/AuthContext";
import type { CashRegister, DashboardStats } from "../types/index";
import { formatMoney } from "../utils/format";

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [cashRegister, setCashRegister] = useState<CashRegister | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getDashboardStats(),
      getCurrentCash().catch(() => ({ open: false, cashRegister: null })),
    ])
      .then(([dashData, cashData]) => {
        setStats(dashData);
        setCashRegister(cashData.open ? cashData.cashRegister : null);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (!user) return null;

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        Chargement du tableau de bord...
      </div>
    );
  }

  const isAdmin = user.role === "ADMIN";
  const hasShopLogo = Boolean(localStorage.getItem("shopLogo"));
  const currentMonthCA = stats?.currentMonthSalesAmount ?? 0;
  const hasProfit = isAdmin && stats?.currentMonthGrossProfit !== undefined;
  const netProfit =
    stats?.currentMonthNetProfit ?? stats?.currentMonthGrossProfit ?? 0;
  const grossProfit = stats?.currentMonthGrossProfit ?? 0;

  const clientDebt = stats?.totalClientDebt ?? 0;
  const supplierDebt = stats?.totalSupplierDebt ?? 0;
  const outOfStock = stats?.outOfStockProducts ?? 0;
  const lowStock = stats?.lowStockProducts ?? 0;

  const paymentBreakdown = cashRegister?.transactions?.length
    ? getMethodBreakdown(cashRegister.transactions).filter((m) => m.totalIn > 0)
    : [];
  const totalCashIn = cashRegister?.totalIn ?? 0;

  return (
    <section className="space-y-5">
      {/* Alerte caisse fermée */}
      {!stats?.cashOpen && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              size={18}
              strokeWidth={1.75}
              className="mt-0.5 shrink-0 text-amber-700"
            />
            <p className="text-xs leading-5 sm:text-sm">
              <strong className="font-semibold">Caisse fermée.</strong> Ouvrez
              la caisse journalière avant d'enregistrer vos ventes.
            </p>
          </div>
          <Link
            to="/cash"
            className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-amber-900 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-amber-800"
          >
            Ouvrir la caisse
          </Link>
        </div>
      )}

      {/* Checklist d'onboarding (Admin uniquement, disparaît dès que tout est fait) */}
      {isAdmin && stats && (
        <OnboardingChecklist
          shopId={user.shopId}
          shopName={user.shopName || "votre boutique"}
          stats={stats}
          hasLogo={hasShopLogo}
        />
      )}

      {/* 1. INDICATEURS FINANCIERS VITAUX : CA vs Bénéfice net + Créances & Dettes */}
      <div
        data-tour="dashboard-kpis"
        className={`grid grid-cols-1 gap-3.5 sm:grid-cols-2 ${
          hasProfit ? "xl:grid-cols-4" : "xl:grid-cols-3"
        }`}
      >
        {/* Chiffre d'affaires du mois */}
        <div className="rounded-xl bg-ink p-5 text-white">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sun">
                <BarChart3 size={16} strokeWidth={2} />
              </span>
              <p className="text-xs font-medium text-white/80">
                Chiffre d'affaires du mois
              </p>
            </div>
            <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white/80">
              CA brut
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-semibold tabular-nums tracking-tight sm:text-[26px]">
            {formatMoney(currentMonthCA)}
          </p>
          <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs text-white/75">
            <span>7 derniers jours</span>
            <span className="font-medium tabular-nums text-white">
              {formatMoney(stats?.recentSalesAmount ?? 0)}
            </span>
          </div>
        </div>

        {/* Bénéfice net du mois (Admin) — distinction nette avec le CA */}
        {hasProfit && (
          <div className="rounded-xl border-2 border-jokko/30 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-jokko-deep">
                  <Wallet size={16} strokeWidth={2} />
                </span>
                <p className="text-xs font-semibold text-jokko-deep">
                  Bénéfice net du mois
                </p>
              </div>
              {stats?.currentMonthMarginRate !== null &&
                stats?.currentMonthMarginRate !== undefined && (
                  <span className="rounded bg-jokko/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-jokko-deep">
                    Marge {stats.currentMonthMarginRate}%
                  </span>
                )}
            </div>
            <p
              className={`mt-2.5 text-2xl font-semibold tabular-nums tracking-tight sm:text-[26px] ${
                netProfit < 0 ? "text-red-700" : "text-jokko-deep"
              }`}
            >
              {formatMoney(netProfit)}
            </p>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-600">
              <span>Bénéfice brut</span>
              <span className="font-semibold tabular-nums text-slate-900">
                {formatMoney(grossProfit)}
              </span>
            </div>
          </div>
        )}

        {/* Créances clients */}
        <Link
          to="/clients?filter=debt"
          className="group rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-600">
              Créances clients
            </p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
              <CreditCard size={16} strokeWidth={2} />
            </span>
          </div>
          <p
            className={`mt-2.5 text-2xl font-semibold tabular-nums tracking-tight ${
              clientDebt > 0 ? "text-amber-800" : "text-slate-900"
            }`}
          >
            {formatMoney(clientDebt)}
          </p>
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-600">
            <span>Montants à encaisser</span>
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-app-bg px-2 py-1 font-semibold text-slate-800 transition-colors group-hover:border-jokko/40 group-hover:bg-jokko/10 group-hover:text-jokko-deep">
              Voir
              <ArrowRight size={13} />
            </span>
          </div>
        </Link>

        {/* Dettes fournisseurs */}
        <Link
          to="/suppliers?filter=debt"
          className="group rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-600">
              Dettes fournisseurs
            </p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700">
              <Truck size={16} strokeWidth={2} />
            </span>
          </div>
          <p
            className={`mt-2.5 text-2xl font-semibold tabular-nums tracking-tight ${
              supplierDebt > 0 ? "text-red-700" : "text-slate-900"
            }`}
          >
            {formatMoney(supplierDebt)}
          </p>
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-600">
            <span>Montants à régler</span>
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-app-bg px-2 py-1 font-semibold text-slate-800 transition-colors group-hover:border-jokko/40 group-hover:bg-jokko/10 group-hover:text-jokko-deep">
              Voir
              <ArrowRight size={13} />
            </span>
          </div>
        </Link>
      </div>

      {/* Avertissement prix d'achat manquants */}
      {isAdmin && (stats?.currentMonthItemsWithoutCost ?? 0) > 0 && (
        <p className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          <AlertTriangle size={14} className="shrink-0 text-amber-700" />
          <span>
            {stats?.currentMonthItemsWithoutCost} ligne(s) vendue(s) ce mois-ci
            avaient un prix d'achat à 0 FCFA. Complétez vos prix d'achat dans{" "}
            <Link to="/products" className="font-semibold underline">
              Produits
            </Link>{" "}
            pour un bénéfice net exact.
          </span>
        </p>
      )}

      {/* 2. BLOC CENTRAL : Encaissements du jour (Cash / Wave / OM) + Alertes stock */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Répartition des encaissements du jour */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                Encaissements de la caisse du jour
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Répartition Espèces, Wave, Orange Money et autres moyens
              </p>
            </div>
            <Link
              to="/cash"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-app-bg px-3 text-xs font-semibold text-slate-800 transition-colors hover:border-jokko/40 hover:bg-jokko/10 hover:text-jokko-deep"
            >
              Ouvrir Caisse
              <ArrowRight size={13} />
            </Link>
          </div>

          {!stats?.cashOpen ? (
            <div className="flex flex-col items-start justify-between gap-3 py-6 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-app-subtle text-slate-700">
                  <Wallet size={18} strokeWidth={1.75} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Aucune session de caisse ouverte
                  </p>
                  <p className="text-xs text-slate-600">
                    Les encaissements par moyen de paiement s'afficheront ici dès l'ouverture.
                  </p>
                </div>
              </div>
              <Link
                to="/cash"
                className="inline-flex h-9 items-center rounded-lg bg-jokko px-3.5 text-xs font-semibold text-white hover:bg-jokko-deep"
              >
                Ouvrir la caisse
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg bg-app-bg px-4 py-3">
                <div>
                  <p className="text-xs font-medium text-slate-600">
                    Solde caisse actuel
                  </p>
                  <p className="mt-0.5 text-xl font-semibold tabular-nums text-slate-900">
                    {formatMoney(stats.currentBalance ?? 0)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-slate-600">
                    Total encaissé
                  </p>
                  <p className="mt-0.5 text-base font-semibold tabular-nums text-jokko-deep">
                    {formatMoney(totalCashIn)}
                  </p>
                </div>
              </div>

              {paymentBreakdown.length === 0 ? (
                <p className="py-3 text-sm text-slate-600">
                  Aucun encaissement enregistré sur cette session pour le moment.
                </p>
              ) : (
                <ul className="space-y-3">
                  {paymentBreakdown.map((m) => {
                    const ratio =
                      totalCashIn > 0
                        ? Math.min(100, Math.round((m.totalIn / totalCashIn) * 100))
                        : 0;
                    return (
                      <li key={m.method} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <div className="flex items-center gap-2">
                            <MethodIcon method={m.method} cls="h-5 w-5" />
                            <span className="font-medium text-slate-900">
                              {m.config.name}
                            </span>
                            <span className="text-xs tabular-nums text-slate-600">
                              {ratio}%
                            </span>
                          </div>
                          <span className="font-semibold tabular-nums text-slate-900">
                            {formatMoney(m.net)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-jokko"
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Alertes de stock & Santé catalogue */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                État du stock
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Alertes et valeur d'inventaire
              </p>
            </div>
            <Link
              to="/products"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-app-bg px-3 text-xs font-semibold text-slate-800 transition-colors hover:border-jokko/40 hover:bg-jokko/10 hover:text-jokko-deep"
            >
              Voir produits
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <Link
              to="/products?stockStatus=out_of_stock"
              className={`rounded-lg border p-3.5 transition-colors ${
                outOfStock > 0
                  ? "border-red-200 bg-red-50/70 hover:bg-red-50"
                  : "border-slate-200 bg-app-bg/60 hover:bg-app-bg"
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-red-100 text-red-700">
                  <Ban size={13} />
                </span>
                <span>Ruptures</span>
              </div>
              <p
                className={`mt-2 text-2xl font-semibold tabular-nums ${
                  outOfStock > 0 ? "text-red-700" : "text-slate-900"
                }`}
              >
                {outOfStock}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Produits épuisés
              </p>
            </Link>

            <Link
              to="/products?stockStatus=low_stock"
              className={`rounded-lg border p-3.5 transition-colors ${
                lowStock > 0
                  ? "border-amber-200 bg-amber-50/70 hover:bg-amber-50"
                  : "border-slate-200 bg-app-bg/60 hover:bg-app-bg"
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-100 text-amber-800">
                  <AlertTriangle size={13} />
                </span>
                <span>Stock faible</span>
              </div>
              <p
                className={`mt-2 text-2xl font-semibold tabular-nums ${
                  lowStock > 0 ? "text-amber-800" : "text-slate-900"
                }`}
              >
                {lowStock}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Sous le seuil d'alerte
              </p>
            </Link>
          </div>

          <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-app-bg/40 px-3.5">
            <div className="flex items-center justify-between py-2.5 text-sm">
              <span className="flex items-center gap-2 text-slate-700">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-100 text-jokko-deep">
                  <Boxes size={13} />
                </span>
                Produits actifs
              </span>
              <span className="font-semibold tabular-nums text-slate-900">
                {stats?.totalProducts ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5 text-sm">
              <span className="text-slate-600">Valeur du stock (achat)</span>
              <span className="font-semibold tabular-nums text-slate-900">
                {formatMoney(stats?.stockValue ?? 0)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. TOP 5 PRODUITS + REPÈRES ACTIVITÉ */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Top 5 produits vendus */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
            <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
              Top 5 produits vendus
            </h2>
            <Link
              to="/analytics"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-app-bg px-3 text-xs font-semibold text-slate-800 transition-colors hover:border-jokko/40 hover:bg-jokko/10 hover:text-jokko-deep"
            >
              Voir statistiques
              <ArrowRight size={13} />
            </Link>
          </div>

          {!stats?.topProducts?.length ? (
            <p className="py-6 text-sm text-slate-600">
              Aucune vente enregistrée pour le moment.
            </p>
          ) : (
            <ol className="mt-2 divide-y divide-slate-100">
              {stats.topProducts.map((p, i) => (
                <li
                  key={`${p.productName}-${i}`}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-6 shrink-0 font-mono text-xs font-semibold tabular-nums text-jokko-deep">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="truncate text-sm font-medium text-slate-900">
                      {p.productName}
                    </span>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-700">
                    {p.totalQuantity ?? 0} unité
                    {(p.totalQuantity ?? 0) > 1 ? "s" : ""}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* Repères d'activité cumulés */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="border-b border-slate-100 pb-3.5 text-sm font-semibold text-slate-900 sm:text-base">
            Repères cumulés
          </h2>
          <dl className="mt-2 divide-y divide-slate-100">
            <div className="flex items-center justify-between py-3 text-sm">
              <dt className="flex items-center gap-2.5 text-slate-700">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-100 text-jokko-deep">
                  <TrendingUp size={14} />
                </span>
                Chiffre d'affaires global
              </dt>
              <dd className="font-semibold tabular-nums text-slate-900">
                {formatMoney(stats?.totalSalesAmount ?? 0)}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3 text-sm">
              <dt className="flex items-center gap-2.5 text-slate-700">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-100 text-blue-700">
                  <ShoppingCart size={14} />
                </span>
                Total ventes enregistrées
              </dt>
              <dd className="font-semibold tabular-nums text-slate-900">
                {stats?.totalSales ?? 0}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3 text-sm">
              <dt className="flex items-center gap-2.5 text-slate-700">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-amber-100 text-amber-800">
                  <Users size={14} />
                </span>
                Clients enregistrés
              </dt>
              <dd className="font-semibold tabular-nums text-slate-900">
                {stats?.totalClients ?? 0}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3 text-sm">
              <dt className="flex items-center gap-2.5 text-slate-700">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-100 text-slate-700">
                  <Truck size={14} />
                </span>
                Fournisseurs
              </dt>
              <dd className="font-semibold tabular-nums text-slate-900">
                {stats?.totalSuppliers ?? 0}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
