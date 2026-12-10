import { PackageCheck, X } from "lucide-react";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { PaymentSplitInput } from "../../../components/PaymentSplitInput";
import { formatMoney } from "../../../utils/format";
import type { PaymentSplit } from "../../../utils/paymentMethods";
import { receivePurchaseOrder } from "../api";
import type { PurchaseOrder } from "../types";
import { getPackagingUnitShortLabel } from "../utils/purchaseOrderPrint";

type ReceiveRow = {
  itemId: number;
  productName: string;
  unitLabel: string;
  orderedQty: number;
  receivedQuantity: number;
  unitCost: number;
};

type PurchaseOrderReceiveModalProps = {
  order: PurchaseOrder;
  cashOpen: boolean;
  onClose: () => void;
  onReceived: (updated: PurchaseOrder) => void;
};

export function PurchaseOrderReceiveModal({
  order,
  cashOpen,
  onClose,
  onReceived,
}: PurchaseOrderReceiveModalProps) {
  const [rows, setRows] = useState<ReceiveRow[]>(() =>
    order.items.map((item) => ({
      itemId: item.id,
      productName: item.productName,
      unitLabel: getPackagingUnitShortLabel(item.unitType),
      orderedQty: item.quantity,
      receivedQuantity: item.quantity,
      unitCost: item.unitCost,
    })),
  );
  const [updatePurchasePrice, setUpdatePurchasePrice] = useState(true);
  const [deductFromCash, setDeductFromCash] = useState(cashOpen);
  const [createDebt, setCreateDebt] = useState(Boolean(order.supplierId));
  const [paidAmount, setPaidAmount] = useState<string>("");
  const [splitMode, setSplitMode] = useState(false);
  const [singleMethod, setSingleMethod] = useState("CASH");
  const [splits, setSplits] = useState<PaymentSplit[]>([
    { paymentMethod: "CASH", amount: 0 },
  ]);
  const [submitting, setSubmitting] = useState(false);

  const totalAmount = useMemo(
    () => rows.reduce((sum, r) => sum + r.receivedQuantity * r.unitCost, 0),
    [rows],
  );

  const effectivePaid = splitMode
    ? splits.reduce((sum, s) => sum + (Number(s.amount) || 0), 0)
    : paidAmount.trim() === ""
      ? totalAmount
      : Number(paidAmount) || 0;
  const remaining = Math.max(0, totalAmount - effectivePaid);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rows.every((r) => r.receivedQuantity <= 0)) {
      toast.error("Indiquez au moins un article reçu.");
      return;
    }
    if (createDebt && remaining > 0 && !order.supplierId) {
      toast.error(
        "Aucun fournisseur n'est associé à ce bon : impossible de créer une dette.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const updated = await receivePurchaseOrder(order.id, {
        items: rows.map((r) => ({
          itemId: r.itemId,
          receivedQuantity: r.receivedQuantity,
          unitCost: r.unitCost,
        })),
        updatePurchasePrice,
        createDebt: createDebt && remaining > 0,
        deductFromCash: cashOpen && deductFromCash,
        ...(splitMode
          ? { payments: splits.filter((s) => Number(s.amount) > 0) }
          : { paidAmount: effectivePaid, paymentMethod: singleMethod }),
      });
      toast.success(
        `Livraison ${updated.orderNumber} réceptionnée — stocks mis à jour !`,
      );
      onReceived(updated);
      onClose();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erreur lors de la réception";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Réceptionner {order.orderNumber}
            </h3>
            <p className="text-xs text-slate-500">
              Ajustez les quantités réellement livrées et les prix d'achat si
              besoin.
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
          className="flex-1 space-y-4 overflow-y-auto px-6 py-5"
        >
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            <div className="grid grid-cols-12 gap-2 bg-slate-50 px-3 py-2 text-[11px] font-semibold uppercase text-slate-600">
              <div className="col-span-5">Produit</div>
              <div className="col-span-3 text-right">Qté reçue</div>
              <div className="col-span-4 text-right">Prix unit. (FCFA)</div>
            </div>
            {rows.map((row, idx) => (
              <div
                key={row.itemId}
                className="grid grid-cols-12 items-center gap-2 px-3 py-2.5 text-sm"
              >
                <div className="col-span-5 min-w-0">
                  <p className="truncate font-semibold text-slate-900">
                    {row.productName}
                  </p>
                  <p className="text-xs text-slate-500">
                    Commandé : {row.orderedQty} {row.unitLabel}
                  </p>
                </div>
                <div className="col-span-3">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={row.receivedQuantity}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? {
                                ...r,
                                receivedQuantity: Math.max(
                                  0,
                                  Number(e.target.value) || 0,
                                ),
                              }
                            : r,
                        ),
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-right text-sm font-semibold tabular-nums outline-none focus:border-jokko"
                  />
                </div>
                <div className="col-span-4">
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={row.unitCost}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? {
                                ...r,
                                unitCost: Math.max(
                                  0,
                                  Number(e.target.value) || 0,
                                ),
                              }
                            : r,
                        ),
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-right text-sm tabular-nums outline-none focus:border-jokko"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-sm font-medium text-slate-700">
              Total réceptionné
            </span>
            <span className="text-lg font-bold tabular-nums text-slate-900">
              {formatMoney(totalAmount)}
            </span>
          </div>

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
                Montant payé maintenant (FCFA) — vide = tout payer (
                {formatMoney(totalAmount)})
              </label>
              <input
                type="number"
                min={0}
                max={totalAmount}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder={String(Math.round(totalAmount))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-jokko"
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

          {remaining > 0 && order.supplierId && (
            <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
              <input
                type="checkbox"
                checked={createDebt}
                onChange={(e) => setCreateDebt(e.target.checked)}
                className="h-4 w-4 accent-amber-600"
              />
              Créer 1 seule dette fournisseur pour le solde (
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
              Déduire {formatMoney(effectivePaid)} de la caisse ouverte
            </label>
          )}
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
            disabled={submitting}
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 rounded-xl bg-jokko px-5 py-2.5 text-sm font-semibold text-white hover:bg-jokko-deep disabled:opacity-50"
          >
            <PackageCheck size={16} />
            {submitting ? "Validation..." : "Confirmer la réception"}
          </button>
        </div>
      </div>
    </div>
  );
}
