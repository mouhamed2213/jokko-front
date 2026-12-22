import { Check, Lightbulb, X } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { PaymentSplitInput } from "../../../components/PaymentSplitInput";
import type { Sale } from "../../../types/index";
import { getApiErrorMessage } from "../../../utils/apiError";
import { formatMoney } from "../../../utils/format";
import type { PaymentSplit } from "../../../utils/paymentMethods";
import { addInvoicePayment } from "../../sales/api";

interface InvoicePaymentCardProps {
  invoice: Sale;
  cashOpen: boolean | null;
  onClose: () => void;
  onSuccess: (invoiceId: number) => Promise<void>;
}

export function InvoicePaymentCard({
  invoice,
  cashOpen,
  onClose,
  onSuccess,
}: InvoicePaymentCardProps) {
  const [payAmount, setPayAmount] = useState(String(invoice.remaining));
  const [payNote, setPayNote] = useState("");
  const [payMethod, setPayMethod] = useState("CASH");
  const [splitMode, setSplitMode] = useState(false);
  const [paymentSplits, setPaymentSplits] = useState<PaymentSplit[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const effectiveAmount = splitMode
    ? paymentSplits.reduce((sum, s) => sum + (Number(s.amount) || 0), 0)
    : Number(payAmount);

  const handlePayment = async () => {
    if (!cashOpen) {
      return toast.error(
        "La caisse est fermée. Ouvrez la caisse avant d'enregistrer un paiement.",
        { duration: 5000 },
      );
    }
    if (!effectiveAmount || effectiveAmount <= 0) {
      return toast.error("Montant invalide");
    }
    if (effectiveAmount > invoice.remaining) {
      return toast.error(
        `Le montant dépasse le reste à payer (${formatMoney(invoice.remaining)})`,
      );
    }
    const validSplits = splitMode
      ? paymentSplits.filter((s) => Number(s.amount) > 0)
      : undefined;
    if (splitMode && (!validSplits || validSplits.length === 0)) {
      return toast.error("Indiquez un montant supérieur à 0");
    }

    setSubmitting(true);
    try {
      await addInvoicePayment(
        invoice.id,
        effectiveAmount,
        payNote || undefined,
        splitMode ? "CASH" : payMethod,
        validSplits,
      );
      toast.success("Paiement enregistré — caisse mise à jour");
      onClose();
      await onSuccess(invoice.id);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Erreur paiement"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm border-l-4 border-emerald-500 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Enregistrer un paiement — {invoice.invoiceNumber}
          </h3>
          <p className="text-sm text-gray-500 mt-0.5">
            Client : {invoice.client?.name || invoice.customerName} • Reste :{" "}
            <strong className="text-red-600">
              {formatMoney(invoice.remaining)}
            </strong>
          </p>
        </div>
        <button type="button" onClick={onClose}>
          <X size={20} className="text-slate-600 hover:text-gray-600" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {!splitMode && (
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Montant reçu (FCFA)
            </label>
            <input
              type="number" inputMode="numeric"
              min={1}
              max={invoice.remaining}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-jokko"
            />
          </div>
        )}

        <div className={splitMode ? "sm:col-span-2" : ""}>
          <PaymentSplitInput
            targetAmount={invoice.remaining}
            splitMode={splitMode}
            onToggleSplitMode={(next) => {
              setSplitMode(next);
              if (!next) setPayAmount(String(effectiveAmount || invoice.remaining));
            }}
            singleMethod={payMethod}
            onSingleMethodChange={setPayMethod}
            splits={paymentSplits}
            onSplitsChange={setPaymentSplits}
            singleAmount={Number(payAmount) || 0}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Note (optionnel)
          </label>
          <input
            type="text"
            value={payNote}
            onChange={(e) => setPayNote(e.target.value)}
            className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-jokko"
            placeholder="Ex: Versement espèces..."
          />
        </div>

        <div className="flex items-end">
          <button
            type="button"
            onClick={handlePayment}
            disabled={submitting}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-jokko py-2.5 text-sm font-medium text-white hover:bg-jokko-deep disabled:opacity-60 transition"
          >
            {!submitting && <Check size={15} />}
            {submitting ? "Enregistrement..." : "Confirmer le paiement"}
          </button>
        </div>
      </div>

      <p className="flex items-center gap-1.5 text-xs text-emerald-600">
        <Lightbulb size={13} className="shrink-0" />
        Ce paiement sera automatiquement enregistré dans la caisse si elle est
        ouverte.
      </p>
    </div>
  );
}
