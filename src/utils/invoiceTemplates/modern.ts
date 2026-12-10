import { formatSaleItemQty } from "../packaging.ts";
import {
  escapeHtml,
  renderNoteBlock,
  renderPaymentHistoryTable,
  renderProformaDisclaimer,
  renderSignatureBox,
  renderWatermarkLabel,
  wrapA4Document,
  type InvoiceRenderContext,
} from "./shared.ts";

/**
 * Modèle MODERN — Éditorial / Agence :
 * En-tête blanc asymétrique avec grand titre FACTURE coloré à gauche et logo à droite,
 * bandeau KPI 3 colonnes (Client · Date/Règlement · Total TTC), tableau sans bordures verticales,
 * bloc bas 2 colonnes (paiements/notes à gauche, totaux + cachet à droite).
 */
export function renderModernA4(ctx: InvoiceRenderContext): string {
  const { invoice, cfg } = ctx;

  const itemRows = invoice.items
    .map(
      (item) => `
      <tr style="border-bottom:1px solid #f1f5f9">
        <td style="padding:13px 8px 13px 0;font-weight:600;color:#0f172a">${escapeHtml(item.productName)}</td>
        <td style="padding:13px 10px;text-align:center;color:#64748b">${escapeHtml(formatSaleItemQty(item))}</td>
        <td style="padding:13px 10px;text-align:right;color:#64748b;white-space:nowrap">${(item.soldUnitPrice ?? item.unitPrice).toLocaleString("fr-FR")} FCFA</td>
        <td style="padding:13px 0 13px 10px;text-align:right;font-weight:700;color:#0f172a;white-space:nowrap">${item.totalAmount.toLocaleString("fr-FR")} FCFA</td>
      </tr>`,
    )
    .join("");

  const body = `
  <div style="border-left:8px solid ${cfg.primaryColor};padding:32px 36px 28px">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:20px;margin-bottom:26px">
      <div>
        <div style="font-size:${ctx.isProforma ? "28px" : "36px"};font-weight:900;letter-spacing:-1.2px;color:${cfg.primaryColor};line-height:1">${ctx.documentTitle}</div>
        <div style="margin-top:8px;display:flex;align-items:center;gap:10px">
          <span style="background:#f1f5f9;color:#0f172a;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700">${escapeHtml(ctx.num)}</span>
          <span style="background:${ctx.statusBg};color:${ctx.statusColor};padding:4px 12px;border-radius:999px;font-size:11px;font-weight:700">${ctx.statusText}</span>
        </div>
      </div>
      <div style="text-align:right;display:flex;align-items:center;gap:12px">
        <div>
          <div style="font-size:18px;font-weight:800;color:#0f172a">${escapeHtml(cfg.shopName)}</div>
          ${ctx.shopPhone ? `<div style="font-size:12px;color:#64748b;margin-top:2px">${escapeHtml(ctx.shopPhone)}</div>` : ""}
          ${cfg.address ? `<div style="font-size:12px;color:#64748b">${escapeHtml(cfg.address)}</div>` : ""}
          ${cfg.showNineaRccm && ctx.legalIds ? `<div style="font-size:11px;color:#94a3b8;margin-top:3px">${ctx.legalIds}</div>` : ""}
        </div>
        ${cfg.showLogo && cfg.logoUrl ? `<img src="${cfg.logoUrl}" alt="${escapeHtml(cfg.shopName)}" style="height:56px;width:56px;object-fit:contain;border-radius:12px;border:1px solid #e2e8f0;padding:4px" />` : ""}
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr 1.1fr;gap:12px;background:#f8fafc;border-radius:14px;padding:16px 20px;margin-bottom:24px;border:1px solid #e2e8f0">
      <div>
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#94a3b8;font-weight:700">Facturé à</div>
        <div style="font-size:14px;font-weight:700;color:#0f172a;margin-top:4px">${escapeHtml(ctx.clientName)}</div>
        ${ctx.clientPhone ? `<div style="font-size:12px;color:#64748b;margin-top:2px">${escapeHtml(ctx.clientPhone)}</div>` : ""}
      </div>
      <div>
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#94a3b8;font-weight:700">${ctx.isProforma ? "Date &amp; Validité" : "Date &amp; Règlement"}</div>
        <div style="font-size:12.5px;font-weight:600;color:#0f172a;margin-top:4px">${ctx.dateLong}</div>
        <div style="font-size:11.5px;color:#64748b;margin-top:2px">${ctx.isProforma ? escapeHtml(ctx.validUntilLabel) || "Offre tarifaire" : escapeHtml(ctx.paymentSummary.summaryText) || "—"}</div>
        ${cfg.showCashier && ctx.cashierName ? `<div style="font-size:11px;color:#94a3b8;margin-top:2px">Vendeur : ${escapeHtml(ctx.cashierName)}</div>` : ""}
      </div>
      <div style="text-align:right;border-left:1px solid #e2e8f0;padding-left:14px">
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#94a3b8;font-weight:700">${ctx.isProforma ? "Montant estimé" : "Montant total"}</div>
        <div style="font-size:22px;font-weight:900;color:${cfg.primaryColor};margin-top:4px;white-space:nowrap">${invoice.totalAmount.toLocaleString("fr-FR")} FCFA</div>
        ${!ctx.isProforma ? `<div style="font-size:11px;color:#64748b;margin-top:2px">Payé : ${invoice.paidAmount.toLocaleString("fr-FR")} F${invoice.remaining > 0 ? ` · Reste : ${invoice.remaining.toLocaleString("fr-FR")} F` : ""}</div>` : ""}
      </div>
    </div>

    <table style="width:100%;border-collapse:collapse;margin-bottom:24px">
      <thead>
        <tr style="border-bottom:2px solid ${cfg.primaryColor}">
          <th style="padding:10px 8px 10px 0;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:${cfg.primaryColor}">Désignation</th>
          <th style="padding:10px;text-align:center;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:${cfg.primaryColor}">Qté</th>
          <th style="padding:10px;text-align:right;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:${cfg.primaryColor}">Prix unit.</th>
          <th style="padding:10px 0 10px 10px;text-align:right;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:${cfg.primaryColor}">Total</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>

    <div style="display:grid;grid-template-columns:1.25fr 0.95fr;gap:24px;align-items:start;margin-bottom:22px">
      <div>
        ${renderProformaDisclaimer(ctx)}
        ${renderPaymentHistoryTable(ctx)}
        ${renderNoteBlock(ctx)}
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:14px">
        <div style="width:100%;background:#f8fafc;border-radius:14px;padding:16px;border:1px solid #e2e8f0">
          <div style="display:flex;justify-content:space-between;font-size:13px;color:#64748b;margin-bottom:8px">
            <span>Sous-total</span><span>${invoice.totalAmount.toLocaleString("fr-FR")} FCFA</span>
          </div>
          ${!ctx.isProforma ? `<div style="display:flex;justify-content:space-between;font-size:13px;color:#059669;font-weight:600;margin-bottom:8px"><span>Montant payé</span><span>+${invoice.paidAmount.toLocaleString("fr-FR")} FCFA</span></div>` : ""}
          ${!ctx.isProforma && invoice.remaining > 0 ? `<div style="display:flex;justify-content:space-between;font-size:13px;color:#dc2626;font-weight:600;margin-bottom:8px"><span>Reste à payer</span><span>${invoice.remaining.toLocaleString("fr-FR")} FCFA</span></div>` : ""}
          <div style="border-top:2px solid ${cfg.primaryColor};padding-top:10px;margin-top:6px;display:flex;justify-content:space-between;align-items:baseline">
            <span style="font-size:13px;font-weight:800;color:#0f172a">${ctx.isProforma ? "TOTAL PROFORMA" : "NET À PAYER"}</span>
            <span style="font-size:19px;font-weight:900;color:${cfg.primaryColor}">${invoice.totalAmount.toLocaleString("fr-FR")} FCFA</span>
          </div>
        </div>
        ${cfg.showSignatureBox ? renderSignatureBox(ctx) : ""}
      </div>
    </div>

    <div style="border-top:1px solid #e2e8f0;padding-top:14px;display:flex;justify-content:space-between;align-items:center;gap:16px">
      <div style="font-size:12px;color:#475569">${escapeHtml(cfg.footerText) || "Merci pour votre confiance !"}</div>
      <div style="font-size:11px;color:#94a3b8;white-space:nowrap">${renderWatermarkLabel(ctx)}</div>
    </div>
  </div>`;

  return wrapA4Document(ctx, body);
}
