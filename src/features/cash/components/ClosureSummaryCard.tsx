import { BarChart3, MessageCircle } from "lucide-react";
import {
  buildCashCloseWhatsAppUrl,
  type CashCloseSummaryPayload,
} from "../../../utils/cashCloseWhatsApp";
import { formatMoney } from "../../../utils/format";
import { METHOD_CONFIG, MethodIcon } from "../constants";

export type ClosureSummary = CashCloseSummaryPayload & {
  openedAt: string | Date;
  closedAt: string | Date;
  transactionCount?: number;
};

interface ClosureSummaryCardProps {
  summary: ClosureSummary;
  shopName?: string;
  onClose: () => void;
}

export function ClosureSummaryCard({
  summary,
  shopName = "Ma Boutique",
  onClose,
}: ClosureSummaryCardProps) {
  const hasCounted =
    summary.countedAmount !== undefined &&
    summary.countedAmount !== null &&
    summary.discrepancy !== undefined &&
    summary.discrepancy !== null;
  const discrepancy = Number(summary.discrepancy ?? 0);

  const handleShareWhatsApp = () => {
    const url = buildCashCloseWhatsAppUrl(summary, shopName);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="rounded-2xl bg-white shadow-sm overflow-hidden">
      <div className="bg-jokko px-5 py-4 flex flex-wrap items-center justify-between gap-2 sm:px-6">
        <h3 className="flex items-center gap-2 text-lg font-bold text-white">
          <BarChart3 size={20} /> Rapport de clôture
        </h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
          >
            <MessageCircle size={14} /> Partager WhatsApp
          </button>
          <button
            type="button"
            onClick={onClose}
            className="text-white/70 hover:text-white text-2xl leading-none"
          >
            ×
          </button>
        </div>
      </div>
      <div className="p-6 space-y-5">
        <p className="text-sm text-gray-500">
          {summary.date} • Ouvert à{" "}
          {new Date(summary.openedAt).toLocaleTimeString("fr-FR", {
            hour: "2-digit",
            minute: "2-digit",
          })}{" "}
          — Fermé à{" "}
          {new Date(summary.closedAt).toLocaleTimeString("fr-FR", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              label: "Ouverture",
              value: formatMoney(summary.openingAmount),
              bg: "bg-slate-100",
              text: "text-slate-700",
            },
            {
              label: "Entrées",
              value: formatMoney(summary.totalIn),
              bg: "bg-emerald-100",
              text: "text-emerald-700",
            },
            {
              label: "Sorties",
              value: formatMoney(summary.totalOut),
              bg: "bg-red-100",
              text: "text-red-700",
            },
            {
              label: "Clôture",
              value: formatMoney(summary.closingAmount),
              bg: "bg-slate-900",
              text: "text-white",
            },
          ].map((s) => (
            <div key={s.label} className={`rounded-2xl p-4 text-center ${s.bg}`}>
              <p className={`text-xs font-medium opacity-70 mb-1 ${s.text}`}>
                {s.label}
              </p>
              <p className={`font-bold text-base ${s.text}`}>{s.value}</p>
            </div>
          ))}
        </div>
        {hasCounted && (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm ${
              discrepancy === 0
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : discrepancy < 0
                  ? "border-red-200 bg-red-50 text-red-800"
                  : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            <span>
              Montant réel compté :{" "}
              <strong>{formatMoney(summary.countedAmount ?? 0)}</strong>
            </span>
            <span className="font-bold">
              {discrepancy === 0
                ? "Caisse conforme (0 FCFA)"
                : discrepancy < 0
                  ? `Manque : ${formatMoney(discrepancy)}`
                  : `Surplus : +${formatMoney(discrepancy)}`}
            </span>
          </div>
        )}
        {(summary.paymentMethodSummary?.length ?? 0) > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-3">
              Répartition par moyen de paiement
            </p>
            <div className="space-y-2">
              {summary.paymentMethodSummary?.map((m) => {
                const config = METHOD_CONFIG[m.method] || METHOD_CONFIG.OTHER;
                return (
                  <div
                    key={m.method}
                    className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 ${config.bg}`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <MethodIcon method={m.method} cls="h-10 w-10 shrink-0" />
                      <div className="min-w-0">
                        <p className={`truncate font-semibold text-sm ${config.text}`}>
                          {config.name}
                        </p>
                        <p className="truncate text-xs text-slate-600">
                          +{formatMoney(m.totalIn)} entré
                          {m.totalOut > 0
                            ? ` • -${formatMoney(m.totalOut)} sorti`
                            : ""}
                        </p>
                      </div>
                    </div>
                    <p className={`shrink-0 font-bold text-sm tabular-nums sm:text-base ${config.text}`}>
                      {formatMoney(m.net)}
                    </p>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex items-center justify-between rounded-2xl bg-slate-900 px-5 py-4 text-white">
              <span className="font-semibold">Total encaissé net</span>
              <span className="font-bold text-lg">
                {formatMoney(summary.totalIn - summary.totalOut)}
              </span>
            </div>
          </div>
        )}
        <p className="text-xs text-slate-600 text-center">
          {summary.transactionCount} transaction(s) • {summary.openedBy}
        </p>
      </div>
    </div>
  );
}
