import { CheckCircle2, Loader2, X } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { PaymentSplitInput } from "../../../components/PaymentSplitInput";
import type { Proforma, Sale } from "../../../types/index";
import { formatMoney } from "../../../utils/format";
import type { PaymentSplit } from "../../../utils/paymentMethods";
import { convertProformaToSale } from "../api";

interface ProformaConvertModalProps {
  proforma: Proforma;
  cashOpen: boolean;
  onClose: () => void;
  onConverted: (result: { proforma: Proforma; sale: Sale }) => void;
}

export function ProformaConvertModal({
  proforma,
  cashOpen,
  onClose,
  onConverted,
}: ProformaConvertModalProps) {
  const [splitMode, setSplitMode] = useState(false);
  const [paidAmount, setPaidAmount] = useState<string>(
    String(proforma.totalAmount),
  );
  const [singleMethod, setSingleMethod] = useState("CASH");
  const [splits, setSplits] = useState<PaymentSplit[]>([
    { paymentMethod: "CASH", amount: proforma.totalAmount },
  ]);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const effectivePaid = splitMode
    ? splits.reduce((sum, s) => sum + (Number(s.amount) || 0), 0)
    : Math.max(0, Number(paidAmount) || 0);
  const remaining = Math.max(0, proforma.totalAmount - effectivePaid);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (effectivePaid > 0 && !cashOpen) {
      toast.error(
        "La caisse est fermée. Ouvrez la caisse ou enregistrez une vente à crédit (0 FCFA).",
      );
      return;
    }
    if (effectivePaid > proforma.totalAmount) {
      toast.error("Le montant encaissé ne peut pas dépasser le total.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = splitMode
        ? {
            payments: splits.filter((s) => Number(s.amount) > 0),
            note: note.trim() || undefined,
          }
        : {
            paidAmount: effectivePaid,
            paymentMethod: singleMethod,
            note: note.trim() || undefined,
          };

      const res = await convertProformaToSale(proforma.id, payload);
      toast.success(
        `Vente créée (${res.sale.invoiceNumber || `#${res.sale.id}`})`,
      );
      onConverted({ proforma: res.proforma, sale: res.sale });
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      toast.error(
        apiErr?.response?.data?.message ||
          "Impossible de convertir cette proforma en vente.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 sm:p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Convertir en vente
            </h3>
            <p className="text-xs text-slate-500">
              {proforma.proformaNumber} ·{" "}
              {proforma.client?.name || proforma.customerName || "Client"}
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

        <form onSubmit={handleConfirm} className="space-y-4 p-4 sm:p-6">
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Total de la commande</span>
              <span className="text-lg font-bold text-slate-900">
                {formatMoney(proforma.totalAmount)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Le stock sera décrémenté automatiquement et une facture définitive (FAC) sera générée.
            </p>
          </div>

          {!splitMode && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Montant encaissé maintenant (FCFA)
              </label>
              <input
                type="number"
                min={0}
                max={proforma.totalAmount}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm font-semibold outline-none focus:border-jokko"
              />
              <div className="mt-1.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setPaidAmount(String(proforma.totalAmount))}
                  className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                >
                  Total ({formatMoney(proforma.totalAmount)})
                </button>
                <button
                  type="button"
                  onClick={() => setPaidAmount("0")}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                >
                  À crédit (0 F)
                </button>
              </div>
            </div>
          )}

          <PaymentSplitInput
            targetAmount={proforma.totalAmount}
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
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              Reste à encaisser enregistré en créance client :{" "}
              <strong>{formatMoney(remaining)}</strong>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Note de règlement (optionnel)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex. Référence Wave ou acompte initial"
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-jokko"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-jokko px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-jokko-deep disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" /> Conversion...
                </>
              ) : (
                <>
                  <CheckCircle2 size={15} /> Valider en vente
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
