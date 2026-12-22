import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, Search } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import {
  getSuperAdminSubscriptions,
  type SuperAdminSubscriptionsResponse,
} from "../../services";
import { getApiErrorMessage } from "../../utils/apiError";

const statusLabels: Record<string, string> = {
  ACTIVE: "Actif",
  TRIAL: "Essai",
  GRACE_PERIOD: "Période de grâce",
  EXPIRED: "Expiré",
  TRIAL_EXPIRED: "Essai terminé",
  SUSPENDED: "Suspendu",
};

const statusClasses: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-jokko-deep",
  TRIAL: "bg-blue-50 text-blue-800",
  GRACE_PERIOD: "bg-amber-100 text-amber-900",
  EXPIRED: "bg-red-100 text-red-800",
  TRIAL_EXPIRED: "bg-red-100 text-red-800",
  SUSPENDED: "bg-slate-100 text-slate-700",
};

const formatDate = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const formatDateTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const fmtFcfa = (value: number) =>
  value.toLocaleString("fr-FR").replace(/\u202f/g, " ");

export default function SuperAdminSubscriptions() {
  const navigate = useNavigate();
  const [result, setResult] = useState<SuperAdminSubscriptionsResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [plan, setPlan] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (search === debouncedSearch) return;
    const timer = setTimeout(() => {
      setLoading(true);
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search, debouncedSearch]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getSuperAdminSubscriptions({
        page,
        limit: 20,
        q: debouncedSearch || undefined,
        status: status || undefined,
        plan: plan || undefined,
      });
      setResult(data);
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "Impossible de charger les abonnements."),
      );
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, plan]);

  useEffect(() => {
    let active = true;
    getSuperAdminSubscriptions({
      page,
      limit: 20,
      q: debouncedSearch || undefined,
      status: status || undefined,
      plan: plan || undefined,
    })
      .then((data) => {
        if (active) setResult(data);
      })
      .catch((error: unknown) => {
        if (active) {
          toast.error(
            getApiErrorMessage(error, "Impossible de charger les abonnements."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, debouncedSearch, status, plan]);

  const rows = result?.data ?? [];
  const pagination = result?.pagination;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-slate-600 sm:text-sm">
          Suivi des abonnements facturables des boutiques principales. Les
          boutiques secondaires héritent du forfait principal.
        </p>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 sm:w-auto"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Actualiser
        </button>
      </div>

      {/* Filtres */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[minmax(200px,1fr)_180px_160px]">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-600"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Boutique, propriétaire, email..."
            className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-jokko focus:ring-2 focus:ring-jokko/20"
          />
        </div>
        <select
          value={status}
          onChange={(event) => {
            setLoading(true);
            setStatus(event.target.value);
            setPage(1);
          }}
          aria-label="Filtrer par statut"
          className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20"
        >
          <option value="">Tous les statuts</option>
          <option value="ACTIVE">Actif</option>
          <option value="TRIAL">Essai</option>
          <option value="GRACE_PERIOD">Période de grâce</option>
          <option value="EXPIRED">Expiré</option>
          <option value="TRIAL_EXPIRED">Essai terminé</option>
          <option value="SUSPENDED">Suspendu</option>
        </select>
        <select
          value={plan}
          onChange={(event) => {
            setLoading(true);
            setPlan(event.target.value);
            setPage(1);
          }}
          aria-label="Filtrer par forfait"
          className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20"
        >
          <option value="">Tous les forfaits</option>
          <option value="FREE">Gratuit</option>
          <option value="BASIC">Starter</option>
          <option value="PRO">Pro</option>
          <option value="PREMIUM">Signature</option>
        </select>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          Chargement des abonnements...
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          Aucun abonnement trouvé.
        </div>
      ) : (
        <>
          {/* Desktop table (>= 640px) */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white sm:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-app-bg text-xs font-semibold text-slate-600">
                    <th className="py-3 pl-4 pr-3">Boutique / propriétaire</th>
                    <th className="px-3 py-3">Forfait</th>
                    <th className="px-3 py-3">Statut</th>
                    <th className="hidden px-3 py-3 lg:table-cell">Début</th>
                    <th className="px-3 py-3">Expiration</th>
                    <th className="hidden px-3 py-3 xl:table-cell">
                      Fin de grâce
                    </th>
                    <th className="hidden px-3 py-3 md:table-cell">
                      Dernier paiement
                    </th>
                    <th className="py-3 pl-3 pr-4 text-right">Détail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => (
                    <tr key={row.id} className="hover:bg-app-bg/60">
                      <td className="py-3 pl-4 pr-3">
                        <p className="font-semibold text-slate-900">
                          {row.shop.name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {row.owner.name} · {row.owner.email}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <div className="flex items-center gap-1.5">
                          <p className="font-semibold text-slate-900">
                            {row.plan.name}
                          </p>
                          {row.plan.code !== "FREE" && (
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                                row.billingCycle === "ANNUAL"
                                  ? "bg-emerald-50 text-jokko-deep"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {row.billingCycle === "ANNUAL"
                                ? "Annuel"
                                : "Mensuel"}
                            </span>
                          )}
                        </div>
                        <p className="text-xs tabular-nums text-slate-600">
                          {fmtFcfa(
                            row.billingCycle === "ANNUAL"
                              ? row.plan.price * 10
                              : row.plan.price,
                          )}{" "}
                          {row.plan.price === 0
                            ? "FCFA"
                            : row.billingCycle === "ANNUAL"
                              ? "FCFA/an"
                              : "FCFA/mois"}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
                            statusClasses[row.status] ??
                            "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {statusLabels[row.status] ?? row.status}
                        </span>
                        {row.status === "GRACE_PERIOD" && (
                          <p className="mt-1 text-xs font-medium text-amber-900">
                            {row.gracePeriodDaysRemaining} jour(s) restant(s)
                          </p>
                        )}
                      </td>
                      <td className="hidden whitespace-nowrap px-3 py-3 text-xs tabular-nums text-slate-600 lg:table-cell">
                        {formatDate(row.startDate)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs tabular-nums text-slate-700">
                        {formatDate(row.endDate)}
                      </td>
                      <td className="hidden whitespace-nowrap px-3 py-3 text-xs tabular-nums text-slate-600 xl:table-cell">
                        {row.gracePeriodEndsAt
                          ? formatDateTime(row.gracePeriodEndsAt)
                          : "—"}
                      </td>
                      <td className="hidden px-3 py-3 md:table-cell">
                        {row.latestPayment ? (
                          <>
                            <p className="text-xs font-semibold tabular-nums text-slate-900">
                              {fmtFcfa(row.latestPayment.amount)} FCFA ·{" "}
                              {row.latestPayment.provider}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-600">
                              {row.latestPayment.status} ·{" "}
                              {formatDate(
                                row.latestPayment.paidAt ??
                                  row.latestPayment.createdAt,
                              )}
                            </p>
                          </>
                        ) : (
                          <span className="text-xs text-slate-600">
                            Aucun paiement
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/shops/${row.shopId}`)}
                          className="h-8 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors hover:border-jokko/40 hover:bg-jokko/10 hover:text-jokko-deep"
                        >
                          Voir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile stacked cards (< 640px) */}
          <div className="space-y-2.5 sm:hidden">
            {rows.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => navigate(`/admin/shops/${row.shopId}`)}
                className="block w-full rounded-xl border border-slate-200 bg-white p-3.5 text-left"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {row.shop.name}
                    </p>
                    <p className="truncate text-xs text-slate-600">
                      {row.owner.name}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold tabular-nums text-slate-900">
                      {fmtFcfa(
                        row.billingCycle === "ANNUAL"
                          ? row.plan.price * 10
                          : row.plan.price,
                      )}{" "}
                      F
                    </p>
                    <span
                      className={`mt-1 inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        statusClasses[row.status] ??
                        "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {statusLabels[row.status] ?? row.status}
                    </span>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-600">
                  <span className="font-medium text-slate-800">
                    {row.plan.name}
                    {row.plan.code !== "FREE"
                      ? ` · ${row.billingCycle === "ANNUAL" ? "Annuel" : "Mensuel"}`
                      : ""}
                  </span>
                  <span className="tabular-nums">
                    Fin {formatDate(row.endDate)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          <span className="tabular-nums">
            {pagination.total} abonnement(s) · Page{" "}
            <strong className="text-slate-900">{pagination.page}</strong> /{" "}
            <strong className="text-slate-900">
              {Math.max(1, pagination.totalPages)}
            </strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination || page <= 1 || loading}
              onClick={() => {
                setLoading(true);
                setPage((value) => Math.max(1, value - 1));
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 text-slate-700 disabled:opacity-40"
              aria-label="Page précédente"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              disabled={!pagination || page >= pagination.totalPages || loading}
              onClick={() => {
                setLoading(true);
                setPage((value) => value + 1);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 text-slate-700 disabled:opacity-40"
              aria-label="Page suivante"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
