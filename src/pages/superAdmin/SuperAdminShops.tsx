import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Crown,
  Loader2,
  Package,
  Search,
  ShoppingCart,
  Store,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate, useSearchParams } from "react-router-dom";
import { extendTrialPeriod, getShopsWithPagination } from "../../services";
import { getApiErrorMessage } from "../../utils/apiError";
import {
  BUSINESS_TYPE_OPTIONS,
  getBusinessTypeLabel,
} from "../../utils/businessTypes";
import {
  getCountryConfig,
  UEMOA_COUNTRIES,
} from "../../utils/uemoaCountries";

type ShopRow = {
  id: number;
  name: string;
  ownerName: string;
  countryCode?: string;
  businessType?: string;
  email: string;
  phone: string;
  status: string;
  deletionRequestedAt?: string | null;
  deletionScheduledAt?: string | null;
  deletionReason?: string | null;
  createdAt: string;
  subscription: {
    status: string;
    endDate: string | null;
    gracePeriodEndsAt?: string | null;
    gracePeriodDaysRemaining?: number;
    plan: { code: string; name: string; price: number };
  } | null;
  counts: { users: number; products: number; sales: number };
};

type ShopsResponse = {
  data: ShopRow[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

const planBadge: Record<string, string> = {
  FREE: "bg-slate-100 text-slate-700",
  BASIC: "bg-emerald-50 text-jokko-deep",
  PRO: "bg-jokko/15 text-jokko-deep",
  PREMIUM: "bg-amber-100 text-amber-900",
};

const subStatusBadge: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-jokko-deep",
  TRIAL: "bg-blue-50 text-blue-800",
  GRACE_PERIOD: "bg-amber-100 text-amber-900",
  EXPIRED: "bg-red-100 text-red-800",
  TRIAL_EXPIRED: "bg-red-100 text-red-800",
  SUSPENDED: "bg-slate-100 text-slate-700",
};

const shopStatusBadge = (status: string) =>
  status === "ACTIVE"
    ? "bg-emerald-50 text-jokko-deep"
    : status === "PENDING_DELETION"
      ? "bg-amber-100 text-amber-900"
      : status === "ARCHIVED"
        ? "bg-red-100 text-red-800"
        : "bg-slate-100 text-slate-700";

const shopStatusLabel = (status: string) =>
  status === "ARCHIVED"
    ? "Archivée"
    : status === "PENDING_DELETION"
      ? "Suppression prévue"
      : status === "ACTIVE"
        ? "Active"
        : status === "SUSPENDED"
          ? "Suspendue"
          : status;

export default function SuperAdminShops() {
  const [searchParams] = useSearchParams();
  const [result, setResult] = useState<ShopsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [planFilter, setPlanFilter] = useState("");
  const [businessTypeFilter, setBusinessTypeFilter] = useState(
    () => searchParams.get("businessType") || "",
  );
  const [countryFilter, setCountryFilter] = useState(
    () => searchParams.get("countryCode") || "",
  );
  const [page, setPage] = useState(1);
  const [renewalShop, setRenewalShop] = useState<ShopRow | null>(null);
  const [renewalDays, setRenewalDays] = useState(30);
  const [renewing, setRenewing] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    if (search === debouncedSearch) return;
    const t = setTimeout(() => {
      setLoading(true);
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search, debouncedSearch]);

  const fetchShops = useCallback(() => {
    setLoading(true);
    getShopsWithPagination({
      page,
      limit: 20,
      q: debouncedSearch || undefined,
      status: statusFilter || undefined,
      plan: planFilter || undefined,
      businessType: businessTypeFilter || undefined,
      countryCode: countryFilter || undefined,
    })
      .then(setResult)
      .finally(() => setLoading(false));
  }, [page, debouncedSearch, statusFilter, planFilter, businessTypeFilter, countryFilter]);

  useEffect(() => {
    let active = true;
    getShopsWithPagination({
      page,
      limit: 20,
      q: debouncedSearch || undefined,
      status: statusFilter || undefined,
      plan: planFilter || undefined,
      businessType: businessTypeFilter || undefined,
      countryCode: countryFilter || undefined,
    })
      .then((res) => {
        if (active) setResult(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, debouncedSearch, statusFilter, planFilter, businessTypeFilter, countryFilter]);

  const shops = result?.data ?? [];
  const pagination = result?.pagination;

  const handleRenewal = async () => {
    if (!renewalShop || !Number.isInteger(renewalDays) || renewalDays <= 0) {
      toast.error("Le nombre de jours doit être supérieur à 0");
      return;
    }

    setRenewing(true);
    try {
      await extendTrialPeriod(renewalShop.id, renewalDays);
      toast.success("Abonnement prolongé de " + renewalDays + " jour(s)");
      setRenewalShop(null);
      setRenewalDays(30);
      fetchShops();
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(
          error,
          "Erreur lors du prolongement de l'abonnement",
        ),
      );
    } finally {
      setRenewing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filtres */}
      <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-600"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, email ou propriétaire..."
            className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-jokko focus:ring-2 focus:ring-jokko/20"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:flex xl:items-center">
          <select
            value={countryFilter}
            onChange={(e) => {
              setLoading(true);
              setCountryFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filtrer par pays"
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-medium text-slate-800 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20 xl:w-40"
          >
            <option value="">Tous les pays</option>
            {UEMOA_COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.flag} {c.name}
              </option>
            ))}
          </select>

          <select
            value={businessTypeFilter}
            onChange={(e) => {
              setLoading(true);
              setBusinessTypeFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filtrer par secteur"
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-medium text-slate-800 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20 xl:w-44"
          >
            <option value="">Tous les secteurs</option>
            {BUSINESS_TYPE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.shortLabel}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setLoading(true);
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filtrer par statut"
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-medium text-slate-800 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20 xl:w-44"
          >
            <option value="">Tous les statuts</option>
            <option value="ACTIVE">Actif</option>
            <option value="SUSPENDED">Suspendu</option>
            <option value="ARCHIVED">Archivée</option>
            <option value="PENDING_DELETION">Suppression prévue</option>
          </select>

          <select
            value={planFilter}
            onChange={(e) => {
              setLoading(true);
              setPlanFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filtrer par forfait"
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-medium text-slate-800 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20 xl:w-40"
          >
            <option value="">Tous les plans</option>
            <option value="FREE">Gratuit</option>
            <option value="BASIC">Starter</option>
            <option value="PRO">Pro</option>
            <option value="PREMIUM">Signature</option>
          </select>
        </div>
      </div>

      <p className="text-xs font-medium tabular-nums text-slate-600">
        {pagination
          ? `${pagination.total} boutique(s) au total`
          : "Chargement..."}
      </p>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          Chargement des boutiques...
        </div>
      ) : shops.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          Aucune boutique trouvée.
        </div>
      ) : (
        <>
          {/* Tableau desktop/tablette (>= 640px) */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white sm:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-app-bg text-xs font-semibold text-slate-600">
                    <th className="py-3 pl-4 pr-3">Boutique</th>
                    <th className="hidden px-3 py-3 md:table-cell">Contact</th>
                    <th className="px-3 py-3">Statut</th>
                    <th className="px-3 py-3">Abonnement</th>
                    <th className="hidden px-3 py-3 lg:table-cell">Fin</th>
                    <th className="hidden px-3 py-3 xl:table-cell">Activité</th>
                    <th className="py-3 pl-3 pr-4 text-right">Prolongement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shops.map((shop) => (
                    <tr
                      key={shop.id}
                      onClick={() => navigate(`/admin/shops/${shop.id}`)}
                      className="cursor-pointer transition-colors hover:bg-app-bg/60"
                    >
                      <td className="py-3 pl-4 pr-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-jokko-deep">
                            <Store size={15} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">
                              {shop.name}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-xs text-slate-600">
                                {shop.ownerName}
                              </p>
                              <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                                {getCountryConfig(shop.countryCode).flag}{" "}
                                {getCountryConfig(shop.countryCode).code === "OTHER"
                                  ? "Autre"
                                  : getCountryConfig(shop.countryCode).code}
                              </span>
                              <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                {getBusinessTypeLabel(shop.businessType, true)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="hidden px-3 py-3 md:table-cell">
                        <p className="max-w-48 truncate text-slate-700">
                          {shop.email}
                        </p>
                        <p className="text-xs tabular-nums text-slate-600">
                          {shop.phone}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-3 py-3">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${shopStatusBadge(shop.status)}`}
                        >
                          {shopStatusLabel(shop.status)}
                        </span>
                        {shop.status === "PENDING_DELETION" &&
                          shop.deletionScheduledAt && (
                            <p className="mt-1 text-[11px] font-medium tabular-nums text-amber-800">
                              Purge le{" "}
                              {new Date(
                                shop.deletionScheduledAt,
                              ).toLocaleDateString("fr-FR")}
                            </p>
                          )}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3">
                        {shop.subscription ? (
                          <div className="flex flex-col gap-1">
                            <span
                              className={`inline-flex w-fit items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${
                                planBadge[shop.subscription.plan.code] ??
                                "bg-slate-100 text-slate-700"
                              }`}
                            >
                              <Crown size={11} />
                              {shop.subscription.plan.name}
                            </span>
                            <span
                              className={`inline-flex w-fit rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
                                subStatusBadge[shop.subscription.status] ??
                                "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {shop.subscription.status === "GRACE_PERIOD"
                                ? "Période de grâce"
                                : shop.subscription.status}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500">—</span>
                        )}
                      </td>

                      <td className="hidden whitespace-nowrap px-3 py-3 text-xs tabular-nums text-slate-700 lg:table-cell">
                        {shop.subscription?.endDate
                          ? new Date(
                              shop.subscription.endDate,
                            ).toLocaleDateString("fr-FR")
                          : "—"}
                      </td>

                      <td className="hidden whitespace-nowrap px-3 py-3 xl:table-cell">
                        <div className="flex items-center gap-3 text-xs tabular-nums text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Users size={12} /> {shop.counts.users}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Package size={12} /> {shop.counts.products}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <ShoppingCart size={12} /> {shop.counts.sales}
                          </span>
                        </div>
                      </td>

                      <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right">
                        <button
                          type="button"
                          disabled={
                            !shop.subscription?.endDate ||
                            shop.subscription.plan.code === "FREE"
                          }
                          onClick={(event) => {
                            event.stopPropagation();
                            setRenewalShop(shop);
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-jokko/30 bg-emerald-50 px-3 text-xs font-semibold text-jokko-deep transition-colors hover:bg-jokko/15 disabled:cursor-not-allowed disabled:opacity-40"
                          title={
                            !shop.subscription?.endDate ||
                            shop.subscription.plan.code === "FREE"
                              ? "Cette boutique ne peut pas être prolongée"
                              : "Prolonger l'abonnement"
                          }
                        >
                          <CalendarPlus size={13} />
                          Prolonger
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cartes compactes mobile (< 640px) */}
          <div className="space-y-2.5 sm:hidden">
            {shops.map((shop) => (
              <article
                key={shop.id}
                onClick={() => navigate(`/admin/shops/${shop.id}`)}
                className="cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {shop.name}
                    </p>
                    <p className="truncate text-xs text-slate-600">
                      {shop.ownerName} ·{" "}
                      <span>{getCountryConfig(shop.countryCode).flag}</span>{" "}
                      <span className="font-medium text-slate-700">
                        {getBusinessTypeLabel(shop.businessType, true)}
                      </span>
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${shopStatusBadge(shop.status)}`}
                  >
                    {shopStatusLabel(shop.status)}
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {shop.subscription ? (
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                          planBadge[shop.subscription.plan.code] ??
                          "bg-slate-100 text-slate-700"
                        }`}
                      >
                        <Crown size={11} />
                        {shop.subscription.plan.name}
                      </span>
                    ) : (
                      <span className="text-slate-600">Sans abonnement</span>
                    )}
                    <span className="tabular-nums text-slate-500">
                      · {shop.counts.products} prod. · {shop.counts.sales} v.
                    </span>
                  </div>
                  {shop.subscription?.endDate &&
                    shop.subscription.plan.code !== "FREE" && (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setRenewalShop(shop);
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-jokko/30 bg-emerald-50 px-2.5 text-xs font-semibold text-jokko-deep hover:bg-jokko/15"
                      >
                        <CalendarPlus size={12} />
                        Prolonger
                      </button>
                    )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          <span className="tabular-nums">
            Page <strong className="text-slate-900">{pagination.page}</strong>{" "}
            sur{" "}
            <strong className="text-slate-900">{pagination.totalPages}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                setLoading(true);
                setPage((p) => Math.max(1, p - 1));
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Page précédente"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => {
                setLoading(true);
                setPage((p) => Math.min(pagination.totalPages, p + 1));
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Page suivante"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {renewalShop && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[1px]"
          onClick={() => !renewing && setRenewalShop(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-slate-900">
              Prolonger l'abonnement
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Boutique :{" "}
              <span className="font-semibold text-slate-900">
                {renewalShop.name}
              </span>
            </p>
            <label className="mb-1.5 mt-4 block text-xs font-medium text-slate-700">
              Nombre de jours
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={renewalDays}
              onChange={(event) => setRenewalDays(Number(event.target.value))}
              className="h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20"
            />
            <p className="mt-2 text-xs tabular-nums text-slate-600">
              Fin actuelle :{" "}
              {renewalShop.subscription?.endDate
                ? new Date(renewalShop.subscription.endDate).toLocaleDateString(
                    "fr-FR",
                  )
                : "—"}
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                disabled={renewing}
                onClick={() => setRenewalShop(null)}
                className="h-11 flex-1 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={
                  renewing || !Number.isInteger(renewalDays) || renewalDays <= 0
                }
                onClick={handleRenewal}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-jokko text-sm font-semibold text-white hover:bg-jokko-deep disabled:cursor-not-allowed disabled:opacity-50"
              >
                {renewing && <Loader2 size={14} className="animate-spin" />}
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
