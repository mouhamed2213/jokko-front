import { normalizeWhatsAppPhone } from "./printInvoice.ts";

export type CashCloseSummaryPayload = {
  date?: string;
  openedAt?: string | Date;
  closedAt?: string | Date | null;
  openingAmount: number;
  totalIn: number;
  totalOut: number;
  closingAmount: number;
  countedAmount?: number | null;
  discrepancy?: number | null;
  openedBy?: string;
  closedBy?: string | null;
  note?: string | null;
  salesCount?: number;
  salesTotal?: number;
  creditGranted?: number;
  paymentMethodSummary?: {
    method: string;
    label: string;
    totalIn: number;
    totalOut: number;
    net: number;
  }[];
};

const fmtFcfa = (value: number) =>
  `${Math.round(value).toLocaleString("fr-FR").replace(/\u202f/g, " ")} FCFA`;

/**
 * Construit un résumé de clôture de caisse clair et prêt à partager sur WhatsApp (0 FCFA de coût serveur).
 */
export function buildCashCloseWhatsAppMessage(
  summary: CashCloseSummaryPayload,
  shopName: string,
): string {
  const dateLabel =
    summary.date ||
    (summary.closedAt
      ? new Date(summary.closedAt).toLocaleDateString("fr-FR")
      : new Date().toLocaleDateString("fr-FR"));

  const hasCounted =
    summary.countedAmount !== undefined &&
    summary.countedAmount !== null &&
    summary.discrepancy !== undefined &&
    summary.discrepancy !== null;

  const discrepancyLine = !hasCounted
    ? null
    : summary.discrepancy === 0
      ? `Contrôle : *Caisse conforme (0 FCFA)*`
      : summary.discrepancy! < 0
        ? `Écart détecté : *Manque ${fmtFcfa(summary.discrepancy!)}*`
        : `Écart détecté : *Surplus +${fmtFcfa(summary.discrepancy!)}*`;

  const methodLines =
    summary.paymentMethodSummary && summary.paymentMethodSummary.length > 0
      ? [
          "",
          "*Détail par moyen de paiement :*",
          ...summary.paymentMethodSummary.map(
            (m) =>
              `• ${m.label} : +${fmtFcfa(m.totalIn)}${m.totalOut > 0 ? ` / -${fmtFcfa(m.totalOut)}` : ""}`,
          ),
        ]
      : [];

  const salesLine =
    summary.salesCount !== undefined
      ? `Ventes : *${summary.salesCount}* (CA ${fmtFcfa(summary.salesTotal ?? 0)})${(summary.creditGranted ?? 0) > 0 ? ` · Créances : ${fmtFcfa(summary.creditGranted!)}` : ""}`
      : null;

  return [
    `*CLÔTURE DE CAISSE — ${shopName}*`,
    `Date : ${dateLabel}${summary.closedBy ? ` · Par ${summary.closedBy}` : ""}`,
    "",
    `Ouverture : ${fmtFcfa(summary.openingAmount)}`,
    `Entrées : +${fmtFcfa(summary.totalIn)}`,
    `Sorties : -${fmtFcfa(summary.totalOut)}`,
    `Solde théorique : *${fmtFcfa(summary.closingAmount)}*`,
    hasCounted ? `Montant compté : *${fmtFcfa(summary.countedAmount!)}*` : null,
    discrepancyLine,
    ...methodLines,
    salesLine ? "" : null,
    salesLine,
    summary.note ? `\nNote : ${summary.note}` : null,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

export function buildCashCloseWhatsAppUrl(
  summary: CashCloseSummaryPayload,
  shopName: string,
  recipientPhone?: string | null,
): string {
  const phone = normalizeWhatsAppPhone(recipientPhone);
  const text = encodeURIComponent(
    buildCashCloseWhatsAppMessage(summary, shopName),
  );
  return phone
    ? `https://wa.me/${phone}?text=${text}`
    : `https://wa.me/?text=${text}`;
}
