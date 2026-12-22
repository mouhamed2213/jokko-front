import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { getOwners } from "../../services";
import type { OwnersResponse } from "../../types/owner";

const planBadge: Record<string, string> = {
  FREE: "bg-slate-100 text-slate-700",
  BASIC: "bg-emerald-50 text-jokko-deep",
  PRO: "bg-jokko/15 text-jokko-deep",
  PREMIUM: "bg-amber-100 text-amber-900",
};

const planNames: Record<string, string> = {
  FREE: "Gratuit",
  BASIC: "Starter",
  PRO: "Pro",
  PREMIUM: "Signature",
};

export default function SuperAdminOwners() {
  const [result, setResult] = useState<OwnersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [now] = useState(() => Date.now());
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

  useEffect(() => {
    let active = true;
    getOwners({ page, limit: 15, q: debouncedSearch || undefined })
      .then((res) => {
        if (active) setResult(res);
      })
      .catch(() => {
        if (active) toast.error("Impossible de charger les propriétaires");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, debouncedSearch]);

  const owners = result?.data ?? [];
  const pagination = result?.pagination;

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-600"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par nom, email ou boutique..."
          className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-jokko focus:ring-2 focus:ring-jokko/20"
        />
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          Chargement des propriétaires...
        </div>
      ) : owners.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          Aucun propriétaire trouvé.
        </div>
      ) : (
        <>
          {/* Desktop table (>= 640px) */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white sm:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-app-bg text-xs font-semibold text-slate-600">
                    <th className="py-3 pl-4 pr-3">Propriétaire</th>
                    <th className="px-3 py-3">Téléphone</th>
                    <th className="px-3 py-3">Réseau</th>
                    <th className="px-3 py-3">Plans</th>
                    <th className="px-3 py-3">Prochaine échéance</th>
                    <th className="py-3 pl-3 pr-4">Alertes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {owners.map((o) => {
                    const expiry = o.nextExpiry ? new Date(o.nextExpiry) : null;
                    const expired = !!expiry && expiry.getTime() < now;
                    return (
                      <tr
                        key={o.id}
                        onClick={() => navigate(`/admin/owners/${o.id}`)}
                        className="cursor-pointer transition-colors hover:bg-app-bg/60"
                      >
                        <td className="py-3 pl-4 pr-3">
                          <p className="font-semibold text-slate-900">
                            {o.name}
                          </p>
                          <p className="text-xs text-slate-600">{o.email}</p>
                        </td>
                        <td className="px-3 py-3 tabular-nums text-slate-700">
                          {o.phone ?? "—"}
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-medium text-slate-900">
                            {o.shopsCount} boutique{o.shopsCount > 1 ? "s" : ""}
                          </p>
                          <p className="text-xs text-slate-600">
                            {o.primaryShopName ?? "—"}
                            {o.archivedShops > 0 &&
                              ` · ${o.archivedShops} archivée(s)`}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap gap-1">
                            {o.plans.length === 0 && (
                              <span className="text-slate-600">—</span>
                            )}
                            {o.plans.map((p) => (
                              <span
                                key={p}
                                className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                                  planBadge[p] ?? "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {planNames[p] ?? p}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td
                          className={`px-3 py-3 tabular-nums ${
                            expired
                              ? "font-semibold text-red-700"
                              : "text-slate-700"
                          }`}
                        >
                          {expiry ? expiry.toLocaleDateString("fr-FR") : "—"}
                        </td>
                        <td className="py-3 pl-3 pr-4">
                          {o.expiredShops > 0 ? (
                            <span className="rounded-md bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                              {o.expiredShops} expirée(s)
                            </span>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile stacked cards (< 640px) */}
          <div className="space-y-2.5 sm:hidden">
            {owners.map((o) => {
              const expiry = o.nextExpiry ? new Date(o.nextExpiry) : null;
              const expired = !!expiry && expiry.getTime() < now;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => navigate(`/admin/owners/${o.id}`)}
                  className="block w-full rounded-xl border border-slate-200 bg-white p-3.5 text-left"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {o.name}
                      </p>
                      <p className="truncate text-xs text-slate-600">
                        {o.primaryShopName ?? o.email}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs font-semibold text-slate-900">
                        {o.shopsCount} boutique{o.shopsCount > 1 ? "s" : ""}
                      </p>
                      {o.expiredShops > 0 && (
                        <span className="mt-1 inline-flex rounded-md bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800">
                          {o.expiredShops} expirée(s)
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                    <div className="flex flex-wrap gap-1">
                      {o.plans.map((p) => (
                        <span
                          key={p}
                          className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                            planBadge[p] ?? "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {planNames[p] ?? p}
                        </span>
                      ))}
                    </div>
                    <span
                      className={`tabular-nums ${
                        expired
                          ? "font-semibold text-red-700"
                          : "text-slate-600"
                      }`}
                    >
                      {expiry ? expiry.toLocaleDateString("fr-FR") : "—"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          <span className="tabular-nums">
            Page <strong className="text-slate-900">{pagination.page}</strong> /{" "}
            <strong className="text-slate-900">{pagination.totalPages}</strong>{" "}
            · {pagination.total} propriétaires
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
    </div>
  );
}
