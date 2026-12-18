import {
  Ban,
  MessageCircle,
  PackageCheck,
  Printer,
  X,
} from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { formatMoney } from "../../../utils/format";
import { cancelPurchaseOrder, markPurchaseOrderOrdered } from "../api";
import type { PurchaseOrder, PurchaseOrderStatus } from "../types";
import {
  buildPurchaseOrderWhatsAppUrl,
  getPackagingUnitShortLabel,
  openPrintWindow,
  renderPurchaseOrderPrintHtml,
} from "../utils/purchaseOrderPrint";

const STATUS_META: Record<
  PurchaseOrderStatus,
  { label: string; badge: string }
> = {
  DRAFT: { label: "Brouillon", badge: "bg-slate-100 text-slate-700" },
  ORDERED: { label: "Commandé", badge: "bg-blue-50 text-blue-700" },
  RECEIVED: { label: "Reçu en stock", badge: "bg-emerald-50 text-jokko-deep" },
  CANCELLED: { label: "Annulé", badge: "bg-red-50 text-red-700" },
};

type PurchaseOrderDetailModalProps = {
  shopName: string;
  order: PurchaseOrder;
  onClose: () => void;
  onUpdated: (order: PurchaseOrder) => void;
  onOpenReceive: (order: PurchaseOrder) => void;
};

export function PurchaseOrderDetailModal({
  shopName,
  order,
  onClose,
  onUpdated,
  onOpenReceive,
}: PurchaseOrderDetailModalProps) {
  const [busy, setBusy] = useState(false);
  const canAct = order.status === "DRAFT" || order.status === "ORDERED";

  const handleWhatsApp = async () => {
    const url = buildPurchaseOrderWhatsAppUrl({ shopName, order });
    window.open(url, "_blank", "noopener,noreferrer");

    if (order.status === "DRAFT") {
      try {
        const updated = await markPurchaseOrderOrdered(order.id);
        onUpdated(updated);
      } catch {
        // Non bloquant si déjà ouvert sur WhatsApp
      }
    }
  };

  const handlePrint = () => {
    const html = renderPurchaseOrderPrintHtml({ shopName, order });
    if (!openPrintWindow(html)) {
      toast.error("Autorisez les pop-ups pour imprimer le bon de commande.");
    }
  };

  const handleCancel = async () => {
    if (!window.confirm(`Annuler le bon ${order.orderNumber} ?`)) return;
    setBusy(true);
    try {
      const updated = await cancelPurchaseOrder(order.id);
      toast.success(`Bon ${updated.orderNumber} annulé`);
      onUpdated(updated);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Impossible d'annuler ce bon";
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <h3 className="text-lg font-bold text-slate-900">
              {order.orderNumber}
            </h3>
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-semibold ${STATUS_META[order.status].badge}`}
            >
              {STATUS_META[order.status].label}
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

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
            <div>
              <p className="text-slate-500">Fournisseur</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {order.supplier?.name ?? "Non précisé"}
              </p>
              {order.supplier?.phone && (
                <p className="text-slate-600">{order.supplier.phone}</p>
              )}
            </div>
            <div className="text-right">
              <p className="text-slate-500">Créé le</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {new Date(order.createdAt).toLocaleDateString("fr-FR")}
              </p>
              {order.receivedAt && (
                <p className="text-jokko-deep">
                  Reçu le{" "}
                  {new Date(order.receivedAt).toLocaleDateString("fr-FR")}
                </p>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[440px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-3 py-2.5">Produit</th>
                  <th className="px-3 py-2.5 text-right">Commandé</th>
                  {order.status === "RECEIVED" && (
                    <th className="px-3 py-2.5 text-right">Reçu</th>
                  )}
                  <th className="px-3 py-2.5 text-right">Prix unit.</th>
                  <th className="px-3 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2.5 font-medium text-slate-900">
                      {item.productName}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-slate-700">
                      {item.quantity} {getPackagingUnitShortLabel(item.unitType)}
                    </td>
                    {order.status === "RECEIVED" && (
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums text-jokko-deep">
                        {item.receivedQuantity}
                      </td>
                    )}
                    <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-slate-600">
                      {formatMoney(item.unitCost)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                      {formatMoney(item.totalCost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm">
            <div>
              <span className="text-slate-600">Total : </span>
              <strong className="tabular-nums text-slate-900">
                {formatMoney(order.totalAmount)}
              </strong>
            </div>
            {order.status === "RECEIVED" && (
              <div className="text-xs text-slate-600">
                Payé :{" "}
                <strong className="text-slate-900">
                  {formatMoney(order.paidAmount)}
                </strong>
                {order.supplierDebt && order.supplierDebt.remaining > 0 && (
                  <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                    Dette : {formatMoney(order.supplierDebt.remaining)}
                  </span>
                )}
              </div>
            )}
          </div>

          {order.note && (
            <p className="rounded-xl border border-dashed border-slate-300 px-3.5 py-2.5 text-xs text-slate-700">
              <strong>Note :</strong> {order.note}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Printer size={14} /> Imprimer A4
            </button>

            {order.status !== "CANCELLED" && (
              <button
                type="button"
                onClick={handleWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <MessageCircle size={14} /> Envoyer WhatsApp
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {canAct && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCancel}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  <Ban size={14} /> Annuler
                </button>
                <button
                  type="button"
                  onClick={() => onOpenReceive(order)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-jokko px-4 py-2 text-xs font-semibold text-white hover:bg-jokko-deep"
                >
                  <PackageCheck size={14} /> Réceptionner
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
