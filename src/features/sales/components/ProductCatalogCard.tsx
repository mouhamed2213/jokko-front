import { Plus } from "lucide-react";
import type { PackagingUnit, Product } from "../../../types/index";
import { formatStockDisplay, unitLabel } from "../../../utils/packaging";

interface ProductCatalogCardProps {
  product: Product;
  inCartCount: number;
  onAdd: (product: Product) => void;
}

export function ProductCatalogCard({
  product: p,
  inCartCount,
  onAdd,
}: ProductCatalogCardProps) {
  const productUnit: PackagingUnit = p.unitType || "PIECE";
  const unitsPerPack = p.unitsPerPack || 1;
  const isPack = productUnit !== "PIECE";
  const isLowStock = p.quantity > 0 && p.quantity <= p.alertThreshold;

  const unitBadgeLabel =
    productUnit === "CARTON"
      ? `Carton · ${unitsPerPack}`
      : productUnit === "DOZEN"
        ? "Douzaine · 12"
        : "Pièce";

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl border bg-white transition-colors duration-150 ${
        inCartCount > 0
          ? "border-jokko ring-1 ring-jokko/20"
          : "border-slate-200 hover:border-slate-300"
      }`}
    >
      <div className="relative flex h-28 w-full shrink-0 items-center justify-center bg-app-subtle p-2 sm:h-32">
        {p.imageUrl ? (
          <img
            src={p.imageUrl}
            alt={p.name}
            loading="lazy"
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="text-2xl font-semibold text-slate-500">
            {p.name.charAt(0).toUpperCase()}
          </span>
        )}

        <span className="absolute left-2 top-2 rounded-md border border-slate-200/80 bg-white/95 px-2 py-0.5 text-[11px] font-medium text-slate-700">
          {unitBadgeLabel}
        </span>

        {inCartCount > 0 && (
          <span className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-md bg-jokko px-1.5 text-xs font-semibold tabular-nums text-white">
            {inCartCount}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
        <div className="space-y-1">
          <p
            className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900"
            title={p.name}
          >
            {p.name}
          </p>

          {isPack && p.packSalePrice ? (
            <div className="pt-0.5">
              <p className="text-base font-semibold leading-tight tabular-nums text-jokko-deep">
                {p.packSalePrice.toLocaleString("fr-FR")} F{" "}
                <span className="text-xs font-medium text-slate-600">
                  / {unitLabel(productUnit)}
                </span>
              </p>
              <p className="text-xs tabular-nums text-slate-600">
                {p.salePrice.toLocaleString("fr-FR")} F / pièce
              </p>
            </div>
          ) : (
            <p className="pt-0.5 text-base font-semibold leading-tight tabular-nums text-jokko-deep">
              {p.salePrice.toLocaleString("fr-FR")} F{" "}
              <span className="text-xs font-medium text-slate-600">
                / pièce
              </span>
            </p>
          )}
        </div>

        <div className="space-y-2 border-t border-slate-100 pt-2">
          <p
            className={`truncate text-xs font-medium tabular-nums ${
              isLowStock ? "text-amber-700" : "text-slate-600"
            }`}
            title={formatStockDisplay(p.quantity, productUnit, unitsPerPack)}
          >
            Stock :{" "}
            <span className="font-semibold">
              {formatStockDisplay(p.quantity, productUnit, unitsPerPack)}
            </span>
          </p>

          <button
            type="button"
            onClick={() => onAdd(p)}
            className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-jokko px-3 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-jokko-deep active:scale-[0.98]"
          >
            <Plus size={14} strokeWidth={2} />
            Ajouter
          </button>
        </div>
      </div>
    </div>
  );
}
