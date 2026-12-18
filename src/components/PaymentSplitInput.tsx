import { Plus, Split, Trash2 } from "lucide-react";
import { formatMoney } from "../utils/format";
import {
  pickNextPaymentMethod,
  type PaymentSplit,
} from "../utils/paymentMethods";
import PaymentMethodSelect from "./Paymentmethodselect";

interface PaymentSplitInputProps {
  /** Montant cible (ex: total panier ou reste à payer facture). Optionnel pour caisse manuelle. */
  targetAmount?: number;
  /** Mode mixte activé ou non */
  splitMode: boolean;
  onToggleSplitMode: (next: boolean) => void;
  /** Mode simple */
  singleMethod: string;
  onSingleMethodChange: (method: string) => void;
  /** Mode mixte */
  splits: PaymentSplit[];
  onSplitsChange: (splits: PaymentSplit[]) => void;
  /** Masquer le sélecteur quand le montant payé en mode simple est 0 (vente à crédit) */
  hideWhenZero?: boolean;
  singleAmount?: number;
}

export function PaymentSplitInput({
  targetAmount,
  splitMode,
  onToggleSplitMode,
  singleMethod,
  onSingleMethodChange,
  splits,
  onSplitsChange,
  hideWhenZero = false,
  singleAmount = 0,
}: PaymentSplitInputProps) {
  const splitsTotal = splits.reduce(
    (sum, s) => sum + (Number(s.amount) || 0),
    0,
  );
  const remaining =
    targetAmount !== undefined ? Math.max(0, targetAmount - splitsTotal) : 0;

  const handleEnableSplit = () => {
    const firstAmount =
      singleAmount > 0 && targetAmount !== undefined
        ? Math.min(singleAmount, targetAmount)
        : targetAmount !== undefined && targetAmount > 0
          ? Math.floor(targetAmount / 2)
          : 0;
    const secondAmount =
      targetAmount !== undefined
        ? Math.max(0, targetAmount - firstAmount)
        : 0;
    const secondMethod = pickNextPaymentMethod([singleMethod]);
    onSplitsChange([
      { paymentMethod: singleMethod, amount: firstAmount },
      { paymentMethod: secondMethod, amount: secondAmount },
    ]);
    onToggleSplitMode(true);
  };

  const handleDisableSplit = () => {
    if (splits[0]?.paymentMethod) {
      onSingleMethodChange(splits[0].paymentMethod);
    }
    onToggleSplitMode(false);
  };

  const updateRow = (idx: number, patch: Partial<PaymentSplit>) => {
    onSplitsChange(
      splits.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
    );
  };

  const removeRow = (idx: number) => {
    const next = splits.filter((_, i) => i !== idx);
    if (next.length <= 1) {
      if (next[0]?.paymentMethod) onSingleMethodChange(next[0].paymentMethod);
      onToggleSplitMode(false);
    } else {
      onSplitsChange(next);
    }
  };

  const addRow = () => {
    const nextMethod = pickNextPaymentMethod(
      splits.map((s) => s.paymentMethod),
    );
    onSplitsChange([
      ...splits,
      {
        paymentMethod: nextMethod,
        amount: remaining > 0 ? remaining : 0,
      },
    ]);
  };

  if (!splitMode) {
    if (hideWhenZero && singleAmount <= 0) {
      return (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleEnableSplit}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-jokko-deep hover:underline"
          >
            <Split size={13} /> Paiement mixte (Espèces + Wave / OM)
          </button>
        </div>
      );
    }

    return (
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label className="block text-xs font-medium text-slate-700">
            Moyen de paiement
          </label>
          <button
            type="button"
            onClick={handleEnableSplit}
            className="inline-flex items-center gap-1 text-xs font-semibold text-jokko-deep hover:text-jokko"
          >
            <Split size={12} /> Paiement mixte
          </button>
        </div>
        <PaymentMethodSelect
          value={singleMethod}
          onChange={onSingleMethodChange}
          className="w-full"
        />
      </div>
    );
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-jokko/25 bg-jokko/[0.04] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-jokko-deep">
          <Split size={13} className="text-jokko" />
          Paiement mixte
        </span>
        <button
          type="button"
          onClick={handleDisableSplit}
          className="text-xs font-medium text-slate-600 underline hover:text-slate-900"
        >
          Mode simple
        </button>
      </div>

      <div className="space-y-2">
        {splits.map((row, idx) => (
          <div key={idx} className="flex items-center gap-1.5 sm:gap-2">
            <PaymentMethodSelect
              value={row.paymentMethod}
              onChange={(method) => updateRow(idx, { paymentMethod: method })}
              className="min-w-0 flex-1 bg-white !py-2 text-xs"
            />
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={targetAmount}
              value={row.amount}
              onFocus={(e) => e.target.select()}
              onChange={(e) =>
                updateRow(idx, { amount: Math.max(0, Number(e.target.value)) })
              }
              className="h-10 w-24 shrink-0 rounded-lg border border-slate-300 bg-white px-2 text-right text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20 sm:w-28 sm:px-2.5"
              placeholder="Montant"
            />
            <button
              type="button"
              onClick={() => removeRow(idx)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700"
              title="Retirer ce moyen"
              aria-label="Retirer ce moyen de paiement"
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-jokko/15 pt-2">
        <button
          type="button"
          onClick={addRow}
          className="inline-flex items-center gap-1 text-xs font-semibold text-jokko-deep hover:text-jokko"
        >
          <Plus size={13} /> Ajouter un moyen
        </button>
        <div className="text-right text-xs tabular-nums">
          <span className="text-slate-700">Total encaissé : </span>
          <strong
            className={
              targetAmount !== undefined && splitsTotal > targetAmount
                ? "text-red-700"
                : "text-jokko-deep"
            }
          >
            {formatMoney(splitsTotal)}
          </strong>
          {targetAmount !== undefined && remaining > 0 && (
            <span className="ml-1.5 font-medium text-amber-800">
              (reste {formatMoney(remaining)})
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
