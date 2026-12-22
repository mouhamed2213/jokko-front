import type React from "react";
import { isAdmin } from "../../../types/auth";
import { formatDateTime, formatMoney } from "../../../utils/format";
import {
  type AnalyticsSectionId,
  cashCategoryLabels,
  columnLabels,
  readableStatus,
} from "../constants";

export function Kpi({
  title,
  value,
  icon,
}: {
  title: string;
  value: string | number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-600">{title}</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
            {value}
          </p>
        </div>
        <div className="shrink-0 rounded-xl bg-emerald-50 p-2 text-emerald-700">
          {icon}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-600">
      {message}
    </div>
  );
}

export function Pagination({
  pagination,
  onPageChange,
}: {
  pagination?: { page: number; totalPages: number; total: number };
  onPageChange: (page: number) => void;
}) {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
      <span className="tabular-nums">{pagination.total} résultat(s)</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
          className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Précédent
        </button>
        <span className="tabular-nums">
          Page {pagination.page} / {pagination.totalPages}
        </span>
        <button
          type="button"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
          className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Suivant
        </button>
      </div>
    </div>
  );
}

export function AnalyticsFilters({
  section,
  filters,
  onChange,
}: {
  section: AnalyticsSectionId;
  filters: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  const select = (
    key: string,
    label: string,
    options: Array<[string, string]>,
  ) => (
    <label key={key} className="w-full text-xs font-medium text-slate-600 sm:w-auto">
      {label}
      <select
        value={filters[key] ?? ""}
        onChange={(event) => onChange(key, event.target.value)}
        className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 sm:w-auto"
      >
        <option value="">Tous</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );

  const controls =
    section === "products"
      ? [
          select("status", "Statut", [
            ["NEW", "Nouveau"],
            ["FAST", "Rotation rapide"],
            ["SLOW", "Rotation lente"],
            ["REGULAR", "Rotation normale"],
            ["DORMANT", "Dormant"],
          ]),
          select("stockStatus", "État du stock", [
            ["IN_STOCK", "En stock"],
            ["LOW_STOCK", "Stock faible"],
            ["OUT_OF_STOCK", "Rupture"],
          ]),
          ...(isAdmin()
            ? [
                select("costSource", "Coût", [
                  ["HISTORICAL", "Historique"],
                  ["ESTIMATED", "Estimé"],
                ]),
              ]
            : []),
        ]
      : section === "stock"
        ? [
            select("status", "Statut", [
              ["NEW", "Nouveau"],
              ["FAST", "Rotation rapide"],
              ["SLOW", "Rotation lente"],
              ["REGULAR", "Rotation normale"],
              ["DORMANT", "Dormant"],
            ]),
            select("stockStatus", "État du stock", [
              ["IN_STOCK", "En stock"],
              ["LOW_STOCK", "Stock faible"],
              ["OUT_OF_STOCK", "Rupture"],
            ]),
          ]
        : section === "customers"
          ? [
              select("status", "Statut client", [
                ["NEW", "Nouveau"],
                ["ACTIVE", "Actif"],
                ["INACTIVE", "Inactif"],
              ]),
              select("recurrent", "Fidélité", [
                ["true", "Récurrent"],
                ["false", "Non récurrent"],
              ]),
            ]
          : section === "cash"
            ? [
                select("type", "Flux", [
                  ["IN", "Entrées"],
                  ["OUT", "Sorties"],
                ]),
                select("category", "Catégorie", [
                  ["SALE_PAYMENT", "Paiement vente"],
                  ["SUPPLIER_DEPOSIT", "Acompte fournisseur"],
                  ["SUPPLIER_PAYMENT", "Paiement fournisseur"],
                  ["PAYMENT_REVERSAL", "Annulation"],
                ]),
              ]
            : section === "insights"
              ? [
                  select("severity", "Sévérité", [
                    ["POSITIVE", "Positive"],
                    ["INFO", "Information"],
                    ["WARNING", "Alerte"],
                  ]),
                  select("type", "Type", [
                    ["REVENUE_GROWTH", "Hausse du CA"],
                    ["REVENUE_DECLINE", "Baisse du CA"],
                    ["OUT_OF_STOCK", "Rupture"],
                    ["LOW_STOCK", "Stock faible"],
                    ["DORMANT_PRODUCTS", "Produits dormants"],
                    ["SALES_CONCENTRATION", "Concentration"],
                    ["RECEIVABLES", "Créances"],
                  ]),
                ]
              : [];

  if (!controls.length) return null;
  return (
    <div className="grid grid-cols-1 gap-3 rounded-2xl bg-slate-50 p-4 sm:flex sm:flex-wrap sm:items-end">
      {controls}
    </div>
  );
}

export function CashTable({
  rows,
  onNavigate,
}: {
  rows: Array<{
    createdAt: string;
    type: string;
    paymentMethod: string;
    amount: number;
    label: string;
    reference?: string | null;
    category?: string;
    target?: { path: string; reference: string | null } | null;
  }>;
  onNavigate: (path: string) => void;
}) {
  if (!rows.length) {
    return (
      <EmptyState message="Aucun mouvement de trésorerie pour cette période." />
    );
  }
  return (
    <>
      {/* Cartes empilées mobile (< 640px) */}
      <div className="space-y-2.5 sm:hidden">
        {rows.map((row, index) => (
          <div
            key={`m-${row.createdAt}-${row.reference ?? index}`}
            className="rounded-2xl bg-white p-4 shadow-sm space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                {row.target ? (
                  <button
                    type="button"
                    onClick={() => onNavigate(row.target!.path)}
                    className="text-left text-sm font-semibold text-emerald-700 hover:underline"
                  >
                    {row.label}
                  </button>
                ) : (
                  <p className="text-sm font-semibold text-slate-900">
                    {row.label}
                  </p>
                )}
                <p className="mt-0.5 text-xs text-slate-600">
                  {formatDateTime(row.createdAt)}
                </p>
              </div>
              <p className="shrink-0 text-sm font-bold tabular-nums text-slate-900">
                {formatMoney(row.amount)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                {cashCategoryLabels[row.category ?? "OTHER"] ??
                  "Autre mouvement"}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                {readableStatus(row.type)}
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-800">
                {readableStatus(row.paymentMethod)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Tableau desktop (>= 640px) */}
      <div className="hidden overflow-x-auto rounded-2xl bg-white shadow-sm sm:block">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-100 text-xs uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Nature</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Mode de paiement</th>
              <th className="px-4 py-3 text-right">Montant</th>
              <th className="px-4 py-3">Détail</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={`${row.createdAt}-${row.reference ?? index}`}
                className="border-b border-slate-50 last:border-0"
              >
                <td className="px-4 py-3 text-slate-700">
                  {formatDateTime(row.createdAt)}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {cashCategoryLabels[row.category ?? "OTHER"] ??
                    "Autre mouvement"}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {readableStatus(row.type)}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {readableStatus(row.paymentMethod)}
                </td>
                <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-700">
                  {formatMoney(row.amount)}
                </td>
                <td className="px-4 py-3">
                  {row.target ? (
                    <button
                      type="button"
                      onClick={() => onNavigate(row.target!.path)}
                      className="text-left text-emerald-700 hover:underline"
                    >
                      {row.label}
                    </button>
                  ) : (
                    <span className="text-slate-700">{row.label}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function EntityTable<T extends object = Record<string, unknown>>({
  rows,
  columns,
  money = [],
}: {
  rows: T[];
  columns: string[];
  money?: string[];
}) {
  if (!rows.length) {
    return <EmptyState message="Aucune donnée disponible pour cette période." />;
  }
  const formatCell = (row: T, column: string) => {
    const value = (row as Record<string, unknown>)[column];
    return money.includes(column)
      ? formatMoney(Number(value ?? 0))
      : column === "marginRate"
        ? value === null || value === undefined
          ? "—"
          : `${String(value)}%`
        : column.toLowerCase().includes("date")
          ? formatDateTime(value)
          : column === "status" ||
              column === "type" ||
              column === "severity"
            ? readableStatus(value)
            : String(value ?? "—");
  };

  const getRowKey = (row: T, index: number) => {
    const record = row as Record<string, unknown>;
    return String(
      record.id ?? record.productId ?? record.customerId ?? index,
    );
  };

  const [primaryCol, ...secondaryCols] = columns;

  return (
    <>
      {/* Cartes empilées mobile (< 640px) */}
      <div className="space-y-2.5 sm:hidden">
        {rows.map((row, index) => (
          <div
            key={`m-${getRowKey(row, index)}`}
            className="rounded-2xl bg-white p-4 shadow-sm space-y-2"
          >
            {primaryCol && (
              <p className="text-sm font-semibold text-slate-900">
                {formatCell(row, primaryCol)}
              </p>
            )}
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-slate-100 pt-2 text-xs">
              {secondaryCols.map((column) => (
                <div key={column} className="min-w-0">
                  <p className="truncate text-slate-600">
                    {columnLabels[column] ?? column}
                  </p>
                  <p className="truncate font-semibold tabular-nums text-slate-900">
                    {formatCell(row, column)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Tableau desktop (>= 640px) */}
      <div className="hidden overflow-x-auto rounded-2xl bg-white shadow-sm sm:block">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-100 text-xs uppercase text-slate-600">
            <tr>
              {columns.map((column) => (
                <th
                  key={column}
                  className={`px-4 py-3 ${money.includes(column) ? "text-right" : ""}`}
                >
                  {columnLabels[column] ?? column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={getRowKey(row, index)}
                className="border-b border-slate-50 last:border-0"
              >
                {columns.map((column) => (
                  <td
                    key={column}
                    className={`px-4 py-3 text-slate-700 ${
                      money.includes(column)
                        ? "text-right font-medium tabular-nums"
                        : ""
                    }`}
                  >
                    {formatCell(row, column)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
