import {
  AlertTriangle,
  CheckSquare,
  PackageCheck,
  Printer,
  Search,
  ShoppingBag,
  Square,
} from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { formatMoney } from "../../../utils/format";
import type { LowStockSuggestionItem } from "../types";
import {
  getPackagingUnitShortLabel,
  openPrintWindow,
  renderRestockChecklistHtml,
} from "../utils/purchaseOrderPrint";

type LowStockRestockTabProps = {
  shopName: string;
  items: LowStockSuggestionItem[];
  loading: boolean;
  canCreateOrder: boolean;
  onRequestUpgrade: () => void;
  onOrderSelected: (selected: LowStockSuggestionItem[]) => void;
};

export function LowStockRestockTab({
  shopName,
  items,
  loading,
  canCreateOrder,
  onRequestUpgrade,
  onOrderSelected,
}: LowStockRestockTabProps) {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [onlyOutOfStock, setOnlyOutOfStock] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set());

  const filtered = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (onlyOutOfStock && !item.isOutOfStock) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.reference?.toLowerCase().includes(q) ?? false) ||
        (item.barcode?.toLowerCase().includes(q) ?? false) ||
        (item.lastSupplier?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, deferredSearch, onlyOutOfStock]);

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((i) => selectedIds.has(i.productId));

  const toggleItem = (productId: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const toggleAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filtered.forEach((i) => next.delete(i.productId));
      } else {
        filtered.forEach((i) => next.add(i.productId));
      }
      return next;
    });
  };

  const selectedItems = useMemo(
    () => items.filter((i) => selectedIds.has(i.productId)),
    [items, selectedIds],
  );

  const handlePrint = () => {
    const toPrint = selectedItems.length > 0 ? selectedItems : filtered;
    if (toPrint.length === 0) {
      toast.error("Aucun produit à imprimer.");
      return;
    }
    const html = renderRestockChecklistHtml({ shopName, items: toPrint });
    const ok = openPrintWindow(html);
    if (!ok) {
      toast.error(
        "Autorisez les fenêtres pop-up pour imprimer la liste de réapprovisionnement.",
      );
    }
  };

  const handleOrderClick = () => {
    if (!canCreateOrder) {
      onRequestUpgrade();
      return;
    }
    const toOrder = selectedItems.length > 0 ? selectedItems : filtered;
    if (toOrder.length === 0) {
      toast.error("Sélectionnez au moins un produit.");
      return;
    }
    onOrderSelected(toOrder);
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
        Analyse des stocks en cours...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-10 text-center">
        <PackageCheck size={34} className="mx-auto text-jokko" />
        <p className="mt-3 text-base font-semibold text-slate-900">
          Tous vos stocks sont au-dessus de leur seuil d'alerte
        </p>
        <p className="mt-1 text-sm text-slate-600">
          Aucun produit en rupture ou en stock bas pour le moment. Vous pouvez
          tout de même créer un réapprovisionnement manuel depuis l'onglet
          Commandes.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Barre d'actions */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-52 flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrer par produit, référence ou fournisseur..."
              className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/15"
            />
          </div>

          <button
            type="button"
            onClick={() => setOnlyOutOfStock((v) => !v)}
            className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
              onlyOutOfStock
                ? "border-red-300 bg-red-50 text-red-700"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <AlertTriangle size={14} />
            Ruptures uniquement
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-800 transition hover:bg-slate-50"
          >
            <Printer size={15} />
            Imprimer A4{" "}
            {selectedItems.length > 0 ? `(${selectedItems.length})` : ""}
          </button>

          <button
            type="button"
            onClick={handleOrderClick}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-jokko px-4 text-sm font-semibold text-white transition hover:bg-jokko-deep"
          >
            <ShoppingBag size={15} />
            {selectedItems.length > 0
              ? `Commander (${selectedItems.length})`
              : "Commander tout"}
          </button>
        </div>
      </div>

      {/* Tableau desktop */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white sm:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="w-10 py-3 pl-4">
                  <button
                    type="button"
                    onClick={toggleAllFiltered}
                    aria-label="Tout sélectionner"
                    className="text-slate-600 hover:text-jokko"
                  >
                    {allFilteredSelected ? (
                      <CheckSquare size={17} className="text-jokko" />
                    ) : (
                      <Square size={17} />
                    )}
                  </button>
                </th>
                <th className="px-3 py-3">Produit</th>
                <th className="px-3 py-3">Fournisseur habituel</th>
                <th className="px-3 py-3 text-right">Stock / Seuil</th>
                <th className="px-3 py-3 text-right">Qté suggérée</th>
                <th className="py-3 pl-3 pr-4 text-right">Coût estimé</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => {
                const checked = selectedIds.has(item.productId);
                return (
                  <tr
                    key={item.productId}
                    onClick={() => toggleItem(item.productId)}
                    className={`cursor-pointer transition-colors ${
                      checked ? "bg-emerald-50/50" : "hover:bg-slate-50/70"
                    }`}
                  >
                    <td className="py-3 pl-4">
                      {checked ? (
                        <CheckSquare size={17} className="text-jokko" />
                      ) : (
                        <Square size={17} className="text-slate-400" />
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      {(item.reference || item.barcode) && (
                        <p className="text-xs text-slate-500">
                          {[item.reference, item.barcode]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-700">
                      {item.lastSupplier ? item.lastSupplier.name : "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
                          item.isOutOfStock
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {item.quantity} / {item.alertThreshold}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-slate-900">
                      {item.suggestedQuantity}{" "}
                      <span className="text-xs font-normal text-slate-500">
                        {getPackagingUnitShortLabel(item.unitType)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right font-medium tabular-nums text-slate-800">
                      {item.suggestedUnitCost > 0
                        ? formatMoney(
                            item.suggestedUnitCost * item.suggestedQuantity,
                          )
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cartes mobile */}
      <div className="space-y-2.5 sm:hidden">
        {filtered.map((item) => {
          const checked = selectedIds.has(item.productId);
          return (
            <div
              key={item.productId}
              onClick={() => toggleItem(item.productId)}
              className={`cursor-pointer rounded-xl border p-3.5 transition ${
                checked
                  ? "border-jokko bg-emerald-50/50"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  {checked ? (
                    <CheckSquare size={18} className="mt-0.5 shrink-0 text-jokko" />
                  ) : (
                    <Square size={18} className="mt-0.5 shrink-0 text-slate-400" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.lastSupplier
                        ? `Fourn. : ${item.lastSupplier.name}`
                        : "Aucun fournisseur habituel"}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                    item.isOutOfStock
                      ? "bg-red-100 text-red-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {item.quantity} / {item.alertThreshold}
                </span>
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-600">
                <span>
                  Suggéré :{" "}
                  <strong className="text-slate-900">
                    {item.suggestedQuantity}{" "}
                    {getPackagingUnitShortLabel(item.unitType)}
                  </strong>
                </span>
                <span className="font-semibold tabular-nums text-slate-900">
                  {item.suggestedUnitCost > 0
                    ? formatMoney(
                        item.suggestedUnitCost * item.suggestedQuantity,
                      )
                    : "—"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
