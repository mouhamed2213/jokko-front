import { X } from "lucide-react";
import { Link } from "react-router-dom";
import { PaymentMethodBadges } from "../../../components/PaymentMethodBadges";
import type { Sale } from "../../../types/index";
import { formatMoney } from "../../../utils/format";
import { SALE_STATUS_BADGE, SALE_STATUS_LABEL } from "../types";

interface RecentSalesModalProps {
  loading: boolean;
  sales: Sale[];
  onClose: () => void;
}

export function RecentSalesModal({
  loading,
  sales,
  onClose,
}: RecentSalesModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4">
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Dernières ventes
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="rounded-xl bg-app-bg p-8 text-center text-sm text-slate-600">
              Chargement...
            </div>
          ) : !sales.length ? (
            <div className="rounded-xl bg-app-bg p-8 text-center text-sm text-slate-600">
              Aucune vente enregistrée.
            </div>
          ) : (
            sales.map((sale) => (
              <div
                key={sale.id}
                className="rounded-xl border border-slate-200 px-4 py-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {sale.items.map((item) => item.productName).join(", ")}
                      </p>
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-medium ${SALE_STATUS_BADGE[sale.status]}`}
                      >
                        {SALE_STATUS_LABEL[sale.status]}
                      </span>
                      <PaymentMethodBadges payments={sale.payments} />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {sale.client?.name ||
                        sale.customerName ||
                        "Client de passage"}{" "}
                      · {new Date(sale.createdAt).toLocaleDateString("fr-FR")}
                    </p>
                    <p className="mt-1 text-xs tabular-nums text-slate-600">
                      {sale.items.reduce((sum, item) => sum + item.quantity, 0)}{" "}
                      article(s) · Total :{" "}
                      <strong className="font-semibold text-slate-900">
                        {formatMoney(sale.totalAmount)}
                      </strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      window.location.href = `/invoices?search=${encodeURIComponent(sale.invoiceNumber || String(sale.id))}`;
                    }}
                    className="rounded-lg border border-jokko/30 bg-jokko/5 px-3 py-1.5 text-xs font-semibold text-jokko-deep transition-colors hover:bg-jokko/10"
                  >
                    Facture
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-slate-200 px-5 py-3.5">
          <Link
            to="/sales/history"
            className="flex h-11 items-center justify-center rounded-lg bg-jokko text-sm font-semibold text-white transition-colors hover:bg-jokko-deep"
          >
            Voir tout l'historique
          </Link>
        </div>
      </div>
    </div>
  );
}
