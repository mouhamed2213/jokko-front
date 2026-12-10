import { normalizeWhatsAppPhone } from "./printInvoice.ts";

export type DebtReminderParams = {
  clientName: string;
  clientPhone?: string | null;
  totalRemaining: number;
  shopName: string;
  shopPhone?: string | null;
  invoiceNumbers?: string[];
  unpaidInvoicesCount?: number;
};

const fmtFcfa = (value: number) =>
  `${Math.round(value).toLocaleString("fr-FR").replace(/\u202f/g, " ")} FCFA`;

/**
 * Construit un message de relance de créance poli et adapté au commerce local.
 */
export function buildDebtReminderMessage(params: DebtReminderParams): string {
  const name = params.clientName?.trim() || "Client";
  const shopName = params.shopName?.trim() || "notre boutique";
  const amountText = fmtFcfa(params.totalRemaining);
  const invoices = (params.invoiceNumbers || []).filter(Boolean);

  let invoiceRef = "";
  if (invoices.length === 1) {
    invoiceRef = ` (facture ${invoices[0]})`;
  } else if (invoices.length > 1) {
    const shown = invoices.slice(0, 3).join(", ");
    const suffix = invoices.length > 3 ? ` + ${invoices.length - 3} autre(s)` : "";
    invoiceRef = ` (factures ${shown}${suffix})`;
  } else if ((params.unpaidInvoicesCount ?? 0) === 1) {
    invoiceRef = " (1 facture en attente)";
  } else if ((params.unpaidInvoicesCount ?? 0) > 1) {
    invoiceRef = ` (${params.unpaidInvoicesCount} factures en attente)`;
  }

  const paymentLine = params.shopPhone?.trim()
    ? `Vous pouvez régler à la boutique ou par Wave / Orange Money au ${params.shopPhone.trim()}.`
    : "Vous pouvez passer régler à la boutique ou nous contacter pour un règlement Wave / Orange Money.";

  return [
    `Bonjour ${name},`,
    "",
    `Sauf erreur ou omission de notre part, votre solde restant chez *${shopName}* s'élève à *${amountText}*${invoiceRef}.`,
    "",
    paymentLine,
    "",
    "Merci de votre confiance !",
  ].join("\n");
}

/**
 * Construit le lien wa.me prêt à ouvrir WhatsApp en 1 clic.
 */
export function buildDebtReminderWhatsAppUrl(
  params: DebtReminderParams,
): string {
  const phone = normalizeWhatsAppPhone(params.clientPhone);
  const text = encodeURIComponent(buildDebtReminderMessage(params));
  return phone
    ? `https://wa.me/${phone}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

/**
 * Formate la date de dernière relance en libellé court lisible.
 */
export function formatLastRemindedLabel(
  isoDate?: string | null,
  now: Date = new Date(),
): string | null {
  if (!isoDate) return null;
  const reminded = new Date(isoDate);
  if (Number.isNaN(reminded.getTime())) return null;

  const startOfNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfReminded = new Date(
    reminded.getFullYear(),
    reminded.getMonth(),
    reminded.getDate(),
  );
  const diffDays = Math.floor(
    (startOfNow.getTime() - startOfReminded.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays <= 0) return "Relancé aujourd'hui";
  if (diffDays === 1) return "Relancé hier";
  return `Relancé il y a ${diffDays} j`;
}
