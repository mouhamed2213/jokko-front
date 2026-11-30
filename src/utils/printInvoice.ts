import type { AuthUser } from "../types/auth";
import type { Sale } from "../types/index";
import type { ShopInvoiceBranding } from "../types/invoiceBranding";
import { buildInvoiceHtml } from "./invoiceTemplates";

export { buildInvoiceHtml, SAMPLE_PREVIEW_INVOICE } from "./invoiceTemplates";

export function printInvoice(
  invoice: Sale,
  user: Pick<AuthUser, "shopName" | "plan">,
  format: "A4" | "THERMAL" = "A4",
  logoUrl?: string,
  branding?: Partial<ShopInvoiceBranding>,
) {
  const html = buildInvoiceHtml(invoice, user, format, logoUrl, branding);

  const w = window.open("", "_blank");
  if (!w) {
    alert("Autorisez les popups pour imprimer.");
    return;
  }
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 800);
}
