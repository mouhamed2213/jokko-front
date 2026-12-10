import {
  CheckCircle2,
  Loader2,
  Pencil,
  Printer,
  Share2,
  X,
} from "lucide-react";
import type { Proforma } from "../../../types/index";
import { formatDate, formatMoney } from "../../../utils/format";
import { formatSaleItemQty } from "../../../utils/packaging";
import { PROFORMA_STATUS_BADGE, PROFORMA_STATUS_LABEL } from "../types";

interface ProformaDetailModalProps {
  proforma: Proforma;
  sharing: boolean;
  onClose: () => void;
  onPrint: () => void;
  onSharePdf: () => void;
  onEdit?: () => void;
  onConvert?: () => void;
  onViewConvertedInvoice?: (invoiceNumber: string) => void;
}

export function ProformaDetailModal({
  proforma,
  sharing,
  onClose,
  onPrint,
  onSharePdf,
  onEdit,
  onConvert,
  onViewConvertedInvoice,
}: ProformaDetailModalProps) {
  const status = proforma.effectiveStatus ?? proforma.status;
  const canModify =
    proforma.status === "DRAFT" || proforma.status === "SENT";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 sm:p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="sticky top-0 flex items-center justify-between border-b bg-white px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5">
            <h3 className="text-lg font-bold text-slate-900">
              {proforma.proformaNumber}
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${PROFORMA_STATUS_BADGE[status]}`}
            >
              {PROFORMA_STATUS_LABEL[status]}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4 p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500">Client</p>
              <p className="font-semibold text-slate-900">
                {proforma.client?.name || proforma.customerName || "Client non précisé"}
              </p>
              {(proforma.client?.phone || proforma.customerPhone) && (
                <p className="text-xs text-slate-600">
                  {proforma.client?.phone || proforma.customerPhone}
                </p>
              )}
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-slate-500">
                Émise le {formatDate(proforma.createdAt)}
              </p>
              {proforma.validUntil && (
                <p className="text-xs font-medium text-sky-700">
                  Valable jusqu'au {formatDate(proforma.validUntil)}
                </p>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 text-left">Produit</th>
                  <th className="px-3 py-2.5 text-center">Qté</th>
                  <th className="px-3 py-2.5 text-right">P.U.</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {proforma.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {item.productName}
                    </td>
                    <td className="px-3 py-2.5 text-center text-slate-600">
                      {formatSaleItemQty(item)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-600">
                      {formatMoney(item.soldUnitPrice ?? item.unitPrice)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                      {formatMoney(item.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-sm font-medium text-slate-600">
              Total Proforma
            </span>
            <span className="text-xl font-bold text-slate-900">
              {formatMoney(proforma.totalAmount)}
            </span>
          </div>

          {proforma.note && (
            <div className="rounded-xl border border-slate-200 p-3 text-xs text-slate-600">
              <strong className="text-slate-800">Note :</strong> {proforma.note}
            </div>
          )}

          {proforma.convertedSale && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
              <span>
                Convertie en facture{" "}
                <strong>
                  {proforma.convertedSale.invoiceNumber ||
                    `#${proforma.convertedSale.id}`}
                </strong>
              </span>
              {onViewConvertedInvoice && proforma.convertedSale.invoiceNumber && (
                <button
                  type="button"
                  onClick={() =>
                    onViewConvertedInvoice(proforma.convertedSale!.invoiceNumber!)
                  }
                  className="font-semibold text-jokko-deep underline"
                >
                  Voir la facture
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t pt-4">
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Printer size={14} /> Imprimer A4
            </button>
            <button
              type="button"
              disabled={sharing}
              onClick={onSharePdf}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-jokko-deep hover:bg-emerald-100 disabled:opacity-60"
            >
              {sharing ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> PDF…
                </>
              ) : (
                <>
                  <Share2 size={14} /> Partager PDF
                </>
              )}
            </button>
            {canModify && onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                <Pencil size={14} /> Modifier
              </button>
            )}
            {canModify && onConvert && (
              <button
                type="button"
                onClick={onConvert}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-jokko px-4 py-2.5 text-xs font-semibold text-white hover:bg-jokko-deep sm:ml-auto sm:w-auto sm:py-2"
              >
                <CheckCircle2 size={14} /> Valider en vente
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
