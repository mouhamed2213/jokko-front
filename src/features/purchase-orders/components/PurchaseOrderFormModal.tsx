import { Plus, Search, Trash2, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { PaymentSplitInput } from "../../../components/PaymentSplitInput";
import type { PackagingUnit, Product, Supplier } from "../../../types";
import { formatMoney } from "../../../utils/format";
import type { PaymentSplit } from "../../../utils/paymentMethods";
import { createPurchaseOrder } from "../api";
import type { LowStockSuggestionItem, PurchaseOrder } from "../types";

type DraftLine = {
  productId: number;
  productName: string;
  unitType: PackagingUnit;
  unitsPerPack: number;
  quantity: number;
  unitCost: number;
};

type PurchaseOrderFormModalProps = {
  products: Product[];
  suppliers: Supplier[];
  initialSuggestions?: LowStockSuggestionItem[];
  initialSupplierId?: number | null;
  cashOpen: boolean;
  onClose: () => void;
  onCreated: (order: PurchaseOrder) => void;
};

export function PurchaseOrderFormModal({
  products,
  suppliers,
  initialSuggestions = [],
  initialSupplierId = null,
  cashOpen,
  onClose,
  onCreated,
}: PurchaseOrderFormModalProps) {
  const defaultSupplierId = useMemo(() => {
    if (initialSupplierId) return String(initialSupplierId);
    const firstWithSupplier = initialSuggestions.find((s) => s.lastSupplier);
    return firstWithSupplier?.lastSupplier
      ? String(firstWithSupplier.lastSupplier.id)
      : "";
  }, [initialSupplierId, initialSuggestions]);

  const [supplierId, setSupplierId] = useState<string>(defaultSupplierId);
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<DraftLine[]>(() =>
    initialSuggestions.map((s) => ({
      productId: s.productId,
      productName: s.name,
      unitType: s.unitType,
      unitsPerPack: s.unitsPerPack,
      quantity: s.suggestedQuantity,
      unitCost: s.suggestedUnitCost,
    })),
  );

  // Recherche produit
  const [productQuery, setProductQuery] = useState("");
  const deferredQuery = useDeferredValue(productQuery);

  // Réception directe optionnelle (scénario B)
  const [receiveNow, setReceiveNow] = useState(false);
  const [updatePurchasePrice, setUpdatePurchasePrice] = useState(true);
  const [createDebt, setCreateDebt] = useState(false);
  const [deductFromCash, setDeductFromCash] = useState(cashOpen);
  const [paidAmount, setPaidAmount] = useState<string>("");
  const [splitMode, setSplitMode] = useState(false);
  const [singleMethod, setSingleMethod] = useState("CASH");
  const [splits, setSplits] = useState<PaymentSplit[]>([
    { paymentMethod: "CASH", amount: 0 },
  ]);
  const [submitting, setSubmitting] = useState(false);

  const totalAmount = useMemo(
    () => lines.reduce((sum, l) => sum + l.quantity * l.unitCost, 0),
    [lines],
  );

  const filteredProducts = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return products.slice(0, 8);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.reference?.toLowerCase().includes(q) ?? false) ||
          (p.barcode?.toLowerCase().includes(q) ?? false),
      )
      .slice(0, 10);
  }, [products, deferredQuery]);

  const addProductLine = (product: Product) => {
    const unitType: PackagingUnit = product.unitType || "PIECE";
    const unitsPerPack = Math.max(1, product.unitsPerPack || 1);
    const defaultCost =
      unitType === "PIECE"
        ? product.purchasePrice
        : (product.packPurchasePrice ?? product.purchasePrice * unitsPerPack);

    setLines((prev) => {
      const existingIdx = prev.findIndex(
        (l) => l.productId === product.id && l.unitType === unitType,
      );
      if (existingIdx >= 0) {
        return prev.map((l, idx) =>
          idx === existingIdx ? { ...l, quantity: l.quantity + 1 } : l,
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          unitType,
          unitsPerPack,
          quantity: 1,
          unitCost: defaultCost,
        },
      ];
    });
    setProductQuery("");
  };

  const updateLine = (idx: number, patch: Partial<DraftLine>) => {
    setLines((prev) =>
      prev.map((line, i) => (i === idx ? { ...line, ...patch } : line)),
    );
  };

  const removeLine = (idx: number) => {
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const effectivePaid = splitMode
    ? splits.reduce((sum, s) => sum + (Number(s.amount) || 0), 0)
    : paidAmount.trim() === ""
      ? totalAmount
      : Number(paidAmount) || 0;
  const remaining = Math.max(0, totalAmount - effectivePaid);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) {
      toast.error("Ajoutez au moins un produit au réapprovisionnement.");
      return;
    }
    if (receiveNow && createDebt && remaining > 0 && !supplierId) {
      toast.error(
        "Sélectionnez un fournisseur pour enregistrer le reste dû en dette.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await createPurchaseOrder({
        supplierId: supplierId ? Number(supplierId) : null,
        note: note.trim() || undefined,
        items: lines.map((l) => ({
          productId: l.productId,
          quantity: l.quantity,
          unitType: l.unitType,
          unitCost: l.unitCost,
        })),
        ...(receiveNow
          ? {
              receiveNow: true,
              updatePurchasePrice,
              createDebt: createDebt && remaining > 0,
              deductFromCash: cashOpen && deductFromCash,
              ...(splitMode
                ? { payments: splits.filter((s) => Number(s.amount) > 0) }
                : {
                    paidAmount: effectivePaid,
                    paymentMethod: singleMethod,
                  }),
            }
          : { status: "DRAFT" }),
      });

      toast.success(
        receiveNow
          ? `Réapprovisionnement ${created.orderNumber} réceptionné en stock`
          : `Bon de commande ${created.orderNumber} créé`,
      );
      onCreated(created);
      onClose();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erreur lors de l'enregistrement";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Nouveau réapprovisionnement
            </h3>
            <p className="text-xs text-slate-500">
              Préparez un bon de commande ou réceptionnez directement une
              livraison multi-produits.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto px-6 py-5"
        >
          {/* Fournisseur + Note */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Fournisseur
              </label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-jokko"
              >
                <option value="">Sans fournisseur précis</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Note / Référence facture fournisseur
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ex : Facture grossiste #482..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-jokko"
              />
            </div>
          </div>

          {/* Ajout rapide produit */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Ajouter un produit du catalogue
            </label>
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                placeholder="Rechercher par nom, référence ou code-barres..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-jokko"
              />
            </div>
            {productQuery.trim() && (
              <div className="mt-2 max-h-44 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 bg-white">
                {filteredProducts.length === 0 ? (
                  <p className="p-3 text-center text-xs text-slate-500">
                    Aucun produit trouvé.
                  </p>
                ) : (
                  filteredProducts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => addProductLine(p)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-emerald-50/60"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">
                          {p.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          Stock : {p.quantity} · PA :{" "}
                          {formatMoney(p.purchasePrice)}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-jokko/10 px-2 py-1 text-xs font-semibold text-jokko-deep">
                        <Plus size={13} /> Ajouter
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Lignes du bon */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Articles ({lines.length})
              </p>
              <p className="text-sm font-bold tabular-nums text-slate-900">
                Total : {formatMoney(totalAmount)}
              </p>
            </div>

            {lines.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                Recherchez et ajoutez les produits à commander ou à réceptionner.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {lines.map((line, idx) => (
                  <div
                    key={`${line.productId}-${line.unitType}`}
                    className="grid grid-cols-12 items-center gap-2 p-3 text-sm"
                  >
                    <div className="col-span-12 sm:col-span-4 min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {line.productName}
                      </p>
                    </div>
                    <div className="col-span-4 sm:col-span-2">
                      <select
                        value={line.unitType}
                        onChange={(e) =>
                          updateLine(idx, {
                            unitType: e.target.value as PackagingUnit,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-jokko"
                      >
                        <option value="PIECE">Pièce</option>
                        {line.unitsPerPack > 1 && (
                          <>
                            <option value="DOZEN">Douzaine</option>
                            <option value="CARTON">Carton</option>
                          </>
                        )}
                      </select>
                    </div>
                    <div className="col-span-3 sm:col-span-2">
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={line.quantity}
                        onChange={(e) =>
                          updateLine(idx, {
                            quantity: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        aria-label="Quantité"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-right text-xs font-semibold tabular-nums outline-none focus:border-jokko"
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-3">
                      <input
                        type="number"
                        min={0}
                        step={50}
                        value={line.unitCost}
                        onChange={(e) =>
                          updateLine(idx, {
                            unitCost: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        aria-label="Prix unitaire d'achat"
                        placeholder="Prix unit."
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-right text-xs tabular-nums outline-none focus:border-jokko"
                      />
                    </div>
                    <div className="col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeLine(idx)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Supprimer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Option : Réceptionner immédiatement */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={receiveNow}
                onChange={(e) => setReceiveNow(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-jokko"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Réceptionner immédiatement en stock
                </p>
                <p className="text-xs text-slate-600">
                  Cochez si vous avez déjà reçu la marchandise (les stocks
                  seront incrémentés tout de suite). Sinon, le bon est enregistré
                  comme commande à envoyer sur WhatsApp.
                </p>
              </div>
            </label>

            {receiveNow && (
              <div className="space-y-3 border-t border-slate-200 pt-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={updatePurchasePrice}
                    onChange={(e) => setUpdatePurchasePrice(e.target.checked)}
                    className="h-4 w-4 accent-jokko"
                  />
                  Mettre à jour le prix d'achat des produits si modifié
                </label>

                {!splitMode && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Montant payé aujourd'hui (FCFA) — laisser vide pour tout
                      payer ({formatMoney(totalAmount)})
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={totalAmount}
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(e.target.value)}
                      placeholder={String(Math.round(totalAmount))}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm tabular-nums outline-none focus:border-jokko"
                    />
                  </div>
                )}

                <PaymentSplitInput
                  targetAmount={totalAmount}
                  splitMode={splitMode}
                  onToggleSplitMode={setSplitMode}
                  singleMethod={singleMethod}
                  onSingleMethodChange={setSingleMethod}
                  splits={splits}
                  onSplitsChange={setSplits}
                  hideWhenZero
                  singleAmount={effectivePaid}
                />

                {remaining > 0 && (
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                    <input
                      type="checkbox"
                      checked={createDebt}
                      onChange={(e) => setCreateDebt(e.target.checked)}
                      className="h-4 w-4 accent-amber-600"
                    />
                    Créer 1 seule dette fournisseur pour le reste dû (
                    {formatMoney(remaining)})
                  </label>
                )}

                {cashOpen && effectivePaid > 0 && (
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={deductFromCash}
                      onChange={(e) => setDeductFromCash(e.target.checked)}
                      className="h-4 w-4 accent-jokko"
                    />
                    Enregistrer la sortie de caisse ({formatMoney(effectivePaid)}
                    ) dans la caisse ouverte
                  </label>
                )}
              </div>
            )}
          </div>
        </form>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={submitting || lines.length === 0}
            onClick={handleSubmit}
            className="rounded-xl bg-jokko px-5 py-2.5 text-sm font-semibold text-white hover:bg-jokko-deep disabled:opacity-50"
          >
            {submitting
              ? "Enregistrement..."
              : receiveNow
                ? "Réceptionner en stock"
                : "Créer le bon de commande"}
          </button>
        </div>
      </div>
    </div>
  );
}
