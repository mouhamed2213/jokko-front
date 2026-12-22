import { Check, Minus, Plus, X } from "lucide-react";
import { useState } from "react";
import { getSuggestedPrice } from "../../products/api";
import type { PackagingUnit, Product } from "../../../types/index";
import { formatMoney } from "../../../utils/format";
import {
  computeUnitPrice,
  formatStockDisplay,
  unitLabel,
  type PriceTier,
} from "../../../utils/packaging";

interface AddToCartModalProps {
  product: Product;
  admin: boolean;
  onConfirm: (
    product: Product,
    unit: PackagingUnit,
    qty: number,
    price: number,
  ) => void;
  onClose: () => void;
}

export function AddToCartModal({
  product,
  admin,
  onConfirm,
  onClose,
}: AddToCartModalProps) {
  const productUnit: PackagingUnit = product.unitType || "PIECE";
  const unitsPerPack = product.unitsPerPack || 1;
  const defaultUnit: PackagingUnit =
    productUnit !== "PIECE" && product.quantity >= unitsPerPack
      ? productUnit
      : "PIECE";
  const initial = computeUnitPrice(product, 1, defaultUnit);

  const [modalUnit, setModalUnit] = useState<PackagingUnit>(defaultUnit);
  const [modalQty, setModalQty] = useState(1);
  const [modalPrice, setModalPrice] = useState(initial.price);
  const [modalTier, setModalTier] = useState<PriceTier>(initial.tier);
  const [modalSuggestion, setModalSuggestion] = useState(
    defaultUnit === "PIECE"
      ? "Tarif Détail (à la pièce)"
      : `Tarif standard par ${unitLabel(defaultUnit)}`,
  );

  const maxQty = Math.max(
    1,
    Math.floor(
      product.quantity /
        (modalUnit === "PIECE" ? 1 : product.unitsPerPack || 1),
    ),
  );

  const updatePriceSuggestion = (
    tier: PriceTier,
    tiers: {
      detail?: { price: number; label: string };
      semiWholesale: { price: number; minQty: number; label: string } | null;
      wholesale: { price: number; minQty: number; label: string } | null;
    },
    unit: PackagingUnit,
  ) => {
    const label = unitLabel(unit, true);
    if (tier === "wholesale" && tiers.wholesale) {
      setModalSuggestion(
        `Palier Gros appliqué (≥ ${tiers.wholesale.minQty} ${label})`,
      );
    } else if (tier === "semiWholesale" && tiers.semiWholesale) {
      setModalSuggestion(
        `Palier Demi-gros appliqué (≥ ${tiers.semiWholesale.minQty} ${label})`,
      );
    } else {
      setModalSuggestion(
        unit === "PIECE"
          ? "Tarif Détail (à la pièce)"
          : `Tarif standard par ${unitLabel(unit)}`,
      );
    }
  };

  const refreshModalPrice = async (qty: number, unit: PackagingUnit) => {
    if (qty <= 0) return;
    const local = computeUnitPrice(product, qty, unit);
    setModalPrice(local.price);
    setModalTier(local.tier);
    if (
      unit === (product.unitType || "PIECE") &&
      (product.semiWholesalePrice || product.wholesalePrice)
    ) {
      try {
        const suggestion = await getSuggestedPrice(product.id, qty, unit);
        setModalPrice(suggestion.suggestedPrice);
        setModalTier(suggestion.tier);
        updatePriceSuggestion(suggestion.tier, suggestion.tiers, unit);
      } catch {
        /* silencieux */
      }
    } else {
      setModalSuggestion(
        unit === "PIECE"
          ? "Tarif Détail (à la pièce)"
          : `Tarif standard par ${unitLabel(unit)}`,
      );
    }
  };

  const handleQtyChange = async (qty: number) => {
    const clamped = Math.max(1, Math.min(maxQty, qty));
    setModalQty(clamped);
    await refreshModalPrice(clamped, modalUnit);
  };

  const handleUnitChange = async (unit: PackagingUnit) => {
    setModalUnit(unit);
    setModalQty(1);
    await refreshModalPrice(1, unit);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4">
      <div className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-slate-900">
            Ajouter au panier
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-app-bg p-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white border border-slate-200">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="h-full w-full object-contain p-1"
              />
            ) : (
              <span className="text-base font-semibold text-slate-600">
                {product.name.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900">
              {product.name}
            </p>
            <p className="mt-0.5 text-xs font-medium tabular-nums text-slate-600">
              Disponible :{" "}
              {formatStockDisplay(
                product.quantity,
                product.unitType,
                product.unitsPerPack,
              )}
            </p>
          </div>
        </div>

        {product.unitType && product.unitType !== "PIECE" && (
          <div className="mt-4">
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Unité de vente
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    unit: product.unitType,
                    label: `${
                      product.unitType === "CARTON" ? "Carton" : "Douzaine"
                    } (${product.unitsPerPack || 12} pcs)`,
                    disabled: product.quantity < (product.unitsPerPack || 12),
                  },
                  {
                    unit: "PIECE" as PackagingUnit,
                    label: "Pièce (détail)",
                    disabled: false,
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.unit}
                  type="button"
                  disabled={opt.disabled}
                  onClick={() => handleUnitChange(opt.unit)}
                  className={`min-h-[42px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    modalUnit === opt.unit
                      ? "border-jokko bg-jokko/10 text-jokko-deep"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  } disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Quantité ({unitLabel(modalUnit, true)})
            </label>
            <div className="flex h-11 items-center overflow-hidden rounded-lg border border-slate-300 bg-white">
              <button
                type="button"
                onClick={() => handleQtyChange(modalQty - 1)}
                disabled={modalQty <= 1}
                aria-label="Diminuer la quantité"
                className="flex h-full w-9 items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <Minus size={14} />
              </button>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={maxQty}
                value={modalQty}
                onFocus={(e) => e.target.select()}
                onChange={(e) => handleQtyChange(Number(e.target.value) || 1)}
                className="h-full w-full min-w-0 border-x border-slate-200 text-center text-sm font-semibold tabular-nums text-slate-900 outline-none"
              />
              <button
                type="button"
                onClick={() => handleQtyChange(modalQty + 1)}
                disabled={modalQty >= maxQty}
                aria-label="Augmenter la quantité"
                className="flex h-full w-9 items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <Plus size={14} />
              </button>
            </div>
            {modalUnit !== "PIECE" && (
              <p className="mt-1 text-[11px] font-medium tabular-nums text-jokko-deep">
                = {modalQty * (product.unitsPerPack || 1)} pièces
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Prix / {unitLabel(modalUnit)} (FCFA)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={modalPrice}
              readOnly={!admin}
              disabled={!admin}
              onFocus={(e) => admin && e.target.select()}
              title={
                admin
                  ? "Prix unitaire modifiable"
                  : "Tarif appliqué automatiquement selon le palier"
              }
              onChange={(e) => {
                if (admin) setModalPrice(Number(e.target.value));
              }}
              className={`h-11 w-full rounded-lg border px-3 text-right text-sm font-semibold tabular-nums outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20 ${
                !admin
                  ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-700"
                  : modalTier === "wholesale" || modalTier === "semiWholesale"
                    ? "border-jokko bg-jokko/5 text-jokko-deep"
                    : "border-slate-300 bg-white text-slate-900"
              }`}
            />
          </div>
        </div>

        {modalSuggestion && (
          <p
            className={`mt-2.5 flex items-center gap-1.5 text-xs font-medium ${
              modalTier === "wholesale" || modalTier === "semiWholesale"
                ? "text-jokko-deep"
                : "text-slate-600"
            }`}
          >
            <Check size={13} className="shrink-0 text-jokko" />
            {modalSuggestion}
          </p>
        )}

        <div className="mt-4 flex items-baseline justify-between border-t border-slate-200 pt-3.5">
          <span className="text-sm font-medium text-slate-700">Sous-total</span>
          <span className="text-lg font-semibold tabular-nums text-slate-900">
            {formatMoney(modalQty * modalPrice)}
          </span>
        </div>

        <div className="mt-4 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={() => onConfirm(product, modalUnit, modalQty, modalPrice)}
            className="h-11 flex-1 rounded-lg bg-jokko text-sm font-semibold text-white transition-colors hover:bg-jokko-deep active:scale-[0.98]"
          >
            Ajouter au panier
          </button>
        </div>
      </div>
    </div>
  );
}
